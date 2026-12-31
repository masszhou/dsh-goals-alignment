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
    feasibility: '可以。', review: 'tested\nall paths', assessment: null, conclusion: null,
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
  assert.deepEqual(sections('## Goal feasibility: maybe\n**目标复核**：未完成。'), { feasibility: 'maybe', review: '未完成。', assessment: null, conclusion: null })
})

test('a statement made before completion is retained but an old revision cannot satisfy a new claim', () => {
  const log = [start(), human('run'), change('create'), say('目标复核：验证通过。')]
  const stopped = run([...log, change('complete', 2), end()])
  assert.equal(stopped.goals[0].history[1].review, '验证通过。')
  const edited = run([...log, change('edit', 2, 'new'), change('complete', 3, 'new'), end()])
  assert.equal(edited.goals[0].history[2].review, null)
})

test('only explicit assessment choices map to ratings; conclusions are single public lines', () => {
  for (const [zh, en, key] of [
    ['已达成', 'Achieved', 'achieved'], ['部分达成', 'Partial', 'partial'],
    ['未达成', 'Not achieved', 'notAchieved'], ['无法确认', 'Uncertain', 'uncertain'],
  ]) {
    assert.equal(sections(`目标自评：${zh}`).assessment, key)
    assert.equal(sections(`Goal assessment: ${en}`).assessment, key)
  }
  const report = sections('Goal review: Tests passed.\r\nRelease unverified.\r\n**Goal assessment:** Partial\r\nGoal conclusion:  Tested only.\r\nNot a conclusion.')
  assert.deepEqual(report, {
    feasibility: null, review: 'Tests passed.\nRelease unverified.', assessment: 'partial', conclusion: 'Tested only.',
  })
  assert.equal(sections(`目标复核结论：${'a'.repeat(35000)}`).conclusion.includes('\n'), false)
  for (const text of ['Goal review: Achieved', '目标自评：未达成，原因未知', 'Goal assessment: Achieved|Partial',
    'Goal assessment: maybe', 'Goal assessment: achieved', '目标自评：\n已达成', '已达成']) {
    assert.equal(sections(text).assessment, null)
  }
})

test('quotes, fenced examples, code indent, tool output and hidden text cannot supply an assessment', () => {
  const quoted = say('    Goal assessment: Achieved\n> 目标复核结论：已完成\n- Goal assessment: Partial\n~~~md\n目标自评：已达成\n~~~\n```\nGoal conclusion: done\n```')
  quoted[1].message.content.unshift({ type: 'reasoning', text: '目标自评：已达成\n目标复核结论：隐藏' })
  const { goals: [goal] } = run([start(), human('目标自评：已达成'), change('create'), change('complete', 2),
    ['tool/result', { message: { content: [{ type: 'text', text: 'Goal assessment: Achieved' }] } }], quoted, end()])
  assert.equal(goal.history[1].assessment, null)
  assert.equal(goal.history[1].conclusion, null)
  assert.doesNotMatch(JSON.stringify(goal), /隐藏/)
})

test('each report is a single statement, not a combination of ratings and evidence across messages', () => {
  const report = '目标自评：部分达成\n目标复核结论：缺少部署。\n目标复核：仅编译通过。'
  const prefix = [start(), human('deploy'), change('create'), say(report)]
  const current = (...updates) => run([...prefix, ...updates]).goals.at(-1).history.at(-1)
  const before = current(change('complete', 2), end())
  assert.equal(before.assessment, 'partial')
  assert.equal(before.conclusion, '缺少部署。')
  const corrected = current(change('complete', 2), say('Goal review: Verified all steps.'), end())
  assert.equal(corrected.review, 'Verified all steps.')
  assert.equal(corrected.assessment, null)
  assert.equal(corrected.conclusion, null)
  const partial = current(change('complete', 2), say(report), say('Goal assessment: Uncertain'), end())
  assert.equal(partial.assessment, 'uncertain')
  assert.equal(partial.review, null)
  assert.equal(partial.conclusion, null)
  for (const entry of [
    current(change('edit', 2, 'new'), change('complete', 3, 'new'), end()),
    current(human('change direction'), change('complete', 2), end()),
    current(end(), start(2), change('complete', 2), say(report, 2, true), end(2)),
    current(change('block', 2), say(report), change('complete', 3), end()),
    current(change('complete', 2), end(), start(2), human('new contract'), change('create', 1, 'new', 'b'), end(2)),
  ]) {
    assert.equal(entry.assessment, null)
    assert.equal(entry.conclusion, null)
    assert.equal(entry.review, null)
  }
})

test('invalid or ambiguous new self-ratings never fall back to a prior rating', () => {
  for (const malformed of ['Goal assessment: maybe', '目标自评：Partial', 'Goal assessment: Uncertain\n目标自评：已达成']) {
    const state = run([start(), human('A'), change('create'), say('Goal assessment: Achieved\nGoal conclusion: done.'),
      change('complete', 2), say(malformed), end()])
    const claim = state.goals[0].history.at(-1)
    assert.equal(claim.assessment, null)
    assert.equal(claim.conclusion, null)
    assert.equal(claim.delivery, malformed)
  }
})

test('full objectives distinguish clipped middle edits from limit-only changes across restored checkpoints', () => {
  const side = 'x'.repeat(17000)
  const original = `${side}A${side}`, revised = `${side}B${side}`
  const capEdit = change('edit', 2, original)
  capEdit[1].goal.maxGoalRounds = 24
  const log = [start(), change('create', 1, original), capEdit, change('edit', 3, revised), change('edit', 4, revised),
    change('edit', 5, original), change('complete', 6, original), say('Goal assessment: Uncertain\nGoal conclusion: Needs verification.'), end(), clear(7)]
  const state = run(log)
  const { history } = state.goals[0]
  assert.equal(history[0].objective, history[2].objective)
  assert.deepEqual(history.map(entry => entry.objectiveChanged), [false, false, true, false, true, false, false])
  assert.equal(history[5].assessment, 'uncertain')
  assert.equal(history[5].review, null)
  assert.equal(history[6].assessment, null)
  for (let i = 0; i <= log.length; i++) {
    const restored = JSON.parse(JSON.stringify(run(log.slice(0, i))))
    assert.deepEqual(run(log.slice(i), restored, i), state)
  }
})
