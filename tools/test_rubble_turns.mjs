import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { graniteField } from '../src/granite.js'

test('turns cull pieces of a dense rubble patch without changing its reach or stones', () => {
  const scene = new T.Scene()
  const stones = Array.from({ length: 3600 }, (_, i) => [
    new T.Matrix4().makeScale(.31, .25, .4).setPosition(-299 + i % 60 * 5, .5, -299 + Math.floor(i / 60) * 5),
  ])
  const field = graniteField(scene, { outcrops: [] }, () => 0, {}, {}, { blocked: () => true }, stones)
  const parts = scene.children.filter(m => !field.close.includes(m))
  assert.equal(parts.length, 9)
  const whole = new T.InstancedMesh(parts[0].geometry, parts[0].material, stones.length)
  stones.forEach(([matrix], i) => whole.setMatrixAt(i, matrix))
  whole.computeBoundingSphere()
  const { center, radius } = whole.boundingSphere
  for (const step of [-.01, .01]) {
    field.showRubble({ x: center.x + radius + 193 + step, z: center.z })
    assert.ok(parts.every(m => m.visible === (step < 0)))
  }
  const matrix = new T.Matrix4(), indices = new Set()
  for (const part of parts) for (let i = 0; i < part.count; i++) {
    part.getMatrixAt(i, matrix)
    const [x, , z] = matrix.elements.slice(12)
    indices.add(x + ',' + z)
    assert.ok(part.boundingBox.containsPoint(new T.Vector3(x, .5, z)))
  }
  assert.equal(indices.size, stones.length)
  const camera = new T.PerspectiveCamera(66, 1.6, .1, 800), view = new T.Frustum()
  camera.position.set(-150, 2, -150)
  field.showRubble(camera.position)
  let submitted = 0
  for (let i = 0; i < 24; i++) {
    camera.rotation.y = i * Math.PI / 12
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const part of parts) {
      assert.ok(part.visible)
      if (part.intersectsFrustum(view)) submitted += part.count
      else assert.ok(!view.intersectsBox(part.boundingBox))
    }
  }
  assert.ok(submitted < 24 * stones.length * .7)
})
