import { blockCorners, blockIndex, cragBlocks, lipDrop } from './cragBlocks.js'

// The rock of the cliffs exactly as it is drawn close by. Boots stand on these ledges, hands
// take hold of these edges and nobody passes through the bulge of a block. Everything is
// worked out where somebody is, and kept for the next step there.
const { PI, abs, cos, floor: whole, max, min, sin } = Math

// What a face is made of, for whoever climbs it.
export const natural = 1, quarried = 2, turf = 3, bark = 4, cord = 5, iron = 6

export function cragField(plan, blocks = cragBlocks(plan)) {
  const shaped = new Map(), squares = new Map()
  function shape(i) {
    let b = shaped.get(i)
    if (b) return b
    if (shaped.size > 800) shaped.clear()
    const at = blockCorners(blocks, i), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    for (let k = 0; k < at.length; k++) {
      low[k % 3] = min(low[k % 3], at[k])
      high[k % 3] = max(high[k % 3], at[k])
    }
    shaped.set(i, b = { at, low, high })
    return b
  }
  // A block lies within its three axes, and its broken front sticks out by 64 cm at most. So most of
  // those around need not be shaped to know that they are too far away.
  function apart(i, x0, z0, x1, z1) {
    const { matrix: m } = blocks, k = 16 * i
    const x = abs(m[k]) + abs(m[k + 4]) + abs(m[k + 8]) + .65, z = abs(m[k + 2]) + abs(m[k + 6]) + abs(m[k + 10]) + .65
    return m[k + 12] - x > x1 || m[k + 12] + x < x0 || m[k + 14] - z > z1 || m[k + 14] + z < z0
  }
  // Hands over three corners and the material of every face in a box, against the clock as seen
  // from outside.
  function faces(x0, y0, z0, x1, y1, z1, add) {
    plan.around(x0, z0, x1, z1, c => {
      const kind = c.cut ? quarried : natural
      for (let i = blocks.first[c.index]; i < blocks.first[c.index + 1]; i++) {
        if (apart(i, x0, z0, x1, z1)) continue
        const { at, low, high } = shape(i)
        if (low[0] > x1 || high[0] < x0 || low[1] > y1 || high[1] < y0 || low[2] > z1 || high[2] < z0) continue
        for (let k = 0; k < blockIndex.length; k += 3) {
          const a = 3 * blockIndex[k], b = 3 * blockIndex[k + 1], d = 3 * blockIndex[k + 2]
          if (min(at[a], at[b], at[d]) > x1 || max(at[a], at[b], at[d]) < x0 ||
              min(at[a + 1], at[b + 1], at[d + 1]) > y1 || max(at[a + 1], at[b + 1], at[d + 1]) < y0 ||
              min(at[a + 2], at[b + 2], at[d + 2]) > z1 || max(at[a + 2], at[b + 2], at[d + 2]) < z0) continue
          add(at[a], at[a + 1], at[a + 2], at[b], at[b + 1], at[b + 2], at[d], at[d + 1], at[d + 2], kind)
        }
      }
      if (c.top < y0 - 1 || c.top - 3 > y1) return
      const { rings } = plan.strip(c), over = c.cut || c.bald ? kind : turf, drop = lipDrop(plan, blocks, c)
      for (let i = 1; i < rings.length; i++) for (let j = 0; j < 5; j++) {
        const p = rings[i - 1][j], q = rings[i][j], r = rings[i - 1][j + 1], s = rings[i][j + 1]
        if (min(p[0], q[0], r[0], s[0]) > x1 || max(p[0], q[0], r[0], s[0]) < x0 ||
            min(p[2], q[2], r[2], s[2]) > z1 || max(p[2], q[2], r[2], s[2]) < z0) continue
        add(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2], over)
        add(r[0], r[1], r[2], q[0], q[1], q[2], s[0], s[1], s[2], over)
        if (j || !drop) continue
        add(p[0], p[1], p[2], p[0], p[1] - drop, p[2], q[0], q[1], q[2], kind)
        add(q[0], q[1], q[2], p[0], p[1] - drop, p[2], q[0], q[1] - drop, q[2], kind)
      }
    })
  }
  // The blocks over one square metre, as planes that give a height for each point below them.
  function square(i, j) {
    const planes = []
    if ([-0.7, 1.7].some(a => [-0.7, 1.7].some(b => plan.near(i + a, j + b)))) {
      plan.around(i, j, i + 1, j + 1, c => {
        for (let n = blocks.first[c.index]; n < blocks.first[c.index + 1]; n++) {
          if (apart(n, i, j, i + 1, j + 1)) continue
          const { at, low, high } = shape(n)
          if (low[0] > i + 1 || high[0] < i || low[2] > j + 1 || high[2] < j) continue
          for (let k = 0; k < blockIndex.length; k += 3) {
            const a = 3 * blockIndex[k], b = 3 * blockIndex[k + 1], d = 3 * blockIndex[k + 2]
            const x = at[a], z = at[a + 2], bx = at[b] - x, bz = at[b + 2] - z, dx = at[d] - x, dz = at[d + 2] - z
            // Seen from above, the faces that look up run against the clock.
            const det = bx * dz - bz * dx
            if (det > -1e-7 || x + min(0, bx, dx) > i + 1 || x + max(0, bx, dx) < i || z + min(0, bz, dz) > j + 1 || z + max(0, bz, dz) < j) continue
            planes.push(x, z, at[a + 1], at[b + 1] - at[a + 1], at[d + 1] - at[a + 1], dz / det, -dx / det, -bz / det, bx / det)
          }
        }
        // The turf from one column to the next as it is drawn. Where the face bends the columns
        // leave a wedge between them that nobody may fall through.
        const { rings } = plan.strip(c)
        for (let n = 1; n < rings.length; n++) for (let k = 0; k < 5; k++) {
          const p = rings[n - 1][k], q = rings[n][k], r = rings[n - 1][k + 1], s = rings[n][k + 1]
          for (const [[x, y, z], e, f] of [[p, q, r], [r, q, s]]) {
            const bx = e[0] - x, bz = e[2] - z, dx = f[0] - x, dz = f[2] - z, det = bx * dz - bz * dx
            if (det > -1e-7 || x + min(0, bx, dx) > i + 1 || x + max(0, bx, dx) < i || z + min(0, bz, dz) > j + 1 || z + max(0, bz, dz) < j) continue
            planes.push(x, z, y, e[1] - y, f[1] - y, dz / det, -dx / det, -bz / det, bx / det)
          }
        }
      })
    }
    return planes.length ? Float64Array.from(planes) : null
  }
  // The highest block over a point, or minus infinity.
  function top(x, z) {
    const i = whole(x), j = whole(z), key = (i + 4096) * 8192 + j + 4096
    let planes = squares.get(key)
    if (planes === undefined) {
      if (squares.size > 6000) squares.clear()
      squares.set(key, planes = square(i, j))
    }
    let y = -Infinity
    if (planes) for (let k = 0; k < planes.length; k += 9) {
      const a = x - planes[k], b = z - planes[k + 1]
      const u = a * planes[k + 5] + b * planes[k + 6], v = a * planes[k + 7] + b * planes[k + 8]
      if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) y = max(y, planes[k + 2] + u * planes[k + 3] + v * planes[k + 4])
    }
    return y
  }
  // The surface a boot meets from above: ledges, the lip and the ground on either side.
  function level(x, z, ground) {
    const rock = top(x, z)
    return max(ground, plan.near(x, z) ? plan.crest(x, z) : -Infinity, rock)
  }
  // A tree on a cliff stands where its roots have rock or soil all round, and never half over the
  // edge of a block. This is the nearest such place, up to a metre away. `H` is the ground.
  function foothold(x, z, H) {
    if (!plan.front(x, z)) return [x, z]
    const firm = (x, z) => {
      const y = level(x, z, H(x, z)) - .5
      for (let k = 0; k < 8; k++) {
        const a = x + .32 * cos(k * PI / 4), b = z + .32 * sin(k * PI / 4)
        if (level(a, b, H(a, b)) < y) return false
      }
      return true
    }
    if (firm(x, z)) return [x, z]
    for (const r of [.25, .5, .75, 1]) for (let k = 0; k < 12; k++) {
      const a = x + r * cos(k * PI / 6), b = z + r * sin(k * PI / 6)
      if (firm(a, b)) return [a, b]
    }
    return [x, z]
  }
  return {
    faces, top, blocks, level, foothold,
    near: (x, z) => plan.near(x, z),
  }
}
