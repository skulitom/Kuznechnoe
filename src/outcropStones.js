import { Matrix4, Vector3 } from 'three'

// Stones narrower than this are drawn from the plain shapes at every distance.
export const rubbleSize = 0.59
// What the dice make of a stone with these matrix elements: its shape, its tone and the water above its foot.
export function stoneLook(e, cut, rand, waterline) {
  const shape = (rand() < (cut ? 0.86 : 0.2) ? 2 : 0) + (rand() < 0.5 ? 1 : 0), water = waterline(e[12], e[14]) - e[13]
  return Math.hypot(e[0], e[2]) < rubbleSize ? [3, 0.62 + 0.66 * rand(), water] : [shape, 0.8 + 0.4 * rand(), water]
}

// The loose stones on the mapped outcrops, as twenty numbers each: the matrix, then cut, shape, tone and water.
// Each outcrop has random numbers of its own. So this needs nothing from the page, and the worker for the ground can do it.
export function outcropStones(outcrops, H, roads, waterline) {
  const rows = []
  let seed
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function add(matrix, cut) {
    const e = matrix.elements
    rows.push(...e, cut, ...stoneLook(e, cut, rand, waterline))
  }
  for (const [x, z, a, size, type] of outcrops) {
    // Continuous bedrock on the two mapped shelves at Maloye Volkovskoye.
    if (x > 1440 && x < 1540 && z > -630 && z < -484 && type === 0) continue
    const cut = type === 1
    seed = (Math.floor(x * 87) ^ Math.imul(Math.floor(z * 97), 5381)) >>> 0
    const count = type === 2 ? 1 : cut ? 6 : 4
    for (let i = 0; i < count; i++) {
      const angle = a + (rand() - 0.5) * (i ? 0.91 : 0.34)
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const length = size * (i ? 0.056 + 0.29 * rand() : cut ? 0.37 + 0.36 * rand() : 0.77 + 0.234 * rand())
      const width = length * (0.44 + 0.44 * rand())
      const h = width * ((cut ? 0.52 : 0.416) + rand() * 0.54)
      const u = i ? (rand() - 0.5) * size * 2.1 : 0,
        v = i ? (rand() - 0.5) * size * 1.45 : 0
      const X = x + c * u - s * v + (type !== 2 ? rand() - 0.5 : 0),
        Z = z + c * v + s * u + (type !== 2 ? rand() - 0.5 : 0)
      if (roads.blocked(X, Z, null, length + 0.42)) continue
      const dx = (H(X + length, Z) - H(X - length, Z)) / (2 * length)
      const dz = (H(X, Z + length) - H(X, Z - length)) / (2 * length)
      const tilt = 0.68
      add(
        new Matrix4().set(
          c * length,
          0,
          -s * width,
          X,
          tilt * length * (c * dx + s * dz),
          h,
          tilt * width * (-s * dx + c * dz),
          H(X, Z) - (cut || type === 2 ? 0.24 : 0.4) * h,
          s * length,
          0,
          c * width,
          Z,
          0,
          0,
          0,
          1,
        ),
        cut ? 1 : 0,
      )
    }
    // Fans of loose fragments around the larger pieces near the cuts.
    if (cut || (type === 0 && rand() < 0.34)) {
      const n = cut ? 10 : 4
      for (let i = 0; i < n; i++) {
        const X = x + size * (rand() - 0.5) * 1.82,
          Z = z + size * (rand() - 0.5) * 1.8
        const r = 0.11 + 0.46 * rand() ** 2
        if (roads.blocked(X, Z, null, r + 0.14)) continue
        const piece = new Matrix4().makeRotationY(6.28 * rand())
        piece.scale(new Vector3(r, r * (0.55 + 0.56 * rand()), r * (0.52 + 0.41 * rand())))
        piece.setPosition(X, H(X, Z) - 0.087 * r, Z)
        add(piece, cut ? 1 : 0)
      }
    }
  }
  return new Float64Array(rows)
}
