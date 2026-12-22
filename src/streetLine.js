// Positions along one mapped street as [s, off]: metres from its first point, and metres to
// the right of the centre line when walking away from there.
export function streetLine(route) {
  const at = [0]
  for (let i = 1; i < route.length; i++)
    at.push(at[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]))

  function spot(s, off = 0) {
    let i = 1
    while (i < route.length - 1 && at[i] < s) i++
    const [a, b] = [route[i - 1], route[i]], length = at[i] - at[i - 1]
    const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length, d = s - at[i - 1]
    return [a[0] + dx * d - dz * off, a[1] + dz * d + dx * off, Math.atan2(dz, dx)]
  }
  // The way back: how far along the street a point is, and how far to its right.
  function along(x, z) {
    let best = [0, Infinity]
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1], route[i]], length = at[i] - at[i - 1]
      const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
      const d = (x - a[0]) * dx + (z - a[1]) * dz
      const t = Math.max(i === 1 ? -Infinity : 0, Math.min(i === route.length - 1 ? Infinity : length, d))
      const off = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
      if (off < Math.abs(best[1])) best = [at[i - 1] + t, (z - a[1]) * dx < (x - a[0]) * dz ? -off : off]
    }
    return best
  }
  // A run of points at one distance from the centre line.
  function beside(from, to, off, step = 5) {
    const points = [], n = Math.max(1, Math.ceil((to - from) / step))
    for (let i = 0; i <= n; i++) points.push(spot(from + (to - from) * i / n, off).slice(0, 2))
    return points
  }
  // A rectangle on the ground, turned from the street by `turn`.
  function box(s, off, length, depth, turn = 0) {
    const [x, z, angle] = spot(s, off), c = Math.cos(angle + turn), t = Math.sin(angle + turn)
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (u * length * c - v * depth * t) / 2, z + (u * length * t + v * depth * c) / 2])
  }
  // A thin upright barrier between two distances, as pieces that follow the bends.
  function wall(from, to, off, height, n = 1) {
    return Array.from({ length: n }, (_, i) => {
      const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n
      return { ring: [spot(a, off - .05), spot(b, off - .05), spot(b, off + .05), spot(a, off + .05)].map((p) => p.slice(0, 2)), height }
    })
  }
  return { length: at.at(-1), spot, along, beside, box, wall }
}
// Straight edges as [s, off] points close enough together to follow the ground.
export const run = (from, to, off, step = 6) => {
  const points = []
  for (let s = from; s < to - 1; s += step) points.push([s, off])
  return [...points, [to, off]]
}
