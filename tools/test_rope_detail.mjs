import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { feel } from '../src/gripFit.js'
import { ropeCoil, ropeInHand } from '../src/ropeModel.js'

test('a dropped coil lies flat and shares the held rope and its braid', () => {
  const loose = ropeCoil(), held = ropeInHand()
  assert.equal(loose.geometry, held.geometry)
  assert.equal(loose.material, held.material)
  assert.ok(loose.isMesh && !loose.children.length)
  assert.ok(loose.geometry.index.count / 3 < 9500)
  for (const attr of Object.values(loose.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
  const box = new T.Box3().setFromObject(loose, true)
  assert.ok(Math.abs(box.min.y) < 1e-6)
  assert.deepEqual(box.getSize(new T.Vector3()).multiplyScalar(1000).round().toArray(), [175, 103, 419])
})

test('the top loop fits through the fist and opens above the thumb', () => {
  const rope = feel(ropeInHand())
  for (const y of [-.03, 0, .03]) {
    const points = rope.slice(y).flat()
    assert.ok(points.length && points.every(([x, z]) => Math.hypot(x, z) < .015))
  }
  const loop = rope.slice(.054).flat()
  assert.ok(loop.some(([x]) => x < -.015) && loop.some(([x]) => x > .015))
  assert.ok(loop.every(([x, z]) => Math.hypot(x, z) > .005))
})
