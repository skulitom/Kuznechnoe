import { site } from './allotmentPlan.js'
import { centreBin, centreLift, forestBin } from './centrePlan.js'
import { streetLine, streetPoint } from './gagarinaPlan.js'
import { grocerPoint, lot } from './grocerPlan.js'
import { litterBins } from './kniPlan.js'
import { shopPosition } from './marketPlan.js'
import { litterBin, platformHeight } from './railBendPlan.js'
import { shopPoint } from './shopPlan.js'
import { datum, railPoint, stationBins } from './stationPlan.js'

const { cos, hypot, sin } = Math

// The litter bins the town already had, and a few more where a real town has
// one: by the shop doors and beside a bench at the beach.
export const urns = [
  { spot: shopPoint(8.05, .5), a: .4 }, { spot: shopPosition(3.95, -2.2), a: .6 },
  { spot: [-809.6, -1527.1], a: .1 },
].map(({ spot: [x, z], a }) => ({ ...site(x, z, .44, .44, a), rim: .6, r: .34 }))
const door = grocerPoint(2.095, -.57)
// Where the opening is above the ground, and how wide of it still goes in.
export const bins = [
  ...litterBins.map(([x, z]) => ({ x, z, rim: .73, r: .33 })),
  { x: litterBin.x, z: litterBin.z, rim: .72, lift: platformHeight, r: .33 },
  ...[centreBin, forestBin].map(({ x, z }) => ({ x, z, rim: .74, lift: centreLift, r: .33 })),
  ...stationBins.map(([u, w, h]) => ({ x: railPoint(u, w)[0], z: railPoint(u, w)[1], level: datum + h, rim: .695, r: .33 })),
  { x: door[0], z: door[1], level: lot.level, rim: .66, r: .34 },
  ...urns,
]
export function openings(ground, roads = [], more = []) {
  const street = streetLine(roads), [x, z] = street ? streetPoint(street, -138.7, -6) : []
  return [...bins, ...(street ? [{ x, z, rim: .94, r: .36 }] : []), ...more].map((b, i) => ({ i, x: b.x, z: b.z, r: b.r, y: (b.level ?? ground(b.x, b.z) + (b.lift ?? 0)) + b.rim }))
}

// The one in front of you, within an arm's length and near the middle of the view.
export function binAhead(list, { x, y, z }, yaw, pitch) {
  let best, least = Infinity
  for (const b of list) {
    const dx = b.x - x, dz = b.z - z, away = hypot(dx, dz)
    if (away > 1.9 || Math.abs(b.y - y + .9) > .7) continue
    const long = hypot(dx, b.y - y, dz), facing = (-sin(yaw) * cos(pitch) * dx - sin(pitch) * (b.y - y) - cos(yaw) * cos(pitch) * dz) / long
    if (facing > .84 && 1 - facing < least) {
      least = 1 - facing
      best = b
    }
  }
  return best
}
