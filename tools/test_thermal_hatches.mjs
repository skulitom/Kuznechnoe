import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { foldRoomView } from '../src/foldRoom.js'
import { foldRoom } from '../src/foldRoomPlan.js'
import { play } from '../src/gameMode.js'
import { sampler } from '../src/paving.js'
import { gradePowerHouse } from '../src/powerHousePlan.js'
import { hatchClimate, hatchTarget, hatchView } from '../src/thermalHatches.js'
import { eyeHeight, walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const stations = [['cold', 420.75, 1], ['heat', 425.25, 2]]
const floor = foldRoom.y, eye = () => floor + 1.77
const view = (x, z = -87.95) => ({ mode: 'walk', season: 1, foldOn: true, foldOpen: true, foldSlide: 1,
  x, z, jump: 0, yaw: 0, pitch: 0, bob: 0, crouch: 0, immersion: 0, fling: Infinity })
const centre = () => 0

test('both runs require the open, switched-on cabinet and end at their own sill', () => {
  for (const [what, x] of stations) {
    const s = view(x)
    assert.equal(hatchClimate(s, floor), what)
    assert.equal(hatchClimate({ ...s, hatchMask: 3 }, floor), what)
    assert.equal(hatchClimate(view(x, -89.19), floor), what)
    for (const z of [-92.5, -90, -89.21, -86.1, -85.85])
      assert.equal(hatchClimate(view(x, z), floor), null)
    for (const y of [undefined, NaN, floor - 1, foldRoom.balcony, foldRoom.roof, foldRoom.roof + 2])
      assert.equal(hatchClimate(s, y), null)
    for (const patch of [{ foldOpen: false }, { foldOn: false }, { mode: 'map' }, { x: 423 }, { x: 419.4 }, { x: 426.6 }]) {
      assert.equal(hatchClimate({ ...s, ...patch }, floor), null)
      assert.equal(hatchTarget({ ...s, ...patch }, eye, centre), undefined)
    }
  }
  play('explore')
  for (const [, x] of stations) {
    assert.equal(hatchClimate(view(x), floor), null)
    assert.equal(hatchTarget(view(x), eye, centre), undefined)
  }
})

test('a coupon can be seen without gear, only in reach and only from its own run', () => {
  for (const [what, x, bit] of stations) {
    const s = view(x)
    const offer = hatchTarget(s, eye, centre)
    assert.equal(offer.kind, 'hatch')
    assert.equal(offer.what, what)
    assert.equal(hatchTarget({ ...s, canvas: true, lined: true, hatchMask: 3 ^ bit }, eye, centre).what, what)
    assert.equal(hatchTarget(s, () => foldRoom.roof + 1.77, centre), undefined)
    assert.equal(hatchTarget(s, eye, () => .34), undefined)
    for (const patch of [{ hatchMask: bit }, { z: -89.16 }, { z: -86.49 }, { jump: .1 },
      { seat: {} }, { hold: {} }, { onShoulders: true }, { binoculars: true }])
      assert.equal(hatchTarget({ ...s, ...patch }, eye, centre), undefined)
  }
})

test('walk in and back via the main switch without entering the other run or needing any gear', () => {
  const town = readTown(), raw = readHeights()
  gradePowerHouse(raw)
  const ground = sampler(raw)
  for (const [what, x] of stations) {
    const s = view(423, -93.3), p = walker(town, s, true, ground)
    const feet = () => p.surface(s.x, s.z) + s.jump
    const stepTo = (u, v, zone) => {
      for (let i = 0; i < 140; i++) {
        const dx = u - s.x, dz = v - s.z
        p.step(.02, dx * 4, dz * 4, false)
        const here = hatchClimate(s, feet())
        if (here) assert.equal(here, what)
        if (Math.hypot(dx, dz) < .01) break
      }
      assert.ok(Math.hypot(s.x - u, s.z - v) < .05)
      assert.equal(hatchClimate(s, feet()), zone)
    }
    stepTo(423, -90, null)
    stepTo(x, -90, null)
    stepTo(x, -87.95, what)
    assert.equal(hatchTarget(s, () => feet() + eyeHeight(s), centre).what, what)
    stepTo(x, -90, null)
    stepTo(423, -90, null)
    stepTo(423, -93.3, null)
  }
})

test('the sight ray hits each issued coupon before the cabinet and changes with the personal punch mask', () => {
  const scene = new T.Scene()
  const room = foldRoomView(scene, true, () => {})
  const show = hatchView(scene, true)
  show(view(0))
  assert.equal(scene.children.length, 0)
  for (const [what, x, bit] of stations) {
    const s = view(x), { at } = hatchTarget(s, eye, centre)
    const target = new T.Vector3().copy(at)
    const hit = (mask, origin = new T.Vector3(x, eye(), s.z)) => {
      const ray = new T.Raycaster(origin, target.clone().sub(origin).normalize())
      s.hatchMask = mask
      room(s, 1)
      show(s, 1)
      scene.updateMatrixWorld(true)
      const meshes = []
      scene.traverseVisible(o => { if (o.isMesh) meshes.push(o) })
      return ray.intersectObjects(meshes, false)[0].point.z
    }
    // Both coupons catch the eye before the player has to pick an aisle.
    assert.ok(Math.abs(hit(0, new T.Vector3(423, eye(), -92.6)) - at.z) < .01)
    for (const mask of [0, bit, 3, 3 ^ bit, 0]) {
      const depth = hit(mask) - at.z
      if (mask & bit) assert.ok(depth > .065, what)
      else assert.ok(Math.abs(depth) < .01, what)
    }
    s.foldOn = false
    assert.ok(hit(0) > at.z + .065)
  }
  play('explore')
  show(view(423))
  room(view(423))
  assert.ok(scene.children.every(o => !o.visible))
})
