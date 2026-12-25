import { cars as gardenCars } from './gardenStreetsPlan.js'
import { homeCars } from './tsentralnayaHomesPlan.js'
import { retailCar, shopObstacles } from './retailPlan.js'
import { fairCars, magnitId, fairObstacles } from './fairPlan.js'
import { fountainCars } from './fountainPlan.js'
import { yardPoles, yieldPost } from './eastStores.js'
import { kniCars, kniObstacles } from './kniPlan.js'
import {
  shopPad,
  terraceCars,
  terraceTrees,
  yardSeats,
  courtPoles,
  courtEdges,
  terraces,
  panelRun,
  recessed,
} from './terracePlan.js'
import { bathId, bathAxis, bathCars, bathTrees, bathObstacles } from './bathPlan.js'
import { yardCars as ladozhskayaCars } from './ladozhskayaPlan.js'
import { schoolCars, schoolTrees, warnings, tyreBed, shed } from './schoolLane.js'
import { hillCars, hillObstacles } from './hillCourt.js'
import { plotCars } from './upperPlots.js'
import { laneCars, laneLamps, laneHatch, laneTrees, vergeTrees } from './lane.js'
import { bankTrees, forkBalconies } from './gagarinaFork.js'
import { supermarketCars } from './novostroyekPlan.js'
import { slopeCars } from './novostroyekAscent.js'
import { yardCars } from './shopPlan.js'
import { railPoint, yardCars as depotCars } from './stationPlan.js'
import { approachCars, approachTrees } from './shopApproaches.js'
import { courtParked, officeTrees, officeObstacles } from './gagarinaCourt.js'
import { streetLine, streetTrunks, bracedPole, farPole } from './gagarinaPlan.js'
import { stationCars } from './fireStationPlan.js'
import { cornerCars } from './tsentralnayaPlan.js'
import { elevations } from './frontage.js'
import { mail } from './plazas.js'
import { visitorCar } from './restHousePlan.js'

// Fitted from photographs 186284, 186286 and 186302–8. These are
// approximate positions of garden features, not surveyed tree records.
// Stationary cars follow the position, size and colour in the street
// photographs approximately. The third value points towards the bonnet, and a
// last one is how far the paving there lies above the graded ground.
export const parked = [
  [382.74, 25.91, -0.34, 0x46494e, 'wagon', 0],
  // Gravel parking on either side of Zelyonaya.
  [502.7, 523.1, -0.21, 0x9b9fa2, 'wagon'],
  [521.2, 533.3, -0.32, 0x293f55, 'car'],
  [777.85, 837.53, -2.112, 0x284364, '4x4'],
  [782.66, 845.07, 1.09959, 0x4f5258, 'suv'],
  [899.61, 1035.38, 4.17, 0x344455, 'car', 0.03],
  [990.03, -7.19, 1.623, 0x40475a, 'suv'],
  [993.46, -5.71, 1.85, 0xc1bdb1, 'car'],
  [987.59, -8.16, 1.78, 0x5d6272, 'car'],
  [970.69, -25.44, -1.134, 0x913027, 'car'],
  ...courtParked,
  [1177.43, -163.29, -2.72, 0x383f48, 'car'],
  // Turnout facing the grocery on Privokzalnaya.
  [817.21, 1004.77, -2.2, 0xe4e2db, 'van', 0.107],
  [821.98, 1007.28, 2.39, 0x383e47, 'car', 0.107],
  [824.75, 1011.21, 2.56, 0x434751, 'wagon', 0.107],
  [1008.26, -116.16, 0.436, 0xd0cfc8, 'van', 0.04],
  [1006.04, -112.26, 0.349, 0x363844, 'suv', 0.04],
  [1002.56, -109.44, 0.384, 0x455068, 'car', 0.04],
  ...yardCars,
  ...supermarketCars,
  ...approachCars,
  ...slopeCars,
  ...plotCars,
  visitorCar,
  ...hillCars,
  ...laneCars,
  ...terraceCars,
  ...schoolCars,
  ...ladozhskayaCars,
  ...bathCars,
  ...kniCars,
  ...fountainCars,
  ...fairCars,
  ...stationCars,
  ...cornerCars,
  retailCar,
  [951.17, 1094.09, 1.04, 0x383c42, 'suv'],
  [937.11, 1097.45, -0.716, 0x96221b, 'hatch'],
  // By the school gate, in the view of May 2025.
  [1040.15, -402.65, -2.73, 0x4b5a63, 'hatch'],
  [978.36, 1097.43, 0.45, 0x2c3034, 'car'],
  [983.21, 1101.81, 0.48, 0x625e56, 'wagon'],
  ...gardenCars,
  ...homeCars,
  ...depotCars.map(([u, w, ...rest]) => [...railPoint(u, w), ...rest]),
]
export const eastTrees = [
  ...terraceTrees,
  ...schoolTrees,
  ...bathTrees,
  [944.28, 1113.8, 12.8, 1, 2.63],
  [941.9, 1117.04, 14.2, 1, 2.48],
  [936.6, 1141.7, 13, 3, 3.1],
  [948.13, 1132.91, 3.17, 2, 0.51],
  [927.8, 1113.3, 4.9, -2, 0.19],
  [902.5, 1043, 9.8, 2, 1.5],
  [782, 842.1, 9.46, 3, 0.82],
  [904.4, -0.3, 13.95, 3, 2.51],
  [886.2, -24.8, 14.1, -2, 5.33],
  [1004, 0.6, 6.68, 2, 0.42],
  [1003.2, -9.1, 6.8, 1, 0.53],
  [1026.2, -97.1, 6.53, 1, 0.77],
  [1046.5, -101.1, 6.95, 3, 1.23],
  [1018.1, -103.7, 5.7, 2, 1.01],
  [1010.1, -122, 4.66, 0, 0.33],
  [1149.9, -62.4, 7.2, 3, 0.97],
  [1146.1, -56.4, 6.2, 1, 0.67],
  [1154.2, -68.7, 5.72, 2, 0.36],
  ...officeTrees,
  ...approachTrees,
]
export const rings = [
  [960.25, 1089.15, 0.69, 0.24],
  [959.7, 1091.71, 0.61, 0.96],
]
export const bench = [984.7, 3.3, 0.372]
export const fence = [917.74, 1120.54, -0.424]
export const climbingFrame = [1153.8, -60.5, 0.369]
export const playPosts = [
  [-1.74, -0.693, 1.84, 0xd2a13c],
  [-0.33, -0.693, 2.08, 0x9d362b],
  [0.93, -0.693, 2.08, 0x2b7382],
  [-1.74, 0.693, 1.84, 0xd2a13c],
  [-0.33, 0.693, 2.08, 0xac3828],
  [0.93, 0.693, 2.08, 0x398775],
  [2.08, 0.693, 1.46, 0x345591],
]
export const pole = [959.8, -18.2]
export const balconyBays = [0, 1, 4, 5, 6, 9, 10, 13, 14, 15]
export const railHip = new Set([138475045, 138475048, 138475042])
export const lockerEnd = (id, forward) => railHip.has(id) && forward === (id === 138475042)

export function eastObstacles(data) {
  const shapes = []
  const ids = new Set(data.buildings.map(([id]) => id))
  const street = streetLine(data.roads ?? [])
  const trunks = street ? streetTrunks(street) : []
  if (ids.has(magnitId)) shapes.push(...fairObstacles())
  if (ids.has(23984016)) shapes.push(...shopObstacles.map((p) => p.ring))
  const at = ([x, z, angle = 0]) => {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const p = (a, b) => [x + a * c - b * s, z + a * s + b * c]
    return (u, w, span, depth, height) => {
      const a = u - span / 2,
        b = u + span / 2,
        l = w - depth / 2,
        r = w + depth / 2
      shapes.push({ ring: [p(a, l), p(a, r), p(b, r), p(b, l)], height })
    }
  }
  for (const [id, ring] of data.buildings) {
    if (
      !terraces.has(id) &&
      !railHip.has(id) &&
      ![138475038, 60382270, 40810480, 175525466, 69713250, 77045657].includes(id)
    )
      continue
    for (const { x, z, angle, length: L, doors } of elevations(
      ring,
      data.architecture?.[id]?.entrances ?? [],
    )) {
      const box = at([x, z, angle]),
        forward = Math.cos(angle) > 0
      const run = panelRun(id, angle, L, x, z)
      if (run?.face === 'flats')
        for (let j = 0; j < run.count; j++)
          if (recessed(j + run.first)) box(((j + 0.5) * L) / run.count, 0.655, L / run.count, 1.31)
      if (railHip.has(id)) {
        if (L < 15 && lockerEnd(id, forward)) {
          box(1.78, 0.413, 2.26, 0.827)
          box(L - 1.13, 0.413, 1.67, 0.827)
        }
        for (const { u } of doors) box(u + 1.73, 0.413, 0.842, 0.827)
      }
      if (id === 138475038 && L > 1.4 && L < 3.45) box(L * 0.5, 0.346, L - 0.1, 0.69)
      if (id === 60382270 && L < 14 && forward) {
        box(5.931, 1.131, 5.631, 0.049)
        box(3.131, 0.591, 0.051, 1.128)
      }
      if (id === 40810480 && L < 14 && L > 11 && forward) box(L * 0.814, 0.646, 2.04, 1.292)
      if ((id === 175525466 || id === 69713250) && forward && L > 43)
        for (const j of balconyBays) box(((j + 0.5) * L) / 16, 0.65, L / 16, 1.3)
      if ((id === 40810480 || id === 77045657) && L > 1.1 && !doors.length) {
        const stacks = forkBalconies(id, x, z)
        if (stacks) {
          for (const { u, width, first } of stacks) if (!first) box(u, .199, width, .398)
        } else if (id === 40810480 && !forward && L > 9 && L < 11 && x > 1010) box(1.956, 0.162, 3.17, 0.324)
        else if (L > 14) {
          const n = Math.round(L / 3.16)
          for (let j = 3; j < n; j += 6) box(((j + 0.5) * L) / n, 0.199, 2.94, 0.398)
        } else if (!(forward && (id === 40810480 || L > 10)) && !(id === 77045657 && !forward && L > 11.9))
          box(L * 0.782, 0.199, 3.13, 0.398)
      }
    }
  }
  if (ids.has(mail.id)) {
    const box = at(mail.front)
    box(...mail.stairs)
    for (const [u, w] of mail.trees) box(u, w, 0.35, 0.35)
    at(mail.sign)(0, 0, 0.08, 0.08)
  }
  if (ids.has(58901616)) hillObstacles(at)
  if (ids.has(38615526)) kniObstacles(at)
  // Cars and seats are indexed with their landing heights in landings.js.
  if (ids.has(1302596858)) {
    const kiosk = at(shopPad)
    kiosk(16.103, -4.954, 0.49, 11.43)
    for (const u of [-1.07, 1.474, 4.018]) kiosk(u, 4.362, 2.4, 0.821)
    for (const u of [6.777, 8.569]) kiosk(u, 1.26, 0.083, 0.083)
    kiosk(9.522, 1, 0.537, 0.538)
  }
  if (ids.has(39472082)) {
    for (const seat of yardSeats) at(seat)(0, 0, 2.18, 0.65, 0.568)
    for (const pole of courtPoles) at(pole)(0, 0, 0.213, 0.213)
    courtEdges((x, z, a, len) => at([x, z, a])(len / 2, 0, len, 0.087, 1.24))
  }
  if (ids.has(75039773)) {
    for (const [x, z, , r] of bankTrees) at([x, z])(0, 0, r * 2, r * 2)
    for (const p of trunks) at(p)(0, 0, .31, .31)
    for (const p of [...bracedPole, farPole]) at(p)(0, 0, .28, .28)
    for (const p of [...laneTrees, ...vergeTrees]) at(p)(0, 0, 0.23, 0.23)
    for (const p of laneLamps) at(p)(0, 0, 0.215, 0.215)
    at(laneHatch)(0, 0, 1.86, 1.53)
  }
  if (ids.has(69713250)) {
    for (const [u, w] of playPosts) at(climbingFrame)(u, w, 0.091, 0.091)
    at(climbingFrame)(-0.33, 0, 0.08, 1.38)
  }
  if (ids.has(138475045))
    for (const [x, z, r] of rings)
      shapes.push(
        Array.from({ length: 14 }, (_, i) => [
          x + Math.cos((i * Math.PI) / 7) * r,
          z + Math.sin((i * Math.PI) / 7) * r,
        ]),
      )
  if (ids.has(138475042)) at(fence)(4.14, 0, 8.28, 0.108, 1.36)
  if (ids.has(60382270)) {
    at(pole)(0, 0, 0.199, 0.199)
    officeObstacles(at)
  }
  if (ids.has(166152622)) for (const [x, z] of eastTrees) at([x, z])(0, 0, 0.247, 0.247)
  if (ids.has(175525465)) for (const p of warnings) at(p)(0, 0, 0.211, 0.211)
  if (ids.has(bathId)) bathObstacles(at(bathAxis))
  if (ids.has(146972226)) at(tyreBed)(0, 0, 1.32, 0.82)
  if (ids.has(132125886)) at(shed)(0, 0, 15.4, 6.07)
  if (ids.has(621990901)) {
    at(yieldPost)(0, 0, 0.068, 0.068)
    for (const p of yardPoles) at(p)(0, 0, 0.182, 0.182)
  }
  return shapes
}
