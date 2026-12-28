import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { installMarket } from '../src/marketInterior.js'
import { shopPosition } from '../src/marketPlan.js'
import { marketWalls } from '../src/marketWalls.js'
import { shopFloor } from '../src/novostroyekPlan.js'
import { exteriorScenery, ridgeCulling } from '../src/ridgeCulling.js'

function point(u, d, height = 1.77) {
  const [x, z] = shopPosition(u, d)
  return new T.Vector3(x, shopFloor + height, z)
}
const batch = (centre, size = 1) => new T.Box3().setFromCenterAndSize(centre, new T.Vector3(size, size, size))
const camera = () => new T.PerspectiveCamera(74, 16 / 9, .12, 1200)

test('only a furnished view missing the whole glass entrance can skip the outdoor scene', () => {
  const scene = new T.Scene(), texture = () => new T.Texture()
  const shop = installMarket(scene, texture, texture(), { lemonade: texture(), korochki: texture() })
  const road = new T.Mesh(), lens = camera(), player = new T.Mesh()
  scene.add(road, lens)
  const exterior = exteriorScenery(scene)
  scene.add(player)
  let target = null
  const renderer = { getRenderTarget: () => target }
  const cull = ridgeCulling(scene, renderer, new T.DirectionalLight(), new Int16Array(201 ** 2), [], exterior)
  const eye = lens.position.copy(point(1.7, 3.4))
  const enclosure = shop(eye, { mode: 'walk', x: eye.x, z: eye.z }, 0)
  const { walls, tiles } = enclosure
  assert.ok(tiles.isMesh && !tiles.material.transparent && walls.isInstancedMesh)
  const look = (at, ready = true) => {
    lens.lookAt(at)
    scene.updateMatrixWorld()
    cull(eye, 720, 1, null, ready ? lens : null)
    return cull.land.hiddenScenery(lens)
  }
  const aisle = point(1.7, 12)
  assert.equal(look(aisle, false), null, 'missing floor, walls or shader')
  const hidden = look(aisle)
  assert.ok(hidden.has(road))
  for (const mesh of [walls, tiles, player, ...shop.furnish().children]) assert.ok(!hidden.has(mesh))
  assert.equal(cull.land.hiddenScenery(camera()), null)
  target = {}
  assert.equal(cull.land.hiddenScenery(lens), null)
  target = null
  assert.equal(look(point(1.7, -3)), null, 'turn in place toward the doors')
  assert.equal(look(point(5, 1)), null, 'the doorway is still at the side of the picture')
  assert.equal(look(aisle), hidden)
  for (const p of [point(1.7, -.8), point(1.7, .32), point(.38, 8), point(8, 17.5),
    point(2, 6, .29), point(2, 6, 4.72), point(2, 6, 5.5)]) {
    eye.copy(p)
    assert.equal(look(aisle), null, 'outside or near plane can clip a surface')
  }
  eye.copy(point(1.7, 3.4))
  assert.equal(look(aisle), hidden)
  lens.near = 2
  lens.updateProjectionMatrix()
  assert.equal(look(aisle), null, 'lens can change without moving')
})

test('a street batch hidden by the supermarket stays behind a real wall from every cached eye', () => {
  const scene = new T.Scene(), texture = () => new T.Texture()
  const shop = installMarket(scene, texture, texture(), { lemonade: texture(), korochki: texture() })
  const inside = shop.furnish(), walls = [], matrix = new T.Matrix4()
  scene.updateMatrixWorld(true)
  const local = inside.matrixWorld.clone().invert()
  // Read the actual uninterrupted opaque linings, excluding shelves,
  // roof, window decorations, glass and the two sets of sliding doors.
  for (const mesh of inside.children) {
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry' || mesh.material.transparent) continue
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const m = matrix.elements
      if (m[5] > 4.8 && Math.max(m[0], m[10]) > 15 && [1, 2, 4, 6, 8, 9].every(k => !m[k]))
        walls.push(mesh.geometry.boundingBox.clone().applyMatrix4(matrix))
    }
  }
  assert.equal(walls.length, 4)
  const lens = camera(), check = marketWalls(), ray = new T.Ray(), hit = new T.Vector3()
  const corners = Array.from({ length: 8 }, () => new T.Vector3())
  const offsets = [[0, 0, 0], [.14, 0, 0], [-.14, 0, 0], [0, 0, .14], [0, 0, -.14], [0, .14, 0], [0, -.14, 0]]
  function blocks(wall) {
    return corners.every(corner => {
      const distance = ray.direction.subVectors(corner, ray.origin).length()
      ray.direction.normalize()
      if (!ray.intersectBox(wall, hit)) return false
      const depth = hit.distanceTo(ray.origin)
      return depth > lens.near && depth < distance
    })
  }
  for (const [u, d] of [[1.7, -8.6], [15, -8.6], [-6, 8], [10, 22], [33, 8]]) {
    const eye = lens.position.copy(point(u, d))
    check.update(eye, lens)
    let hidden = 0
    for (let i = 0; i < 120; i++) for (const [distance, height, size] of [[38, 1.77, .4], [115, -8, 3], [115, 14, 3]]) {
      const angle = i * Math.PI / 60
      const box = batch(point(u + distance * Math.cos(angle), d + distance * Math.sin(angle), height), size)
      if (!check.hidden(box)) continue
      hidden++
      // A world-axis-aligned batch has rotated corners in shop coordinates.
      for (let j = 0; j < 8; j++) corners[j].set((j & 1 ? box.max : box.min).x,
        (j & 2 ? box.max : box.min).y, (j & 4 ? box.max : box.min).z).applyMatrix4(local)
      for (const offset of offsets) {
        ray.origin.fromArray(offset).add(eye).applyMatrix4(local)
        assert.ok(walls.some(blocks), 'uncovered batch from ' + [u, d] + ' at bearing ' + i * 3)
      }
    }
    assert.ok(hidden > 0, 'some street scenery screened from ' + [u, d])
  }
})

test('the doorway, roof and near side of the shop stay visible and camera changes invalidate the screen', () => {
  const lens = camera(), check = marketWalls(), eye = lens.position.copy(point(15, -8.6))
  const far = batch(point(15, 80))
  assert.ok(!check.hidden(far))
  assert.ok(check.update(eye, lens))
  assert.ok(check.hidden(far))
  assert.ok(!check.update(eye, lens))
  for (const p of [point(15, -2), point(15, 3, 6.7), point(15, 3, -3), point(-60, 10)]) {
    assert.ok(!check.hidden(batch(p)))
    assert.ok(!check.hidden(far.clone().expandByPoint(p)), 'keep a batch with a visible corner')
  }
  assert.ok(check.update(eye, null))
  assert.ok(!check.hidden(far))
  assert.ok(!check.update(eye, null))
  check.update(eye.copy(point(1.7, -8.6)), lens)
  for (const u of [.4, 1.7, 3]) assert.ok(!check.hidden(batch(point(u, 2), .1)), 'through the entrance')
  // Aim across the corner so the rear panel cannot also cover the batch.
  const oblique = batch(point(115, 40))
  assert.ok(check.update(eye.copy(point(15, -2)), lens))
  assert.ok(check.hidden(oblique))
  assert.ok(!check.update(eye.copy(point(15, -1.86)), lens))
  assert.ok(check.update(eye.copy(point(15, -.02)), lens))
  assert.ok(!check.hidden(oblique), 'the near plane can clip the front wall')
  assert.ok(check.update(eye.copy(point(15, -2)), lens))
  lens.near = 2
  lens.updateProjectionMatrix()
  assert.ok(check.update(eye, lens))
  assert.ok(!check.hidden(oblique), 'a longer near plane invalidates cached answers')
  assert.ok(check.update(eye.copy(point(15, -2, 6.2)), lens))
  assert.ok(!check.hidden(far), 'looking over the roof')
})
