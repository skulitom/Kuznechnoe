// Mapped areas with their extent, so that most tests end at the box around them.
export function patch([kind, points]) {
  const xs = points.map(p => p[0]), zs = points.map(p => p[1])
  return { kind, points, west: Math.min(...xs), east: Math.max(...xs), north: Math.min(...zs), south: Math.max(...zs) }
}
export function covers({ points, west, east, north, south }, x, z) {
  if (x < west || x > east || z < north || z > south) return false
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i], [c, d] = points[j]
    if (b > z !== d > z && x < a + (z - b) * (c - a) / (d - b)) inside = !inside
  }
  return inside
}
// Woods and their clearings, where needles and leaves lie on the ground.
export function woodland(areas) {
  const woods = areas.filter(([kind]) => kind === 1 || kind === 9).map(patch)
  return (x, z) => woods.some(p => covers(p, x, z))
}
