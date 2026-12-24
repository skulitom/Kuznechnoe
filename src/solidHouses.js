import solid from './solidHouses.json' with { type: 'json' }

// Houses that hide what is behind them, and up to how many metres above the ground nothing gets
// past them: no gate, no shop window, no gap under the eaves. This was measured in the finished
// town by tools/solid_houses.py. A house with a nought, or that is not in the list, hides nothing.

// The walls of a house, a little way in, so that a line of sight along the plaster still counts
// as going past it.
function inset(ring, by) {
  const points = ring.filter(([x, z], i) => Math.hypot(x - ring[(i + 1) % ring.length][0], z - ring[(i + 1) % ring.length][1]) > .05), n = points.length
  const area = points.reduce((sum, [x, z], i) => sum + x * points[(i + 1) % n][1] - z * points[(i + 1) % n][0], 0), side = by * Math.sign(area)
  return points.map(([x, z], i) => {
    const [ax, az] = points[(i + n - 1) % n], [bx, bz] = points[(i + 1) % n], a = Math.hypot(x - ax, z - az), b = Math.hypot(bx - x, bz - z)
    // The normals of both walls, and the corner that lies as far from one as from the other.
    const ux = -(z - az) / a, uz = (x - ax) / a, vx = -(bz - z) / b, vz = (bx - x) / b, k = side / Math.max(.3, 1 + ux * vx + uz * vz)
    return [x + (ux + vx) * k, z + (uz + vz) * k]
  })
}
// `H` is the height of the ground.
export const solidHouses = (buildings, H) => buildings.filter(([id]) => solid[id])
  .map(([id, ring]) => ({ id, ring: inset(ring, .25), top: Math.max(...ring.map(p => H(...p))) + solid[id] }))

// Whether somebody at this place is in the house or within `margin` of it.
export function inHouse(ring, x, z, margin) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j], dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    if (Math.hypot(ax + dx * t - x, az + dz * t - z) < margin) return true
    if (az > z !== bz > z && x < dx * (z - az) / dz + ax) inside = !inside
  }
  return inside
}

// Follows the walls of a house round and looks for an unbroken stretch from one side of a narrow
// view to the other. The view opens between two directions, (c0, s0) and (c1, s1), and is
// `wide` metres wider than that on each side. Returns how far the stretch is away at most, and
// where the house begins and ends within the view. Returns nothing if there is a way past.
const across = { near: 0, far: 0, end: 0 }
export function wallAcross(ring, x, z, c0, s0, c1, s1, wide) {
  const n = ring.length, ahead = (c0 + c1) / 2, aside = (s0 + s1) / 2
  // How far a corner is in from the left side, and from the right.
  const left = ([px, pz]) => (pz - z) * c0 - (px - x) * s0 + wide, right = ([px, pz]) => (px - x) * s1 - (pz - z) * c1 + wide
  let first = 0
  while (first < n && left(ring[first]) >= 0 && right(ring[first]) >= 0) first++
  if (first === n) return null
  let near = Infinity, far = Infinity, end = 0, from = 0, most = 0
  let p = ring[first], lp = left(p), rp = right(p)
  for (let i = 1; i <= n; i++) {
    const q = ring[(first + i) % n], lq = left(q), rq = right(q)
    // The part of this wall that is in view, and the side by which it comes in and goes out.
    let start = 0, stop = 1, came = 0, went = 0
    if (lp < 0) start = lq < 0 ? 2 : lp / (lp - lq), came = 1
    else if (lq < 0) stop = lp / (lp - lq), went = 1
    if (rp < 0) {
      const t = rq < 0 ? 2 : rp / (rp - rq)
      if (t > start) start = t, came = 2
    } else if (rq < 0) {
      const t = rp / (rp - rq)
      if (t < stop) stop = t, went = 2
    }
    if (start > stop) from = 0
    else {
      if (came) from = came, most = 0
      for (let k = 0; k < 2; k++) {
        const t = k ? stop : start, dx = p[0] + (q[0] - p[0]) * t - x, dz = p[1] + (q[1] - p[1]) * t - z, d = Math.hypot(dx, dz)
        near = Math.min(near, dx * ahead + dz * aside)
        most = Math.max(most, d)
        end = Math.max(end, d)
      }
      if (went) {
        if (from && from !== went) far = Math.min(far, most)
        from = 0
      }
    }
    p = q
    lp = lq
    rp = rq
  }
  if (far === Infinity) return null
  across.near = near
  across.far = far
  across.end = end
  return across
}
