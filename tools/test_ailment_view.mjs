import assert from 'node:assert/strict'
import test from 'node:test'
import { aidSign, temperatureSign } from '../src/aidView.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { pocketMirror } from '../src/pocketMirror.js'

test.beforeEach(() => {
  play('tuesday')
  if (!english) toggleLanguage()
})
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

test('the mirror shows each timed effect, its remedy and the actual HP left on Tank', () => {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const h = { health: 100, dressings: 2, effects: { poisoned: 6, infected: 81, brokenBone: 52, haste: 12, tank: 39 }, bonusHealth: 17 }
  const s = { mode: 'walk', arms: 1 }
  const view = () => pocketMirror({ s, bag, aid: { status: () => h, capacity: 2 }, icon: () => '', slot: 0, used: 0 })
  const html = view()
  const effects = Array.from(html.matchAll(/class="effect (\w+)" role="img" aria-label="([^"]+)" aria-description="([^"]+)"/g))
  assert.deepEqual(effects.map(([, tone, label]) => [tone, label]), [
    ['harm', 'Poisoned · 6s'], ['harm', 'Infected · 81s'], ['harm', 'Broken bone · 52s'],
    ['benefit', 'Haste · 12s'], ['benefit', 'Tank · 39s · +17 HP'],
  ])
  for (const [i, hint] of [/mineral water/i, /lingonberries/i, /kefir/i, /coffee/i, /pelmeni/i].entries())
    assert.match(effects[i][3], hint)
  assert.match(html, /100 \/ 100 \+17/)
  toggleLanguage()
  assert.match(view(), /Отравление · 6 с.+Заражение · 81 с.+Перелом · 52 с.+Ускорение · 12 с.+Танк · 39 с/)
})

test('thermal injury supersedes the matching warning and yields to an opposite hazard', () => {
  assert.equal(temperatureSign(-10)[1], 'Freezing')
  assert.equal(temperatureSign(-80)[1], 'Frozen')
  assert.equal(temperatureSign(80)[1], 'Burned')
  assert.equal(temperatureSign(0, 'cold')[1], 'Frozen')
  assert.equal(temperatureSign(0, 'cold', 'heat')[1], 'Overheating')
  assert.equal(temperatureSign(0), undefined)
})

test('the walk indicator handles temporary effects at full health and keeps the bleeding meter', t => {
  const previous = globalThis.document
  globalThis.document = { createElement: () => ({ style: {}, setAttribute(k, v) { this[k] = v } }) }
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  const ui = [], app = { append: (...elements) => ui.push(...elements) }
  const h = { health: 100 }, s = { mode: 'walk' }
  const refresh = aidSign(app, s, { status: () => h }, () => '<svg/>', () => {})
  const button = ui.find(el => el.id === 'firstAid')
  refresh()
  assert.ok(button.hidden)
  h.effects = { tank: 44, haste: 10 }
  h.bonusHealth = 25
  refresh()
  assert.ok(!button.hidden)
  assert.match(button.title, /Haste.*Tank/)
  assert.match(button.innerHTML, /\+25/)
  Object.assign(h, { bleeding: true, health: 82, effects: { infected: 12 }, bonusHealth: 0 })
  refresh()
  assert.match(button.title, /Bleeding cut.*Infected/)
  assert.match(button.innerHTML, /--level:82%/)
  assert.doesNotMatch(button.innerHTML, /\+25/)
  assert.doesNotMatch(button.title, /Tank/)
})
