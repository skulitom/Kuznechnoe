import * as T from 'three'
import { signedArea, wildPonds } from './pondPlan.js'

// Reflector faces along local +Z. Rotating it onto the ground turns (x, -z, height)
// into (x, height, z), with height measured from the main lake's mirror plane.
const contour = ring => ring.map(([x, z]) => new T.Vector2(x, -z))

export function lakeGeometry(lakes) {
  const positions = [], indices = []
  const mainLevel =
    lakes.find(([, ring]) => ring.some(([x, z]) => x > 1100 && x < 1350 && z > 440 && z < 650))?.[0] ?? 12
  for (const [level, outer, holes] of lakes) {
    const path = contour(outer), cuts = holes.map(contour)
    const start = positions.length / 3
    const faces = T.ShapeUtils.triangulateShape(path, cuts)
    for (const ring of [path, ...cuts]) for (const p of ring) positions.push(p.x, p.y, level - mainLevel)
    for (const [a, b, c] of faces) indices.push(start + a, start + b, start + c)
  }
  for (const [level, ring] of wildPonds(lakes)) extendBank(positions, indices, ring, level - mainLevel)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  return { geometry, mainLevel }
}

// Let the water reach a little way under the banks, so that the ground draws the edge.
// Each side adds a strip and a triangle to meet the next strip at the corner.
function extendBank(positions, indices, ring, height) {
  const reach = signedArea(ring) > 0 ? 2.6 : -2.6
  for (const [i, [x, z]] of ring.entries()) {
    const [u, v] = ring[(i + 1) % ring.length], [a, b] = ring[(i + 2) % ring.length]
    const length = Math.hypot(u - x, v - z) || 1, next = Math.hypot(a - u, b - v) || 1
    const nx = (v - z) / length * reach, nz = (x - u) / length * reach
    const start = positions.length / 3
    positions.push(
      x, -z, height,
      u, -v, height,
      u + nx, -(v + nz), height,
      x + nx, -(z + nz), height,
      u + (b - v) / next * reach, -(v + (u - a) / next * reach), height,
    )
    face(start, start + 1, start + 2)
    face(start, start + 2, start + 3)
    face(start + 1, start + 4, start + 2)
  }

  // Both windings occur on the map. Skip collapsed corners and always face the sky.
  function face(i, j, k) {
    const a = 3 * i, b = 3 * j, c = 3 * k
    const up = (positions[b] - positions[a]) * (positions[c + 1] - positions[a + 1]) -
      (positions[b + 1] - positions[a + 1]) * (positions[c] - positions[a])
    if (up) indices.push(i, up > 0 ? j : k, up > 0 ? k : j)
  }
}
