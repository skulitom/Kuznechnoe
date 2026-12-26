import { roadSections } from './paving.js'

// Metre stones. Keep the two mitres at a corner parallel, separated by
// a narrow joint. Only the stones abutting the bend need a sloping cut.
export function kerbLayer({ H, V, solid, cover, rand }) {
  let laid = 0
  const cap = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]
  return kerb => {
    const route = roadSections(kerb, .075)
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i]
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
      const n = Math.max(1, Math.round(length))
      const square = { nx: -dz / length, nz: dx / length }
      const gap = Math.min(.006 / length, .1)
      for (let j = 0; j < n; j++) {
        const top = rand() < .16 ? .2 : .235
        // A dressed arris on each side of the walking surface. Follow
        // the grade at each end; the few settled stones retain their drop.
        const edge = (t, normal) => {
          const x = a.x + dx * t, z = a.z + dz * t, base = H(x, z)
          const point = (off, h) => V(x + off * normal.nx, base + h, z + off * normal.nz)
          return [point(.075, -.06), point(.075, top - .016), point(.061, top),
            point(-.061, top), point(-.075, top - .016), point(-.075, -.06)]
        }
        const p = edge(j / n + gap, j ? square : a)
        const q = edge((j + 1) / n - gap, j + 1 < n ? square : b)
        const side = [0x98948a, 0x8f8b81, 0xa19c91][laid++ % 3]
        for (let k = 0; k < 5; k++) {
          const face = [p[k], q[k], q[k + 1], p[k + 1]]
          if (k === 2) cover(face, 0xd2cec4)
          else solid.face(face, k === 1 || k === 3 ? 0xbab6aa : side)
        }
        // Close the dark joint as well as both exposed driveway ends.
        solid.face(p, j || i > 1 ? 0x736f65 : side, null, cap)
        solid.face(q.reverse(), j + 1 < n || i + 1 < route.length ? 0x736f65 : side, null, cap)
      }
    }
  }
}
