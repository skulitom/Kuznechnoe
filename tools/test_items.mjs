import assert from 'node:assert/strict'
import { test } from 'node:test'
import { foodIds } from '../src/foodPlan.js'
import { carried, foodItem } from '../src/items.js'
import { canIds } from '../src/sprayPlan.js'
import { crackerIds } from '../src/crackerPlan.js'
import { findOrder } from '../src/foragePlan.js'
import { pocket } from '../src/pocket.js'

const bare = () => pocket(undefined, () => ({ getItem: () => null, setItem() {} }))
const ids = (s, bag) => carried(s, bag).map(i => i.id)

test('the bar lists only what you carry, in the order of the number keys', () => {
  const bag = bare(), s = { planted: [] }
  assert.deepEqual(ids(s, bag), ['lens'])
  bag.takeRockets(6)
  assert.deepEqual(ids(s, bag), ['lens', 'rockets'])
  bag.takeCrackers('owls', 4)
  assert.deepEqual(ids(s, bag), ['lens', 'rockets', 'owls'])
  assert.deepEqual(carried(s, bag).map(i => i.count), [null, 6, 4])
  bag.assignSlot('owls', '1')
  assert.deepEqual(ids(s, bag), ['owls', 'rockets', 'lens'])
})

const keys = (s, bag) => Object.fromEntries(carried(s, bag).map(i => [i.slot, i.key]))

test('a new thing takes the first free number and nothing else moves', () => {
  const bag = bare(), s = { planted: [] }
  bag.takeCrackers('owls', 4)
  assert.deepEqual(keys(s, bag), { lens: '1', owls: '2' })
  bag.takeRockets(1)
  assert.deepEqual(keys(s, bag), { lens: '1', owls: '2', rockets: '3' })
  s.hasSnowball = true
  assert.deepEqual(keys(s, bag), { lens: '1', owls: '2', rockets: '3', snowball: '4' })
  // The owls are gone. Their number waits for whatever comes next.
  for (let i = 0; i < 4; i++) bag.useCracker('owls')
  assert.deepEqual(keys(s, bag), { lens: '1', rockets: '3', snowball: '4' })
  bag.buyFood('alenka')
  assert.deepEqual(keys(s, bag), { lens: '1', finds: '2', rockets: '3', snowball: '4' })
  // More of the same stays put, and so does the number of a rocket standing in the snow.
  bag.takeRockets(5)
  s.berries = 3
  while (bag.useRocket()) s.planted = [{}]
  assert.deepEqual(keys(s, bag), { lens: '1', finds: '2', rockets: '3', snowball: '4' })
  // Everything at once still fits on the ten keys.
  bag.takeSparklers(1)
  for (const id of crackerIds) bag.takeCrackers(id, 1)
  for (const id of canIds) bag.cans.add(id)
  assert.equal(new Set(Object.values(keys(s, bag))).size, 10)
})

test('a number chosen by hand comes back with the thing while it is free', () => {
  const bag = bare(), s = { planted: [] }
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

test('each gathered kind is its own item under one number, and only one thing is in hand', () => {
  const bag = bare(), s = { planted: [], burs: 3, blueberries: 6, finds: 'burs' }
  const list = carried(s, bag)
  assert.deepEqual(list.map(i => [i.id, i.slot, i.key]), [['lens', 'lens', '1'], ['blueberries', 'finds', '2'], ['burs', 'finds', '2']])
  assert.deepEqual(list.filter(i => i.held).map(i => i.id), ['burs'])
})

test('shopping follows what was gathered, and an open pack says how much is left', () => {
  const bag = bare(), s = { planted: [], berries: 2, food: 'steklo' }
  for (const id of ['alenka', 'steklo', 'steklo', 'chips-crab']) bag.buyFood(id)
  bag.eatFood('steklo')
  const list = carried(s, bag).slice(1)
  assert.deepEqual(list.map(i => [i.id, i.slot, i.key, i.count, i.held]),
    [['berries', 'finds', '2', 2, false], ['alenka', 'finds', '2', null, false], ['steklo', 'finds', '2', 2, true], ['chips-crab', 'finds', '2', null, false]])
  assert.match(list[2].use, /3 .* 4/)
  assert.ok(!/\d/.test(list[1].use), 'nothing to say about a whole one')
  for (const id of foodIds) {
    const { shape, use, colour, name } = foodItem(id, bag)
    assert.ok(shape && use && colour && name, id)
  }
})

test('a burning last sparkler and planted rockets still show', () => {
  const bag = bare()
  assert.deepEqual(ids({ planted: [{}], sparkler: true, sparkTime: 9 }, bag), ['lens', 'rockets', 'sparklers'])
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
  for (const i of list) assert.ok(i.name && i.use && i.shape && /^[0-9]$/.test(i.key), i.id)
})
