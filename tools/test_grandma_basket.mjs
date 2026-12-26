import assert from 'node:assert/strict'
import test from 'node:test'
import { nearbyThing } from '../src/fireworks.js'
import { furniture } from '../src/flatPlan.js'
import { food } from '../src/foodPlan.js'
import { flatAt } from '../src/fortPlan.js'
import { leaveRussula } from '../src/grandmaBasket.js'
import { grandmaStops } from '../src/grandmaPaths.js'
import { pocket } from '../src/pocket.js'
import { sizeOf } from '../src/solid.js'
import { places, spot, tableTop, teapotAt } from '../src/teaPlan.js'
import { tossPlay } from '../src/toss.js'
import { walkParty } from '../src/walkParty.js'

test('one russula sits on the table clear of the tea set, ready to pick up and cook', () => {
  const bag = pocket(() => {}, () => null, null)
  const s = { ...grandmaStops.table, mode: 'walk', jump: 0 }
  const player = { surface: () => s.y }
  const toss = tossPlay({ s, player, bag })
  const friends = walkParty({ onPickup: toss.collect })
  assert.equal(leaveRussula(friends), true)
  assert.equal(leaveRussula(friends), false)
  assert.equal(friends.drops.size, 1)
  const id = nearbyThing(friends.drops, s, player)
  const item = friends.drops.get(id)
  assert.equal(item.k, 'syroezhka')
  assert.equal(item.r, 1)
  assert.equal(item.time, 0)
  assert.equal(food(item.k).way, 'cook')
  assert.ok(Math.abs(item.y - s.y - tableTop) < .001)
  const { x, d } = flatAt(item.x, item.z), [left, far, right, near] = furniture.table
  const { u, v } = sizeOf(item.k)
  assert.ok(Math.min(x - left, right - x, d - far, near - d) > Math.hypot(u, v))
  for (const [a, b] of [...places, teapotAt, [2.38, -4.595]]) assert.ok(Math.hypot(a - x, b - d) > .15)
  assert.ok(!toss.refuses(item))
  friends.pickUp(id)
  assert.equal(bag.portions(item.k), 1)
  assert.equal(friends.drops.size, 0)
  assert.equal(leaveRussula(friends), true)
})

test('respect other belongings on the cloth and leave the floor below alone', () => {
  const friends = walkParty({})
  const book = { ...spot([2.46, -4.35], tableTop), k: 'tetrad', r: 1, s: 0 }
  assert.ok(friends.toss(book))
  assert.equal(leaveRussula(friends), false)
  assert.equal(friends.drops.size, 1)
  friends.clear(1)
  assert.ok(friends.toss({ ...book, y: book.y - tableTop }))
  assert.equal(leaveRussula(friends), true)
  assert.equal(friends.drops.size, 2)
})

test('guests and full worlds skip the drop without removing any items', () => {
  const friends = walkParty({})
  assert.equal(leaveRussula({ drops: friends.drops, schedulesBlasts: false, toss: friends.toss }), false)
  for (let s = 0; s < 400; s++) assert.ok(friends.toss({ ...spot([2, -4]), k: 'berries', s }))
  assert.equal(leaveRussula(friends), false)
  assert.ok([...friends.drops.values()].every(item => item.k === 'berries'))
})
