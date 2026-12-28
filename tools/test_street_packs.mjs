import assert from 'node:assert/strict'
import test from 'node:test'
import { food } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { foragePlay, foragePosition } from '../src/forage.js'
import { play } from '../src/gameMode.js'
import { emptyBottles } from '../src/glassPlan.js'
import { lyingPack, scrap } from '../src/litterModel.js'
import { litter } from '../src/litterPlan.js'
import { bottleSpots, emptySpots, partField, partSpots } from '../src/partField.js'
import { cleanupBonus, cleanupGoal, pocket, recyclingRate, slotOf, stampPrice } from '../src/pocket.js'
import { streetPack } from '../src/streetPacks.js'
import { kitchenCarton } from '../src/teaPlan.js'
import { eyeHeight } from '../src/walk.js'
import { readTown } from './townData.mjs'

const data = readTown()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(seed = {}) {
  let row = JSON.stringify(seed), blocked = false
  const store = { getItem: () => row, setItem(_, data) {
    if (blocked) throw Error('Storage unavailable')
    row = data
  } }
  return { load: () => pocket(undefined, () => store, null), block: value => { blocked = value } }
}

function walk(bag, fits = () => true) {
  const s = { mode: 'walk', season: 1, watch: { day: 1 }, bob: 0, x: 1206.05, z: 85.8, jump: 0 }
  const player = { surface: () => 0 }
  const basket = foodPlay({ s, player, bag, fits }).stow
  const spots = emptySpots(data)
  const more = partField(() => 0, () => 0, [...partSpots(), ...spots])
  const wild = foragePlay({ s, player, plants: [], more, basket, swept: bag.swept })
  function face(p) {
    const target = foragePosition(p)
    const x = s.x - target.x, z = s.z - target.z
    s.yaw = Math.atan2(x, z)
    s.pitch = Math.atan2(eyeHeight(s) - target.y, Math.hypot(x, z))
  }
  return { s, spots, wild, face }
}

test('the same tins, cartons, wrappers and glass already lying in town get one pickup each', () => {
  const pieces = litter(data).filter(p => ['can', 'carton', 'wrapper', 'bottle'].includes(p.kind))
  const spots = emptySpots(data)
  assert.equal(spots.length, pieces.length)
  assert.equal(new Set(spots.map(p => p.packKey)).size, spots.length)
  assert.ok(spots.length > 60 && spots.length <= 256)
  for (const [i, p] of pieces.entries()) {
    const q = spots[i], id = streetPack(p.kind, p.shade)
    assert.deepEqual([q.x, q.z, q.yaw, q.food], [p.x, p.z, p.turn, id])
    assert.equal(food(id).kind, p.kind === 'can' ? 'tin' : p.kind)
    assert.equal(slotOf(id), 'rests')
    assert.equal(food(id).portions, 1)
    if (p.kind === 'bottle') {
      assert.ok(emptyBottles.includes(id))
      assert.equal(lyingPack(id), undefined)
      continue
    }
    const shape = lyingPack(id), old = scrap(p.kind, p.shade)
    shape.computeBoundingBox()
    const { min, max } = shape.boundingBox
    assert.ok(min.y > -.005 && max.y >= .02 && max.y < .08)
    assert.ok(max.x - min.x < .18 && max.z - min.z < .10)
    assert.deepEqual(shape.attributes.color.array.slice(0, 3), old.attributes.color.array.slice(0, 3))
  }
  for (const p of litter(data)) if (!pieces.includes(p)) assert.equal(streetPack(p.kind, p.shade), undefined)
  play('explore')
  assert.deepEqual(emptySpots(data), bottleSpots(data))
  for (const p of pieces) assert.equal(!!streetPack(p.kind, p.shade), p.kind === 'bottle')
  assert.ok(emptySpots(data).every(p => !p.packKey))
})

test('the walk from the front door to the television covers a stamp without finding any money', () => {
  const { load } = visit({ issued: true, neural: true }), bag = load()
  const { s, wild, spots, face } = walk(bag)
  const near = spots.filter(p => Math.hypot(p.x - 1190, p.z - 114) < 32)
  assert.ok(near.length > cleanupGoal)
  for (const p of near.slice(0, cleanupGoal)) {
    if (p.x < 1200) Object.assign(s, { x: 1186.62, z: 111.7 })
    face(p)
    assert.equal(wild.target(), p, p.food)
    assert.equal(wild.pick(), p.food)
    assert.equal(wild.taken(p), 1)
  }
  assert.equal(bag.roubles, 0)
  assert.equal(bag.recycleEmpties(), cleanupGoal * recyclingRate + cleanupBonus)
  assert.equal(bag.roubles, stampPrice + 25)
  assert.equal(bag.recycleEmpties(), 0)
  assert.deepEqual(bag.rests(), [])
  const later = load(), again = walk(later)
  for (const p of near.slice(0, cleanupGoal)) assert.equal(again.wild.taken(p), 1)
  later.nextDay()
  const morning = load()
  assert.equal(morning.earningsBonus, cleanupBonus)
  assert.deepEqual(morning.earnings.map(row => row.id).sort(), near.slice(0, cleanupGoal).map(p => p.food).sort())
  assert.equal(morning.earnings.reduce((sum, row) => sum + row.amount, 0), cleanupGoal * recyclingRate)
  assert.equal(morning.roubles, stampPrice + 25)
  assert.ok(near.every(p => !morning.swept(p.packKey)))
})

test('each walker gets a turn even before signing up, and neither reloads nor changing season duplicate it', () => {
  const { load } = visit(), bag = load(), other = visit().load()
  const { wild, spots } = walk(bag), p = spots[0]
  assert.equal(wild.pick(p), p.food)
  assert.equal(bag.recycleEmpties(), 0)
  assert.equal(bag.roubles, 0)
  assert.equal(bag.portions(p.food), 1)
  assert.equal(bag.takeEmpty(p.food, p.packKey), false)
  wild.regrow()
  assert.equal(wild.pick(p), undefined)
  const fresh = walk(load())
  assert.equal(fresh.wild.taken(fresh.spots[0]), 1)
  assert.equal(walk(other).wild.pick(p), p.food)
  bag.nextDay()
  assert.equal(bag.portions(p.food), 0)
  assert.equal(wild.pick(p), p.food)
  assert.ok(other.swept(p.packKey))
})

test('a full slot or failed write leaves the original on the ground and nothing in a pocket', () => {
  const { load, block } = visit({ swept: [null, 'bad', 6, {}, '1,1'] }), bag = load()
  assert.deepEqual(bag.state().swept, ['1,1'])
  let fits = false
  const { wild, spots } = walk(bag, () => fits)
  const p = spots[0]
  assert.equal(wild.pick(p), 'full')
  assert.equal(wild.taken(p), 0)
  fits = true
  block(true)
  assert.equal(wild.pick(p), 'full')
  assert.equal(wild.taken(p), 0)
  assert.equal(bag.portions(p.food), 0)
  block(false)
  assert.ok(!bag.takeEmpty('buratino', p.packKey))
  assert.ok(!bag.takeEmpty('rest-no', p.packKey))
  assert.ok(!bag.takeEmpty(p.food, 'bad'))
  assert.equal(wild.pick(p), p.food)
  assert.equal(load().portions(p.food), 1)
})

test('the kitchen empty shares the daily collection rules and cannot set an address', () => {
  const { food: id, packKey: key } = kitchenCarton
  const { load, block } = visit(), bag = load()
  const take = (fits = () => true) => foodPlay({ s: {}, bag, fits }).stow(id, key)
  assert.equal(take(() => false), false)
  assert.equal(bag.takeEmpty('rest-alenka', key), false)
  block(true)
  assert.equal(take(), false)
  assert.ok(!bag.swept(key) && !bag.portions(id))
  block(false)
  assert.ok(take())
  assert.equal(take(), false)
  const back = load()
  assert.ok(back.swept(key))
  assert.equal(back.portions(id), 1)
  assert.equal(back.recycleEmpties(), 0)
  assert.ok(!back.claimStage && !back.roubles)
  assert.ok(back.eatFood(id))
  assert.ok(!load().takeEmpty(id, key))
  back.nextDay()
  assert.ok(load().takeEmpty(id, key))
  const active = visit({ issued: true, neural: true }).load()
  assert.ok(active.takeEmpty(id, key))
  assert.equal(active.recycleEmpties(), recyclingRate)
  active.nextDay()
  assert.equal(active.earnings[0].id, id)
  assert.equal(active.earnings[0].amount, recyclingRate)
  play('explore')
  assert.ok(!visit().load().takeEmpty(id, key))
})
