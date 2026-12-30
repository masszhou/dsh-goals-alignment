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
