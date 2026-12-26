import assert from 'node:assert/strict'
import test from 'node:test'
import { aerialFlight, pose, stepRoute } from '../src/cameraMotion.js'

test('a flight eases from its first tick, crossing the yaw seam along the shorter arc', () => {
  const s = pose([10, 20, Math.PI - .2, .2, 40, 0])
  const to = Object.freeze([70, 100, -Math.PI + .2, .6, 100, 8])
  const flight = aerialFlight(s, to, false)
  const start = 5000, duration = 903 // 100 metres
  assert.equal(flight.step(start), false)
  assert.equal(s.x, 10)
  flight.step(start + duration / 4)
  assert.equal(s.x, 19.375)
  assert.equal(flight.step(start + duration / 2), false)
  assert.deepEqual([s.x, s.z, s.pitch, s.r, s.lift], [40, 60, .4, 113, 4])
  assert.ok(Math.abs(s.yaw - Math.PI) < 1e-12)
  assert.equal(flight.step(start + duration), true)
  assert.ok(Math.abs(s.yaw - (Math.PI + .2)) < 1e-12)
  assert.deepEqual([s.x, s.z, s.lift], [70, 100, 8])
})

test('long flights cap the zoom and duration, reduced motion goes straight to the destination', () => {
  const s = pose([0, 0, 0, 0, 15, 0])
  const flight = aerialFlight(s, [5000, 0, 0, 0, 15, 0], false)
  flight.step(0)
  flight.step(1100)
  assert.deepEqual([s.x, s.r], [2500, 435])
  assert.equal(flight.step(2201), true)
  assert.equal(s.x, 5000)
  assert.equal(aerialFlight(s, [0, 5, 0, 0, 40, 0], true).step(10000), true)
  assert.deepEqual([s.x, s.z], [0, 5])
})

test('only a visible route follows playback or a paused view change', () => {
  const s = { mode: 'aerial' }, ticks = []
  const route = { playing: false, update(dt) { ticks.push(dt); return { x: ticks.length } } }
  assert.equal(stepRoute(s, route, .01, false, false), false)
  assert.equal(stepRoute(s, route, .02, true, false), true)
  route.playing = true
  assert.equal(stepRoute(s, route, .03, true, true), false)
  assert.equal(stepRoute(s, route, .04, false, false), true)
  assert.deepEqual(ticks, [.02, .04])
  assert.deepEqual(s, { mode: 'aerial', x: 2 })
})
