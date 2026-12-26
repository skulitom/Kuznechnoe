import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { driftFar, driftNear } from '../src/snowDrifts.js'
import { thingView } from '../src/thingView.js'

const eye = { x: 0, z: 0 }, drift = { surface: () => 2.4 }
const base = { x: 0, y: 2, z: 0, s: 3, a: .8, age: 2, time: 0, touch: 0 }
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`)

test('loose and dropped rockets follow the drift with their pickup grip intact', () => {
  for (const item of [{ ...base }, { ...base, k: 'rockets', lift: .09 }]) {
    const scene = new T.Scene(), draw = thingView(scene, false, drift)
    const items = new Map([[1, item]])
    draw(items, eye, 0)
    const old = draw.pickupOrigin(item), rise = .4 - (item.lift || 0)
    const mesh = scene.children[0], before = mesh.position.y
    draw(items, eye, 0, true)
    close(mesh.position.y, before + rise)
    const grip = draw.pickupOrigin(item)
    close(grip.y, old.y + rise)
    assert.deepEqual(grip.rotation, old.rotation)
    draw(items, { x: (driftNear + driftFar) / 2, z: 0 }, 0, true)
    assert.ok(mesh.position.y > before && mesh.position.y < before + rise)
    draw(items, { x: driftFar, z: 0 }, 0, true)
    close(mesh.position.y, before)
    assert.equal(item.y, 2)
  }
})

test('snow leaves higher supports, floating drops, bins and flying items alone', () => {
  const scene = new T.Scene(), draw = thingView(scene, true, drift)
  for (const extra of [{ lift: .45 }, { w: 1 }, { b: 0 }, { age: 0, time: 1, touch: 1, legs: [[0, 2, 0, 0, 0, 0, 1]] }]) {
    const item = { ...base, k: 'berries', n: 2, ...extra }, items = new Map([[1, item]])
    draw(items, eye, 0)
    const at = draw.pickupOrigin(item)
    draw(items, eye, 0, true)
    assert.deepEqual(draw.pickupOrigin(item), at)
  }
})
