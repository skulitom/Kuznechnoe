import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flatDepth, flatStep, rooms, windowSpans } from '../src/flatPlan.js'
import { flatSight } from '../src/flatSight.js'
import { ridgeCulling } from '../src/ridgeCulling.js'
import { cullByBox } from '../src/spatialBatches.js'
import { halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'

function point(u, d, y = 1.62) {
  const [x, z] = stairPoint(u + halfWidth, -flatDepth - d)
  return new T.Vector3(x, stairBay.sill + flatStep * rise + y, z)
}
const camera = () => new T.PerspectiveCamera(73, 16 / 9, .12, 4300)

test('every rejected direction from a furnished room meets the opaque boxes of the flat', () => {
  const scene = new T.Scene(), update = stairwell(scene, () => new T.Texture())
  update(point(4.75, 4.9), { season: 3, timeOfDay: 'night' }, 0)
  const walls = update.furnish.at.wallBoxes
  // Keep just the square-on boxes, in the coordinates of the actual model.
  const matrix = new T.Matrix4(), boxes = []
  walls.geometry.computeBoundingBox()
  for (let i = 0; i < walls.count; i++) {
    walls.getMatrixAt(i, matrix)
    if ([1, 2, 4, 6, 8, 9].every(k => !matrix.elements[k])) boxes.push(walls.geometry.boundingBox.clone().applyMatrix4(matrix))
  }
  const lens = camera(), flat = flatSight(), ray = new T.Ray()
  for (const name of ['living', 'nyusha', 'balcony', 'cactus', 'kitchen', 'computer']) {
    const [l, a, r, b] = rooms[name], u = (l + r) / 2, d = (a + b) / 2
    assert.ok(flat.update(point(u, d), lens))
    let hidden = 0
    for (let i = 0; i < 180; i++) {
      const x = Math.cos(i * Math.PI / 90), z = Math.sin(i * Math.PI / 90)
      // Start near the edge of the area for which these answers still hold.
      const from = u + .08, depth = d - .08
      const far = point(from + 100 * x, depth + 100 * z)
      if (!flat.hidden(new T.Box3(far, far))) continue
      hidden++
      for (const pitch of [-1, 0, 1]) {
        ray.origin.set(from, 1.62, -depth)
        ray.direction.set(x, pitch, -z).normalize()
        assert.ok(boxes.some(box => ray.intersectsBox(box)), name + ' at ' + i)
      }
    }
    assert.ok(hidden >= 20, name)
  }
})

test('both jambs of every window stay in view, even after moving toward a corner', () => {
  const lens = camera(), flat = flatSight()
  for (const [name, { from, to }] of Object.entries(windowSpans)) {
    const [l, a, r, b] = rooms[name], u = (l + r) / 2, d = (a + b) / 2
    flat.update(point(u, d), lens)
    for (const side of [-1, 1]) for (const end of [from, to]) {
      const here = point(u + .11 * side, d)
      assert.equal(flat.update(here, lens), false)
      const far = here.clone().lerp(point(...end), 150)
      assert.ok(!flat.hidden(new T.Box3(far, far)), name)
    }
  }
})

test('room walls affect only the walking camera and expire on moving or clipping a wall', () => {
  const scene = new T.Scene(), lens = camera(), sun = new T.DirectionalLight()
  const eye = lens.position.copy(point(4.75, 4.9)), far = point(125, 4.9)
  const box = new T.Box3().setFromCenterAndSize(far, new T.Vector3(1, 4, 1))
  const mesh = new T.Mesh()
  mesh.matrixAutoUpdate = false
  cullByBox(mesh, box)
  scene.add(mesh)
  lens.lookAt(far)
  lens.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse))
  sun.shadow.getFrustum().copy(frustum)
  let target = null
  const update = ridgeCulling(scene, { getRenderTarget: () => target }, sun, new Int16Array(201 ** 2))
  const draw = camera => update(eye, 720, 1, camera)
  draw()
  assert.ok(mesh.intersectsFrustum(frustum))
  draw(lens)
  assert.ok(!mesh.intersectsFrustum(frustum) && update.land.hidden(box, mesh))
  assert.ok(mesh.intersectsFrustum(sun.shadow.getFrustum()))
  target = {}
  assert.ok(mesh.intersectsFrustum(frustum))
  assert.equal(update.land.revision, 0)
  target = null
  assert.ok(!update.land.hidden(new T.Box3(eye, eye), mesh))
  const revision = update.land.revision
  eye.copy(point(4.85, 4.9))
  draw(lens)
  assert.equal(update.land.revision, revision)
  eye.copy(point(5, 4.9))
  draw(lens)
  assert.notEqual(update.land.revision, revision)
  lens.near = 1
  draw(lens)
  assert.ok(mesh.intersectsFrustum(frustum), 'the near plane could cut the plaster')
  lens.near = .12
  draw(lens)
  assert.ok(!mesh.intersectsFrustum(frustum))
  draw()
  assert.ok(mesh.intersectsFrustum(frustum), 'no furniture yet')
})
