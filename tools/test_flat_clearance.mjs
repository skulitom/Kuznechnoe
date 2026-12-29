import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { flatBlocked, flatDepth, flatStep } from '../src/flatPlan.js'
import { flatRoom, halfWidth, stairBay, stairBlocked, stairLocal, stairPoint } from '../src/stairPlan.js'
import { walker } from '../src/walk.js'
import { walkView } from '../src/walkView.js'
import { sampler } from '../src/paving.js'
import { readHeights, readTown } from './townData.mjs'

const flat = new T.Group()
const show = apartment(flat, () => new T.Texture())
show({ season: 1, windows: {} })
flat.updateMatrixWorld(true)
const point = (x, d) => stairPoint(x + halfWidth, -d - flatDepth)
function distance(x, d, height, dx, dd) {
  const ray = new T.Raycaster(new T.Vector3(x, height, -d), new T.Vector3(dx, 0, -dd))
  return ray.intersectObject(flat)[0]?.distance ?? Infinity
}

test('fittings sticking out from the hall, kitchen and balcony stop a walker before contact', () => {
  for (const [name, x, d, height, dx, dd, away] of [
    ['switch', .35, .675, 1.44, -1, 0, .09],
    ['cupboard pull', 5.75, -.057, 1.017, 1, 0, .09],
    ['radiator', 1.7, -5.04, .44, 0, -1, .09],
    ['pan handle', 1.29, -3.784, .989, 1, 0, .1],
    ['oven handle', 1.7, -3.97, .602, 0, 1, .09],
    ['balcony plant', 5.27, 7.41, .676, 1, 0, .36],
  ]) {
    assert.ok(distance(x, d, height, dx, dd) < .18, 'visible ' + name)
    assert.ok(flatBlocked(x, d), name)
    assert.ok(!flatBlocked(x - dx * away, d - dd * away), 'clear of ' + name)
  }
})

test('a saved walk in a closed corner resumes on usable floor in the same room', () => {
  const s = { mode: 'walk', season: 1, yaw: 0, pitch: 0 }
  const H = sampler(readHeights()), p = walker(readTown(), s, true, H, H)
  for (const [u, d] of [[4.02, -3.32], [3.7, -.94], [.47, 6.51], [3.61, 7.45]]) {
    const [x, z] = point(u, d)
    assert.ok(flatBlocked(u, d))
    const view = walkView(s, p, { position: { x, z, stairStep: flatStep }, lens: 68 })
    assert.equal(view.stairStep, flatStep)
    assert.equal(flatRoom(view.x, view.z), flatRoom(x, z))
    assert.ok(!stairBlocked(view.x, view.z, s, flatStep))
    assert.ok(Math.hypot(view.x - x, view.z - z) > .1)
  }
})

test('three friends joining on the balcony never arrive behind its open door', () => {
  const [x, z] = point(4.37, 7.28)
  const s = { x, z, mode: 'walk', season: 1, yaw: 0, pitch: 0 }
  const H = sampler(readHeights()), p = walker(readTown(), s, true, H, H)
  s.stairStep = flatStep
  const host = { x, z, y: p.surface(x, z), yaw: 0 }
  const arrived = [host]
  for (const slot of [1, 2, 3]) {
    const at = p.beside(host, [], slot, 0)
    assert.equal(at.stairStep, flatStep)
    assert.ok(flatRoom(at.x, at.z))
    const [u] = stairLocal(at.x, at.z)
    if (flatRoom(at.x, at.z) === 'balcony') assert.ok(u - halfWidth > 3.87, 'behind the door')
    assert.ok(!stairBlocked(at.x, at.z, s))
    assert.ok(arrived.every(other => Math.hypot(at.x - other.x, at.z - other.z) > .94))
    arrived.push(at)
  }
})

test('the walker fits past both ends of the TV console but stops at the bowed front', () => {
  const [x, z] = point(2.1, 6.51)
  const s = { x, z, mode: 'walk', yaw: -stairBay.angle, pitch: 0, season: 1 }
  const H = sampler(readHeights()), p = walker(readTown(), s, true, H, H)
  for (const [x, d] of [[2.57, 5.91], [2.54, 7.12]]) {
    assert.ok(distance(x, d, .7, 1, 0) > .3)
    assert.ok(!p.start(...point(x, d), 0, false, false, flatStep).error)
  }
  assert.ok(!p.start(x, z, 0, false, false, flatStep).error)
  s.stairStep = flatStep
  for (let i = 0; i < 30; i++) p.step(.02, 1, 0, false)
  assert.equal(s.stairStep, flatStep)
  const [u, w] = stairLocal(s.x, s.z)
  const clearance = distance(u - halfWidth, -w - flatDepth, .7, 1, 0)
  assert.ok(clearance > .19 && clearance < .26, 'stopped ' + clearance + ' m from the wooden rim')
})

test('the ficus and winter tree leave a way around the corner by the writing desk', () => {
  for (const season of [1, 3]) {
    const blocked = (x, d) => stairBlocked(...point(x, d), { season }, flatStep)
    assert.ok(!blocked(2.01, 3.24))
    assert.ok(blocked(2.36, 2.72))
    assert.equal(blocked(2.26, 3.14), season === 3, 'the lower winter branches reach further')
  }
})

test('the curved washbasin and toilet leave clearance beyond their rims', () => {
  for (const [x, d, height] of [[.82, -2.72, .818], [1.12, -.966, .37]]) {
    const space = distance(x, d, height, -1, 0)
    assert.ok(space > .21 && space < .28)
    assert.ok(!flatBlocked(x, d))
    assert.ok(flatBlocked(x - .08, d))
  }
})
