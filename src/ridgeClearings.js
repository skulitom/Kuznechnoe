// Outlines in local metres. The satellite view faces east-southeast.
// The road bends and church anchor the fit. Small cuts, path widths and
// the rhythm of the planting rows are estimates, not surveyed boundaries.
export const dryStrip = [
  [1564, 4], [1575, -9], [1619, 1], [1650, 6], [1672, 20],
  [1702, 29], [1732, 42], [1757, 58], [1787, 83], [1774, 92],
  [1750, 96], [1729, 84], [1696, 73], [1671, 83], [1624, 78],
  [1606, 66], [1589, 58], [1575, 34],
]

export const highMeadow = [
  [1569, 426], [1583, 415], [1608, 417], [1627, 426], [1625, 443],
  [1632, 461], [1641, 476], [1640, 491], [1628, 501], [1622, 518],
  [1624, 535], [1614, 551], [1603, 538], [1595, 522], [1585, 503],
  [1580, 481], [1581, 461], [1574, 449],
]

// Estimated, unpaved approach. Share its centre with the atlas and the
// vegetation clearance. The track material uses the same curve in GLSL.
export const trailX = (z) => 1808 + (z - 255) * 0.2 - 0.46 * Math.sin(z * 0.193)
export const pineTrail = Array.from({ length: 29 }, (_, i) => {
  const z = 234 + 4 * i
  return [trailX(z), z]
})

// The long pale line forks on the floor of the hollow. The short loop
// and the fainter branches share endpoints, including the old bank path.
export const fork = [1743, 301]
const bend = [1787, 311]
const loopStart = [1759, 298]
const loopEnd = [1749, 313]
export const turnout = [1733, 290]
export const pinePaths = [
  [
    pineTrail.at(-1), [1817, 335], [1807, 328], [1798, 319], bend,
    [1773, 305], loopStart, [1751, 297], fork,
  ],
  [bend, [1775, 299], [1763, 293], [1752, 291], turnout],
  [fork, turnout, [1733, 277], [1727, 266], [1718, 245], [1709, 223]],
  [turnout, [1718, 292], [1705, 297], [1695, 302], [1680, 323]],
  [fork, loopEnd, [1759, 330], [1778, 351], [1786, 373], [1790, 405]],
  [loopStart, [1756, 308], loopEnd],
]

const paths = pinePaths.flatMap((line) =>
  line.slice(1).map(([a, b], i) => {
    const [x, z] = line[i], dx = a - x, dz = b - z
    return { x, z, dx, dz, length2: dx * dx + dz * dz }
  }),
)

// Clip distances beyond 12 m. All callers work within the path verges.
export function pathDistance(x, z) {
  if (x < 1668 || x > 1838 || z < 211 || z > 417) return 12
  let best = 144
  for (const edge of paths) {
    const u = x - edge.x, v = z - edge.z
    const t = Math.min(1, Math.max(0, (u * edge.dx + v * edge.dz) / edge.length2))
    best = Math.min(best, (u - t * edge.dx) ** 2 + (v - t * edge.dz) ** 2)
  }
  return Math.sqrt(best)
}

export function meadowDistance(x, z) {
  if (x < 1554 || x > 1655 || z < 400 || z > 565) return -32
  return outlineDistance(highMeadow, x, z)
}

export function stripDistance(x, z) {
  if (x < 1540 || x > 1810 || z < -30 || z > 120) return -32
  return outlineDistance(dryStrip, x, z)
}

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
