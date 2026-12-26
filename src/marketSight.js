import { Box3, Frustum, Matrix4, Sphere, Vector3 } from 'three'
import { alreadyDrawn } from './sameAgain.js'

// The shelves are filled in order, so neighbours in each instance buffer
// tend to lie close together. Keep a box around short runs of them. Taking
// an item away can only shrink its box, and returning it restores its pose.
function runs(mesh, sections, whole, start, end) {
  const shape = mesh.geometry
  if (!shape.boundingBox) shape.computeBoundingBox()
  const { min, max } = shape.boundingBox
  const height = (max.y + min.y) * .5
  const w = Math.max(-min.x, max.x), h = (max.y - min.y) * .5, d = Math.max(-min.z, max.z)
  const a = mesh.instanceMatrix.array
  let box
  const low = new Vector3(), high = new Vector3()
  for (let i = start; i < end; i++) {
    const p = i * 16
    // Transform the centre and the three half-edges of a package.
    const x = a[p + 12] + height * a[p + 4], y = a[p + 13] + height * a[p + 5], z = a[p + 14] + height * a[p + 6]
    if (!box || i - box.start >= 48 || Math.abs(x - box.max.x) > 3 || Math.abs(z - box.max.z) > 3) {
      if (box) whole.union(box.expandByScalar(.003))
      box = new Box3()
      box.start = i
      sections.push(box)
    }
    const dx = w * Math.abs(a[p]) + h * Math.abs(a[p + 4]) + d * Math.abs(a[p + 8])
    const dy = w * Math.abs(a[p + 1]) + h * Math.abs(a[p + 5]) + d * Math.abs(a[p + 9])
    const dz = w * Math.abs(a[p + 2]) + h * Math.abs(a[p + 6]) + d * Math.abs(a[p + 10])
    box.min.min(low.set(x - dx, y - dy, z - dz))
    box.max.max(high.set(x + dx, y + dy, z + dz))
  }
  whole.union(box.expandByScalar(.003))
}

// The solid back of a shelf hides an entire run only if every ray to it
// passes through the panel. Both ends of the run in X give the limiting
// fractions along those rays. Leave a border all round and stay clear of
// the near plane, even at the corners of a wide picture.
function behind({ min, max }, { x, y, z }, clearance, backs) {
  for (const wall of backs) {
    const dx = wall.x - x
    if (!(dx > clearance && min.x > wall.x + .05 || dx < -clearance && max.x < wall.x - .05)) continue
    if (y < wall.bottom || min.y < wall.bottom || y > wall.top || max.y > wall.top) continue
    const a = dx / (min.x - x), b = dx / (max.x - x)
    const low = min.z - z, high = max.z - z
    if (z + Math.min(a * low, b * low) > wall.low && z + Math.max(a * high, b * high) < wall.high) return true
  }
  return false
}

export function* marketSight(stock, fixtures, backs) {
  const view = new Matrix4(), inverse = new Matrix4(), frustum = new Frustum(), eye = new Vector3()
  for (const mesh of stock) {
    if (!mesh.isInstancedMesh || mesh.count < 16) continue
    const sections = [], whole = new Box3()
    for (let i = 0; i < mesh.count; i += 512) {
      yield
      runs(mesh, sections, whole, i, Math.min(i + 512, mesh.count))
    }
    mesh.boundingSphere = whole.getBoundingSphere(new Sphere())
    let full
    // Only trim the tail. No new draws, reordering or uploads, and each
    // item still has its original place for the hand and the price tag.
    mesh.onBeforeRender = (renderer, scene, camera) => {
      full = mesh.count
      if (!camera.isPerspectiveCamera || renderer.getRenderTarget() || scene.overrideMaterial) return
      view.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld)
      eye.setFromMatrixPosition(inverse.copy(view).invert())
      const lens = camera.projectionMatrix.elements
      frustum.setFromProjectionMatrix(view.premultiply(camera.projectionMatrix), camera.coordinateSystem, camera.reversedDepth)
      const clearance = .05 + camera.near * Math.hypot(1, (1 + Math.abs(lens[8])) / lens[0], (1 + Math.abs(lens[9])) / lens[5])
      const solid = mesh !== fixtures && fixtures.visible && fixtures.material.visible &&
        fixtures.layers.test(camera.layers) && alreadyDrawn(renderer, fixtures)
      for (let i = sections.length - 1; i >= 0; i--) {
        const box = sections[i]
        if (box.start >= full) continue
        if (frustum.intersectsBox(box) && !(solid && behind(box, eye, clearance, backs))) break
        mesh.count = box.start
      }
    }
    mesh.onAfterRender = () => { mesh.count = full }
  }
}
