import assert from 'node:assert/strict'
import test from 'node:test'
import { wildlife } from '../src/wildlife.js'
import { softwareFrames } from '../src/drawTiming.js'
import { flockful } from '../src/feedPlan.js'

const groups = ['cats', 'snakes', 'glowworms', 'crickets', 'insects', 'dragonflies', 'birds', 'animals']
function walk(software = false) {
  const calls = [], s = { x: 10, z: 12 }
  const world = { software, ripple: time => calls.push(time) }
  for (const name of groups) world[name] = { step() { calls.push(name); return this.moved } }
  const heard = value => calls.push(value)
  const friends = { others: [], clear: heard }, bag = { unlock: heard }, seeds = {}
  const ambience = { birds() {}, meow: heard, purr: heard, stopPurr: () => heard('stop'), chirp: heard, yard: heard }
  const step = wildlife({ s, world, friends, ambience, bag, seeds })
  return { calls, s, world, seeds, step }
}

test('a redraw for a snake still advances the remaining wildlife and handles their events', () => {
  const { calls, world, seeds, step } = walk()
  world.snakes.moved = world.snakes.noticed = true
  world.crickets.sounds = ['chirp']
  seeds.handfuls = 1
  world.birds.feeding = (x, z) => x === 10 && z === 12 ? flockful : 0
  world.birds.mirrored = true
  world.animals.voices = ['bark']
  world.animals.cleared = ['crumb']
  assert.equal(step(.01, 100, 90), true)
  assert.deepEqual(calls, ['cats', 'snakes', 'snake', 'glowworms', 'crickets', 'chirp', 'insects', 'dragonflies',
    'birds', 'pigeons', 'animals', 'bark', 'crumb', 100])
})

test('a neighbour going inside just after a paint still gets a final redraw', () => {
  const { world, step } = walk(true)
  let count = 0
  world.residents = () => ++count === 1
  assert.equal(step(.01, 101, 100), false)
  assert.equal(step(.04, 141, 100), false)
  assert.equal(step(.05, 191, 100), true)
  assert.equal(step(.1, 291, 191), false)
  assert.equal(count, 4)
})

test('software draws nearby cat movement immediately and still simulates quiet frames', () => {
  const { world, calls, step } = walk(true)
  for (const name of groups.slice(2)) world[name].moved = world[name].close = true
  assert.equal(step(.1, 100, 0), false)
  assert.deepEqual(calls, groups)
  world.cats.moved = true
  assert.equal(step(.01, 100, 15), false)
  assert.equal(step(.01, 101, 15), true)
  world.cats.closeMotion = true
  assert.equal(step(.01, 102, 101), true)
  world.software = false
  world.cats.moved = false
  assert.equal(step(.01, 103, 102), true)
  for (const name of groups.slice(2)) world[name].close = false
  assert.equal(step(.01, 130, 102), false)
  assert.equal(step(.01, 131, 102), true)
})

test('without a 3D world, a step clears petting and leaves the map alone', () => {
  const s = { petting: true }
  assert.equal(wildlife({ s })(.01, 100, 10), false)
  assert.equal(s.petting, undefined)
})

test('birds and watchdogs see the same passing cats in a frame', () => {
  const { world, step } = walk()
  const cats = [{ x: 3, z: 5, pace: 1 }]
  world.cats.prowling = cats
  world.birds.step = (s, dt, others, clock, seen) => assert.equal(seen, cats)
  world.animals.step = (s, dt, others, clock, drops, seen) => assert.equal(seen, cats)
  step(.1, 105, 0)
})
test('only barks disturb the birds and crickets, and less so through a garage door', () => {
  const { world, step } = walk()
  const events = []
  for (const group of [world.birds, world.crickets]) group.disturb = event => events.push(event)
  const dog = { kind: 'dog', x: 9, y: 2, z: 3 }
  world.animals.voices = [{ kind: 'cock' }, dog, { ...dog, shut: true }]
  step(.1, 105, 0)
  assert.equal(events.length, 4)
  assert.equal(events[0], events[1])
  assert.equal(events[2], events[3])
  assert.ok(events[0].radius > events[2].radius)
  assert.deepEqual([events[0].x, events[0].y, events[0].z], [9, 2, 3])
  assert.equal(dog.kind, 'dog')
})

test('slow software draws coalesce distant movement, never close animals or petting', async () => {
  const { world, step } = walk(true)
  let time = 0
  const frames = world.frames = softwareFrames(() => time)
  const done = Promise.resolve()
  frames.sent(done)
  time = 650
  await done
  world.cats.moved = true
  assert.equal(step(.1, 100, 0), false)
  world.cats.closeMotion = true
  assert.equal(step(.01, 110, 0), true)
  world.cats.closeMotion = false
  world.cats.petting = true
  assert.equal(step(.01, 120, 0), true)
  world.cats.petting = world.cats.moved = false
  world.snakes.moved = true
  assert.equal(step(.01, 130, 0), true)
  time += 84
  assert.equal(frames.backgroundDue, false)
  time++
  assert.equal(frames.backgroundDue, true)
  frames.sent(Promise.resolve())
  assert.equal(frames.backgroundDue, false)
})

test('an overloaded opening leaves the first picture for input while wildlife and sounds still advance', () => {
  const { world, calls, step } = walk()
  world.frames = { opening: true }
  world.crickets.sounds = ['chirp']
  const moving = ['glowworms', 'crickets', 'insects', 'dragonflies', 'birds', 'animals']
  for (const key of moving) world[key].moved = world[key].close = true
  assert.equal(step(.03, 40, 0), false)
  assert.deepEqual(calls, ['cats', 'snakes', 'glowworms', 'crickets', 'chirp', 'insects', 'dragonflies', 'birds', 'animals'])
  world.snakes.moved = true
  assert.equal(step(.03, 70, 0), true, 'a snake still requests a picture')
  world.snakes.moved = false
  world.cats.moved = world.cats.petting = true
  assert.equal(step(.01, 80, 70), true, 'stroking a cat still requests a picture')
  world.cats.moved = world.cats.petting = false
  world.frames.opening = false
  for (const key of moving) {
    for (const other of moving) world[other].moved = key === other
    assert.equal(step(.03, 110, 70), true, key)
  }
})
