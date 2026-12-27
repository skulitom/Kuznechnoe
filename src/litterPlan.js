import { site } from './allotmentPlan.js'
import { bench, doorYards, urn, yardWalks } from './doorYards.js'
import { stopShelter } from './entrancePlan.js'
import { byFront, dormitoryId, turnOfFront } from './ladozhskayaPlan.js'
import { shopPoint, binSpots, openBins } from './shopPlan.js'
import { market, yardBins } from './novostroyekPlan.js'
import { containerPoint } from './shoreAccess.js'
import { bins as courtBins } from './retailPlan.js'
import { bin as groundsBin } from './molodyozhnayaPlan.js'
import { clubPoint, hallBin } from './plazas.js'

const { cos, hypot, PI, sin } = Math

// ----- Bins away from the staircases -----
// The stops on Novostroyek and the seat by Yubileynaya 6 come from OpenStreetMap. The street views
// of May 2025 show the urn in the shelter and the one under the canopy of the dormitory.
const urnAt = ([x, z], a, lift = 0) => ({ ...site(x, z, urn.width, urn.depth, a), ...urn, kind: 'urn', lift })
export const streetBins = [
  urnAt(stopShelter.point(1.5, .42), stopShelter.a, .115),
  urnAt([1592.5, -51.3], .06),
  urnAt([1250.4, 71.4], -1.15),
  urnAt([1211.4, -234.3], .43),
  urnAt([837.3, 1140.1], .6),
]
const dormitoryBin = urnAt(byFront(31.72, 2.95), turnOfFront)
export const parkBench = site(1213.8, -233.2, bench.length, bench.depth, .43)

// ----- Containers -----
// Waste collection points on the map that had nothing in the model yet: [x, z, turn]. The front
// faces the road. The number of containers and the slab are estimates, and two of the sites were
// drawn up to the road from where the map puts them.
export const container = { width: 1.3, depth: 1, height: 1.2, kind: 'container', lift: .06, rimRise: .0075 }
export const collection = [
  [1377.8, -25, -.24], [1315.4, -312.4, 1.5], [935.9, -161.2, -.21], [1070.3, -390.6, .36],
  [221.8, -2.6, .43], [54.9, -209.3, -.26], [746.6, 934, .95], [985.4, 1156.8, 1.68],
].map(([x, z, a]) => site(x, z, 3.5, 1.9, a))
export const containers = collection.flatMap(({ point, a }) => [-.8, .78].map((u, i) => ({ ...site(...point(u, -.12 + .1 * i), container.width, container.depth, a + .05 - .09 * i), ...container })))
// The street view of August 2019 shows four behind the iron sheets on Privokzalnaya.
containers.push(...[-2.44, 2.5].map((u, i) => ({ ...site(...collection[6].point(u, -.1), container.width, container.depth, collection[6].a + .06 * i), ...container })))

// An old television with its back off stands at the end of the row by Solnishko.
export const oldSet = { ...site(...shopPoint(24.02, 48.82), .64, .4, .42 + PI), height: .5, lift: .072 }
export const junkBox = { ...site(...shopPoint(22.98, 48.27), .46, .34, .9), height: .27, lift: .072 }

const inTown = data => data.architecture && data.roads
const hasDormitory = data => data.buildings.some(([id]) => id === dormitoryId)
// Every bin that this plan and the staircases add, for drawing, walking and throwing.
export const newBins = data => inTown(data) ? [...doorYards(data).flatMap(y => y.bin ? [{ lift: .058, ...y.bin }] : []), ...streetBins, ...hasDormitory(data) ? [dormitoryBin] : []] : []
export const newOpenings = data => inTown(data) ? [
  ...newBins(data).map(({ x, z, height, lift }) => ({ x, z, lift, rim: height, r: .3, deep: height > .6 ? .3 : .25 })),
  ...containers.map(({ x, z, lift, height, rimRise }) => ({ x, z, lift, rim: height + rimRise, r: .5, deep: .34, wide: .33 })),
  // The bins that stood there before: by Solnishko, behind the market, at the beach, in the court of
  // the shops, on the sports ground and outside the house of culture.
  ...openBins.map(i => shopPoint(binSpots[i], 49.533)).map(([x, z]) => ({ x, z, rim: 1.29, r: .56, deep: .32, wide: .4 })),
  ...yardBins.map(p => market.point(...p)).map(([x, z]) => ({ x, z, rim: 1.18, r: .54, deep: .3, wide: .36 })),
  ...(data.beach?.waste_disposal ?? []).map(containerPoint).map(([x, z]) => ({ x, z, rim: 1.09, r: .5, deep: .38, wide: .3 })),
  ...courtBins.map(({ x, z }) => ({ x, z, rim: .65, r: .33 })),
  { x: groundsBin[0], z: groundsBin[1], rim: .68, r: .42, deep: .29, wide: .22 },
  ...[clubPoint(...hallBin)].map(([x, z]) => ({ x, z, level: 21.74, rim: .69, r: .33 })),
] : []
export function litterObstacles(data, terrain) {
  if (!inTown(data)) return []
  // The mesh sits level on its paving, even where the verge slopes under it.
  return [...newBins(data), ...containers, oldSet, junkBox].map(({ ring, x, z, lift, height, rimRise = 0 }) => {
    const y = (terrain?.(x, z) ?? 0) + lift + height + rimRise
    return { ring, top: () => y }
  })
}
// The slabs under the containers, in the form of the town's roads.
export const collectionWalks = data => inTown(data) ? collection.map(({ point }) => [[point(-1.75, .1), point(1.75, .1)], 1.9]) : []
// All the new paving, for whatever has to keep off it.
export const pavedYards = data => [...yardWalks(data), ...collectionWalks(data)]

// ----- What lies about -----
export const scraps = ['paper', 'wrapper', 'bottle', 'can', 'carton', 'bag', 'butt']
// Seeded by the place, so that a refresh does not tidy up.
function dice(x, z) {
  let n = Math.round(x * 10) * 7919 + Math.round(z * 10) * 104729 | 0
  return () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
// Loose paper in the grass or on the path, where the photographs of 2020 have it: metres to the right of
// the door and out from the wall. Molodyozhnaya 3, Pionerskaya 8 and Gagarina 3.
const blown = [['183583319#0', -2.6, 2.3], ['183583318#0', -3.4, 5.2], ['166152623#2', -3.2, 6.4]]

const plans = new WeakMap()
// Each piece is { x, z, kind, turn, shade }.
export function litter(data) {
  if (!inTown(data)) return []
  if (!plans.has(data)) plans.set(data, scatter(data))
  return plans.get(data)
}
function scatter(data) {
  const pieces = [], bins = newBins(data), yards = doorYards(data)
  const solid = [...bins, ...containers, ...yards.map(y => y.bench), parkBench]
  const drop = (x, z, near, far, kinds, only) => {
    const roll = dice(x, z)
    for (const kind of kinds) for (let tries = 0; tries < 24; tries++) {
      const turn = 2 * PI * roll(), away = near + (far - near) * roll() ** 1.4, X = x + away * cos(turn), Z = z + away * sin(turn)
      if (solid.some(s => hypot(s.x - X, s.z - Z) < 3 && s.contains(X, Z, .07)) || only && !only(X, Z)) continue
      pieces.push({ x: X, z: Z, kind, turn: 2 * PI * roll(), shade: roll() })
      break
    }
  }
  const some = (x, z, [least, most], from) => {
    const roll = dice(z, x)
    return Array.from({ length: least + Math.floor(roll() * (most - least + 1)) }, () => from[Math.floor(roll() * from.length)])
  }
  // A few things that missed the bin. In front of the house, not through the wall behind it.
  for (const y of yards) if (y.bin) {
    const { x, z } = y.bin, out = [-sin(y.angle), cos(y.angle)]
    drop(x, z, .3, 1.1, [...some(x, z, [1, 2], ['paper', 'wrapper', 'can', 'bottle', 'carton']), ...some(z, x, [2, 5], ['butt'])], (X, Z) => (X - x) * out[0] + (Z - z) * out[1] > -.12)
  }
  for (const { x, z, a } of [...streetBins, ...hasDormitory(data) ? [dormitoryBin] : []])
    drop(x, z, .3, 1.3, [...some(x, z, [2, 3], ['paper', 'wrapper', 'can', 'bottle']), ...some(z, x, [4, 7], ['butt'])], (X, Z) => (X - x) * -sin(a) + (Z - z) * cos(a) > 0)
  const heap = ['paper', 'paper', 'wrapper', 'bottle', 'can', 'carton', 'bag', 'bag']
  for (const { x, z, contains } of collection) drop(x, z, .7, 2.7, some(x, z, [8, 11], heap), (X, Z) => contains(X, Z, .8))
  // The containers that were there before, by Solnishko, behind the market and at the beach.
  const old = [shopPoint((binSpots[0] + binSpots.at(-1)) / 2, 48.3), market.point(yardBins[0][0] + .8, yardBins[0][1] + 1.3), ...(data.beach?.waste_disposal ?? []).map(p => { const [x, z] = containerPoint(p); return [x + .3, z + 1.1] })]
  for (const [x, z] of old) drop(x, z, 0, .75, some(x, z, [4, 5], heap))
  for (const [name, u, w] of blown) {
    const y = yards.find(y => y.name === name)
    if (y) drop(...y.at(u * y.hand, w), 0, 1.6, ['paper', 'paper', 'wrapper', 'paper'])
  }
  return pieces
}
