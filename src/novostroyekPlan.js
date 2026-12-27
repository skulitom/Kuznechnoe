import { onStopIsland, stopObstacles, stopFloor } from './entrancePlan.js'
import { centrePad, centreLift, forestPad } from './centrePlan.js'
import { bendLift } from './railBendPlan.js'
import { mastClearing, mastObstacles, platform, platformLift } from './mastPlan.js'
import { site } from './allotmentPlan.js'
import { outlineDistance } from './ridgeClearings.js'
import { gradeAscents, railings, ascentFloor } from './novostroyekAscent.js'
const { sin, cos, hypot, abs, atan2, PI } = Math

// Novostroyek 4 has one OSM outline for two different roof levels.
// This frame starts at the south corner of the low wing and faces the shop.
export const wingId = 17857373
export const wing = site(1261.5, 42.6, 44.64, 17.29, atan2(-41.6, 16.2))
export const rear = site(...wing.point(wing.w, -36.52), 0, 0, wing.a + PI)
export const retaining = site(...rear.point(13.54, 4.77), 0.34, 9.54, rear.a)
export const retainingHeight = i => 22.698 - 0.195 * i
export const wingDeck = 23.66
export const wingStairs = { u: 31.79, top: 3.96, w: 2.43, run: 0.33, rise: 0.159, count: 6 }
// The mapped footway turns at a landing. Climb the bank first,
// turn left and take the short flight between the terrace rails.
export const bankStairs = { v: 6.52, top: 40.8, w: 2.76, run: 0.35, rise: 0.158, count: 14 }
export const footStairs = { v: 6.52, top: 46.6, w: 3.92, run: 0.52, rise: 0.158, count: 3 }
export const landing = wingDeck - wingStairs.count * wingStairs.rise
export const wingPines = [
  [16.69, 12.86, 16.2],
  [18.88, 12.68, 15.07],
  [36.65, 12.84, 12.71],
  [-15.2, 22.15, 14.7],
  [-17.3, 24.2, 12.6],
  [-11.5, 30.21, 15.47],
  [-6.29, 5.4, 10.3],
  [-9.37, 7.2, 12.09],
]
export const wingRails = [
  [25.05, 2, 0.24, 3.96],
  [35.8, 2, 0.24, 3.96],
  [27.78, 3.91, 5.53, 0.16],
  [34.42, 3.91, 2.83, 0.16],
  ...[-1, 1].map((s) => [wingStairs.u + s * 1.27, 4.96, 0.093, 2.02]),
]
export function upperOutline(ring, entries) {
  const start = ring.findIndex(([x, z]) => x === 1243.9 && z === 5.3)
  const end = ring.findIndex(([x, z]) => x === 1245.4 && z === 36.3)
  if (start < 0 || end < start) throw new Error('Recheck Novostroyek 4 after the footprint update')
  return {
    ring: [...ring.slice(start, end + 1), wing.point(28.34, -17.29)],
    entrances: entries.filter(([i]) => i >= start && i <= end).map(([i, t]) => [i - start, t]),
  }
}

// OSM 197684472, the SE long side of the supermarket. Positive v
// points out to the street. The awning is outside the wall outline.
export const market = site(1316.6, 16.8, 29.96, 17.83, atan2(-22.4, 19.9))
export const lobby = [0.17, 3.24, 0, 2.72]
export const supermarketCars = [
  [13.79, 5.52, 0x413f42, 'hatch'],
  [17.25, 5.32, 0x26323a, 'suv'],
  [26.77, 5.39, 0x983734, 'car'],
  [9.37, 5.62, 0x44484a, 'wagon'],
].map(([u, v, paint, type], i) => [
  ...market.point(u, v),
  market.a + PI / 2 + (i % 2 ? 0.026 : -0.035),
  paint,
  type,
])
// One surface wraps the public entrance, the window wall and the ramp
// from the gravel pull-in. The diagonal is the space between the two lawns.
// All outlines are in the shop frame, including the join to the delivery yard.
export const marketLift = .076
const yardJoin = [-8.38, -17.83]
export const marketVerge = [
  [-17.34, -0.12], [-16.36, 0.04], [-7.37, 0.09],
  [-6.71, 0.17], [-6.18, 0.43], [-5.86, 0.9], [-5.74, 1.53],
  [-5.54, 4.88], [-5.41, 5.28], [-5.12, 5.59], [-4.73, 5.71],
]
export const marketApron = [
  ...marketVerge,
  [6.45, 6.07],
  [7.24, 11.65],
  [29.86, 11.94],
  [34.32, 8.29],
  [34.32, -1.72],
  [29.94, -1.72],
  [29.94, 0],
  [0, 0],
  [0, -17.83], yardJoin,
  [-8.84, -17.06], [-9.04, -16.27], [-9.21, -13.44], [-9.36, -6.32],
  [-9.46, -3.18], [-9.58, -2.64], [-9.88, -2.21], [-10.38, -1.96],
  [-11.05, -1.89], [-15.95, -1.88], [-16.65, -1.99], [-17.52, -2.32],
  [-18.25, -0.48],
]
export const marketLawns = [
  // Narrow end towards the loading bay. Leave a full footway along the windows.
  [
    [-2.08, -2.46], [-2.1, -8.75], [-2.15, -9.07], [-2.28, -9.21],
    [-2.45, -9.18], [-2.59, -8.98], [-4.98, -3.3], [-5.19, -2.66],
    [-5.18, -2.35], [-5.05, -2.12], [-4.81, -1.99], [-4.47, -1.95],
    [-2.74, -1.95], [-2.41, -1.98], [-2.19, -2.14],
  ],
  // Round the leading tip where the path splits on the way down from the cars.
  [
    [-7.22, -4.19], [-7.2, -4.03], [-7.12, -3.9], [-6.99, -3.84],
    [-6.86, -3.85], [-6.75, -3.95],
    [-6.63, -4.2], [-3.65, -11.27], [-3.06, -12.48], [-2.48, -13.48],
    [-2.19, -14.19], [-2.09, -14.92], [-2.09, -16.25], [-2.17, -16.61],
    [-2.39, -16.84], [-2.78, -16.93], [-5.77, -16.91], [-6.34, -16.75],
    [-6.75, -16.39], [-6.96, -15.9], [-7.08, -15.12],
  ],
]

// The mapped centre lines remain available for walking and route lookup.
// Only the tail of the cross path continues beyond the parking court.
export function outsideMarket(line) {
  const [x, z] = line[0]
  if (x === 1315.3 && z === 16.9) return line.slice(2)
  if ((x === 1319.6 && z === 20.7) || (x === 1338.1 && z === -5.7) || (x === 1312.9 && z === -14.9)) return null
  return line
}

// Registered to the mapped monument node 4143199282 and the path loop.
// The paving and the intervening landings are estimated from the two approaches.
export const centre = [1479.32, -90.79]
export const level = 15.978
export const platformRadius = 4.56
export const flags = site(1477.22, -85.16, 5.98, 1.11, 0.811)
export const benches = [
  site(1477.06, -87.66, 2.41, 0.66, 0.656),
  site(1481.33, -94.14, 2.41, 0.66, 0.55 + PI),
  site(1483.02, -89.33, 2.41, 0.66, -1.231),
]
export const stairways = [
  { a: PI, width: 2.37, top: 5.16, treads: [5.61, 6.06, 6.51, 8.85, 9.3, 9.75], rise: 0.172, length: 12.2 },
  { a: -0.428, width: 2.59, top: 5.19, treads: [5.59, 5.99, 6.39], rise: 0.153, length: 11.33 },
].map((f) => ({ ...f, point: site(...centre, 1, 1, f.a).point }))

// Keep the mapped loop except where it runs over the two pairs of low
// stair walls. Round the ends of the caps, leaving a full tread outside.
const [west, east] = stairways
export const monumentLoop = line => line[0][0] === 1500.6 && line[0][1] === -70.2
export function pastMonument(road) {
  const [line, ...attrs] = road
  if (!monumentLoop(line)) return road
  const at = (x, z) => line.findIndex(([a, b]) => a === x && b === z)
  const a = at(1467.1, -85.6), b = at(1468.9, -96), c = at(1475.7, -98.4), d = at(1492.4, -91.4)
  if (a < 0 || b <= a || c <= b || d <= c) return road
  const round = (flight, offsets) => offsets.map(([out, side]) => flight.point(flight.length + out, side))
  return [[
    ...line.slice(0, a + 1),
    ...round(west, [[.26, -4.1], [.65, -3.1], [.94, -2.15], [1, 0], [.95, 1.96],
      [.7, 2.95], [.24, 3.8], [-.52, 4.52]]),
    ...line.slice(b, c + 1),
    [1477.04, -98.44], [1478.39, -98.46], [1479.71, -98.52],
    [1481.07, -98.65], [1482.4, -98.8], [1484.42, -99.03], [1486.3, -99.1],
    ...round(east, [[-.31, -3.99], [.56, -3.03], [.98, -2.04], [1.09, -.95],
      [1.05, 0], [.95, 2.1], [.91, 3.4], [1.07, 4.69]]),
    ...line.slice(d + 1),
  ], ...attrs]
}

// Meet the last slab squarely before turning out to the road.
export const stairAprons = [
  [west.point(west.length - .06, 0), west.point(west.length + 1, 0), [1463.04, -90.45], [1461.65, -90.22], [1460.21, -90.45]],
  [east.point(east.length - .06, 0), east.point(east.length + 1.05, 0), [1491.66, -96.95], [1494.94, -103.15]],
]
export const whiteBlueWhite = [0xffffff, 0x0083d6, 0xffffff]

export function onEastSite(x, z) {
  // The low aprons on the east approach face the road across an open
  // shoulder. Keep the dense, generated forest beyond the sheds.
  if (x > 1642 && x < 1766 && z < -41 && z > -137) {
    if (x > 1727 && x < 1762 && z > -74) return true
    if (z < -59 && z > -96 && x < 1750 && x > 1651) return true
    if (z <= -96 && x > 1647 && x < 1754) return true
  }
  if (x > 1235 && x < 1349 && z > -52 && z < 65) {
    const u = (x - wing.x) * cos(wing.a) + (z - wing.z) * sin(wing.a)
    const v = (z - wing.z) * cos(wing.a) - (x - wing.x) * sin(wing.a)
    if (u > -11 && u < 48 && v > -1 && v < 44) return true
    if (u > 44 && u < 72 && v > -33 && v < 18) return true
  }
  if (x > 1270 && x < 1359 && z > -50 && z < 42) {
    const u = (x - market.x) * cos(market.a) + (z - market.z) * sin(market.a)
    const v = (z - market.z) * cos(market.a) - (x - market.x) * sin(market.a)
    return u > -10.5 && u < 39.6 && v > -37.1 && (v < 18 || (v < 36 && u > 3 && u < 18))
  }
  if (onStopIsland(x, z) || mastClearing(x, z)) return true
  return x > 1433 && x < 1511 && z > -110 && z < -52
}
export const shopFloor = 20.203
// The loading platforms sit at shop level. Each stair descends along its
// wall, away from the landing. Positive depth is out into the yard.
export const serviceApron = [
  yardJoin,
  [32.69, -17.83],
  [32.69, -21.22],
  [30.07, -21.22],
  [30.07, -30.51],
  [14.16, -30.51],
  [13.67, -27.38],
  [0.56, -26.76],
  [-4.34, -27.09], [-5.53, -26.48], [-6.52, -24.73], [-7.68, -21.61],
]

export function onServiceApron(x, z, pad = 0) {
  const dx = x - market.x, dz = z - market.z
  const u = dx * cos(market.a) + dz * sin(market.a)
  const v = dz * cos(market.a) - dx * sin(market.a)
  return outlineDistance(serviceApron, u, v) >= -pad
}

// The direct walk by the windows drops three steps to the service yard.
// Keep the outer path continuous for the sloping approach from the cars.
export const windowSteps = { width: 1.92, start: 11.84, top: 14.42, level: 19.87, count: 3, run: .39, rise: .158 }
export const dockStairs = { count: 7, rise: 0.164, run: 0.281 }
export const docks = [
  { side: true, mid: 12.92, width: 1.97, depth: 1.51, dir: 1 },
  { mid: 3.98, width: 3.56, depth: 1.86, dir: -1 },
  { mid: 12.67, width: 3.84, depth: 1.85, dir: 1 },
].map((d) => {
  const [x, z] = d.side ? market.point(market.w, 0) : market.point(market.w, -market.d)
  const a = market.a - (d.side ? PI / 2 : PI)
  return { ...d, wall: site(x, z, 0, 0, a) }
})
export const shedCenter = [28.55, -26.06]
export const storeShed = site(...market.point(...shedCenter), 2.63, 7.52, market.a)
export const palletStacks = [
  [25.93, -21.61, 5],
  [28.48, -21.55, 7],
]
export const yardBins = [
  [18.65, -28.48],
  [20.18, -28.61],
]
export const binFence = [
  [15.04, -28.91, 0.09, 3.06],
  [17.98, -30.39, 5.96, 0.09],
]
export const yardPole = [16.52, -31.49]

// The source height grid rolls over the loading doors. The photographs
// show a full flight down to a nearly level pad, also below the side exit.
// Shape the ground once so kerbs, foliage, feet and paving agree.
export function gradeServiceYard(raw) {
  const n = Math.sqrt(raw.length),
    step = 5600 / (n - 1)
  const blend = (v) => Math.min(1, Math.max(0, v))
  for (let j = Math.ceil(2750 / step); j <= 2832 / step; j++) {
    for (let i = Math.ceil(4036 / step); i <= 4152 / step; i++) {
      const x = i * step - 2800,
        z = j * step - 2800
      const u = (x - market.x) * cos(market.a) + (z - market.z) * sin(market.a)
      const d = (x - market.x) * sin(market.a) - (z - market.z) * cos(market.a)
      const k = j * n + i
      const edge = Math.max(-u, u - 43, d - 31, (u > 24 ? 10 : 16) - d)
      const h = 19.04 - 0.003 * u - 0.002 * (d - 18)
      raw[k] += Math.round((100 * h - raw[k]) * blend(1 - edge / 7))
      // Keep the lane below the basement sills on the return of No. 4.
      const a = (x - wing.x) * cos(wing.a) + (z - wing.z) * sin(wing.a)
      const v = (z - wing.z) * cos(wing.a) - (x - wing.x) * sin(wing.a)
      const slope = Math.max(44 - a, a - 50, -36 - v, v - 8)
      raw[k] += Math.round(Math.min(0, 1987 - raw[k]) * blend(1 - slope / 5.2))
    }
  }
  gradeAscents(raw, rear)
}

function dockFloor(u, v) {
  for (const { side, mid, width, depth, dir } of docks) {
    const x = dir * ((side ? -v : market.w - u) - mid)
    const out = side ? u - market.w : -market.d - v
    if (out < 0 || out > depth || x < -width / 2) continue
    if (x <= width / 2) return shopFloor
    const step = Math.ceil((x - width / 2) / dockStairs.run)
    if (step <= dockStairs.count) return shopFloor - step * dockStairs.rise
  }
}

function stairwayLevel(f, t) {
  let y = level
  if (t <= f.top) return y
  for (const end of f.treads) {
    y -= f.rise
    if (t <= end) break
  }
  return y
}

export function localFloor(x, z, h) {
  if (z > 721 && z < 776 && x > 694 && x < 862.1) return h + bendLift(x, z)
  if (centrePad.contains(x, z) || forestPad.contains(x, z)) return h + centreLift
  if (x >= 1206 && x < 1235 && z >= -36 && z <= 44) return ascentFloor(x, z, h)
  if (x > 1269 && x < 1291 && z > -5 && z < 23) {
    const u = (x - wing.x) * cos(wing.a) + (z - wing.z) * sin(wing.a)
    const v = (z - wing.z) * cos(wing.a) - (x - wing.x) * sin(wing.a)
    const f = wingStairs
    if (u >= 25 && u <= 35.9 && v >= 0 && v <= f.top) return wingDeck
    if (abs(u - f.u) < f.w / 2 && v > f.top && v < f.top + f.count * f.run)
      return wingDeck - f.rise * Math.ceil((v - f.top) / f.run)
    const g = bankStairs
    const low = footStairs
    const pad = landing - g.count * g.rise
    if (abs(v - low.v) <= low.w / 2 && u >= g.top + g.run * g.count && u <= low.top + low.run * low.count)
      return pad - low.rise * Math.max(0, Math.ceil((u - low.top) / low.run))
    if (abs(v - g.v) <= g.w / 2 && u >= f.u - f.w / 2 && u < g.top + g.run * g.count)
      return landing - g.rise * Math.max(0, Math.ceil((u - g.top) / g.run))
  }
  if (x > 1292 && x < 1341 && z > -25 && z < 33) {
    const u = (x - market.x) * cos(market.a) + (z - market.z) * sin(market.a)
    const v = (z - market.z) * cos(market.a) - (x - market.x) * sin(market.a)
    if (u > -0.07 && u < 4.69 && v > 0 && v < 4.055) return shopFloor
    if (u >= 0 && u <= market.w && v <= 0 && v >= -market.d) return shopFloor + 0.18 * Math.min(1, -v / 2.4)
    const step = windowSteps
    if (u >= -step.width && u < 0 && -v >= step.start && -v < step.top + step.count * step.run)
      return step.level - step.rise * Math.max(0, Math.ceil((-v - step.top) / step.run))
    const dock = dockFloor(u, v)
    if (dock !== undefined) return dock
    if (u < 0 && outlineDistance(marketApron, u, v) > 0) {
      if (marketLawns.some(ring => outlineDistance(ring, u, v) > 0)) return h
      return h + marketLift
    }
    return v <= -market.d && outlineDistance(serviceApron, u, v) > 0 ? h + marketLift : h
  }
  if (x > 1582 && x < 1596 && platform.contains(x, z)) return h + platformLift
  if (x > 1526) return stopFloor(x, z, h)
  const dx = x - centre[0],
    dz = z - centre[1]
  if (abs(dx) > 13 || abs(dz) > 13) return h
  if (hypot(dx, dz) < platformRadius) return level
  for (const f of stairways) {
    const t = dx * cos(f.a) + dz * sin(f.a),
      w = dz * cos(f.a) - dx * sin(f.a)
    if (t < 4 || t > f.length || abs(w) > f.width / 2) continue
    return stairwayLevel(f, t)
  }
  return h
}
export function easternObstacles(terrain) {
  const rect = (u, v, w, d) => site(...market.point(u, v), w, d, market.a).ring
  const bankRail = (u, v, w, d) => ({
    ring: site(...wing.point(u, v), w, d, wing.a).ring,
    top: (x, z) => {
      const along = (x - wing.x) * cos(wing.a) + (z - wing.z) * sin(wing.a)
      const t = (along - bankStairs.top) / bankStairs.run
      return t < 0 ? landing + 1.16 : landing + 1 - Math.min(bankStairs.count, t) * bankStairs.rise
    },
  })
  const rings = [
    ...railings,
    { ring: retaining.ring, top: (x, z) => {
      const v = (z - retaining.z) * cos(retaining.a) - (x - retaining.x) * sin(retaining.a)
      return retainingHeight(Math.max(0, Math.min(4, Math.round(2 + 5 * v / retaining.d)))) + 0.063
    } },
    ...wingRails.map(([u, v, w, d], i) => ({
      ring: site(...wing.point(u, v), w, d, wing.a).ring,
      top: (x, z) => {
        if (i < 4) return wingDeck + 1.06
        const out = (z - wing.z) * cos(wing.a) - (x - wing.x) * sin(wing.a) - wingStairs.top
        return wingDeck + 1 - wingStairs.rise * Math.max(0, Math.min(wingStairs.count, out / wingStairs.run))
      },
    })),
    site(...centre, 1.39, 1.45, 0.12).ring,
    site(1479.51, -89.62, 1.875, 0.56, 0.12).ring,
    flags.ring,
    ...stopObstacles(terrain),
    ...mastObstacles(),
    rect(4.04, 1.39, 0.711, 1.46),
    rect(20.86, 1.097, 1.82, 2.091),
    rect(26.63, 1.097, 6.36, 2.091),
    storeShed.ring,
    ...binFence.map((p) => ({ ring: rect(...p), height: marketLift + 1.896 })),
    rect(24.682, -18.621, 0.633, 0.951),
    bankRail(39.38, bankStairs.v - 1.49, 12.58, 0.19),
    bankRail(bankStairs.top + 2.45, bankStairs.v + 0.57, 4.9, 0.052),
    bankRail(38.14, bankStairs.v + 1.49, 15.08, 0.19),
  ]
  for (const { wall, mid, width, depth, dir } of docks) {
    const rail = (x, v, w, d) => site(...wall.point(x, v), w, d, wall.a).ring
    const run = dockStairs.run * dockStairs.count
    const top = (x, z) => {
      const u = (x - wall.x) * cos(wall.a) + (z - wall.z) * sin(wall.a)
      const t = (dir * (u - mid) - width / 2) / dockStairs.run
      return shopFloor + 0.99 - Math.max(0, Math.min(dockStairs.count, t)) * dockStairs.rise
    }
    rings.push({ ring: rail(mid + (dir * run) / 2, depth, width + run, 0.055), top })
    rings.push({ ring: rail(mid - (dir * width) / 2, depth / 2, 0.069, depth), top })
  }
  for (const f of stairways) {
    const top = (x, z) => stairwayLevel(f, (x - centre[0]) * cos(f.a) + (z - centre[1]) * sin(f.a)) + 0.251
    for (const side of [-1, 1]) {
      const { ring } = site(...f.point((f.length + 4.24) / 2, side * (f.width / 2 + 0.19)), f.length - 4.24, 0.38, f.a)
      rings.push({ ring, top })
    }
  }
  return rings
}
