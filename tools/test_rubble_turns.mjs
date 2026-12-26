import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { graniteField } from '../src/granite.js'
import { stoneLook } from '../src/outcropStones.js'

test('pebbles are rounder at the waterline and sharper in the cut without moving the next stone', () => {
  function count(cut, water) {
    const e = new T.Matrix4().makeScale(.3, .18, .25).setPosition(4, 13, 5).elements
    const shapes = [0, 0, 0, 0]
    for (let i = 0; i < 100; i++) {
      const rolls = [(i % 10 + .5) / 10, (Math.floor(i / 10) + .5) / 10, .5]
      const [shape, tone, level] = stoneLook(e, cut, () => rolls.shift(), () => water)
      assert.equal(rolls.length, 0)
      assert.equal(level, water - 13)
      assert.equal(tone, .95)
      shapes[shape]++
    }
    assert.ok(shapes.every(n => n > 0))
    return shapes[0] + shapes[1]
  }
  const shore = count(0, 13.2), hill = count(0), pit = count(1, 13.2)
  assert.ok(shore > hill && hill > pit && pit < 20)
})

test('the four small profiles share one draw and leave the walking surface clear', () => {
  const scene = new T.Scene()
  const stones = Array.from({ length: 100 }, (_, i) => [
    new T.Matrix4().makeScale(.35, .28, .31).setPosition(i, 0, 0),
  ])
  const floor = graniteField(scene, { outcrops: [] }, () => 0, {}, {}, { blocked: () => true }, stones)
  const batches = scene.children.filter(m => !floor.close.includes(m))
  assert.equal(batches.length, 1)
  const [{ geometry, instanceColor }] = batches
  const forms = new Set(), crowns = new Set()
  for (let i = 0; i < stones.length; i++) {
    forms.add(instanceColor.getZ(i))
    assert.equal(floor(i, 0, 0), 0)
  }
  assert.equal(forms.size, 4)
  for (const kind of forms) {
    const points = geometry.getAttribute('position' + (kind || ''))
    assert.equal(points.count, 19)
    let top = 0
    for (let i = 0; i < points.count; i++) {
      const p = new T.Vector3().fromBufferAttribute(points, i)
      assert.ok(geometry.boundingBox.containsPoint(p) && geometry.boundingSphere.containsPoint(p))
      assert.ok(Math.hypot(p.x, p.z) <= 1)
      top = Math.max(top, p.y)
    }
    assert.ok(top > .5 && top <= 1)
    crowns.add(top)
  }
  assert.equal(crowns.size, 4)
})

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
