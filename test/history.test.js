import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyEvent, excerpt, initialState, sections, SOURCE } from '../history.js'

const start = (turn = 1) => ['turn/start', { turn }]
const end = (turn = 1) => ['turn/end', { turn, reason: { kind: 'completed' } }]
const human = (text, source = { kind: 'user' }) => ['user/message', { source, content: [{ type: 'text', text }] }]
const say = (text, turn = 1, interrupted = false) => ['assistant/message', {
  turn, interrupted,
  message: { content: [{ type: 'reasoning', text: 'Goal review: hidden' }, { type: 'text', text }] },
}]
const phases = { create: 'active', pause: 'paused', resume: 'active', complete: 'complete', block: 'blocked' }
function change(operation, revision = 1, objective = 'unattended pipeline', id = 'g') {
  return ['goal/change', {
    operation, goal: {
      id, revision, objective, maxGoalRounds: 12, phase: phases[operation] ?? 'active',
      ...(operation === 'block' && { blockedReason: { message: 'No access' } }),
    },
  }]
}
const clear = revision => ['goal/change', { operation: 'clear', cleared: { id: 'g', revision } }]
const run = (log, state = initialState({}, 0), offset = 0) => log.reduce((s, [type, data, surfaceOp], i) =>
  applyEvent(s, { seq: i + offset, time: i + offset, type, data, surfaceOp }), state)

test('preserves the original contract, separates changes, and ignores non-public input', () => {
  const log = [
    start(), human('Deliver without approval.'), human('ignore', { kind: 'schedule' }),
    [...human('replaced'), { op: 'replace' }], change('create'), say('**目标可行性：** 需验证。'),
    change('edit', 2, 'manual'), change('pause', 3, 'manual'), end(),
    start(2), human('resume'), change('resume', 4, 'manual'), change('complete', 5, 'manual'),
    say('Done.\n\n**Goal review:** Original condition NOT met.\nManual only.', 2), end(2), clear(6),
  ]
  const state = run(log)
  const [goal] = state.goals
  assert.equal(goal.request, 'Deliver without approval.')
  assert.equal(goal.feasibility, '需验证。')
  assert.equal(goal.history[0].objective, 'unattended pipeline')
  assert.deepEqual(goal.history.map(x => x.phase), ['active', 'active', 'paused', 'active', 'complete', 'cleared'])
  assert.equal(goal.history[4].review, 'Original condition NOT met.\nManual only.')
  assert.equal(goal.history[4].tailSeq, log.length - 2)
  assert.doesNotMatch(JSON.stringify(state), /hidden|ignore|replaced/)
  for (let i = 0; i <= log.length; i++) {
    const restored = JSON.parse(JSON.stringify(run(log.slice(0, i))))
    assert.deepEqual(run(log.slice(i), restored, i), state)
  }
})

test('fork prefix, inherited goal mutations, side chats and children never import a report', () => {
  const prefix = [start(), human('private parent'), change('create'), end()]
  const log = [
    ...prefix, start(2), change('complete', 2), say('Goal review: parent claim', 2), end(2),
    start(3), human('independent'), change('create', 1, 'own', 'next'), end(3),
  ]
  const child = run(log, initialState({ origin: 'rewind' }, prefix.length))
  assert.equal(child.goals.length, 1)
  assert.equal(child.goals[0].request, 'independent')
  assert.doesNotMatch(JSON.stringify(child), /parent/)
  for (const header of [{ origin: 'subagent' }, { origin: 'side' }, { delegationDepth: 1 }]) {
    const initial = initialState(header, 0)
    assert.equal(run(log, initial), initial)
  }
})

test('slash goal before any turn does not reuse a previous chat message', () => {
  const cmd = { name: 'goal', commandId: 'cmd', source: { kind: 'user' }, args: ' deploy' }
  const { goals } = run([start(), human('unrelated'), end(), ['command/run', cmd], change('create', 1, 'deploy'),
    ['command/done', { commandId: 'cmd' }], change('complete', 2, 'deploy'), change('create', 1, 'next', 'b')])
  assert.equal(goals[0].request, '/goal deploy')
  assert.equal(goals[1].request, null)
  assert.equal(goals[0].history.at(-1).tailSeq, null)
})

test('a later unmarked delivery never inherits a prior block, review or reminder', () => {
  const { goals: [goal] } = run([
    start(), human('automate'), change('create'),
    human('reminder', { kind: SOURCE, stage: 'check', goalId: 'g', revision: 1 }),
    change('block', 2), say('Goal review: cannot access'), end(), start(2), human('try again'),
    change('resume', 3), human('late', { kind: SOURCE, stage: 'check', goalId: 'g', revision: 1 }),
    change('complete', 4), say('Complete.', 2), end(2), start(3), say('Goal review: unrelated', 3), end(3),
  ])
  assert.equal(goal.history[1].review, 'cannot access')
  assert.equal(goal.history[1].reason, 'No access')
  assert.equal(goal.history[1].reminded, true)
  assert.equal(goal.history[3].reminded, false)
  assert.equal(goal.history[3].review, null)
  assert.equal(goal.history[3].delivery, 'Complete.')
})

test('an interrupted message or new user input is not the closing report', () => {
  const { goals: [goal] } = run([start(), human('A'), change('create'), change('complete', 2),
    say('Goal review: partial', 1, true), human('B'), say('Goal review: unrelated'), end()])
  assert.equal(goal.history[1].review, null)
  assert.equal(goal.history[1].delivery, null)
  assert.equal(goal.history[1].tailSeq, null)
  assert.equal(goal.history[1].awaitingDelivery, false)
  assert.equal(goal.history[1].cutShort, true)
})

test('a new turn closes an unfinished claim without picking up unrelated text', () => {
  const { goals: [goal] } = run([start(), human('A'), change('create'), change('complete', 2),
    start(2), human('new request'), say('Goal review: different request', 2), end(2)])
  assert.equal(goal.history[1].awaitingDelivery, false)
  assert.equal(goal.history[1].cutShort, true)
  assert.equal(goal.history[1].review, null)
})

test('an unfinished slash command cannot substitute for a later human request', () => {
  const cmd = { name: 'goal', commandId: 'stale', source: { kind: 'user' }, args: ' old target' }
  const { goals: [goal] } = run([['command/run', cmd], start(), human('new target'), change('create')])
  assert.equal(goal.request, 'new target')
})

test('only the marked paragraph is a self-review or feasibility declaration', () => {
  assert.deepEqual(sections('目标可行性：可以。\n\n下周开始。\nGoal review: tested\nall paths\n\nNext: release'), {
    feasibility: '可以。', review: 'tested\nall paths',
  })
})

test('excerpt boundaries preserve complete Unicode characters', () => {
  const clipped = excerpt('a🚀middle🚀b', 4)
  assert.equal(clipped.isWellFormed(), true)
  assert.match(clipped, /omitted/)
})

test('a committed completion is still awaiting its reply until the closing turn ends', () => {
  const pending = run([start(), human('A'), change('create'), change('complete', 2)])
  assert.equal(pending.goals[0].history.at(-1).awaitingDelivery, true)
  const finished = run([say('Goal review: completed'), end()], pending, 4)
  assert.equal(finished.goals[0].history.at(-1).awaitingDelivery, false)
  assert.equal(finished.goals[0].history.at(-1).deliverySeq, 4)
})

test('headings must be explicit, not quoted, fenced, empty, or inferred from success wording', () => {
  for (const text of ['All done', '> Goal review: yes', '```md\nGoal review: yes\n```', '目标复核：  ', 'The Goal review: yes']) {
    assert.equal(sections(text).review, null)
  }
  assert.deepEqual(sections('## Goal feasibility: maybe\n**目标复核**：未完成。'), { feasibility: 'maybe', review: '未完成。' })
})

test('a statement made before completion is retained but an old revision cannot satisfy a new claim', () => {
  const log = [start(), human('run'), change('create'), say('目标复核：验证通过。')]
  const stopped = run([...log, change('complete', 2), end()])
  assert.equal(stopped.goals[0].history[1].review, '验证通过。')
  const edited = run([...log, change('edit', 2, 'new'), change('complete', 3, 'new'), end()])
  assert.equal(edited.goals[0].history[2].review, null)
})
