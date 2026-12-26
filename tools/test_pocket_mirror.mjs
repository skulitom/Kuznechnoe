import assert from 'node:assert/strict'
import test from 'node:test'
import { firstAid } from '../src/firstAid.js'
import { play, story } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { kinds } from '../src/lostPlan.js'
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

const icon = () => ''
function visit(settings = {}) {
  const data = new Map([['kuznechnoe.tuesday.pocket.v1', JSON.stringify(settings)]])
  const bag = pocket(() => {}, () => ({ getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) }), null)
  const s = {
    mode: 'walk', x: 0, z: 0, arms: 1,
    get shoes() { return story() ? bag.shoes : undefined },
    get padded() { return bag.fitted('felt') && bag.shoes === 'felt' },
    get sighted() { return bag.fitted('lens') },
  }
  const aid = story() ? firstAid({ s, bag, sound() {} }) : null
  const view = (slot = 0) => pocketMirror({ s, bag, aid, icon, slot, used: kinds(s, bag).length })
  return { s, bag, aid, view }
}

test('checking the mirror leaves the hand, grouped inventory and number assignments intact', () => {
  const { s, bag, view } = visit({ food: { syroezhka: 1, ryzhik: 1 }, pack: true })
  s.food = 'syroezhka'
  const keys = kinds(s, bag).map(i => i.key)
  assert.match(view(), /In hand.*Russula/)
  assert.match(view(), /Backpack.*1 \/ 20/, 'both mushrooms share one slot and the worn binoculars use none')
  assert.equal(s.food, 'syroezhka')
  assert.deepEqual(kinds(s, bag).map(i => i.key), keys)
  s.food = null
  s.sparkler = true
  assert.match(view(), /In hand.*Sparkler/)
  s.sparkler = false
  s.fort = { list: [{ at: 'held', by: 1 }] }
  assert.match(view(1), /In hand.*Cushion/)
  assert.match(view(), /In hand.*Empty/)
})

test('show concurrent injuries, treatment and recovery even when one condition takes priority on the HUD', () => {
  const { s, aid, view } = visit()
  assert.match(view(), /No ailments/)
  aid.impact(12, 'stone')
  Object.assign(s, { limp: 2.1, arms: .24, smart: .5, sore: 'sting', worn: [{}, {}], stuck: 'bog' })
  const html = view()
  for (const label of ['Bleeding cut', 'Bruised', 'data-bandage', 'Tired arms', '24%', 'Limping · 3s',
    'Stuck in mud', 'rubber boots', 'Nettle sting · 38s', 'plantain leaf', 'Burs on clothes × 2']) assert.ok(html.includes(label), label)
  s.climb = true
  assert.doesNotMatch(view(), /data-bandage/)
  s.climb = false
  assert.equal(aid.bandage(), true)
  assert.match(view(), /Dressings.*1 \/ 2/)
  assert.match(view(), /Bandaged cut/)
  assert.doesNotMatch(view(), /data-bandage|Bleeding cut/)
  aid.impact(30, 'stone')
  assert.match(view(), /Catching your breath · 6s/)
  aid.step(6)
  assert.doesNotMatch(view(), /Catching your breath/)
  assert.match(view(), /Health.*35%/)
})

test('the reflection matches the player and distinguishes upgrades on hand from active benefits', () => {
  const { s, bag, view } = visit({
    pairs: ['rubber', 'felt', 'studs'], fitted: ['felt', 'lens'], shoes: 'felt',
    kerchief: { met: true, mark: true, tea: true },
  })
  s.helmet = 2
  const html = view(1)
  assert.match(html, /#eba331/)
  assert.match(html, /Head protection/)
  assert.match(html, /Dressings.*3 \/ 3/)
  assert.match(html, /Active benefits[\s\S]*Soft landing[\s\S]*Inactive upgrades[\s\S]*Rangefinder/)
  assert.doesNotMatch(html, /Sure footing|Extra grip/)
  bag.wear('rubber')
  s.binoculars = s.lens = true
  s.tied = {}
  assert.match(view(), /Sure footing[\s\S]*Rangefinder[\s\S]*On belay[\s\S]*Inactive upgrades[\s\S]*Soft landing/)
  assert.doesNotMatch(view(), /Light step|Head protection.*Soft landing/)
  bag.wear('studs')
  assert.match(view(), /Extra grip/)
})

test('Explore keeps its normal equipment and ailments without story health or upgrades, in both languages', () => {
  play('explore')
  const { s, view } = visit()
  s.smart = .4
  s.sore = 'graze'
  s.flashlight = true
  assert.match(view(), /Grazed hand[\s\S]*Flashlight/)
  assert.doesNotMatch(view(), /Health|Dressings|Street shoes|Inactive upgrades/)
  toggleLanguage()
  assert.match(view(), /Зеркальце/)
  assert.match(view(), /Сила рук[\s\S]*Ссадина[\s\S]*Фонарик/)
  assert.doesNotMatch(view(), /Flashlight|Grazed hand|Equipment|Equipped|Idle/)
})

test('wearable slots leave empty spaces visible and only offer gear the walker owns', () => {
  const { s, bag, view } = visit()
  const start = view()
  assert.match(start, /class="mirrorStatus" name="mirror"/)
  assert.match(start, /aria-keyshortcuts="V"/)
  assert.equal(start.match(/data-wear=/g).length, 12)
  for (const name of ['Head', 'Back', 'Pocket']) assert.ok(start.includes(name + ' · Empty'))
  assert.match(start, /Feet · Street shoes/)
  assert.doesNotMatch(start, /data-mirror-cloth|data-shoes=|data-item=/)
  bag.takePack()
  bag.tryPair('rubber')
  s.helmet = 2
  const wearing = view()
  assert.match(wearing, /Head · Helmet/)
  assert.match(wearing, /Back · Backpack/)
  assert.match(wearing, /Feet · Rubber boots/)
  assert.match(wearing, /data-shoes="rubber" aria-pressed="true"/)
  assert.match(wearing, /data-shoes="street" aria-pressed="false"/)
  assert.doesNotMatch(wearing, /data-shoes="felt"|data-shoes="studs"/)
  s.swimming = true
  assert.equal(view().match(/data-shoes="\w+" aria-pressed="\w+" disabled/g).length, 2)
})

test('the kerchief can be unfolded from the pocket and urgent treatment stays outside closed slots', () => {
  const { aid, view } = visit({ kerchief: { met: true, tea: true, mark: true } })
  aid.impact(12, 'stone')
  const rendered = view()
  assert.match(rendered, /data-wear="pocket"[\s\S]*data-mirror-cloth/)
  assert.equal(rendered.match(/data-bandage/g).length, 1)
  assert.ok(rendered.lastIndexOf('</details>') < rendered.indexOf('data-bandage'))
  toggleLanguage()
  assert.match(view(), /Карман · Платок/)
  assert.match(view(), /Перевязать порез/)
})
