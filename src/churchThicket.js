import { outlineDistance } from './outline.js'

// No road or path climbs the church hill. A resident remembers pushing through dense shrubbery
// to reach the rock, and the public map leaves the same patch out of the surrounding forest.
// The outline is an estimate, and so are the kinds of bushes and their sizes.
export const thicket = [
  [1569, 426], [1583, 415], [1608, 417], [1627, 426], [1625, 443],
  [1632, 461], [1641, 476], [1640, 491], [1628, 501], [1622, 518],
  [1624, 535], [1614, 551], [1603, 538], [1595, 522], [1585, 503],
  [1580, 481], [1581, 461], [1574, 449],
]

// Metres to the edge, positive inside.
export function thicketDistance(x, z) {
  if (x < 1554 || x > 1655 || z < 400 || z > 565) return -32
  return outlineDistance(thicket, x, z)
}

// The bare rock and the sight of the dome from it stay open.
const rock = [1584, 460]
export function onKnoll(x, z) {
  const u = x - rock[0], v = z - rock[1]
  return Math.hypot(u, v) < (u > 0 ? 7.4 : 15)
}

const { sin, cos } = Math
export function plantThicket(H, { rand, bush, birch, tuft, young, sprouts }) {
  // Willow, hazel and rowan stand shoulder to shoulder, some just below eye level and most
  // above it, so the pines on the rock show now and then. The bushes spill under the trees
  // on every side and leave no gap to walk round by.
  const step = 1.25
  for (let z = 402; z < 562; z += step) {
    for (let x = 1556; x < 1654; x += step) {
      const u = x + step * rand(), v = z + step * rand(), d = thicketDistance(u, v)
      if (d < -7 || onKnoll(u, v)) continue
      const lumps = sin(u * 0.31 - v * 0.23) + cos(v * 0.37 + u * 0.19)
      const fringe = Math.min(1, (d + 7) / 7), near = Math.hypot(u - rock[0], v - rock[1])
      if (rand() < 0.62 * fringe) {
        // Low at the edge of the rock, where the soil is thin.
        const cap = Math.min(3.6, 0.7 + (near - 7) * 0.32)
        bush(u, v, Math.min(cap, 1.3 + 0.32 * lumps + 1.4 * rand()))
      } else if (rand() < 0.4) tuft(u, v, 0.3 + 0.4 * rand(), rand() < 0.4)
      if (near < 11) continue
      const k = rand()
      if (k < 0.075) young[1 + Math.floor(2 * rand())].push([u, v, 1.3 + 2 * rand()])
      else if (k < 0.105 && d > -1) birch(u, v, 3.4 + 3.4 * rand(), rand() < 0.2)
      else if (k < 0.19) sprouts.push([u, v])
    }
  }
}
