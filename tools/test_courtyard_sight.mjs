import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { courtyardSight } from '../src/courtyardSight.js'
import { ridgeCulling } from '../src/ridgeCulling.js'
import { stairBay, stairEntry, stairPoint } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'

function point(u, w, h = 1.65) {
  const [x, z] = stairPoint(u, w)
  return new T.Vector3(x, stairBay.sill + h, z)
}
const box = p => new T.Box3(p, p)

test('the yard screen keeps the building, its ends and anything reaching above or below it', () => {
  const court = courtyardSight(), behind = point(3.435, -200)
  assert.ok(court.update(point(3.435, 6.7)))
  assert.ok(court.hidden(box(behind)))
  for (const p of [point(3.435, -13), point(170, -200), point(-400, -200),
    point(3.435, -200, 80), point(3.435, -200, -40)]) {
    assert.ok(!court.hidden(box(p)))
    assert.ok(!court.hidden(box(behind).clone().expandByPoint(p)))
  }
  assert.ok(!court.update(point(3.55, 6.7)))
  assert.ok(court.update(point(3.55, 6.7, 2)))
  assert.ok(court.update(point(3.55, -5, 5)))
  assert.ok(!court.hidden(box(behind)))
  assert.ok(!court.update(point(3.55, 2)))
})

test('the poster and the approach to the front door still have the building behind them', () => {
  const court = courtyardSight()
  const street = box(point(.72, -200))
  for (const [u, w] of [[-.91, 1.27], [.72, 1.2], [1.42, 2.45]]) {
    assert.ok(court.update(point(u, w)))
    assert.ok(court.hidden(street))
    assert.ok(!court.hidden(box(point(u, -4))), 'keep the stairs')
    assert.ok(!court.hidden(box(point(u, 50))), 'keep the view back into the yard')
    assert.ok(!court.hidden(box(point(u, -200, 95))), 'keep the view above the roof')
  }
  assert.ok(court.update(point(.72, .4)))
  assert.ok(!court.hidden(street), 'the camera can cross the doorway')
  assert.ok(!court.update(point(3, 1.4)), 'stay clear of the recesses beside the entrance')
})

test('rays hidden through the open front door meet actual stairwell walls', () => {
  const hall = stairwell(new T.Scene(), () => new T.Texture()).furnish.at.parent
  // Square-on opaque boxes in the hall, excluding both moving doors.
  const matrix = new T.Matrix4(), boxes = []
  for (const mesh of hall.children) {
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry' || mesh.material.transparent) continue
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      if ([1, 2, 4, 6, 8, 9].every(k => !matrix.elements[k])) boxes.push(mesh.geometry.boundingBox.clone().applyMatrix4(matrix))
    }
  }
  const court = courtyardSight(), ray = new T.Ray(), far = new T.Vector3()
  let hidden = 0, close = 0
  for (const [u, w] of [[-2, 6.7], [.72, 6.7], [3.435, 6.7], [-.91, 1.27], [.72, 1.2]]) {
    court.update(point(u, w))
    for (const off of [-.11, .11]) for (let i = 0; i <= 10; i++) for (let j = 1; j < 16; j++) {
      ray.origin.set(u + off, 1.73, w)
      ray.direction.set(stairEntry.x + (i / 10 - .5) * stairEntry.width, stairEntry.height * j / 16, 0).sub(ray.origin).normalize()
      ray.at(200, far)
      if (!court.hidden(box(point(far.x, far.z, far.y)))) continue
      if (w < 2.5) close++
      else hidden++
      assert.ok(boxes.some(b => ray.intersectsBox(b)))
    }
  }
  assert.ok(hidden > 100)
  assert.ok(close > 0)
})

test('a courtyard step invalidates cached terrain visibility before the next ridge scan', () => {
  const update = ridgeCulling(new T.Scene(), { getRenderTarget: () => null }, new T.DirectionalLight(), new Int16Array(201 ** 2))
  const terrain = new T.Box3(new T.Vector3(2000, -6, 0), new T.Vector3(2400, 46, 400))
  update(point(3.435, 6.7))
  assert.ok(update.land.hidden(terrain, {}))
  const revision = update.land.revision
  update(point(3.5, 6.7))
  assert.equal(update.land.revision, revision)
  update(point(3.7, 6.7))
  assert.notEqual(update.land.revision, revision)
  update(point(.72, 1))
  assert.ok(!update.land.hidden(terrain, {}))
})
