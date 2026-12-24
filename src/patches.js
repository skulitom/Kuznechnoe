// Mapped areas with their extent, so that most tests end at the box around them.
export function patch([kind, points]) {
  const xs = points.map(p => p[0]), zs = points.map(p => p[1])
  return { kind, points, flat: Float64Array.from(points.flatMap(([x, z]) => [x, z])), west: Math.min(...xs), east: Math.max(...xs), north: Math.min(...zs), south: Math.max(...zs) }
}
export function covers({ flat, west, east, north, south }, x, z) {
  if (x < west || x > east || z < north || z > south) return false
  let inside = false
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
    const a = flat[i], b = flat[i + 1], d = flat[j + 1]
    if (b > z !== d > z && x < a + (z - b) * (flat[j] - a) / (d - b)) inside = !inside
  }
  return inside
}
// Ground within `reach` of lines, given as { points, reach }.
export function strips(lines) {
  const legs = lines.flatMap(({ points, reach }) => points.slice(1).map(([a, b], i) => {
    const [c, d] = points[i], dx = a - c, dz = b - d
    return {
      c, d, dx, dz, long: dx * dx + dz * dz, reach,
      west: Math.min(a, c) - reach, east: Math.max(a, c) + reach, north: Math.min(b, d) - reach, south: Math.max(b, d) + reach,
    }
  }))
  return (x, z, margin) => {
    for (const s of legs) {
      if (x < s.west - margin || x > s.east + margin || z < s.north - margin || z > s.south + margin) continue
      const t = Math.max(0, Math.min(1, ((x - s.c) * s.dx + (z - s.d) * s.dz) / s.long))
      if (Math.hypot(x - s.c - t * s.dx, z - s.d - t * s.dz) < s.reach + margin) return true
    }
    return false
  }
}
// For a test of whether anything stands or lies within `margin` of a place. The planting asks such a test
// tens of thousands of times, mostly where there is nothing near. So it is asked once for the middle of each
// square of 4 m, with room for the whole square and the usual margins, and again only where it found something.
export function bySquares(test) {
  const size = 4, most = 2, known = new Map()
  return (x, z, margin) => {
    if (margin > most) return test(x, z, margin)
    const i = Math.floor(x / size), j = Math.floor(z / size), key = i * 4096 + j
    let near = known.get(key)
    if (near === undefined) known.set(key, near = test((i + .5) * size, (j + .5) * size, most + .71 * size))
    return near && test(x, z, margin)
  }
}
// Woods and their clearings, where needles and leaves lie on the ground.
export function woodland(areas) {
  const woods = areas.filter(([kind]) => kind === 1 || kind === 9).map(patch)
  return (x, z) => woods.some(p => covers(p, x, z))
}
