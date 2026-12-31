import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'

const root = process.env.DSH_CHECKOUT
const options = { timeout: 10000, skip: !root && 'Set DSH_CHECKOUT to a built DSH checkout' }

// Run the installed AgentLoop, tool registry and goal driver. Only model output is scripted.
async function harness(t, respond) {
  const require = createRequire(resolve(root, 'packages/goal/goal-round-driver/package.json'))
  const load = name => import(pathToFileURL(require.resolve('@deepseek-ai/' + name)))
  const { Context } = await load('cordis')
  const { mountAgentLoopTestDependencies } = await load('dsh-agent-loop-testkit')
  const { LlmAdapter, createUserMessage } = await load('dsh-llm')
  const plugin = await import('../index.js')
  const ctx = new Context()
  t.after(() => ctx.fiber.dispose())
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin((await load('dsh-goal')).default)
  await ctx.plugin(await import(pathToFileURL(resolve(root, 'packages/goal/tool-goal/lib/index.js'))))
  await ctx.plugin(await load('dsh-goal-round-driver'))
  const fiber = ctx.plugin(plugin)
  await fiber
  await ctx.plugin((await load('dsh-agent-loop')).default, {})
  const requests = []
  class Offline extends LlmAdapter {
    async *stream(request) {
      const step = requests.push(request)
      const blocks = respond(step, ctx.goals.get(agent), () => ctx.goals.resume(agent, ctx.goals.get(agent)))
      if (!blocks) throw new Error('Unexpected request ' + step)
      for (const [index, block] of blocks.entries()) {
        yield { type: 'block-start', index, blockType: block.type }
        yield { type: 'block-end', index, block }
      }
      yield { type: 'finish', reason: { kind: blocks.some(b => b.type === 'tool-call') ? 'tool-calls' : 'stop' } }
    }
  }
  ctx.llm.registerAdapter(['mock'], new Offline())
  const agent = await ctx.agentLoop.create('goal-alignment-test', { provider: 'mock', model: 'mock' })
  const { session } = agent
  const view = () => ctx.sessionProjections.getProjections(session).values.goalsAlignment
  const { promise, resolve: done } = Promise.withResolvers()
  ctx.on('session/event', (current, event) => {
    if (current !== session || event.type !== 'turn/end') return
    if (ctx.goals.get(agent)?.phase !== 'active' || event.data.reason.kind !== 'completed') done(event.data.reason)
  })
  agent.followup(createUserMessage({ source: { kind: 'user' }, content: [text('Run unattended, no confirmation.')] }))
  const reason = await promise
  assert.equal(reason.kind, 'completed', JSON.stringify(reason))
  await agent.whenIdle()
  return { ctx, session, view, requests, agent, fiber }
}

const text = text => ({ type: 'text', text })
const call = (name, args = {}) => ({ type: 'tool-call', name, id: randomUUID(), arguments: JSON.stringify(args) })
const create = () => call('create_goal', { objective: 'Automate the pipeline', max_goal_rounds: 3 })
const complete = goal => call('update_goal', { action: 'complete', goal_id: goal.id, revision: goal.revision })

test('native autonomous round sees contract before completion; receipt, summary exclusion and teardown', options, async t => {
  const { ctx, session, view, requests, fiber } = await harness(t, (step, goal) => {
    switch (step) {
      case 1: return [create()]
      case 2: return [text('Goal feasibility: Check the final handoff.')]
      case 3: return [call('get_goal')]
      case 4: return [complete(goal)]
      case 5: return [text('Results delivered.\n目标自评：已达成\n目标复核结论：无人值守测试通过。\n目标复核：端到端测试通过。')]
    }
  })
  assert.equal(requests.length, 5)
  const checks = requests[3].messages.filter(message => message.source.stage === 'check')
  assert.equal(checks.length, 1)
  assert.match(checks[0].content[0].text, /no confirmation/)
  assert.ok(requests[4].messages.some(m => m.source.kind === 'tool-goal'))
  assert.equal(ctx.sessionProjections.summaryKeys().has('goalsAlignment'), false)
  const [goal] = view()
  assert.equal(goal.request, 'Run unattended, no confirmation.')
  assert.equal(goal.feasibility, 'Check the final handoff.')
  const stop = goal.history.at(-1)
  assert.equal(stop.operation, 'complete')
  assert.equal(stop.reminded, true)
  assert.equal(stop.assessment, 'achieved')
  assert.equal(stop.conclusion, '无人值守测试通过。')
  assert.equal(stop.review, '端到端测试通过。')
  assert.equal(session.eventAt(stop.tailSeq).type, 'turn/end')
  assert.equal(session.eventAt(stop.deliverySeq).type, 'assistant/message')
  assert.match(stop.delivery, /Results delivered/)
  const section = async () => (await ctx.systemPrompt.assemble({ session })).sections.find(s => s.name === 'dsh-goals-alignment')
  assert.match((await section()).text, /Non-completion is acceptable/)
  await fiber.dispose()
  // DSH retires a previously admitted section with one explicit removal notice.
  assert.equal((await section()).retire, true)
  assert.equal(view(), undefined)
})

test('a direct completion without get_goal is not vetoed, retried or counted as reviewed', options, async t => {
  const { requests, view } = await harness(t, (step, goal) => {
    switch (step) {
      case 1: return [create()]
      case 2: return [complete(goal)]
      case 3: return [text('Done.')]
    }
  })
  assert.equal(requests.length, 3)
  assert.ok(requests[2].messages.some(m => m.source.stage === 'receipt'))
  const stop = view()[0].history.at(-1)
  assert.equal(stop.phase, 'complete')
  assert.equal(stop.reminded, false)
  assert.equal(stop.review, null)
  assert.equal(stop.assessment, null)
  assert.equal(stop.conclusion, null)
  assert.equal(stop.delivery, 'Done.')
})

test('a reported limitation can end a direct goal without a forced second attempt', options, async t => {
  const { requests, view } = await harness(t, (step, goal) => {
    switch (step) {
      case 1: return [text('目标可行性：可能需要人工批准。'), create()]
      case 2: return [call('get_goal')]
      case 3: return [call('update_goal', {
        action: 'blocked', goal_id: goal.id, revision: goal.revision, blocked_reason: 'Approval required',
      })]
      case 4: return [text('Goal assessment: Not achieved\nGoal conclusion: Still needs approval.\nGoal review: Unattended execution not achieved. The service requires manual approval.')]
    }
  })
  assert.equal(requests.length, 4)
  const [goal] = view()
  assert.equal(goal.feasibility, '可能需要人工批准。')
  const stop = goal.history.at(-1)
  assert.equal(stop.phase, 'blocked')
  assert.equal(stop.reason, 'Approval required')
  assert.equal(stop.assessment, 'notAchieved')
  assert.equal(stop.conclusion, 'Still needs approval.')
  assert.match(stop.review, /not achieved/)
})

test('native edit, pause, resume and clear keep the first contract and the actual claim', options, async t => {
  const { ctx, agent, view, requests } = await harness(t, (step, goal, resumeFromHost) => {
    const update = (action, extra) => call('update_goal', { action, goal_id: goal.id, revision: goal.revision, ...extra })
    switch (step) {
      case 1: return [create()]
      case 2: return [update('edit', { objective: 'Manual approval' })]
      case 3: return [update('pause')]
      case 4:
        // Only the Host can resume a paused goal; the model tool would reject it.
        resumeFromHost()
        return [call('get_goal')]
      case 5: return [complete(goal)]
      case 6: return [text('Goal review: Manual approval still required.\n\nCheck the output.')]
    }
  })
  const check = requests[4].messages.find(m => m.source.stage === 'check')
  assert.match(check.content[0].text, /Automate the pipeline/)
  ctx.goals.clear(agent, ctx.goals.get(agent))
  const [record] = view()
  assert.deepEqual(record.history.map(h => h.operation), ['create', 'edit', 'pause', 'resume', 'complete', 'clear'])
  assert.deepEqual(record.history.map(h => h.revision), [1, 2, 3, 4, 5, 6])
  assert.deepEqual(record.history.map(h => h.objectiveChanged), [false, true, false, false, false, false])
  assert.equal(record.history[4].assessment, null)
  assert.equal(record.history[4].conclusion, null)
  assert.equal(record.history[4].review, 'Manual approval still required.')
  assert.match(record.history[4].delivery, /Check the output/)
  assert.equal(record.history[5].phase, 'cleared')
})
