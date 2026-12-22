// Distances from a listener to mapped outlines, shared by the sound mixes.
export const clamp = (x) => Math.max(0, Math.min(1, x))
export function fade(distance, range) {
  const t = clamp(1 - distance / range)
  return t * t * (3 - 2 * t)
}

export function outline(points, closed = true) {
  const xs = points.map(([x]) => x),
    zs = points.map(([, z]) => z)
  return {
    points,
    closed,
    west: Math.min(...xs),
    east: Math.max(...xs),
    north: Math.min(...zs),
    south: Math.max(...zs),
  }
}

// Query the nearest point on the mapped bank, including bends and island
// beaches. An open stream has no segment joining its mouth to its source.
export function nearest(shapes, x, z, range, filled = false) {
  let dx = 0,
    dz = 0,
    best = range * range
  for (const shape of shapes) {
    if (
      x < shape.west - range ||
      x > shape.east + range ||
      z < shape.north - range ||
      z > shape.south + range
    )
      continue
    const p = shape.points
    let inside = false
    for (let i = shape.closed ? 0 : 1; i < p.length; i++) {
      const [a, b] = p[i ? i - 1 : p.length - 1],
        [c, d] = p[i]
      const u = c - a,
        v = d - b
      if (filled && b > z !== d > z && x < a + ((z - b) * u) / v) inside = !inside
      const t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1))
      const X = a + t * u - x,
        Z = b + t * v - z
      const dist = X * X + Z * Z
      if (dist < best) {
        best = dist
        dx = X
        dz = Z
      }
    }
    if (inside) return { strength: 1 }
  }
  const distance = Math.sqrt(best)
  return { strength: fade(distance, range), dx, dz, distance }
}
