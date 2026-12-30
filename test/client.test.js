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
const bundle = runInNewContext(source, { window: { __ModuleLoader__: { load: entry => entry } } })

test('the client bundle registers a lazy factory under its package id', () => {
  assert.equal(bundle.id, ns)
  assert.equal(typeof bundle.factory, 'function')
})

test('registers the localized Goals tab after Report and a session turn tail', {
  skip: !root && 'Set DSH_CHECKOUT to a built DSH checkout with React',
}, () => {
  const require = createRequire(resolve(root, 'packages/client/ui-primitives/package.json'))
  const plugin = bundle.factory(require)
  const slots = new Map()
  let dictionaries, lang = 'en'
  plugin.apply({
    effect: fn => fn(),
    locale: {
      register(name, dicts) {
        assert.equal(name, ns)
        dictionaries = dicts
      },
      bind(name) {
        assert.equal(name, ns)
        return key => dictionaries[lang][key]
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
    assert.ok(Object.values(dict).every(text => text.trim()))
    assert.notEqual(dict.noReview, dict.hasReview)
    assert.notEqual(dict.noRecord, dict.recorded)
  }
})

test('a stale note cannot overwrite an accepted claim or an unreadable decision', {
  skip: !root && 'Set DSH_CHECKOUT for the installed React dependency',
}, () => {
  const { decodeDecision, canSave } = bundle.factory(createRequire(resolve(root, 'packages/client/ui-primitives/package.json')))
  const old = decodeDecision(null)
  const accepted = decodeDecision('{"verdict":"accepted","note":"checked"}')
  assert.equal(canSave(old, accepted), false)
  assert.equal(canSave(accepted, { ...accepted, note: 'newer' }), false)
  assert.equal(canSave(accepted, { ...accepted }), true)
  assert.equal(canSave(old, decodeDecision('invalid')), false)
  assert.equal(canSave(decodeDecision('[]'), decodeDecision('[]')), false)
})
