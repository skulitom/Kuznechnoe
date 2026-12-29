import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { foodCount, single } from '../src/foodPlan.js'
import { foldRoom } from '../src/foldRoomPlan.js'
import { readDoor, readDoors, sharedDoors } from '../src/sharedDoors.js'
import { hookId, wireId } from '../src/strandTools.js'
import { strandPlay, strandShots, traceStrand } from '../src/strandPlay.js'
import { strandSites } from '../src/strandSites.js'
import { oldNorth, openGround } from '../src/outskirts.js'
import { dressPosition, passOn, position, readPosition } from '../src/walkParty.js'
import { tossPlay } from '../src/toss.js'
import { eyeHeight, walker } from '../src/walk.js'
import { sampler } from '../src/paving.js'
import { gradePowerHouse } from '../src/powerHousePlan.js'
import { readHeights, readTown } from './townData.mjs'

const raw = readHeights(), town = readTown()
gradePowerHouse(raw)
const ground = sampler(raw)
const site = act => strandSites.find(p => p.act === act)
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
function visit(x = 438, z = -99, pockets) {
  const s = { mode: 'walk', season: 1, x, z, yaw: 0, pitch: 0, jump: 0, crouch: 0, immersion: 0, bob: 0, fling: Infinity, foodLeft: 1 }
  const player = walker(town, s, true, ground)
  const eye = () => player.surface(s.x, s.z) + eyeHeight(s)
  const friends = () => ({ moved() {}, others: [] })
  const game = strandPlay({ s, player, eye, friends, sound() {}, reduced: false, ...pockets })
  function aim(at, id) {
    s.food = id
    s.yaw = Math.atan2(s.x - at.x, s.z - at.z)
    s.pitch = Math.atan2(eye() - at.y, Math.hypot(s.x - at.x, s.z - at.z))
  }
  function wait(n) {
    for (let i = 0; i < n; i++) {
      game.step(.04)
      player.step(.04, 0, 0, false)
    }
  }
  game.step(0)
  return { s, player, aim, wait, ...game }
}

test('the interaction borrows the right pocket tool through impact and retraction, then restores the hand', () => {
  const draws = [], returns = []
  let previous
  const { s, player, aim, fire, target, toolFor, wait, clear } = visit(418, -97, {
    canBorrow: id => id === hookId || id === wireId,
    borrow(id) {
      previous = s.food
      s.food = id
      draws.push(id)
      return true
    },
    release(id) {
      assert.equal(s.cast, null)
      clear()
      returns.push(id)
      s.food = previous
    },
  })
  for (const [at, id, held] of [[strandSites[1], wireId, null], [site('latch'), hookId, 'alenka']]) {
    aim(at, held)
    assert.equal(target(), at)
    assert.equal(toolFor(at), id)
    assert.equal(s.food, held)
    assert.equal(fire(), false, 'a free shot never draws a tool')
    assert.ok(fire(at))
    assert.equal(fire(at), false)
    assert.equal(s.food, id)
    wait(2)
    assert.ok(s.cast && s.cast[3] < 1)
    assert.equal(readPosition(passOn(JSON.stringify(position(s, player)))).food, id)
    wait(45)
    assert.equal(s.food, held)
  }
  assert.ok(s.foldOpen)
  assert.deepEqual(draws, [wireId, hookId])
  assert.deepEqual(returns, draws)
})

test('opening the map retracts the borrowed hook and shows friends the original item', () => {
  const { s, player, aim, fire, step } = visit(418, -97, {
    canBorrow: id => id === hookId,
    borrow: id => { s.food = id; return true },
    release: () => { s.food = 'alenka' },
  })
  const at = site('latch')
  aim(at, 'alenka')
  assert.ok(fire(at))
  const last = position(s, player)
  assert.ok(last.cast)
  s.mode = 'map'
  step(.04)
  assert.equal(s.cast, null)
  const friend = readPosition(passOn(JSON.stringify(dressPosition(last, s))))
  assert.equal(friend.cast, undefined)
  assert.equal(friend.food, 'alenka')
})

test('a stale pocket prompt cannot draw a missing tool, aim through a wall, or fire a miss', () => {
  const at = site('wire')
  let owned = true, draws = 0
  const { s, aim, target, fire, player } = visit(438, -99, {
    canBorrow: id => owned && id === wireId,
    borrow() { draws++; return false },
  })
  aim(at)
  assert.equal(target(), at)
  owned = false
  assert.equal(fire(at), false)
  owned = true
  s.yaw += Math.PI
  assert.equal(fire(at), false)
  aim(at)
  const blocked = player.snowBlocked
  player.snowBlocked = () => true
  assert.equal(fire(at), false)
  player.snowBlocked = blocked
  assert.equal(draws, 0)
  assert.equal(fire(at), false, 'the hand can still refuse the draw')
  assert.equal(draws, 1)
  assert.ok(!s.cast && !s.strandPower)
  play('explore')
  assert.equal(target(), undefined)
  assert.equal(fire(at), false)
  assert.equal(draws, 1)
})

test('an explicit selection cancels a pocket shot, and a selected hook still fires normally', () => {
  const { s, aim, fire, target, wait } = visit(438, -99, {
    canBorrow: id => id === wireId,
    borrow(id) { s.food = id; return true },
    release() { assert.fail('the player already switched tools') },
  })
  aim(site('wire'), hookId)
  assert.equal(target(), site('wire'))
  assert.ok(fire())
  assert.equal(s.food, hookId)
  wait(60)
  assert.ok(!s.strandPower)
  assert.ok(fire(site('wire')))
  assert.equal(s.food, wireId)
  s.food = 'alenka'
  wait(30)
  assert.equal(s.food, 'alenka')
  assert.ok(!s.cast && !s.strandPower)
})

test('the two tools work in either order, only on impact, and the line retracts', () => {
  for (const first of ['wire', 'latch']) {
    const facts = []
    const { s, aim, fire, target, wait } = visit(418, -97, { learned: id => facts.push(id) })
    for (const act of [first, first === 'wire' ? 'latch' : 'wire']) {
      const at = act === 'wire' ? strandSites[1] : site(act)
      aim(at, act === 'wire' ? wireId : hookId)
      assert.equal(target(), at)
      assert.ok(fire(at))
      assert.equal(fire(at), false)
      wait(2)
      assert.ok(s.cast[3] > 0 && s.cast[3] < 1)
      assert.equal(s.foldOpen, false)
      wait(45)
      assert.equal(s.cast, null)
      assert.ok(act === 'wire' ? s.strandPower : s.strandLatch)
      assert.deepEqual(facts.splice(0), [act === 'wire' ? 'wire' : 'hook-latch'])
    }
    assert.equal(s.foldSlide, 1)
    assert.ok(s.foldOpen)
  }
})

test('a raised ring reels the walker over the deck, steering releases and power loss drops them', () => {
  const facts = []
  const { s, player, fire, aim, wait, target } = visit(438, -99, { learned: id => facts.push(id) })
  aim(site('anchor'), hookId)
  assert.equal(target(), undefined)
  aim(site('wire'), wireId)
  assert.ok(fire(site('wire')))
  wait(30)
  assert.ok(s.strandPower)
  aim(site('anchor'), hookId)
  assert.ok(fire(site('anchor')))
  wait(22)
  assert.deepEqual(facts, ['wire', 'hook'])
  assert.ok(player.reeling && s.x < 438 && s.x > 423 && s.jump > 0)
  player.step(.05, 1, 0, false)
  assert.ok(!player.reeling)
  wait(45)
  aim(site('anchor'), hookId)
  assert.ok(fire(site('anchor')))
  wait(72)
  assert.ok(!player.reeling)
  assert.equal(player.surface(s.x, s.z), foldRoom.balcony)
  s.strandWire = false
  wait(32)
  assert.equal(player.surface(s.x, s.z), foldRoom.y)
  assert.equal(s.jump, 0)
})

test('walking toward a ring while firing still carries the walker up', () => {
  const { s, player, aim, fire, step } = visit()
  s.strandWire = true
  step(.01)
  aim(site('anchor'), hookId)
  assert.ok(fire(site('anchor')))
  let tookHold = false
  for (let i = 0; i < 100; i++) {
    step(.02)
    player.step(.02, 0, -1, false)
    if (tookHold && !player.reeling) break
    if (player.reeling) tookHold = true
  }
  assert.ok(tookHold)
  assert.equal(player.surface(s.x, s.z), foldRoom.balcony)
  assert.ok(Math.hypot(s.x - 423, s.z + 98.6) < .01)
})

test('both hand switches work independently, the high catch cannot be taken from below', () => {
  const host = visit(410, -99, { canBorrow: () => true, borrow() { assert.fail('hand action') } })
  const guest = visit(444, -99)
  const left = sharedDoors(host.s), right = sharedDoors(guest.s)
  const start = left.row()
  host.aim(site('a'))
  guest.aim(site('b'))
  assert.ok(host.fire(site('a')) && guest.fire(site('b')))
  assert.ok(!host.s.strandPower && !guest.s.strandPower)
  const moves = [left.changes(), right.changes()]
  right.turn(...moves[0][0])
  left.turn(...moves[1][0])
  host.wait(3)
  guest.wait(3)
  assert.ok(host.s.strandPower && guest.s.strandPower)
  assert.equal(left.row(), right.row())
  const s = host.s
  Object.assign(s, { x: 422, z: -93.1 })
  host.aim(site('latch'))
  assert.equal(host.target(), undefined)
  host.player.standOnRoof(foldRoom.balcony)
  host.aim(site('latch'))
  assert.equal(host.toolFor(host.target()), undefined)
  assert.ok(host.fire(site('latch')))
  assert.ok(s.foldOpen)
  const saved = left.row()
  assert.ok(right.match(readDoors(saved), true))
  guest.wait(28)
  assert.equal(guest.s.foldSlide, 1)
  right.match(start, true)
  guest.wait(28)
  assert.equal(guest.s.foldSlide, 0)
})

test('wrong tool, walls, looking away and changing hands do not operate a switch', () => {
  const { s, aim, fire, target, wait, player } = visit()
  aim(site('wire'), hookId)
  assert.equal(target(), undefined)
  aim(site('wire'), wireId)
  s.yaw += Math.PI
  assert.equal(fire(site('wire')), false)
  s.yaw -= Math.PI
  assert.ok(fire())
  s.food = null
  wait(20)
  assert.ok(!s.strandPower)
  player.snowBlocked = () => true
  aim(site('wire'), wireId)
  assert.equal(target(), undefined)
  play('explore')
  assert.equal(fire(), false)
})

test('the first edge follows the lane and stops before an obstacle, for either tool', () => {
  const start = { x: 0, y: 21, z: oldNorth + 2 }
  const result = traceStrand(start, { ...start, z: oldNorth - 12 }, () => false)
  assert.ok(result.edge && openGround(result.to.x, result.to.z))
  assert.ok(result.to.z >= oldNorth && result.to.z < oldNorth + .11)
  const lane = { x: -749, z: oldNorth + 1, y: 25 }
  assert.ok(!traceStrand(lane, { ...lane, z: oldNorth - 5 }, () => false).edge)
  assert.ok(traceStrand(start, { ...start, z: oldNorth - 12 }, (x, y, z) => z < oldNorth + .9).wall)
  for (const id of [hookId, wireId]) {
    const { s, fire, player, step } = visit(start.x, start.z)
    s.food = id
    player.snowBlocked = () => false
    assert.ok(fire())
    step(.45)
    const [shot] = strandShots(s, [], { y: 21 })
    assert.ok(shot.edge && shot.edgeProgress > 0)
    assert.equal(shot.progress, 1)
    step(1.6)
    assert.equal(s.cast, null)
    assert.ok(!s.strandPower && !s.strandLatch && !player.reeling)
  }
})

test('only a nearby, correctly formed cast can follow a pose through the host', () => {
  const { s, player, aim, fire, wait } = visit()
  aim(site('wire'), wireId)
  fire()
  wait(2)
  const p = position(s, player), text = JSON.stringify(p)
  assert.deepEqual(readPosition(passOn(text)).cast, p.cast)
  for (const cast of [[1, 2], [...p.cast, 9], [0, 0, 0, 1, -1], [437, 20, -99, 2, 0], [437, 20, -99, 1, null]])
    assert.equal(readPosition(JSON.stringify({ ...p, cast })).cast, undefined)
  play('explore')
  assert.equal(readPosition(text).cast, undefined)
})

test('old saves load with contacts off and Explore keeps the original row', () => {
  const full = sharedDoors({}).row(), last = full.length - 1
  assert.deepEqual(readDoor(last + ' 1'), [last, 1])
  assert.equal(readDoor(last + ' 2'), undefined)
  assert.equal(readDoors(full.slice(0, -1) + '2'), undefined)
  play('explore')
  const old = sharedDoors({}).row()
  assert.equal(readDoors(full), undefined)
  assert.equal(readDoor(last + ' 1'), undefined)
  play('tuesday')
  assert.equal(readDoors(old), full)
})

test('a device taken from a friend is remembered and takes no grocery space', () => {
  const saved = new Map(), store = { getItem: k => saved.get(k), setItem: (k, v) => saved.set(k, v) }
  const open = () => pocket(() => {}, () => store)
  const first = open(), toss = tossPlay({ s: {}, bag: first })
  for (const id of [wireId, hookId]) assert.equal(toss.refuses({ k: id }), 'unlinked')
  assert.ok(collectToken(first) && first.installChip())
  for (const id of [wireId, hookId]) {
    const bag = open()
    const receiving = tossPlay({ s: {}, bag }), gift = { k: id, r: 1, to: 1 }
    assert.ok(single(id))
    assert.ok(!receiving.refuses(gift))
    receiving.collect(gift)
    assert.equal(receiving.refuses(gift), 'hand')
    bag.buyFood(id)
    assert.equal(bag.portions(id), 1)
    assert.equal(foodCount(bag), 0)
    bag.eatFood(id)
    assert.ok(open().noted.devices.has(id))
  }
})
