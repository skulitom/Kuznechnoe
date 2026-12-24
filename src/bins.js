import { site } from './allotmentPlan.js'
import { centreBin, centreLift, forestBin } from './centrePlan.js'
import { streetLine, streetPoint } from './gagarinaPlan.js'
import { grocerPoint, lot } from './grocerPlan.js'
import { litterBins } from './kniPlan.js'
import { shopPosition } from './marketPlan.js'
import { litterBin, platformHeight } from './railBendPlan.js'
import { shopPoint } from './shopPlan.js'
import { datum, railPoint, stationBins } from './stationPlan.js'

const { cos, floor, hypot, min, sin, sqrt } = Math

// The litter bins the town already had, and a few more where a real town has
// one: by the shop doors and beside a bench at the beach.
export const urns = [
  { spot: shopPoint(8.05, .5), a: .4 }, { spot: shopPosition(3.95, -2.2), a: .6 },
  { spot: [-809.6, -1527.1], a: .1 },
].map(({ spot: [x, z], a }) => ({ ...site(x, z, .44, .44, a), rim: .6, r: .34, deep: .25 }))
const door = grocerPoint(2.095, -.57)
// Where the opening is above the ground, and how wide of it still goes in. The rubbish that is already
// there lies `deep` below it, and there is room for more as `wide` as this from the middle.
export const bins = [
  ...litterBins.map(([x, z]) => ({ x, z, rim: .73, r: .33, deep: .27 })),
  { x: litterBin.x, z: litterBin.z, rim: .69, lift: platformHeight, r: .33 },
  ...[centreBin, forestBin].map(({ x, z }) => ({ x, z, rim: .735, lift: centreLift, r: .33 })),
  ...stationBins.map(([u, w, h]) => ({ x: railPoint(u, w)[0], z: railPoint(u, w)[1], level: datum + h, rim: .695, r: .33 })),
  { x: door[0], z: door[1], level: lot.level, rim: .684, r: .34 },
  ...urns,
]
export function openings(ground, roads = [], more = []) {
  const street = streetLine(roads), [x, z] = street ? streetPoint(street, -138.7, -6) : []
  return [...bins, ...(street ? [{ x, z, rim: .94, r: .36, deep: .29, wide: .13 }] : []), ...more].map(({ x, z, r, rim, level, lift = 0, deep = .22, wide = .1 }, i) => ({ i, x, z, r, y: (level ?? ground(x, z) + lift) + rim, deep, wide }))
}
// A container takes anything, and an urn all but a sled.
export const roomy = b => b.wide > .2
// Things lie in rounds, each on top of the last, up to the rim. A round is two in an urn and six in a container.
const round = b => roomy(b) ? 6 : 2, layer = .055
export const holds = b => round(b) * floor(b.deep / layer)
export function restIn(b, n) {
  const each = round(b), a = 2.4 * n, out = b.wide * (each === 2 ? .7 : sqrt(((n % each) + .4) / each))
  return { x: b.x + out * sin(a), y: b.y - b.deep + layer * min(floor(n / each), floor(b.deep / layer)), z: b.z + out * cos(a) }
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
