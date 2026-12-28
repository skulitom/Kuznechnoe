import assert from 'node:assert/strict'
import { test } from 'node:test'
import { foodIds } from '../src/foodPlan.js'
import { carried, foodItem, quickItems, shared, verbOf } from '../src/items.js'
import { canIds } from '../src/sprayPlan.js'
import { crackerIds } from '../src/crackerPlan.js'
import { findOrder } from '../src/foragePlan.js'
import { pocket, slotKeys, slotOf } from '../src/pocket.js'

const bare = () => pocket(undefined, () => ({ getItem: () => null, setItem() {} }))
const ids = (s, bag) => quickItems(s, bag).map(i => i.id)

test('the bar lists loose items in the order of the number keys', () => {
  const bag = bare(), s = { planted: [] }
  assert.deepEqual(ids(s, bag), [])
  assert.deepEqual(carried(s, bag).map(i => [i.id, i.key]), [['lens', undefined]])
  bag.takeRockets(6)
  assert.deepEqual(ids(s, bag), ['rockets'])
  bag.takeCrackers('owls', 4)
  assert.deepEqual(ids(s, bag), ['rockets', 'owls'])
  assert.deepEqual(quickItems(s, bag).map(i => i.count), [6, 4])
  bag.assignSlot('owls', '1')
  assert.deepEqual(ids(s, bag), ['owls', 'rockets'])
})

const keys = (s, bag) => Object.fromEntries(quickItems(s, bag).map(i => [i.slot, i.key]))

test('a new thing takes the first free number and nothing else moves', () => {
  const bag = bare(), s = { planted: [] }
  bag.takeCrackers('owls', 4)
  assert.deepEqual(keys(s, bag), { owls: '1' })
  bag.takeRockets(1)
  assert.deepEqual(keys(s, bag), { owls: '1', rockets: '2' })
  s.hasSnowball = true
  assert.deepEqual(keys(s, bag), { owls: '1', rockets: '2', snowball: '3' })
  // The owls are gone. Their number waits for whatever comes next.
  for (let i = 0; i < 4; i++) bag.useCracker('owls')
  assert.deepEqual(keys(s, bag), { rockets: '2', snowball: '3' })
  bag.buyFood('alenka')
  assert.deepEqual(keys(s, bag), { alenka: '1', rockets: '2', snowball: '3' })
  // More of the same stays put, and so does the number of a rocket standing in the snow.
  bag.takeRockets(5)
  s.berries = 3
  while (bag.useRocket()) s.planted = [{}]
  assert.deepEqual(keys(s, bag), { alenka: '1', rockets: '2', snowball: '3', berries: '4' })
})

test('ten different things have ten numbers, and the next one waits until one is free', () => {
  const bag = bare(), s = { planted: [], berries: 2, burs: 1 }
  bag.takeRockets(1)
  bag.takeSparklers(1)
  for (const id of ['alenka', 'buratino', 'steklo', 'chips-crab', 'udochka', 'tetrad']) bag.buyFood(id)
  const all = keys(s, bag)
  assert.deepEqual(Object.values(all).sort(), [...slotKeys].sort(), 'one each')
  bag.buyFood('magnitofon')
  assert.equal(keys(s, bag).magnitofon, undefined)
  assert.equal(carried(s, bag).at(-1).id, 'magnitofon', 'it comes last')
  for (const [slot, key] of Object.entries(all)) assert.equal(keys(s, bag)[slot], key, slot)
  bag.eatFood('udochka')
  assert.equal(keys(s, bag).magnitofon, all.udochka)
  // By hand it can have any number. What was there goes without, or takes the old one.
  bag.buyFood('udochka')
  keys(s, bag)
  bag.assignSlot('udochka', '1')
  assert.deepEqual([keys(s, bag).udochka, keys(s, bag).rockets], ['1', undefined])
  bag.assignSlot('udochka', all.berries)
  assert.deepEqual([keys(s, bag).udochka, keys(s, bag).berries], [all.berries, '1'])
})

test('a bag from before, where everything gathered had one number, is sorted out by itself', () => {
  const old = { slots: { lens: '1', rockets: '2', sparklers: '3', finds: '4' }, rockets: 6, sparklers: 6, food: { alenka: 4, udochka: 1, 'tape-moon': 1, 'tape-rain': 1, bely: 1, lisichka: 3 } }
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(old), setItem() {} })), s = { planted: [], berries: 5 }
  const now = keys(s, bag)
  assert.deepEqual([now.lens, now.rockets, now.sparklers], [undefined, '2', '3'])
  assert.deepEqual(['berries', 'alenka', 'udochka', 'tapes', 'mushrooms'].map(slot => now[slot]).sort(), ['1', '4', '5', '6', '7'])
})

test('kinds that share a number are one place in the bar', () => {
  const bag = bare(), s = { planted: [], food: 'lisichka' }
  for (const id of ['bely', 'lisichka', 'lisichka', 'tape-moon', 'tape-rain', 'buratino']) bag.buyFood(id)
  const list = quickItems(s, bag), at = slot => list.find(i => i.slot === slot)
  assert.deepEqual(list.map(i => i.slot).sort(), ['buratino', 'mushrooms', 'tapes'])
  assert.ok(shared('mushrooms') && !shared('buratino'))
  assert.deepEqual([at('mushrooms').id, at('mushrooms').held, at('mushrooms').count, at('mushrooms').items.length], ['lisichka', true, 3, 2])
  assert.deepEqual([at('tapes').held, at('tapes').count, at('tapes').name], [false, 2, 'Кассеты'])
  assert.deepEqual([at('buratino').count, at('buratino').items.length], [null, 1])
  assert.equal(new Set(list.map(i => i.key)).size, 3)
})

test('food says what a button would do with it, and nothing else pretends to be food', () => {
  const bag = bare()
  for (const id of ['alenka', 'buratino', 'whistle', 'udochka', 'magnitofon', 'tape-moon', 'bely']) bag.buyFood(id)
  assert.deepEqual(['alenka', 'buratino', 'whistle', 'berries'].map(id => verbOf(id, bag)), ['Съесть', 'Выпить', 'Свистнуть', 'Съесть'])
  for (const id of ['udochka', 'magnitofon', 'tape-moon', 'bely', 'lens', 'rockets', 'burs', 'sticks']) assert.equal(verbOf(id, bag), null, id)
})

test('a number chosen by hand comes back with the thing while it is free', () => {
  const bag = bare(), s = { planted: [] }
  assert.ok(bag.clip('neck', null))
  bag.takeRockets(1)
  keys(s, bag)
  bag.assignSlot('rockets', '7')
  bag.useRocket()
  assert.deepEqual(keys(s, bag), { lens: '1' })
  bag.takeRockets(1)
  assert.deepEqual(keys(s, bag), { lens: '1', rockets: '7' })
  bag.useRocket()
  keys(s, bag)
  bag.assignSlot('lens', '7')
  bag.takeRockets(1)
  assert.deepEqual(keys(s, bag), { rockets: '1', lens: '7' })
})

test('each gathered kind has its own number, and only one thing is in hand', () => {
  const bag = bare(), s = { planted: [], burs: 3, blueberries: 6, finds: 'burs' }
  const list = carried(s, bag)
  assert.deepEqual(list.map(i => [i.id, i.slot, i.key]), [['blueberries', 'blueberries', '1'], ['burs', 'burs', '2'], ['lens', 'lens', undefined]])
  assert.deepEqual(list.filter(i => i.held).map(i => i.id), ['burs'])
})

test('shopping follows what was gathered, and an open pack says how much is left', () => {
  const bag = bare(), s = { planted: [], berries: 2, food: 'steklo' }
  for (const id of ['alenka', 'steklo', 'steklo', 'chips-crab']) bag.buyFood(id)
  bag.eatFood('steklo')
  const list = quickItems(s, bag)
  assert.deepEqual(list.map(i => [i.id, i.slot, i.key, i.count, i.held]),
    [['berries', 'berries', '1', 2, false], ['alenka', 'alenka', '2', null, false], ['steklo', 'steklo', '3', 2, true], ['chips-crab', 'chips-crab', '4', null, false]])
  assert.match(list[2].use, /3 .* 4/)
  assert.ok(!/\d/.test(list[1].use), 'nothing to say about a whole one')
  for (const id of foodIds) {
    const { shape, use, colour, name } = foodItem(id, bag)
    assert.ok(shape && use && colour && name, id)
  }
})

test('a burning last sparkler and planted rockets still show', () => {
  const bag = bare()
  assert.deepEqual(ids({ planted: [{}], sparkler: true, sparkTime: 9 }, bag), ['rockets', 'sparklers'])
})

test('everything that can be carried has a name, a picture and a use', () => {
  const bag = bare(), s = { planted: [], hasSnowball: true }
  for (const id of canIds) bag.cans.add(id)
  for (const id of crackerIds) bag.takeCrackers(id, 1)
  for (const id of findOrder) s[id] = 1
  bag.takeRockets(1)
  bag.takeSparklers(1)
  const list = carried(s, bag)
  assert.equal(list.length, 4 + canIds.length + crackerIds.length + findOrder.length)
  for (const i of list) assert.ok(i.name && i.use && i.shape && i.slot === slotOf(i.id), i.id)
  assert.deepEqual(list.map(i => i.key), [...slotKeys, ...Array(list.length - 10).fill(undefined)])
})
