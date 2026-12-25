const { floor, max, min } = Math
const wide = 16

export function inside(ring, x, z) {
  let within = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const p = ring[i], q = ring[j], b = p[1], d = q[1]
    if (b > z !== d > z && x < p[0] + (q[0] - p[0]) * (z - b) / (d - b)) within = !within
  }
  return within
}
// Rounded at the bends and square at both ends of the strip.
export function along({ x, z, dx, dz, inv, r: half, first, last }, a, b, r = half) {
  const u = a - x, v = b - z, s = (u * dx + v * dz) * inv
  if ((first && s < 0) || (last && s > 1)) return false
  const t = max(0, min(1, s))
  return (u - t * dx) ** 2 + (v - t * dz) ** 2 <= r * r
}
// Most of what lies in a square of the grid is nowhere near a given point.
export const beyond = (item, x, z) => x < item.west || x > item.east || z < item.north || z > item.south

// Yards, forecourts, strips of road and the walls of houses, filed by squares of 16 m.
export function pavedGround(items = []) {
  const grid = new Map(), key = (i, j) => i * 65536 + j
  function file(item) {
    for (let i = floor(item.west / wide); i <= floor(item.east / wide); i++)
      for (let j = floor(item.north / wide); j <= floor(item.south / wide); j++) {
        const k = key(i, j)
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(item)
      }
  }
  const near = (x, z) => grid.get(key(floor(x / wide), floor(z / wide))) ?? []
  const solid = item => !item.wall && item.kind !== 'gravel' && item.kind !== 'margin' && (item.ring || item.kind === 'asphalt')
  const paved = (x, z) => near(x, z).some(item => solid(item) && !beyond(item, x, z) && (item.ring ? inside(item.ring, x, z) : along(item, x, z)))
  items.forEach(file)
  // `laid` is all that counts as paving, for the worker that cuts back the grass.
  return { file, near, paved, laid: () => [...new Set([...grid.values()].flat())].filter(solid) }
}
