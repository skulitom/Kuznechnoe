// Metres to a closed outline: positive inside, negative outside, and never more than 32.
export function outlineDistance(p, x, z) {
  let near = 32 * 32,
    inside = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[j][0], b = p[j][1],
      u = p[i][0], v = p[i][1],
      dx = u - a,
      dz = v - b
    if (b > z !== v > z && x < a + (dx * (z - b)) / dz) inside = !inside
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
    near = Math.min(near, (a + dx * t - x) ** 2 + (b + dz * t - z) ** 2)
  }
  return Math.sqrt(near) * (inside ? 1 : -1)
}
