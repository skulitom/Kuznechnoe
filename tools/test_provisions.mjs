import assert from 'node:assert/strict'
import test from 'node:test'
import { firstAid } from '../src/firstAid.js'
import { foodPlay } from '../src/foodPlay.js'
import { swallow } from '../src/foodPlan.js'
import { berryBite, foragePlay } from '../src/forage.js'
import { play } from '../src/gameMode.js'
import { carried, foodItem } from '../src/items.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { pocketMirror } from '../src/pocketMirror.js'
import { foodRecovery } from '../src/provisions.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

function visit(care) {
  let saved = JSON.stringify({ care })
  function load() {
    const bag = pocket(() => {}, () => ({ getItem: () => saved, setItem: (_, value) => { saved = value } }), null)
    const s = { mode: 'walk', x: 0, z: 0, arms: 1 }
    const aid = firstAid({ s, bag, sound() {} })
    function walk(seconds) {
      s.x += 3 * seconds
      aid.step(seconds)
      return aid.status()
    }
    return { bag, aid, s, walk, load }
  }
  return load()
}

test('food and drink have two serving sizes and a toy, part or raw ingredient never feeds the walker', () => {
  for (const id of ['home-tea', 'flask-tea', 'thermos', 'home-mushrooms', 'fire-fish', 'fire-bread', 'travyanoy', 'uha'])
    assert.equal(foodRecovery(id), 60, id)
  for (const id of ['berries', 'blueberries', 'raspberries', 'lingonberries', 'alenka', 'buratino', 'mishka'])
    assert.equal(foodRecovery(id), 12, id)
  for (const id of ['whistle', 'tetrad', 'bely', 'muhomor', 'kondensator', 'kryuk', 'leaves', 'rest-alenka', 'unknown'])
    assert.equal(foodRecovery(id), 0, id)
})

test('only a swallowed portion counts, including a cup from a friend and wild berries', () => {
  const { s, bag, aid } = visit()
  const player = {}, tasted = aid.taste
  const meals = foodPlay({ s, player, bag, tasted })
  bag.buyFood('flask-tea')
  s.food = 'flask-tea'
  meals.held()
  assert.ok(meals.use())
  meals.step(swallow.drink - .1)
  assert.ok(!aid.status().foodRecovery)
  meals.step(.2)
  assert.equal(aid.status().foodRecovery, 60)
  aid.dawn()
  s.food = null
  const wild = foragePlay({ s, player, plants: [], tasted })
  s.berries = 2
  s.finds = 'berries'
  assert.ok(wild.use())
  wild.step(berryBite)
  assert.equal(s.berries, 1)
  assert.equal(aid.status().foodRecovery, 12)
})

test('a breakfast survives a long hike, reload and a later fall, with no stacking and no carryover at dawn', () => {
  const { aid, walk, load } = visit()
  aid.taste('home-tea')
  aid.taste('home-tea')
  aid.taste('berries')
  assert.equal(walk(1200).foodRecovery, 60)
  const next = load()
  next.aid.impact(15, 'concrete')
  const before = next.aid.status().health
  assert.equal(next.walk(5).health, before + 5)
  assert.equal(next.aid.status().foodRecovery, 55)
  const healed = next.walk(90)
  assert.equal(healed.health, 100)
  assert.equal(healed.foodRecovery, 60 - (100 - before))
  assert.deepEqual(load().aid.status(), healed)
  next.aid.dawn()
  assert.ok(!load().bag.care)
})

test('a snack waits for bleeding to stop and is only used for recovery on foot', () => {
  const { s, aid, walk, load } = visit()
  aid.impact(17, 'stone')
  aid.taste('alenka')
  const bleeding = walk(2)
  assert.ok(bleeding.bleeding)
  assert.equal(bleeding.foodRecovery, 12)
  assert.ok(aid.bandage())
  for (const field of ['climb', 'swimming', 'jump', 'ride', 'onShoulders']) {
    s[field] = true
    assert.equal(walk(2).health, bleeding.health)
    s[field] = false
  }
  s.seat = {}
  aid.step(1)
  s.seat = null
  assert.equal(aid.status().foodRecovery, 12)
  const rested = aid.status().health
  assert.equal(walk(30).health, rested + 12)
  assert.equal(walk(30).health, rested + 12)
  assert.ok(!load().aid.status().foodRecovery)
  assert.equal(load().aid.status().dressings, 1)
})

test('the mirror and edible items agree, and empty flasks and Explore have no benefit', () => {
  const { aid, bag, s } = visit()
  const mirror = () => pocketMirror({ s, aid, bag, icon: () => '', slot: 0, used: 1 })
  bag.buyFood('thermos', 1)
  assert.doesNotMatch(foodItem('thermos', bag).use, /ед\. здоровья/)
  s.berries = 3
  assert.match(carried(s, bag).find(i => i.id === 'berries').use, /12 ед\. здоровья/)
  aid.taste('berries')
  assert.match(mirror(), /Восстановление на ходу · 12 ед\. здоровья/)
  toggleLanguage()
  bag.buyFood('thermos', 6)
  assert.match(foodItem('thermos', bag).use, /60 HP while walking/)
  aid.taste('thermos')
  assert.match(mirror(), /Walking recovery · 60 HP/)
  for (const value of [99, -1, '60', true]) assert.ok(!visit({ foodRecovery: value }).aid.status().foodRecovery)
  play('explore')
  assert.doesNotMatch(foodItem('thermos', bag).use, /HP while walking/)
  const other = visit({ foodRecovery: 50 })
  other.aid.taste('berries')
  assert.ok(!other.aid.status().foodRecovery)
})
