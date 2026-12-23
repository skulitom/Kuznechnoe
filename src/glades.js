// Tall grass, willow herb and bushes in the openings that tools/crowns.py leaves in the
// woods, one patch for each tree the survey did not find. Satellite and street views show
// more bush than grass there. The place of each plant is an estimate.
const { sin, cos, floor } = Math
const chance = (x, z, k) => {
  const n = sin(x * 91.17 + z * 37.31 + k * 12.9) * 43758.5453
  return n - floor(n)
}

export function plantGlade(plants, x, z, ground, clear) {
  // The woods beyond the walk have no grass.
  if (Math.max(Math.abs(x), Math.abs(z)) > 1840) return
  // Bushes grow in thickets, with grass between them.
  const thick = sin(x * 0.071 + z * 0.033) + sin(z * 0.088 - x * 0.052)
  for (let i = 0; i < 2; i++) {
    if (chance(x, z, i) > 0.36 + 0.3 * thick) continue
    const a = chance(x, z, i + 4) * 6.283, r = 3 * chance(x, z, i + 6)
    const u = x + r * cos(a), v = z + r * sin(a), h = 0.7 + 1.9 * chance(x, z, i + 8) ** 1.6
    if (clear(u, v, 0.4 + 0.5 * h))
      plants.shrubs.push(u, ground(u, v) - 0.067 - h * 0.091, v, h, 4 + floor(4 * chance(x, z, i + 10)), chance(x, z, i + 12), chance(x, z, i + 14), chance(x, z, i + 16))
  }
  for (let i = 0; i < 8; i++) {
    const a = (i + chance(x, z, i + 20)) * 0.785, r = 0.6 + 2.9 * chance(x, z, i + 30)
    const u = x + r * cos(a), v = z + r * sin(a)
    if (clear(u, v, 0.3)) plants.meadow.push(u, ground(u, v) - 0.02, v, 0.24 + 0.62 * chance(x, z, i + 40))
  }
}
