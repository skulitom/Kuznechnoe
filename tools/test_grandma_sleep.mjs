import assert from 'node:assert/strict'
import test from 'node:test'
import { beds, flatStep } from '../src/flatPlan.js'
import { restingPlaces } from '../src/flatSeats.js'
import { play } from '../src/gameMode.js'
import { grandmaStops as stops, isGrandmaPosition } from '../src/grandmaPaths.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { findBed } from '../src/seating.js'
import { apartmentDoor, stairDoor } from '../src/stairPlan.js'
import { spot } from '../src/teaPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const beside = spot([4.64, 5.38])
const pillow = spot(beds.find(b => b.room === 'nyusha').head, .5)
const outside = { x: 100, y: 26, z: 100, stairStep: 0 }
function visit(timeOfDay = 'evening', options = {}) {
  const s = { ...stops.cactus, mode: 'walk', stairStep: flatStep, weather: 'clear', season: 1, timeOfDay }
  const grandma = grandmaPlay({ s, sound() {}, ...options })
  const g = s.grandma
  function until(condition, seconds = 45) {
    for (let n = 0; n < seconds * 20; n++) {
      stairDoor.advance(s, .05, false)
      apartmentDoor.advance(s, .05, false)
      grandma.step(.05)
      if (condition()) return true
    }
    return false
  }
  return { s, g, grandma, until, tucked: () => g.act === 'sleep' && g.progress === 1 }
}

test('walk to bed at night and sleep through visits, gestures, cooking and rain until morning', () => {
  const { s, g, grandma, until, tucked } = visit()
  s.timeOfDay = 'night'
  const route = new Set()
  assert.ok(until(() => {
    assert.ok(isGrandmaPosition(g))
    route.add(g.stop)
    return g.act === 'sleep'
  }))
  assert.ok(route.has('landing') && route.has('cat'))
  assert.equal(g.stop, 'quilt')
  assert.equal(stops.quilt.room, 'nyusha')
  grandma.step(0)
  assert.equal(g.act, 'sleep')
  grandma.step(2)
  assert.ok(g.progress > .2 && g.progress < .6)
  assert.ok(until(tucked, 3))
  assert.equal(grandma.row(), 'asleep')
  const visitor = { ...beside, slot: 1 }
  Object.assign(s, beside, { pot: true, quarryPulse: true, weather: 'rain' })
  grandma.wave()
  grandma.wave(visitor)
  assert.equal(grandma.target(), undefined)
  assert.equal(grandma.use('greet'), false)
  assert.equal(grandma.requested('greet 1122334455667788', visitor, 1), false)
  assert.ok(!until(() => !tucked()))
  assert.equal(restingPlaces(s).beds.length, 0)
  for (const bed of beds.filter(b => b.room !== 'nyusha')) {
    Object.assign(s, spot(bed.exits[0]))
    assert.equal(restingPlaces(s).beds.length, 1)
  }
  Object.assign(s, stops.cactus)
  s.timeOfDay = 'morning'
  grandma.step(1)
  assert.ok(g.act === 'sleep' && g.progress < 1 && g.progress > .65)
  assert.ok(until(() => g.stop === 'kitchen', 40))
  Object.assign(s, beside)
  assert.equal(restingPlaces(s).beds.length, 1)
})

test('the first walker to Nyusha’s pillow keeps it, including a friend already lying down', () => {
  for (const local of [true, false]) {
    const friend = { ...outside, slot: 1 }
    const { s, g, until, tucked } = visit('evening', { friends: () => [friend] })
    Object.assign(s, beside, { pitch: .18, yaw: stops.quilt.yaw })
    const seat = findBed(restingPlaces(s).beds, s, () => false)
    assert.ok(seat.lying)
    if (local) Object.assign(s, pillow, { seat })
    else {
      Object.assign(friend, pillow, { lying: true })
      Object.assign(s, outside)
    }
    s.timeOfDay = 'night'
    assert.ok(!until(() => g.act === 'sleep'))
    if (local) Object.assign(s, stops.cactus, { seat: null })
    else Object.assign(friend, outside, { lying: false })
    assert.ok(until(tucked))
    // A late arrival of an older packet saying the bed was taken wins too.
    Object.assign(friend, pillow, { lying: true })
    assert.ok(until(() => g.act !== 'sleep', .2))
  }
})

test('a night change outside brings Grandma home from foraging before she sleeps', () => {
  const { s, g, grandma, until, tucked } = visit('morning', { terrain: () => 26 })
  Object.assign(s, outside)
  assert.ok(grandma.match('gather'))
  s.timeOfDay = 'night'
  assert.ok(until(() => g.stop === 'hall', 150))
  assert.ok(!g.basket)
  assert.ok(until(tucked))
  assert.ok(!g.visible)
})

test('restore a sleeping household, wake with reduced motion and leave Explore beds free', () => {
  const host = visit('night'), loaded = visit('night', { reduced: true })
  assert.ok(host.tucked())
  assert.ok(loaded.grandma.match('table'))
  assert.ok(loaded.grandma.match(host.grandma.row()))
  assert.ok(loaded.tucked())
  loaded.s.timeOfDay = 'morning'
  loaded.grandma.step(.01)
  assert.notEqual(loaded.g.act, 'sleep')
  loaded.grandma.fresh()
  assert.equal(loaded.g.stop, 'bedroom')
  play('explore')
  const { s } = visit('night')
  Object.assign(s, beside)
  assert.equal(restingPlaces(s).beds.length, 1)
})

test('friends share the night pose across a host change without looping back to standing', () => {
  const packets = []
  const host = visit('evening', { friends: () => [{ ...outside, slot: 1 }], send: text => packets.push(text) })
  host.s.timeOfDay = 'night'
  assert.ok(host.until(host.tucked))
  let guest = true
  const member = visit('night', { guest: () => guest })
  assert.ok(member.grandma.match('cat'))
  for (const text of packets) {
    assert.ok(member.grandma.match(text))
    member.grandma.step(.25)
  }
  assert.ok(member.tucked())
  const frame = JSON.parse(packets.at(-1))
  for (const [field, value] of [[0, 'cat'], [1, frame[1] + 1], [3, frame[3] + 1], [6, .2], [10, true]]) {
    const copy = frame.slice()
    copy[field] = value
    assert.ok(!member.grandma.match(JSON.stringify(copy)))
  }
  assert.ok(member.grandma.match(packets.at(-1)))
  member.grandma.step(.1)
  assert.ok(member.tucked())
  guest = false
  member.grandma.adopt()
  member.grandma.step(.1)
  assert.ok(member.tucked())
})
