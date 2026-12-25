// The stairwell of 4 Novostroyek has no two visible surfaces in one plane:
// they would take turns to show, and the stairs and door frames would flicker.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { overlaps } from './overlaps.mjs'
import { batch } from '../src/shopBatch.js'
import { back, ceiling, front, halfWidth, pitch, rear, rise, run, stairEntry } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'

const scene = new T.Group()
stairwell(scene, () => new T.Texture())
scene.updateMatrixWorld(true)
const local = scene.children[0].matrixWorld.clone().invert()
const place = p => { const { x, y, z } = p.clone().applyMatrix4(local); return { u: x, y, w: -z } }
// Faces that look into the air of the stairwell, and those under the porch.
const visible = (p, normal) => {
  const { u, y, w } = place(p.clone().addScaledVector(normal, .02))
  if (w < .03) return y > -.23 && y < 2.9
  return Math.abs(u) < halfWidth && w < back && y > 0 && y < ceiling
}

test('no two surfaces of the stairs and their doors share a plane where anybody sees them', () => {
  const found = overlaps(scene, { visible }).map(({ middle, size, looks }) => {
    const { u, y, w } = place(middle)
    return `${(size * 1e4).toFixed(0)} cm² at ${[u, y, w].map(v => v.toFixed(2))}: ${looks.join(' and ')}`
  })
  assert.deepEqual(found, [])
})

test('the check notices two boxes that end in one plane, and leaves out what is covered or looks the same', () => {
  const pair = (second, cover) => {
    const group = new T.Group(), { box, finish } = batch(group)
    box(0, 0, 0, 1, 1, 1, 0xff0000)
    box(...second)
    if (cover) box(0, 0, -.52, 2, 2, .04, 0x0000ff)
    finish()
    return overlaps(group)
  }
  // Flush at the front, with d towards the back.
  const [one, ...more] = pair([0, 0, -.25, .4, .4, .5, 0x00ff00])
  assert.equal(more.length, 0)
  assert.ok(Math.abs(one.size - .16) < 1e-6 && one.normal.z > .999, JSON.stringify(one))
  assert.equal(pair([0, 0, -.25, .4, .4, .5, 0xff0000]).length, 0, 'the same paint')
  assert.equal(pair([0, 0, -.26, .4, .4, .5, 0x00ff00]).length, 0, 'a centimetre in front')
  assert.equal(pair([0, 0, -.25, .4, .4, .5, 0x00ff00], true).length, 0, 'behind a lid')
})

test('the open side of every flight is one face from the soffit to the treads', () => {
  scene.updateMatrixWorld(true)
  const root = scene.children[0], ray = new T.Raycaster()
  const look = (from, along) => {
    const start = new T.Vector3(from.u, from.y, -from.w).applyMatrix4(root.matrixWorld)
    ray.set(start, new T.Vector3(along, 0, 0).transformDirection(root.matrixWorld))
    ray.far = .4
    return ray.intersectObject(root)
  }
  for (let n = 1; n < 9; n++) {
    const sign = n % 2 ? -1 : 1, start = sign > 0 ? front : rear, plain = new Set()
    for (let i = 0; i < 8; i++) for (const [t, up] of [[.5, -.2], [.5, -.05], [.25, .12]]) {
      const w = start + sign * (i + t) * run, y = n * pitch / 2 + (i + t) * rise + up
      const [first, second] = look({ u: 0, y, w }, sign)
      assert.ok(first && Math.abs(first.distance - .105) < 1e-4, `flight ${n}, step ${i}`)
      assert.ok(second.distance - first.distance > .001, `flight ${n}, step ${i}`)
      plain.add(first.object.material.id)
    }
    assert.equal(plain.size, 1)
  }
  assert.ok((rear - front) / run === 8 && stairEntry.width > 1)
})
