import test from 'node:test'
import assert from 'node:assert/strict'
import { netAngle } from '../src/beach.js'
import { barPoint, beachBar } from '../src/pullUpBar.js'
import { containerPoint, parkingPost } from '../src/shoreAccess.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const data = readTown(), H = sampler(readHeights())
const [[cx, cz]] = data.beach.beachvolleyball, y = H(cx, cz)
const c = Math.cos(netAngle), t = Math.sin(netAngle)
const point = (u, d) => [cx + c * u - t * d, cz + t * u + c * d]

test('stand at the volleyball net, duck under it, then stand up only once clear', () => {
  const [x, z] = point(0, 1.6)
  const s = { x, z, yaw: -netAngle, season: 1, mode: 'walk' }
  const p = walker(data, s, true, H, H)
  p.reset()
  const distance = () => (s.z - cz) * c - (s.x - cx) * t
  const step = (back, crouch) => p.step(1 / 60, 0, back, false, undefined, crouch)
  for (let i = 0; i < 45; i++) step(-1, false)
  assert.ok(distance() > .4 && distance() < .52, distance())
  for (let i = 0; i < 30 && distance() > .05; i++) step(-1, true)
  for (let i = 0; i < 12; i++) step(0, false)
  assert.ok(Math.abs(distance()) < .2 && s.crouch > .6)
  p.jump()
  for (let i = 0; i < 50; i++) {
    step(0, false)
    assert.ok(p.surface(s.x, s.z) + s.jump + 1.87 - s.crouch < y + 1.46)
  }
  for (let i = 0; i < 54; i++) step(-1, false)
  assert.ok(distance() < -1 && !s.crouch)
})

test('throws pass under and over the sagging net and clear the tops of the yellow posts', () => {
  const s = { season: 1 }, p = walker(data, s, true, H, H)
  for (const hit of [p.wallAt, p.snowBlocked]) {
    const net = (u, h) => {
      const [x, z] = point(u, 0)
      return hit(x, y + h, z)
    }
    s.season = 1
    assert.ok(!net(0, 1.2) && net(0, 1.5) && !net(4, 1.5))
    assert.ok(!net(0, 2.53) && net(4, 2.53) && !net(4, 2.7))
    assert.ok(net(4.65, 2.9) && !net(4.65, 3.1))
    s.season = 3
    assert.ok(!net(0, 1.7) && net(4.65, 1.7))
  }
})

test('the two pull-up bars stop things at grip height and leave the space below them clear', () => {
  const p = walker(data, {}, true, H, H)
  for (const { from, to, height } of beachBar.rails) {
    const [x, z] = barPoint((from + to) / 2), bar = H(...beachBar.at) + height
    assert.ok(!p.wallAt(x, bar - .12, z))
    assert.ok(p.wallAt(x, bar, z))
    assert.ok(!p.wallAt(x, bar + .12, z))
  }
  for (const [u, height] of beachBar.posts) {
    const [x, z] = barPoint(u), top = H(...beachBar.at) + height
    assert.ok(p.wallAt(x, top - .1, z) && !p.wallAt(x, top + .1, z))
  }
})

test('the parking sign has open space underneath and the bin lid hangs behind its rim', () => {
  const p = walker(data, {}, true, H, H)
  const [x, z] = parkingPost(data.beach.parking[0]), base = H(x, z)
  const a = x + .26 * Math.cos(-1.31), b = z + .26 * Math.sin(-1.31)
  assert.ok(!p.wallAt(a, base + 1.7, b) && p.wallAt(a, base + 2.1, b))
  assert.ok(!p.wallAt(x, base + 2.6, z))
  const [X, Z] = containerPoint(data.beach.waste_disposal[0]), ground = H(X, Z)
  assert.ok(Math.abs(p.surface(X, Z) - ground - 1.094) < .001)
  const u = X + .52 * Math.sin(-.24), v = Z - .52 * Math.cos(-.24)
  assert.ok(p.wallAt(u, ground + 1.08, v) && !p.wallAt(u, ground + 1.13, v))
})
