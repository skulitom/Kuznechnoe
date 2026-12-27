import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { breakfastCue } from '../src/grandmaLines.js'
import { pocket } from '../src/pocket.js'
import { element, installPageImports } from './pageParts.mjs'

test('breakfast conversation follows what remains on the kitchen table', () => {
  const s = { watch: { day: 1 }, tea: { breakfast: 3 } }
  const bag = { portions: () => 4 }
  for (const [left, key] of [[3, 'breakfast'], [2, 'plate'], [1, 'poured'], [0, 'together']]) {
    s.tea.breakfast = left
    assert.equal(breakfastCue(s, bag), key)
  }
  s.watch.day++
  assert.equal(breakfastCue(s, bag), undefined)
})

test('an older save opens ordinary inventory with no handkerchief card or replay controls', async t => {
  const hooks = installPageImports()
  globalThis.document = { documentElement: {} }
  globalThis.matchMedia = () => ({ matches: false })
  const { makePhone } = await import('../src/phone.js')
  play('tuesday')
  const old = { kerchief: { met: true, tea: true, mark: true }, food: { vatrushka: 1 } }
  const bag = pocket(() => {}, () => ({ getItem: () => JSON.stringify(old), setItem() {} }), null)
  const screen = element()
  screen.querySelectorAll = () => []
  const modal = { querySelector: key => key === '.screen' ? screen : null, querySelectorAll: () => [] }
  const phone = makePhone({ modal, bag, s: { mode: 'walk', planted: [] }, icon: () => '', dialog() {} })
  t.after(() => {
    phone.close()
    play('explore')
    hooks.deregister()
    delete globalThis.document
    delete globalThis.matchMedia
  })
  phone.open('inventory')
  assert.ok(bag.visits?.pocket)
  assert.match(screen.innerHTML, /data-item="vatrushka"/)
  assert.doesNotMatch(screen.innerHTML, /kerchief|data-mirror-cloth|data-listen|платок/)
  assert.equal(phone.readCloth, undefined)
})
