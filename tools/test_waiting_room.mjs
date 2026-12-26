import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Texture, Box3, Matrix4, Vector3 } from 'three'
import { ticketHall } from '../src/ticketHall.js'
import { chairRows } from '../src/ticketPlan.js'

const scene = new Scene(), meshes = []
ticketHall(scene, () => new Texture())
scene.traverse(o => { if (o.isMesh) meshes.push(o) })

test('the four blue curtains share one mesh and clear the architraves, centre lights, sills and chair backs', () => {
  const cloth = meshes.filter(m => !m.isInstancedMesh && !m.material.transparent && !m.material.map)
  assert.equal(cloth.length, 1)
  const { position, color } = cloth[0].geometry.attributes
  const point = new Vector3()
  for (const x of [1.65, 3.93]) for (const side of [-1, 1]) {
    const bounds = new Box3()
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i)
      const u = side * (point.x - x)
      if (u < 0 || u > 1) continue
      assert.ok(u > .17 && u < .64 && color.getZ(i) > color.getX(i))
      bounds.expandByPoint(point)
    }
    assert.ok(bounds.min.y > 1.083 && bounds.min.y < 1.15 && bounds.max.y > 2.79)
    assert.ok(bounds.min.z > 3.60 && bounds.max.z < 3.745)
    assert.ok(bounds.max.z - bounds.min.z > .06)
  }
})

test('the bent seat frames in all three rows connect to their feet through the common rail', () => {
  for (const [x, w] of chairRows) {
    const row = meshes.find(m => m.parent.position.x === x && m.parent.position.z === w)
    const parts = []
    row.geometry.computeBoundingBox()
    for (let i = 0; i < row.count; i++) {
      const matrix = new Matrix4()
      row.getMatrixAt(i, matrix)
      parts.push(row.geometry.boundingBox.clone().applyMatrix4(matrix).expandByScalar(.001))
    }
    const supported = parts.filter(p => p.min.y <= 0)
    assert.equal(supported.length, 2)
    for (const part of supported)
      for (const next of parts)
        if (part.intersectsBox(next) && !supported.includes(next)) supported.push(next)
    assert.equal(supported.length, parts.length)
  }
})
