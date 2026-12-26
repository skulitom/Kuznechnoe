import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { arrivalView } from '../src/foldRoom.js'
import { play } from '../src/gameMode.js'
import { stonesOf, tops } from '../src/summitPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const floor = (x, z) => 40 + x / 160 + z / 400
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, actual + ' ≠ ' + expected)
const stop = (i = 0, yaw = 0) => ({
  mode: 'walk', x: tops[i].x + .9 * Math.sin(yaw), z: tops[i].z + .9 * Math.cos(yaw),
  passenger: Object.freeze({ id: tops[i].id, yaw }),
})

test('one mesh follows the correct cairn at each stop, facing the arriving walker', () => {
  const scene = new T.Scene()
  let prepared = 0, samples = 0, first
  const show = arrivalView(scene, (x, z) => { samples++; return floor(x, z) }, false, () => prepared++)
  show({ mode: 'walk' }, 0)
  assert.equal(scene.children.length, 0)
  assert.equal(prepared, 0)
  for (const [i, top] of tops.entries()) {
    const s = Object.freeze(stop(i, i * .82))
    show(s, 4 * i)
    show(s, 4 * i + 1)
    assert.equal(scene.children.length, 1)
    const [item] = scene.children
    first ??= item
    assert.equal(item, first)
    assert.ok(item.isMesh && item.material.vertexColors)
    assert.equal(item.children.length, 0)
    const bounds = new T.Box3().setFromObject(item)
    const { height, tin } = stonesOf(i)
    near(item.position.x, top.x + tin.x)
    near(item.position.z, top.z + tin.z)
    const gap = bounds.min.y - floor(top.x, top.z) - height
    assert.ok(gap > .02 && gap < .07)
    assert.ok(bounds.max.y - bounds.min.y < .4)
    const forward = new T.Vector3(0, 0, -1).applyQuaternion(item.quaternion)
    const eye = new T.Vector3(s.x - top.x, 0, s.z - top.z).normalize()
    assert.ok(forward.dot(eye) > .9)
    show(s, 4 * i + 3)
    assert.equal(scene.children.length, 0)
  }
  assert.equal(prepared, 1)
  assert.equal(samples, tops.length)
})

test('the fall accelerates, rebounds once and shrinks into the tin without replaying', () => {
  const scene = new T.Scene(), show = arrivalView(scene, floor, false, () => {})
  const s = stop()
  const frame = t => { show(s, t); return scene.children[0] }
  const y = t => frame(t).position.y
  const start = y(0), mid = y(.27), low = y(.36)
  near(start - mid, 9.81 * .09 ** 2 / 2)
  near(start - low, 4 * (start - mid))
  assert.ok(y(.425) > low)
  near(y(.5), low)
  const full = frame(1.9).scale.x
  assert.ok(frame(2.5).scale.x < full / 2)
  assert.ok(y(2.9) < low)
  const end = floor(tops[0].x, tops[0].z) + stonesOf(0).tin.y
  assert.ok(Math.abs(y(2.999) - end) < .002)
  assert.equal(frame(3), undefined)
  assert.equal(frame(3.5), undefined)
  s.passenger = { ...s.passenger }
  near(y(4), start)
})

test('reduced motion keeps a still, untargetable prop with a real punch in the ticket', () => {
  const scene = new T.Scene(), show = arrivalView(scene, floor, true, () => {})
  const s = stop(3)
  show(s, 0)
  scene.updateMatrixWorld()
  const [item] = scene.children, still = item.matrixWorld.clone()
  show(s, 2.8)
  scene.updateMatrixWorld()
  assert.ok(item.matrixWorld.equals(still))
  const probe = x => {
    const above = new T.Vector3(x, 0, 0).applyAxisAngle(new T.Vector3(0, 1, 0), .18)
    above.add(new T.Vector3(0, .38, -.01))
    const ray = new T.Raycaster(item.localToWorld(above), new T.Vector3(0, -1, 0))
    assert.deepEqual(ray.intersectObject(scene), [])
    const hits = []
    T.Mesh.prototype.raycast.call(item, ray, hits)
    return Math.min(...hits.map(h => h.distance))
  }
  assert.ok(probe(.08) > probe(.056) + .001)
  show(s, 3)
  assert.equal(scene.children.length, 0)
})

test('walking away, changing view or clearing the event ends it immediately', () => {
  const scene = new T.Scene(), show = arrivalView(scene, floor, false, () => {})
  play('explore')
  show(stop(), 0)
  play('tuesday')
  show({ ...stop(), passenger: { id: 'unknown', yaw: 0 } }, .1)
  assert.equal(scene.children.length, 0)
  for (const change of [{ x: 0 }, { mode: 'map' }, { passenger: null }, {}]) {
    const s = stop()
    show(s, 1)
    assert.equal(scene.children.length, 1)
    if (!Object.keys(change).length) play('explore')
    show({ ...s, ...change }, 1.5)
    assert.equal(scene.children.length, 0)
    play('tuesday')
    if (change.passenger !== null) {
      show(s, 1.6)
      assert.equal(scene.children.length, 0)
    }
  }
})
