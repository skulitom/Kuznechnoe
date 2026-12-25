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
  // The woods ask this for hundreds of thousands of points, so every piece is
  // measured once here, and only one that may be the nearest gets an exact distance.
  const pieces = route.slice(1).map((b, i) => {
    const a = route[i], length = at[i + 1] - at[i]
    return {
      x: a[0], z: a[1], start: at[i], dx: (b[0] - a[0]) / length, dz: (b[1] - a[1]) / length,
      from: i ? 0 : -Infinity, to: i === route.length - 2 ? Infinity : length,
    }
  })
  function along(x, z) {
    let s = 0, side = Infinity, near = Infinity, limit = Infinity
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i], u = x - p.x, v = z - p.z
      const t = Math.max(p.from, Math.min(p.to, u * p.dx + v * p.dz))
      const a = u - p.dx * t, b = v - p.dz * t
      if (a * a + b * b > limit) continue
      const off = Math.hypot(a, b)
      if (!(off < near)) continue
      near = off
      limit = off * off * (1 + 1e-9)
      s = p.start + t
      side = v * p.dx < u * p.dz ? -off : off
    }
    return [s, side]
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
// A road with a point of its own wherever a side road starts, so that both meet in one place.
export function joined(line, starts) {
  const { along } = streetLine(line)
  return [...line, ...starts].sort((p, q) => along(...p)[0] - along(...q)[0])
}
// Straight edges as [s, off] points close enough together to follow the ground.
export const run = (from, to, off, step = 6) => {
  const points = []
  for (let s = from; s < to - 1; s += step) points.push([s, off])
  return [...points, [to, off]]
}
// Where a kerb turns out of the street, from under the edge of the asphalt to its end. The paving
// of a mouth lies between two of these.
export const turnOut = (kerb, turn = 3) => {
  const end = kerb.slice(-turn - 1), [s, off] = end[0]
  return [[s, off * .85], ...end]
}
export const turnIn = (kerb, turn) => turnOut([...kerb].reverse(), turn)
// The edge of a street from one side road to the next, on its right (1) or left (-1). Painted
// lines stop at the mouths of the lanes that share a point with it.
export function edgeRuns(line, width, side, roads) {
  const at = [0], last = line.length - 1, key = ([x, z]) => x * 65536 + z
  for (let i = 1; i <= last; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const knots = new Map(line.map((p, i) => [key(p), i])), { spot } = streetLine(line), gaps = [[at[last], Infinity]]
  for (const [way, wide, , , , stairs] of roads) {
    if (way === line || wide < 2.5 || stairs) continue
    way.forEach((p, i) => {
      const k = knots.get(key(p))
      if (k === undefined) return
      const [a, b] = [line[Math.max(0, k - 1)], line[Math.min(last, k + 1)]], dx = b[0] - a[0], dz = b[1] - a[1]
      for (const next of [way[i - 1], way[i + 1]]) {
        if (!next) continue
        const u = next[0] - p[0], v = next[1] - p[1], size = Math.hypot(u, v) * Math.hypot(dx, dz)
        const across = side * (v * dx - u * dz) / size
        if (across < .25) continue
        const middle = at[k] + width / 2 * (u * dx + v * dz) / size / across, half = wide / 2 / across + 2
        gaps.push([middle - half, middle + half])
      }
    })
  }
  const runs = []
  let from = 0
  for (const [start, end] of gaps.sort((a, b) => a[0] - b[0])) {
    if (start - from > 2) runs.push([spot(from).slice(0, 2), ...line.filter((_, i) => at[i] > from + .01 && at[i] < start - .01), spot(start).slice(0, 2)])
    from = Math.max(from, end)
  }
  return runs
}
