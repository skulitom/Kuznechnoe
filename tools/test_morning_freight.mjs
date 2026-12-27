import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Vector3 } from 'three'
import { freightHornMix, passingTrain } from '../src/ambience.js'
import { bedside } from '../src/flatSeats.js'
import { freightSoundOnly, freightTraffic } from '../src/freight.js'
import { play } from '../src/gameMode.js'
import { footRails } from '../src/railFootpath.js'
import { throughRoute } from '../src/railRoute.js'
import { trackRuns } from '../src/railTrack.js'
import { storyClock } from '../src/storyClock.js'
import { terrain as H, town } from './land.mjs'

const { beds } = footRails(town, H)
const route = throughRoute(trackRuns(town.rails, beds, H), beds)
const start = route.crossing - 250
const track = s => route.sample(s, new Vector3())
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(watch, soundOnly = false) {
  const s = { ...bedside, mode: 'walk', watch, freightFriends: [] }
  const horns = [], wheels = []
  const audio = { freightHorn: at => horns.push(at.clone()), train: at => wheels.push(at) }
  const crossing = {
    update(seconds, front, rear) { this.warning = front <= 15 && rear < .5 },
    blocked: () => false,
  }
  const train = soundOnly ? freightSoundOnly({ route }) : freightTraffic(new Scene(), { route, crossing }, () => {})
  function tick(dt = .1) {
    train.step(s, dt, audio)
    return train.status()
  }
  return { s, horns, wheels, train, crossing, tick }
}

test('the 07:15 gravel train repeats every morning at yard speed on all three watches', () => {
  let tier = 0
  const watch = storyClock({}, () => tier)
  const { s, tick, horns, wheels, crossing } = visit(watch)
  for (; tier <= 2; tier++) {
    assert.equal(tick(), null)
    assert.ok(!crossing.warning)
    watch.step(75 * watch.duration / 1080 - .1, false)
    assert.equal(tick(), null)
    watch.step(.1, false)
    assert.equal(watch.time, '07:15')
    const train = tick()
    assert.ok(train.morning)
    assert.equal(train.direction, 1)
    assert.equal(train.cargo, 'gravel')
    assert.equal(train.speed, 10)
    assert.ok(Math.abs(train.untilFront - 25) < .001)
    assert.equal(horns.length, tier + 1)
    assert.deepEqual(horns.at(-1), track(start))
    Object.assign(s, { x: 621.55, z: 806.44, yaw: Math.PI * (tier % 2) })
    for (let i = 0; i < 250; i++) {
      watch.step(.1, false)
      tick()
    }
    assert.ok(crossing.warning)
    assert.ok(wheels.at(-1).morning)
    assert.equal(horns.length, tier + 1)
    watch.dawn(false)
    Object.assign(s, bedside)
    assert.equal(tick(), null)
    assert.ok(!crossing.warning)
    assert.equal(wheels.at(-1), null)
  }
})

test('a late host clock snapshot catches up, but rewinds, large edits and reloads never repeat the horn', () => {
  const watch = { day: 1, minutes: 434.4, duration: 1800 }
  const { tick, horns } = visit(watch)
  assert.equal(tick(), null)
  watch.minutes = 435.6
  assert.ok(Math.abs(tick().head - start - 10) < .001)
  for (const minutes of [435.6, 660, 360, 434.9, 435]) {
    watch.minutes = minutes
    tick()
  }
  assert.equal(horns.length, 1)
  assert.ok(Math.abs(tick().head - start - 16) < .001)
  const back = visit(watch)
  for (const minutes of [435, 436, 360, 434.9, 435]) {
    watch.minutes = minutes
    assert.equal(back.tick(), null)
  }
  watch.day++
  for (const minutes of [360, 660, 360, 434.9, 435]) {
    watch.minutes = minutes
    assert.equal(back.tick(), null)
  }
  assert.deepEqual(back.horns, [])
})

test('late arrivals see ordinary traffic after the morning pass, clear of friends in either direction', () => {
  for (const direction of [1, -1]) {
    const watch = { day: 3, minutes: 436, duration: 900 }
    const { s, tick, train, horns } = visit(watch)
    Object.assign(s, { x: 621.55, z: 806.44, yaw: direction > 0 ? 0 : Math.PI })
    const other = track(route.nearest(s.x, s.z).s - direction * 200)
    s.freightFriends.push(other)
    assert.equal(tick(), null)
    watch.minutes = 509
    assert.equal(tick(), null)
    watch.minutes = 510
    const service = tick()
    assert.equal(service.direction, direction)
    assert.ok(!service.morning)
    assert.ok(!train.blocked(other.x, other.z))
    assert.deepEqual(horns, [])
  }
})

test('the morning freight comes back as an ordinary empty train after the layover', () => {
  const watch = { day: 1, minutes: 434.9, duration: 900 }
  const { tick, horns } = visit(watch)
  tick()
  watch.minutes = 435
  assert.ok(tick().morning)
  for (let i = 0; i < 4400; i++) {
    watch.minutes += .12
    tick()
  }
  const back = tick()
  assert.equal(back.direction, -1)
  assert.equal(back.cargo, 'empty')
  assert.ok(!back.morning)
  assert.equal(horns.length, 1)
})

test('the diesel starts clear of every walker and waits for a friend to step off the line', () => {
  const watch = { day: 1, minutes: 434.9, duration: 900 }
  const { s, train, tick } = visit(watch)
  Object.assign(s, track(start - 18))
  const friend = track(start - 160)
  s.freightFriends.push(friend)
  tick()
  watch.minutes = 435
  assert.ok(tick().head < start - 160)
  assert.ok(!train.blocked(s.x, s.z) && !train.blocked(friend.x, friend.z))
  Object.assign(s, bedside)
  for (let i = 0; i < 300; i++) tick()
  const held = tick()
  assert.equal(held.speed, 0)
  assert.ok(Math.abs(held.head - (start - 165)) < .2)
  s.freightFriends.length = 0
  assert.ok(tick().speed > 0)
})

test('the horn carries into the flat even with motion reduced, without moving or blocking a train', () => {
  const watch = { day: 1, minutes: 434.9, duration: 900 }
  const { s, horns, tick, train } = visit(watch, true)
  assert.equal(tick(), null)
  watch.minutes = 435
  assert.equal(tick(), null)
  assert.equal(horns.length, 1)
  const shut = freightHornMix(s, horns[0], 0), open = freightHornMix(s, horns[0], 1)
  assert.ok(shut.level > .08 && open.level > shut.level)
  assert.ok(shut.dull >= 750 && shut.dull < open.dull)
  assert.ok(!train.blocked(horns[0].x, horns[0].z))
  play('explore')
  assert.equal(freightSoundOnly({ route }), null)
})

test('coming close to the morning freight plays only the wheels after its distant horn', async () => {
  const starts = [], stage = { sound(key) {
    assert.equal(key, 'calltrain0')
    return Promise.resolve({ duration: 27 })
  } }
  const node = { connect: next => next, disconnect() {} }
  const level = { setTargetAtTime() {} }
  const audio = {
    currentTime: 0,
    createBufferSource: () => ({ ...node, playbackRate: level, start: (time, offset) => starts.push(offset) }),
    createBiquadFilter: () => ({ ...node, frequency: level, Q: {} }),
    createGain: () => ({ ...node, gain: level }),
  }
  const hear = passingTrain(audio, stage, {}, { x: 0, z: 0, yaw: 0 }, true)
  await Promise.resolve()
  for (const x of [-100, -85, -63]) hear({ x, z: 0, dx: 1, dz: 0 })
  assert.deepEqual(starts, [])
  hear({ x: -60, z: 0, dx: 1, dz: 0 })
  assert.deepEqual(starts, [4])
})
