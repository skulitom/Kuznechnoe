import assert from 'node:assert/strict'
import { test } from 'node:test'
import { carried } from '../src/items.js'
import { canIds } from '../src/sprayPlan.js'
import { crackerIds } from '../src/crackerPlan.js'
import { findOrder } from '../src/foragePlan.js'
import { pocket } from '../src/pocket.js'

const bare = () => pocket(undefined, () => ({ getItem: () => null, setItem() {} }))
const ids = (s, bag) => carried(s, bag).map(i => i.id)

test('the bar lists only what you carry, in the order of the number keys', () => {
  const bag = bare(), s = { planted: [] }
  assert.deepEqual(ids(s, bag), ['lens'])
  bag.takeCrackers('owls', 4)
  bag.takeRockets(6)
  assert.deepEqual(ids(s, bag), ['lens', 'rockets', 'owls'])
  assert.deepEqual(carried(s, bag).map(i => i.count), [null, 6, 4])
  bag.assignSlot('owls', '1')
  assert.deepEqual(ids(s, bag), ['owls', 'rockets', 'lens'])
})

test('each gathered kind is its own item under one number, and only one thing is in hand', () => {
  const bag = bare(), s = { planted: [], burs: 3, blueberries: 6, finds: 'burs' }
  const list = carried(s, bag)
  assert.deepEqual(list.map(i => [i.id, i.slot, i.key]), [['lens', 'lens', '1'], ['blueberries', 'finds', '0'], ['burs', 'finds', '0']])
  assert.deepEqual(list.filter(i => i.held).map(i => i.id), ['burs'])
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
