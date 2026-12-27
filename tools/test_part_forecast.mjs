import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Scene } from 'three'
import { dialId, sockets } from '../src/dialPlan.js'
import { foragePlay } from '../src/forage.js'
import { play } from '../src/gameMode.js'
import { localCloud } from '../src/localCloud.js'
import { firstMorning, threadParts } from '../src/partDays.js'
import { partField, partSpots } from '../src/partField.js'
import { partForecast, radius } from '../src/partForecast.js'
import { partIds } from '../src/partPlan.js'
import { sampler } from '../src/paving.js'
import { stash } from '../src/pickerPlan.js'
import { pocket } from '../src/pocket.js'
import { desk, height, level, powerHouse } from '../src/powerHousePlan.js'
import { driveGate } from '../src/substationPlan.js'
import { readHeights } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const ground = sampler(readHeights())
const marker = ({ food, x, y, z }) => ({ id: food, x, y, z })
function walk(grade = 0) {
  const bag = pocket(undefined, () => ({ getItem: () => '{"neural":true}', setItem() {} }), null)
  if (grade >= 0) assert.ok(bag.takeDial(grade))
  const spots = partSpots(), nearby = partField(ground, undefined, spots)
  const [x, z] = powerHouse.point(2.18, 2.3)
  const s = { mode: 'walk', neural: bag.neural, watch: { day: 1 }, season: 1, x, z, jump: 0, crouch: 0, bob: 0, immersion: 0 }
  const wild = foragePlay({ s, player: { surface: () => level }, plants: [], more: nearby,
    basket: id => (bag.buyFood(id), true) })
  const options = { s, bag, nearby, taken: wild.taken }
  return { s, bag, spots, options, wild, ...partForecast(options) }
}

test('each unfinished socket points only to its own component from the duty room', () => {
  const { s, bag, spots, wild, read, step } = walk()
  const sources = [powerHouse.point(desk.x - .86, desk.d + .19), [driveGate.x + 1.2, driveGate.z - 2.45], stash]
  for (const [i, id] of sockets.entries()) {
    const [x, z] = sources[i], p = spots.find(p => p.x === x && p.z === z)
    assert.equal(p.food, id)
    assert.equal(read(sockets[(i + 1) % sockets.length]), undefined)
    assert.equal(read(id), 'rain')
    assert.deepEqual(s.partForecast, marker(p))
    assert.ok(bag.knows('updraft'))
    if (!i) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      s.pitch = .64
      assert.equal(wild.target(), p)
      assert.equal(wild.pick(), id)
    } else bag.buyFood(id) // A different find or a gift also fills the socket.
    step()
    assert.equal(s.partForecast, undefined)
    assert.equal(read(id), 'carried')
    assert.ok(bag.fitDial(id))
  }
})

test('a shared dial setting never grants a personal forecast, and blocked reads are silent', () => {
  const { s, bag, options } = walk(-1)
  let blocked = false, sounds = 0
  const { read, step } = partForecast({ ...options, blocked: () => blocked, sound: () => sounds++ })
  const check = () => assert.equal(read(sockets[0]), undefined)
  s.dial = 3
  check()
  assert.ok(bag.takeDial())
  blocked = true
  check()
  blocked = false
  s.mode = 'map'
  check()
  s.mode = 'walk'
  s.watch = null
  check()
  s.watch = { day: 2 }
  play('explore')
  check()
  play('tuesday')
  assert.ok(bag.clip('ear', null))
  check()
  assert.ok(bag.installChip())
  assert.equal(sounds, 0)
  assert.ok(!bag.knows('updraft'))
  assert.equal(read(sockets[0]), 'rain')
  assert.equal(sounds, 1)
  assert.ok(bag.clip('ear', null))
  step()
  assert.equal(s.partForecast, undefined)
  assert.ok(bag.installChip())
  assert.equal(read(sockets[0]), 'rain')
  assert.ok(bag.eatFood(dialId))
  step()
  assert.equal(s.partForecast, undefined)
  check()
})

test('the finished dial respects each first morning even before the pickup mask refreshes', () => {
  const { s, bag, options } = walk(sockets.length)
  const { read, step } = partForecast({ ...options, taken: () => 0 })
  s.x = 1188
  s.z = 114
  assert.ok(bag.clip('watch', dialId))
  for (const id of threadParts) {
    assert.equal(s.watch.day, firstMorning(id) - 1)
    assert.equal(read(id), 'dry')
    assert.equal(s.partForecast, undefined)
    if (s.watch.day === 1) assert.ok(!bag.knows('updraft'))
    s.watch.day++
    assert.equal(read(id), 'rain')
    assert.equal(s.partForecast.id, id)
  }
  bag.nextDay()
  s.watch.day++
  step()
  assert.equal(s.partForecast, undefined)
  assert.equal(bag.dial, sockets.length)
  assert.ok(bag.knows('updraft'))
  for (const id of partIds) {
    assert.equal(read(id), 'rain')
    assert.equal(s.partForecast.id, id)
  }
  assert.ok(bag.fitDial())
  step()
  assert.equal(s.partForecast, undefined)
})

test('the finished instrument follows one actual spare, even when carrying another of its kind', () => {
  const { s, bag, spots, wild, read, step, stop } = walk(sockets.length)
  const duplicates = spots.filter(p => p.food === 'lampa' && Math.hypot(p.x - 1188, p.z - 114) < 5)
  assert.equal(duplicates.length, 2)
  const [other, near] = duplicates
  s.x = near.x
  s.z = near.z
  s.season = 3
  for (const bad of [undefined, 'constructor', 'bottle', dialId]) assert.equal(read(bad), undefined)
  bag.buyFood(near.food)
  assert.equal(read(near.food), 'rain')
  step()
  assert.deepEqual(s.partForecast, marker(near))
  assert.equal(wild.pick(near), near.food)
  step()
  assert.equal(s.partForecast, undefined)
  assert.equal(read(near.food), 'rain')
  assert.deepEqual(s.partForecast, marker(other))
  stop()
  assert.equal(s.partForecast, undefined)
  assert.equal(read(near.food), 'rain')
  play('explore')
  step()
  assert.equal(s.partForecast, undefined)
})

test('a distant shower settles with its board when the gate paving comes into view', () => {
  const { s, options, spots } = walk(1)
  let pavement
  const nearby = partField(ground, () => pavement, spots)
  const { read, step } = partForecast({ ...options, nearby })
  assert.equal(read(sockets[1]), 'rain')
  const { x, y, z } = s.partForecast
  assert.ok(Math.hypot(x - s.x, z - s.z) > 38)
  pavement = y + .12
  const [board] = nearby(x, z, .1)
  assert.ok(board.settled)
  step()
  assert.equal(s.partForecast.y, pavement)
})

test('a dry search clears the previous shower and ignores false, unripe and out-of-range matches', () => {
  const { s, options, spots } = walk()
  const p = { ...spots.find(p => p.food === sockets[0]), x: 0, y: 23, z: 0 }
  s.x = s.z = 0
  const candidates = [{ ...p, kind: 'mushroom' }, { ...p, crop: 0 }, { ...p, y: NaN },
    { ...p, x: radius, z: 1 }, { ...p, x: radius }]
  const { read } = partForecast({ ...options, nearby: () => candidates })
  assert.equal(read(p.food), 'rain')
  assert.deepEqual(s.partForecast, marker(candidates.pop()))
  assert.equal(read(p.food), 'dry')
  assert.equal(s.partForecast, undefined)
})

test('indoor rain stays below the ceiling and only moves with animations enabled', () => {
  const { s, read } = walk()
  assert.equal(read(sockets[0]), 'rain')
  const { x, y, z } = s.partForecast
  for (const reduced of [false, true]) {
    const scene = new Scene(), draw = localCloud(scene, reduced)
    draw({ ...s, x: x + 40 }, 0)
    assert.equal(scene.children.length, 0)
    draw(s, 0)
    const [root] = scene.children, drops = root.children.find(m => m.isInstancedMesh)
    assert.deepEqual(root.position.toArray(), [x, y, z])
    const box = new Box3().setFromObject(root)
    assert.ok(box.min.y > y && box.max.y < level + height)
    assert.ok(root.children.every(m => m.material.depthTest && !m.material.transparent))
    const before = drops.instanceMatrix.array.slice()
    draw(s, .05)
    if (reduced) assert.deepEqual(drops.instanceMatrix.array, before)
    else assert.ok(drops.instanceMatrix.array[13] > before[13])
    for (const away of [{ mode: 'map' }, { neural: false }, { x: x + 40 }, { partForecast: null }]) {
      draw({ ...s, ...away }, 1)
      assert.ok(!root.visible)
    }
    play('explore')
    draw(s, 2)
    assert.ok(!root.visible)
    play('tuesday')
    draw(s, 3)
    assert.ok(root.visible && scene.children.length === 1)
  }
})
