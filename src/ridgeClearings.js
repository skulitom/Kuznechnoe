import { hollowTracks, parking, sedgeHollow } from './hollowPlan.js'
import { outlineDistance } from './outline.js'
export { outlineDistance }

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

const tracks = hollowTracks(pineTrail.at(-1))
export const pinePaths = tracks.map(([, line]) => line)
export const pineTracks = tracks.filter(([width]) => width).map(([width, line]) => ({ width, line: line.map(([x, z]) => ({ x, z })) }))

const paths = tracks.flatMap(([width, line]) =>
  line.slice(1).map(([a, b], i) => {
    const [x, z] = line[i], dx = a - x, dz = b - z
    return { x, z, dx, dz, length2: dx * dx + dz * dz, wide: Math.max(0, width / 2 - 1.2) }
  }),
)

// Clip distances beyond 12 m. All callers work within the path verges.
export function pathDistance(x, z) {
  if (x < 1679 || x > 1848 || z < 177 || z > 428) return 12
  let best = 12
  for (const edge of paths) {
    const u = x - edge.x, v = z - edge.z
    const t = Math.min(1, Math.max(0, (u * edge.dx + v * edge.dz) / edge.length2))
    best = Math.min(best, Math.sqrt((u - t * edge.dx) ** 2 + (v - t * edge.dz) ** 2) - edge.wide)
  }
  return Math.max(0, best)
}

// Metres to the sand where the cars stand, 0 on it.
export function sandDistance(x, z) {
  if (x < 1770 || x > 1848 || z < 280 || z > 350) return 12
  return Math.min(12, Math.max(0, -outlineDistance(parking, x, z)))
}

export function sedgeDistance(x, z) {
  if (x < 1761 || x > 1900 || z < 407 || z > 466) return -32
  return outlineDistance(sedgeHollow, x, z)
}

export function meadowDistance(x, z) {
  if (x < 1554 || x > 1655 || z < 400 || z > 565) return -32
  return outlineDistance(highMeadow, x, z)
}

export function stripDistance(x, z) {
  if (x < 1540 || x > 1810 || z < -30 || z > 120) return -32
  return outlineDistance(dryStrip, x, z)
}
