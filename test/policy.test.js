import assert from 'node:assert/strict'
import { test } from 'node:test'
import { installPolicy } from '../policy.js'
import { SOURCE } from '../history.js'

const goal = { id: 'one', revision: 3, phase: 'active', objective: 'Manual' }
const session = { header: {} }
const state = () => ({ turn: { reminded: false }, goals: [{
  id: 'one', request: 'No human intervention', history: [{ objective: 'Automate' }, goal],
}] })

function fixture() {
  const f = { state: state(), warnings: [] }
  const ctx = {
    systemPrompt: {
      getSectionOrder: () => 10,
      section: section => { f.section = section },
    },
    on(name, hook) {
      assert.equal(name, 'tools/post-execute')
      f.dispatch = (result = { value: { goal } }, decision = { kind: 'accept' }, extra = {}) =>
        hook({ name: 'get_goal', agent: { session }, signal: AbortSignal.timeout(10000), ...extra }, result, async () => decision)
    },
    logger: { warn: message => f.warnings.push(message) },
  }
  installPolicy(ctx, { stateOf() { if (!f.state) throw new Error('test'); return f.state } })
  return f
}

test('preserves downstream results and context; only one reminder for repeated reads', async () => {
  const f = fixture()
  const prior = Object.freeze({ kind: 'accept', value: 'original', additionalContexts: Object.freeze([{ id: 'other' }]) })
  const result = await f.dispatch(undefined, prior)
  assert.equal(result.value, prior.value)
  const [unrelated, notice] = result.additionalContexts
  assert.equal(unrelated, prior.additionalContexts[0])
  assert.equal(notice.source.kind, SOURCE)
  assert.equal(notice.source.stage, 'check')
  assert.match(notice.content[0].text, /No human intervention/)
  assert.match(notice.content[0].text, /Automate/)
  assert.equal(await f.dispatch(undefined, prior), prior)
  f.state.turn = { reminded: true }
  assert.equal(await f.dispatch(undefined, prior), prior)
  f.state.turn = { reminded: false }
  assert.equal((await f.dispatch()).additionalContexts.length, 1)
})

test('a stale, failed, cancelled or blocked tool cannot become a successful check', async () => {
  const f = fixture()
  const accept = { kind: 'accept' }
  const blocked = { kind: 'block', feedback: [] }
  assert.equal(await f.dispatch(undefined, blocked), blocked)
  for (const result of [{ isError: true }, { value: { goal: null } }, { value: { goal: { ...goal, revision: 2 } } },
    { value: { goal: { ...goal, id: 'different' } } }, { concludesTurn: true, value: { goal } }]) {
    assert.equal(await f.dispatch(result, accept), accept)
  }
  for (const input of [{ signal: AbortSignal.abort() }, { name: 'read' }, { agent: undefined }]) {
    assert.equal(await f.dispatch(undefined, accept, input), accept)
  }
  f.state = null
  assert.equal(await f.dispatch(undefined, accept), accept)
  assert.equal(f.warnings.length, 1)
})

test('policy and dynamic reminder are scoped to root sessions, never to child sessions', async () => {
  const f = fixture()
  assert.match(f.section.text({ session }), /Non-completion is acceptable/)
  for (const header of [{ origin: 'subagent' }, { origin: 'side' }, { delegationDepth: 2 }]) {
    const child = { header }
    assert.equal(f.section.text({ session: child }), '')
    assert.deepEqual(await f.dispatch(undefined, undefined, { agent: { session: child } }), { kind: 'accept' })
  }
})

test('root instructions, pre-check and fallback request one bilingual factual report without enforcing success', async () => {
  const f = fixture()
  const section = f.section.text({ session })
  const check = (await f.dispatch()).additionalContexts[0]
  const stop = { ...goal, phase: 'complete', revision: 4, review: 'Legacy text' }
  f.state.goals[0].history.push(stop)
  f.state.turn = { closing: true }
  const receipt = async () => f.dispatch({ value: { goal: stop } }, { kind: 'accept' }, { name: 'update_goal' })
  const notice = (await receipt()).additionalContexts[0]
  assert.equal(notice.source.stage, 'receipt')
  assert.match(notice.content[0].text, /Do not restart/)
  for (const prompt of [section, check.content[0].text, notice.content[0].text]) {
    for (const marker of ['Goal assessment: Achieved|Partial|Not achieved|Uncertain', 'Goal conclusion:', 'Goal review:',
      '目标自评：已达成|部分达成|未达成|无法确认', '目标复核结论：', '目标复核：']) assert.ok(prompt.includes(marker))
    assert.match(prompt, /non-completion is acceptable/i)
  }
  Object.assign(stop, { assessment: 'partial', conclusion: 'Incomplete' })
  assert.deepEqual(await receipt(), { kind: 'accept' })
})
