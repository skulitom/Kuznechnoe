import { binKey } from './claimPlan.js'
import { streetPack } from './streetPacks.js'
import { collection, junkBox, litter, oldSet } from './litterPlan.js'
import { market, yardBins } from './novostroyekPlan.js'
import { binSpots, shopPoint } from './shopPlan.js'
import { story } from './gameMode.js'
import { desk, inDutyRoom, level, powerHouse } from './powerHousePlan.js'
import { driveGate } from './substationPlan.js'
import { sockets } from './dialPlan.js'
import { stash } from './pickerPlan.js'
import { partIds } from './partPlan.js'

const { sin, PI } = Math
const hash = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }

// Where something lies: [x, z] and, on top of something, how far above the ground at `foot`.
const row = (u, w) => ({ at: shopPoint(u, w) })
const on = (u, w, foot, up) => ({ at: shopPoint(u, w), foot, up })
const lid = i => shopPoint(binSpots[i], 49.533), set = [oldSet.x, oldSet.z], box = [junkBox.x, junkBox.z]
const home = [
  // Round the old television and the box of junk, and on top of them.
  on(22.9, 48.2, box, .345), row(23.5, 48.3), row(22.5, 48.05), on(24.08, 48.78, set, .575), row(23.36, 47.86), row(22.62, 48.56), row(24.2, 48.05), row(21.9, 47.72),
  // In front of the bins, on two of the lids and in the open bin.
  row(20.62, 48.36), row(18.95, 48.5), row(17.3, 48.7), on(21.4, 49.08, lid(2), 1.363), on(18.5, 49.08, lid(0), 1.363), on(22.75, 49.2, lid(3), .93),
  // By the bin at the door, the one on the square and the one at the stop.
  { at: [1205.75, 87.8] }, { at: [1192.6, 64.9] }, { at: [1250.95, 72] },
]
const away = [
  ...collection.flatMap(({ point }, i) => [{ at: point(i % 2 ? 1.95 : -1.95, .5) }, ...i % 3 ? [{ at: point(.35 - .5 * (i % 2), 1.05) }] : []]),
  { at: market.point(yardBins[0][0] + .75, yardBins[0][1] + 1.15) }, { at: market.point(yardBins[0][0] + 1.6, yardBins[0][1] + .95) },
]

// It is the same day every morning, a Tuesday in June, so the same things have been thrown out and
// the rare rockets lie where they lay (rarePlan.js). Neighbours in the list are never the same.
export const tuesday = 16959
export function partSpots(day = tuesday) {
  const n = partIds.length, spot = step => ({ at: [x, z], foot, up }, i) => {
    const byReader = foot === set && story()
    const turn = byReader ? -oldSet.a - PI / 2 : 2 * PI * hash(i + step * 31 + day * 7)
    if (byReader) [x, z] = oldSet.point(.008, .082)
    return { kind: 'part', food: partIds[(i * step + day * 2) % n], x, z, foot, up, yaw: turn, seed: hash(i + day), size: 1.25, crop: 1 }
  }
  const all = [...home.map(spot(1)), ...away.map(spot(4))]
  if (story()) {
    const [x, z] = powerHouse.point(desk.x - .86, desk.d + .19)
    all.push(
      { ...spot(1)({ at: [x, z] }, 0), food: sockets[0], y: level + desk.top + .006, settled: true, reachable: inDutyRoom },
      { ...spot(1)({ at: [driveGate.x + 1.2, driveGate.z - 2.45] }, 1), food: sockets[1] },
      { ...spot(1)({ at: stash }, 2), food: sockets[2] },
    )
  }
  return all
}

// On a walk only the glass can be picked up. In the story the collection
// service also takes the clean scraps, once per spot per walker each morning.
export function emptySpots(data, all = story()) {
  const spots = []
  for (const p of litter(data)) {
    const food = streetPack(p.kind, p.shade, all)
    if (food) spots.push({ kind: 'part', food, x: p.x, z: p.z, yaw: p.turn, seed: p.shade,
      size: 1, crop: 1, ...(all && { packKey: binKey(p) }) })
  }
  return spots
}
export const bottleSpots = data => emptySpots(data, false)

// The parts near a place. `ground` is the height of the land, and `drawn` that of the paving on
// it, which is only known once the town is there.
export function partField(ground, drawn = () => undefined, spots = partSpots()) {
  for (const p of spots) p.y ??= p.foot ? ground(...p.foot) + p.up : ground(p.x, p.z) + .075
  function settle(p) {
    const y = drawn(p.x, ground(p.x, p.z) + .1, p.z)
    if (!Number.isFinite(y)) return
    p.y = y
    p.settled = true
  }
  return (x, z, r) => spots.filter(p => {
    if (Math.abs(p.x - x) > r || Math.abs(p.z - z) > r || Math.hypot(p.x - x, p.z - z) > r) return false
    if (!p.foot && !p.settled) settle(p)
    return true
  })
}
