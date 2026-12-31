import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const root = process.env.DSH_CHECKOUT
const ns = 'dsh-goals-alignment'
const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
// Capture the module handoff only. No DOM, renderer, or component calls.
const bundle = runInNewContext(source, { window: { __ModuleLoader__: { load: (entry) => entry } } })

test('the client bundle registers a lazy factory under its package id', () => {
  assert.equal(bundle.id, ns)
  assert.equal(typeof bundle.factory, 'function')
})

test(
  'registers the localized Goals tab after Report and a session turn tail',
  {
    skip: !root && 'Set DSH_CHECKOUT to a built DSH checkout with React',
  },
  () => {
    const require = createRequire(resolve(root, 'packages/client/ui-primitives/package.json'))
    const plugin = bundle.factory(require)
    const slots = new Map()
    let dictionaries,
      lang = 'en'
    plugin.apply({
      effect: (fn) => fn(),
      locale: {
        register(name, dicts) {
          assert.equal(name, ns)
          dictionaries = dicts
        },
        bind(name) {
          assert.equal(name, ns)
          return (key) => dictionaries[lang][key]
        },
      },
      slots: {
        inject: (name, fn) => {
          fn()
          assert.ok(slots.has(name))
        },
        register(options, component) {
          assert.equal(typeof component, 'function')
          assert.equal(options.id, 'goals-alignment')
          assert.equal(options.locale, ns)
          slots.set(options.name, options)
        },
      },
    })
    assert.deepEqual([...slots.keys()], ['conversation.view', 'conversation.chat.turnTail'])
    const tab = slots.get('conversation.view')
    assert.equal(tab.order, 60)
    assert.equal(tab.label(), 'Goals')
    lang = 'zh'
    assert.equal(tab.label(), '目标')
    assert.deepEqual(Object.keys(dictionaries.en), Object.keys(dictionaries.zh))
    for (const dict of Object.values(dictionaries)) {
      assert.ok(Object.values(dict).every((text) => text.trim()))
      assert.notEqual(dict.noReview, dict.hasReview)
      assert.notEqual(dict.noRecord, dict.recorded)
    }
  },
)

test(
  'a stale note cannot overwrite an accepted claim or an unreadable decision',
  {
    skip: !root && 'Set DSH_CHECKOUT for the installed React dependency',
  },
  () => {
    const { decodeDecision, canSave } = bundle.factory(
      createRequire(resolve(root, 'packages/client/ui-primitives/package.json')),
    )
    const old = decodeDecision(null)
    const accepted = decodeDecision('{"verdict":"accepted","note":"checked"}')
    assert.equal(canSave(old, accepted), false)
    assert.equal(canSave(accepted, { ...accepted, note: 'newer' }), false)
    assert.equal(canSave(accepted, { ...accepted }), true)
    assert.equal(canSave(old, decodeDecision('invalid')), false)
    assert.equal(canSave(decodeDecision('[]'), decodeDecision('[]')), false)
  },
)

const withClient = { skip: !root && 'Set DSH_CHECKOUT for the installed React dependency' }
const load = () => bundle.factory(createRequire(resolve(root, 'packages/client/ui-primitives/package.json')))
test('saving, resetting and reloading a decision leave a clean readable note', withClient, () => {
  const { reviewDraft, decodeDecision } = load()
  const original = decodeDecision(null)
  const accepted = decodeDecision('{"verdict":"accepted","note":"checked"}')
  for (const draft of [undefined, null]) {
    assert.deepEqual({ ...reviewDraft(draft, accepted) }, { note: 'checked', dirty: false, stale: false })
    assert.deepEqual({ ...reviewDraft(draft, original) }, { note: '', dirty: false, stale: false })
  }
  const draft = { text: 'edited', base: original }
  assert.deepEqual({ ...reviewDraft(draft, original) }, { note: 'edited', dirty: true, stale: false })
  assert.deepEqual({ ...reviewDraft(draft, accepted) }, { note: 'edited', dirty: true, stale: true })
})

const record = (operation, seq, more = {}) => ({
  operation,
  seq,
  objective: '无人值守发布',
  revision: seq,
  phase: { complete: 'complete', block: 'blocked', clear: 'cleared' }[operation] || 'active',
  ...more,
})

test(
  'overview counts claims independently from goals, preserves old decision keys and filters historical stops',
  withClient,
  () => {
    const { overview, selection, reportFacts } = load()
    const first = {
      id: 'g1',
      history: [
        record('create', 1),
        record('block', 2),
        record('resume', 3),
        record('complete', 4, { review: 'review' }),
        record('clear', 5),
      ],
    }
    const second = { id: 'g2', history: [record('create', 6), record('complete', 7, { awaitingDelivery: true })] }
    const saved = new Map([[`${ns}:["session","g1",2]`, 'accepted']])
    const read = (key) => ({ verdict: saved.get(key) || 'pending', note: '' })
    const model = overview([first, second], 'session', read)
    assert.deepEqual({ ...model.counts }, { all: 2, accepted: 1, pending: 1, rejected: 0, unreadable: 0 })
    assert.equal(model.missing, 0)
    assert.equal(selection(model, 'accepted').selected.change.seq, 2)
    assert.equal(selection(model, 'pending').selected.change.seq, 4)
    assert.equal(selection(model, 'rejected').selected, undefined)
    assert.equal(reportFacts(model.rows[0]).rating, 'writing')
    assert.equal(reportFacts(model.rows[1]).human, 'unavailableStage')
    assert.equal(overview([first], 'other-session', read).counts.accepted, 0)
  },
)

test(
  'current rows follow goal id; timeline navigation pins revisions; cap edits are not scope edits',
  withClient,
  () => {
    const { overview, selection } = load()
    const history = [
      record('create', 1),
      record('edit', 2, { objectiveChanged: false, maxGoalRounds: 42 }),
      record('edit', 3, { objectiveChanged: true }),
      record('complete', 4),
    ]
    const model = overview([{ id: 'g', history }], 's', () => ({ verdict: null, note: '' }))
    assert.equal(selection(model, 'all', 'g').selected.change.seq, 4)
    assert.equal(selection(model, 'all', 2).selected.edits, 0)
    assert.equal(selection(model, 'all', 3).selected.edits, 1)
    assert.equal(model.counts.unreadable, 1)
    assert.equal(model.counts.pending, 0)
    assert.equal(selection(model, 'unreadable').rows.length, 1)
  },
)

test(
  'explicit self-assessment stays independent of DSH, missing reviews and human acceptance',
  withClient,
  () => {
    const { overview, selection, mismatch, headline, reportFacts } = load()
    const pending = () => ({ verdict: 'pending', note: '' })
    const old = record('complete', 2, { review: 'Done, verified' })
    const partial = record('complete', 4, { assessment: 'partial', conclusion: 'Manual step required.' })
    const model = overview(
      [
        { id: 'a', history: [record('create', 1), old] },
        { id: 'b', history: [record('create', 3), partial] },
      ],
      's',
      pending,
    )
    assert.equal(selection(model, 'all').selected.change.seq, 4)
    assert.equal(model.missing, 1)
    assert.equal(mismatch(old), false)
    assert.equal(mismatch(partial), true)
    assert.equal(mismatch(record('block', 5, { assessment: 'achieved' })), true)
    assert.equal(mismatch(record('block', 6, { assessment: 'partial' })), false)
    assert.equal(headline(old)[0], 'snippet')
    assert.equal(headline(partial)[1], partial.conclusion)
    assert.equal(headline(record('complete', 8, { cutShort: true }))[2], 'cutShort')
    assert.equal(reportFacts(model.rows[1]).rating, 'missing')
    assert.deepEqual(
      { ...reportFacts(model.rows[0]) },
      { rating: 'partial', review: 'missing', human: 'pending' },
    )
  },
)

test('26 revisions with 11 limit stops never turn a DSH reason into an agent assessment', withClient, () => {
  const { overview, selection, compareOutcome } = load()
  const history = [record('create', 1)]
  for (let seq = 2; seq <= 5; seq++) history.push(record('edit', seq, { objective: `修改 ${seq}` }))
  for (let seq = 6; seq <= 26; seq++) {
    history.push(
      record(seq % 2 ? 'resume' : 'block', seq, {
        objective: '修改 5',
        reason: seq % 2 ? null : 'Goal reached its configured limit of 32 rounds.',
      }),
    )
  }
  const model = overview([{ id: 'g', history }], 's', () => ({ verdict: 'pending', note: '' }))
  const { selected } = selection(model, 'all')
  assert.equal(model.counts.pending, 11)
  assert.equal(selected.edits, 4)
  assert.equal(selected.change.revision, 26)
  assert.equal(selected.change.objective, '修改 5')
  const result = compareOutcome(selected)
  assert.equal(result.original.objective, '无人值守发布')
  assert.equal(result.rating, 'unreported')
  assert.equal(result.fallback, 'noOutcome')
  assert.equal(result.text, null)
  assert.equal(result.previous, undefined)
})

test(
  'compare original and selected report, with older evidence accessible but never borrowed',
  withClient,
  () => {
    const { overview, compareOutcome } = load()
    const history = [
      record('create', 1),
      record('edit', 2, { objective: '仅构建' }),
      record('block', 3, {
        objective: '仅构建',
        assessment: 'partial',
        conclusion: '只交付构建',
        review: '部署未验证',
        reason: '等待审批',
      }),
      record('resume', 4),
      record('complete', 5, { delivery: 'Done.' }),
    ]
    const model = overview([{ id: 'g', history }], 's', () => ({ verdict: 'accepted', note: '' }))
    const first = compareOutcome(model.bySeq.get(3))
    assert.equal(first.original.objective, '无人值守发布')
    assert.equal(first.rating, 'partial')
    assert.equal(first.text, '只交付构建')
    assert.equal(first.evidence, '部署未验证')
    const last = compareOutcome(model.bySeq.get(5))
    assert.equal(last.rating, 'unreported')
    assert.equal(last.previous.revision, 3)
    assert.equal(last.delivery, 'Done.')
    assert.equal(last.text, null)
    assert.equal(compareOutcome(model.bySeq.get(1)).previous, undefined)
  },
)

test('diff is reversible for multilingual changes, empty strings, emoji and long inputs', withClient, () => {
  const { diff } = load()
  for (const [a, b] of [
    ['实现无人干预的自动发布', '实现自动发布'],
    ['Ship tool A now', 'Ship tool B later'],
    ['', 'new'],
    ['old', ''],
    ['abc', 'abc'],
    ['🟢🌎', '🌏🟢'],
    ['甲'.repeat(12000), '乙'.repeat(12000)],
  ]) {
    const spans = diff(a, b)
    assert.equal(
      spans
        .filter((s) => s.kind !== 'add')
        .map((s) => s.text)
        .join(''),
      a,
    )
    assert.equal(
      spans
        .filter((s) => s.kind !== 'remove')
        .map((s) => s.text)
        .join(''),
      b,
    )
    assert.ok(spans.every((s) => s.text.isWellFormed()))
  }
  const removed = diff('实现无人干预的自动发布', '实现自动发布').filter((s) => s.kind === 'remove')
  assert.equal(removed[0].text, '无人干预的')
})

test('masking runs over the whole document before diffing and fails over to native rendering', withClient, () => {
  const { maskedText, diff } = load()
  const input = 'abc:placeholder'
  const registry = {
    createEvaluator:
      () =>
      ({ text }) => {
        assert.equal(text, input)
        return [
          { id: 'text', start: 0, end: 4 },
          { id: 'secret', start: 4, end: input.length, data: { masked: '***' } },
        ]
      },
  }
  const masked = maskedText(input, registry)
  assert.equal(masked, 'abc:***')
  assert.doesNotMatch(JSON.stringify(diff(masked, 'abc:***!')), /placeholder/)
  assert.equal(maskedText(input, null), null)
  assert.equal(maskedText(input, { createEvaluator: () => () => [{ id: 'secret', data: {} }] }), null)
})
