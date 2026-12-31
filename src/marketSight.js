import { Box3, Frustum, Matrix4, Sphere, Vector3 } from 'three'
import { rear, salesEnd } from './marketPlan.js'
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
  // Six cartons cost little to draw. A bottle or packet can have
  // hundreds of triangles, so trim those rows a pair at a time.
  const groupSize = (shape.index ?? shape.attributes.position).count >= 180 ? 2 : 6
  const a = mesh.instanceMatrix.array
  let box, group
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
      group = box
    } else if (i - group.start >= groupSize) {
      // A single visible packet near the door can keep an entire row
      // in the picture. Subdivide long rows, keeping short ones intact.
      if (!box.parts) box.parts = [Object.assign(box.clone().expandByScalar(.003), { start: box.start })]
      group = new Box3()
      group.start = i
      box.parts.push(group)
    }
    const dx = w * Math.abs(a[p]) + h * Math.abs(a[p + 4]) + d * Math.abs(a[p + 8])
    const dy = w * Math.abs(a[p + 1]) + h * Math.abs(a[p + 5]) + d * Math.abs(a[p + 9])
    const dz = w * Math.abs(a[p + 2]) + h * Math.abs(a[p + 6]) + d * Math.abs(a[p + 10])
    box.min.min(low.set(x - dx, y - dy, z - dz))
    box.max.max(high.set(x + dx, y + dy, z + dz))
    if (box !== group) {
      group.min.min(low.addScalar(-.003))
      group.max.max(high.addScalar(.003))
    }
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

// The four solid linings in salesFloor enclose the stock. Keep a margin
// inside them and treat the glazed entrance as open from floor to ceiling.
// Local Z points out of the shop. Only use the walls when the whole near
// plane is outside and neither end of the sight line can pass over or under.
const room = new Box3(new Vector3(.25, 0, -rear + .05), new Vector3(salesEnd - .05, 4.8, -.2))
const entrance = new Box3(new Vector3(0, 0, -.2), new Vector3(3.3, 4.8, 0))
function outside({ x, y, z }, clearance) {
  return y > room.min.y && y < room.max.y &&
    (x < -clearance || x > salesEnd + .2 + clearance || z < -rear - .2 - clearance || z > clearance)
}

// Project the ends of a run onto the front wall. Even with the entrance
// in view, a ray to a shelf around the corner has to hit the cladding.
function missesEntrance({ min, max }, { x, z }) {
  const near = (z + .126) / (z - max.z), far = (z + .126) / (z - min.z)
  return x + Math.min(near * (min.x - x), far * (min.x - x)) > entrance.max.x ||
    x + Math.max(near * (max.x - x), far * (max.x - x)) < entrance.min.x
}

export function* marketSight(stock, fixtures, backs, cashiers) {
  const view = new Matrix4(), inverse = new Matrix4(), frustum = new Frustum(), eye = new Vector3()
  for (const mesh of stock) {
    if (!mesh.isInstancedMesh || mesh.count < 16) continue
    const sections = [], whole = new Box3()
    for (let i = 0; i < mesh.count; i += 512) {
      yield
      runs(mesh, sections, whole, i, Math.min(i + 512, mesh.count))
    }
    mesh.boundingSphere = whole.getBoundingSphere(new Sphere())
    trim(mesh, whole, sections)
  }
  for (const body of cashiers) {
    // Keep the seated body, turning head, eyes and scanning arm together.
    // Their full reach fits within a metre of the seat in either direction.
    const bounds = new Box3(new Vector3(-1, 0, -1), new Vector3(1, 2.1, 1)).translate(body.position)
    body.traverse(mesh => trim(mesh, bounds, []))
  }
  function trim(mesh, whole, sections) {
    const enclosed = room.containsBox(whole)
    let full
    // Only trim the tail. No new draws, reordering or uploads, and each
    // item still has its original place for the hand and the price tag.
    mesh.onBeforeRender = (renderer, scene, camera) => {
      full = mesh.count
      if (!camera.isPerspectiveCamera || renderer.getRenderTarget() || scene.overrideMaterial || !scene.matrixWorldAutoUpdate) return
      // Stock runs and cashier bounds are both in the room's coordinates.
      view.multiplyMatrices(camera.matrixWorldInverse, fixtures.matrixWorld)
      eye.setFromMatrixPosition(inverse.copy(view).invert())
      const lens = camera.projectionMatrix.elements
      frustum.setFromProjectionMatrix(view.premultiply(camera.projectionMatrix), camera.coordinateSystem, camera.reversedDepth)
      const clearance = .05 + camera.near * Math.hypot(1, (1 + Math.abs(lens[8])) / lens[0], (1 + Math.abs(lens[9])) / lens[5])
      // On software all programs are required from the first picture.
      // Elsewhere a wall may still be waiting for its shader.
      const solid = mesh !== fixtures && fixtures.visible && fixtures.material.visible &&
        fixtures.layers.test(camera.layers) && (renderer.software || alreadyDrawn(renderer, fixtures))
      const street = solid && outside(eye, clearance)
      const closed = street && (eye.z <= -.126 || !frustum.intersectsBox(entrance))
      if (street && enclosed && (closed || missesEntrance(whole, eye))) {
        mesh.count = 0
        return
      }
      // Only open a section if it might be visible. If every smaller
      // group was hidden, continue with the preceding section.
      function trimEnd(boxes) {
        for (let j = boxes.length - 1; j >= 0; j--) {
          const box = boxes[j]
          if (box.start >= full) continue
          // A batch may straddle a wall even when its last runs are indoors.
          const blocked = street && (enclosed || room.containsBox(box)) && (closed || missesEntrance(box, eye))
          if (!blocked && frustum.intersectsBox(box) && !(solid && behind(box, eye, clearance, backs)) &&
              (!box.parts || trimEnd(box.parts))) return true
          mesh.count = box.start
        }
        return false
      }
      trimEnd(sections)
    }
    mesh.onAfterRender = () => { mesh.count = full }
  }
}
