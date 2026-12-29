import { seatTaken } from './partyPlayers.js'
import { stationSteps } from './railPlots.js'
import { flight, flightEnd, flightLine, flightRise, handrail } from './dutyPlan.js'

// Metres along the platform from the bottom of the northern stair, and
// across it toward the island. All five OSM platform segments share this frame.
export const bearing = Math.atan2(141.6, 99.9)
const c = Math.cos(bearing),
  s = Math.sin(bearing)
export function railPoint(u, w) {
  return [777.1 + c * u - s * w, 1066.1 + s * u + c * w]
}
export function railLocal(x, z) {
  return [(x - 777.1) * c + (z - 1066.1) * s, (z - 1066.1) * c - (x - 777.1) * s]
}
export const platformWays = new Set([106170762, 114641074, 178027728, 178027731, 1010803495])
export const depotBuildings = new Set([
  721857925, 138473109, 178027907, 585774707, 585774708, 460742177, 1302596894,
  1010803492, 1010803496,
])
export const datum = 10.12 // fitted track bed in height.bin, metres
export const deck = 1.43,
  lower = 0.52,
  board = 0.315,
  island = 0.635
// Each stair starts at its lowest tread. The southern flight has nine
// mapped steps. Other risers and platform widths are photo estimates.
export const flights = [
  { u: 0, w: 0.04, dir: 0, n: 10, length: 4.33, width: 2.32, lo: 0.105, hi: deck },
  { u: 61.29, w: 0.04, dir: Math.PI, n: 9, length: 3.86, width: 2.84, lo: lower, hi: deck },
  { u: 16.7, w: -6.17, dir: Math.PI / 2, n: 9, length: 3.65, width: 2.92, lo: 0.114, hi: deck },
  { u: -1.81, w: 4.84, dir: Math.PI / 2, n: 3, length: 0.86, width: 1.93, lo: board, hi: island },
]
// The red commuter uses the long platform road. The ET2ML stands on
// the separate island road beyond the end of the locomotive-hauled set.
export const cabStart = 76.8,
  carLength = 21.05,
  cars = 4
export const blueW = u => 10 - (u - 4) * 0.00029
export const blueTurn = -0.00029
const pitch = 25.22, coachCount = 6
export const express = { start: 7.5, end: 7.5 + pitch * coachCount, w: 3.79 }
export const doorway = 1.62
export const stepRun = 0.258
export const stepRise = (deck - lower) / 5
export const stepStart = 1.89
export const coaches = Array.from({ length: coachCount }, (_, i) => {
  const first = i === 0, last = i === coachCount - 1
  const start = express.start + i * pitch, end = start + pitch
  const lo = start + (first ? 3.66 : 0.21), hi = end - (last ? 3.66 : 0.21)
  const a = lo + 2.32, b = hi - 2.32
  const doors = [lo + 1.16, hi - 1.16].map(u => ({
    u, low: u > 61.29, open: u < 57.43 || u > 61.29,
  }))
  // Opposing banks leave a little extra knee room at the middle bay.
  const bays = first || last ? 8 : 10
  const rows = Array.from({ length: 2 * bays }, (_, j) => {
    const dir = j < bays ? 1 : -1
    const offset = 0.86 + Math.min(j, 2 * bays - 1 - j) * ((b - a) / 2 - 1.67) / (bays - 1)
    return { u: dir === 1 ? a + offset : b - offset, dir }
  })
  return { start, end, first, last, lo, hi, a, b, doors, bays, rows, number: i + 1 }
})
function coachAt(u) {
  return coaches[Math.max(0, Math.min(coaches.length - 1, Math.floor((u - express.start) / pitch)))]
}
function nearTrain(x, z) {
  return x > 773 && x < 871 && z > 1069 && z < 1204
}
export function aboard(x, z) {
  if (!nearTrain(x, z)) return
  const [u, w] = railLocal(x, z)
  if (u >= coaches[0].lo && u <= coaches.at(-1).hi && Math.abs(w - express.w) < 1.61)
    return coachAt(u)
}

// The aisle is narrower than an outdoor obstacle plus the usual margin.
// Resolve against the continuous seat banks in the train's own frame.
export function trainBlocked(x, z) {
  if (!nearTrain(x, z)) return false
  const [u, w] = railLocal(x, z)
  const side = w - express.w, across = Math.abs(side)
  if (u < express.start - 0.35 || u > express.end + 0.35 || across > 1.84) return false
  const car = coachAt(u)
  if (u < coaches[0].lo + 0.25 || u > coaches.at(-1).hi - 0.25) return true
  if (u < car.lo + 0.19 || u > car.hi - 0.19) return across > 0.43
  if (side > 1.28) return true
  if (side < -1.28 && !car.doors.some(d => d.open && Math.abs(u - d.u) < doorway / 2 - 0.17)) return true
  if (Math.abs(u - car.a) < 0.22 || Math.abs(u - car.b) < 0.22) return across > 0.43
  return u > car.a + 0.32 && u < car.b - 0.32 && across > 0.34
}

function trainFloor(u, w) {
  if (u < coaches[0].lo || u > coaches.at(-1).hi || w < 1.83 || w > 5.42) return
  const door = coachAt(u).doors.find(d => d.open && Math.abs(u - d.u) <= doorway / 2)
  if (door?.low) return lower + Math.min(5, Math.max(0, 1 + Math.floor((w - stepStart) / stepRun))) * stepRise
  if (w >= 2.17 || door) return deck
}

const seatLine = row => row.u + row.dir * 0.05

export function trainSeat(state, other) {
  const { x, z, yaw } = state
  const car = aboard(x, z)
  if (!car || state.mode !== 'walk' || state.jump || state.seat || state.target || state.pitch < -0.55) return
  const [u, w] = railLocal(x, z)
  const across = s * Math.sin(yaw) - c * Math.cos(yaw)
  if (u <= car.a || u >= car.b || Math.abs(across) < 0.37) return
  const side = Math.sign(across)
  const aim = u - (c * Math.sin(yaw) + s * Math.cos(yaw)) * 0.68
  const row = car.rows.reduce((best, r) => Math.abs(aim - r.u) < Math.abs(aim - best.u) ? r : best)
  if (Math.abs(row.u - u) > 1.21) return
  const spot = seatLine(row)
  for (const offset of [1.21, 0.71]) {
    const [px, pz] = railPoint(spot, express.w + side * offset)
    if (seatTaken(other, px, pz)) continue
    const [ex, ez] = railPoint(spot, express.w)
    const yaw = Math.atan2(-row.dir * c, -row.dir * s)
    // Turn the head toward the view, keeping the avatar facing along the seat.
    const lookYaw = yaw - row.dir * side * (offset > 1 ? 0.89 : -0.53)
    return {
      x: px, z: pz, y: datum + deck + 0.458, yaw, lookYaw,
      pitch: 0.042, comfortable: true, exit: { x: ex, z: ez, yaw },
    }
  }
}

// All four places in a row open onto the same point in the aisle. If several
// riders get up at once, each has only the others' seated poses to go by.
// Use row and window order so even rounded positions give the same choices.
export function trainExit(seat, others) {
  const car = aboard(seat.x, seat.z)
  if (!car) return seat.exit
  const seated = [seat], occupied = []
  for (const friend of others) {
    const p = friend.told ?? friend
    if (p.seatYaw != null && aboard(p.x, p.z) === car && (p.y == null || Math.abs(p.y - seat.y) < .32)) seated.push(p)
    for (const at of friend.told ? [p, friend] : [p]) {
      if (at.seatYaw == null && (at.y == null || Math.abs(at.y - datum - deck) <= 1.2)) occupied.push(at)
    }
  }
  const riders = seated.map(p => {
    const [u, w] = railLocal(p.x, p.z)
    const row = car.rows.find(r => Math.abs(r.u - u) < .2)
    return { p, u: row ? seatLine(row) : u, w }
  })
  riders.sort((a, b) => a.u - b.u || a.w - b.w)
  // Keep looking along the aisle even for the last sitter. The other three
  // can already be standing shoulder to shoulder around that row.
  for (const { p, u } of riders) {
    for (const offset of [0, .96, -.96, 1.92, -1.92, 2.88, -2.88]) {
      const [x, z] = railPoint(u + offset, express.w)
      if (!aboard(x, z) || trainBlocked(x, z) || occupied.some(at => Math.hypot(at.x - x, at.z - z) < .68)) continue
      if (p === seat) return { ...seat.exit, x, z }
      occupied.push({ x, z })
      break
    }
  }
  return seat.exit
}

export const islandTrain = [
  { u: -40.6, w: 9.816, turn: 0.0043, length: 17.6, loco: true },
  ...[-19.15, 6.17, 31.49].map((u) => ({
    u,
    w: u < 4 ? 10 + (u - 4) * 0.0043 : 10 - (u - 4) * 0.00029,
    turn: u < 4 ? 0.0043 : -0.00029,
    length: 25.12,
  })),
]
export const wirePosts = [
  [4.8, -4.09],
  [27, -4.64],
  [54.1, -4.38],
  [79.45, -4.7],
  [105, -4.86],
  // Two more stand below the duty office in the photographs of the 1980s.
  [138.5, -3.5],
  [163.4, -3.5],
]
export const nameBoards = [9.4, 51.05]
export const accessRamp = { base: flights[1], left: -2.49, right: -1.38, landing: 1.37 }
// In the platform view of 7 July 2013 the pavement continues out past
// the first single lighting pole below the steps. Estimate the outside
// edge from the pole and leave the tree line beyond it on natural ground.
// Three sections run down to the verge, along it and back to the deck.
export const platformApron = [
  [accessRamp.base.u + accessRamp.landing, -2.06],
  [69.8, -6.58],
  [83.6, -6.58],
  [97.4, -2.06],
]
export const apronHeight = w => lower - .108 * (-2.06 - w)

// Straight portions of OSM 701315585, 883068618 and 701315580 in
// platform coordinates. The wagons are a winter snapshot. Lengths and
// colours are inferred where trees obscure the ends of the trains.
const freightPitch = 13.89
const along = (u, [a, b, c, d]) => {
  const slope = (d - b) / (c - a)
  return [u, b + slope * (u - a), Math.atan(slope)]
}
function freightRow(start, count, segments) {
  return Array.from({ length: count }, (_, i) => {
    const u = start + freightPitch * i
    return along(u, segments.find(segment => u < segment[2]))
  })
}
const farSiding = [36.11, 32.08, 344.09, 32.51]
export const shunter = along(60.5, farSiding)
export const serviceWagons = [
  [-12, -10.16, -0.0324],
  [-25.9, -9.7, -0.0324],
  ...freightRow(3, 27, [[-155.2, 16.2, 43.9, 15.67], [43.9, 15.67, 372.2, 16.102]]),
  ...freightRow(73.5, 22, [[-21.8, 27.09, 135.19, 26.6], [135.19, 26.6, 300.99, 26.82], [300.99, 26.82, 424, 25.38]]),
  ...freightRow(75.86, 22, [farSiding, [344.09, 32.51, 419.67, 31.37]]),
]
export const yardTowers = [[-3.8, -3.29], [83.6, 6.88], [311, -1.24], [580, 17]]
// Keep the footpath on the lake side clear as it hugs the last siding.
export const yardFrames = Array.from({ length: 9 }, (_, i) => [
  -32.08 + i * 52, 5.94, i === 6 || i === 7 ? 48.6 : 45.94,
])
export function stationSurface(u, w) {
  const floor = trainFloor(u, w)
  if (floor != null) return floor
  const { base, left, right } = accessRamp
  if (w >= left && w <= right && u >= base.u - base.length && u <= base.u)
    return base.lo + ((base.u - u) / base.length) * (base.hi - base.lo)
  if (u >= base.u && u <= base.u + accessRamp.landing && w >= left && w < -2.06) return lower
  if (u >= 4.33 && u <= 57.43 && w >= -2.52 && w <= 1.9) return deck
  if (u >= 61.29 && u <= 175.63 && w >= -2.06 && w <= 1.85) return lower
  if (w < -2.06 && u >= platformApron[0][0] && u <= platformApron.at(-1)[0]) {
    for (let i = 1; i < platformApron.length; i++) {
      const [b, end] = platformApron[i]
      if (u > b) continue
      const [a, start] = platformApron[i - 1]
      if (w >= start + (end - start) * (u - a) / (b - a)) return apronHeight(w)
      break
    }
  }
  const step = flightRise(u, w)
  if (step != null) return step
  if (u >= -19.2 && u <= 18.66 && w >= 5.7 && w <= 7.63) return island
  if (u >= -2.9 && u <= -0.72 && w >= 1.45 && w <= 4.84) return board
  for (const a of flights) {
    const dx = u - a.u,
      dz = w - a.w,
      x = dx * Math.cos(a.dir) + dz * Math.sin(a.dir),
      z = dz * Math.cos(a.dir) - dx * Math.sin(a.dir)
    if (x >= 0 && x <= a.length && Math.abs(z) <= a.width / 2)
      return a.lo + ((a.hi - a.lo) * Math.min(a.n, 1 + Math.floor((x * a.n) / a.length))) / a.n
  }
  if (u >= -23 && u < 4.33 && w >= -2.55 && w < 1.5) return 0.105
  return 0
}
export function stationFloor(x, z, base) {
  if (x < 747 || x > 886 || z < 1046 || z > 1218) return base
  if (x > 869 && x < 876 && z > 1146 && z < 1153) {
    for (const step of stationSteps) if (step.contains(x, z, .001)) return Math.max(base, datum + step.rise)
  }
  const h = stationSurface(...railLocal(x, z))
  return h ? datum + h : base
}
// Northern service yard. The drive meets the fence at u = -44.45.
// Keep its painted gates and the narrow returns in the collision plan.
export const yardPanels = [
  [-34.13, -43.82, -42.38, -39.92, 0x969a9c],
  [-42.38, -39.92, -43.53, -38.14, 0x843d39, true],
  [-46.62, -39.92, -45.47, -38.14, 0x843d39, true],
  [-46.62, -39.92, -57.9, -39.92, 0x95999a],
  [-57.9, -39.92, -57.9, -47.4, 0x338069],
]
export const yardCars = [
  [-52.47, -45.25, bearing - 1.86, 0xe1e1d9, 'car', 0.106],
]
export const shelterPosts = { along: [29.84, 31.45, 33.06], front: -1.072, rear: -2.35, width: .05, height: 2.36 }
export function depotObstacles() {
  const shapes = []
  function rect(u, w, width, depth, a = 0, surface) {
    const ring = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([i, j]) =>
      railPoint(
        u + ((i * width) / 2) * Math.cos(a) - ((j * depth) / 2) * Math.sin(a),
        w + ((i * width) / 2) * Math.sin(a) + ((j * depth) / 2) * Math.cos(a),
      ),
    )
    shapes.push({ ring, ...surface })
  }
  const blueMid = cabStart + (carLength * cars) / 2
  rect(blueMid, blueW(blueMid), carLength * cars, 3.46, blueTurn)
  for (const { u, w, length, turn } of islandTrain) rect(u, w, length, 3.15, turn)
  // The pipe rails of the steps up to the duty office.
  const bankRail = (x, z) => datum + flightLine(-railLocal(x, z)[1]) + .98
  for (const k of [-1, 1]) rect(flight.u + k * handrail.off, -(flight.from + flightEnd) / 2, .055, flightEnd - flight.from + .2, 0, { top: bankRail })
  const { base, left, right } = accessRamp
  const rampRail = (x, z) => {
    const t = Math.max(0, Math.min(1, (base.u - railLocal(x, z)[0]) / base.length))
    return datum + lower + (deck - lower) * t + 0.98
  }
  for (const w of [left, right, 1.45])
    rect(base.u - base.length / 2, w, base.length, 0.055, 0, { top: rampRail })
  for (const [u, w, angle] of serviceWagons) rect(u, w, 13.46, 3.14, angle)
  rect(...shunter.slice(0, 2), 16.05, 3.14, shunter[2])
  for (const [u, w] of yardTowers) rect(u, w, 1.25, 1.25)
  // The canopy has open bays facing the track. Only the sides and back
  // have sheet walls. The bench inside shares the other platform seats.
  const { along, front, rear, width, height } = shelterPosts
  for (const u of along) for (const w of [front, rear])
    rect(u, w, width, width, 0, { top: () => datum + deck + height })
  const sheet = { top: () => datum + deck + 2.13 }
  for (const u of [30.65, 32.26]) rect(u, -2.37, 1.56, .03, 0, sheet)
  for (const u of [29.84, 33.06]) rect(u, -1.99, .03, .74, 0, sheet)
  for (const [u, w, h] of stationBins) rect(u, w, .434, .441, 0, { top: () => datum + h + .699 })
  rect(-21.27, -55.24, 6.32, 4.75)
  rect(-35, -50.81, 2.2, 3.08, -0.032, { height: 2.18 }) // lock-up beside the grocery
  for (const [u, w, v, z] of yardPanels) {
    rect((u + v) / 2, (w + z) / 2, Math.hypot(v - u, z - w), 0.11, Math.atan2(z - w, v - u), { height: 2.18 })
  }
  for (const u of [4.65, 6.03, 12.04, 13.48]) rect(u, -55.09, 1.357, 0.946, 0, { height: 0.94 })
  for (const u of [-17.91, -9.49]) rect(u, -32.883, 0.15, 22.04, 0, { height: 1.96 })
  // railing along the back of the platform, broken at the station steps
  for (const [lo, hi] of [
    [4.38, 15.17],
    [18.23, 57.36],
  ])
    rect((lo + hi) / 2, -2.5, hi - lo, 0.054, 0, { top: () => datum + deck + 1.03 })
  return shapes
}
// Concrete litter bins, and how high the ground they stand on is.
export const stationBins = [
  [24.42, -2.15, deck],
  [46.4, -7.65, .096],
  [39.38, -7.59, .096],
  [35.75, -7.82, .096],
  [43.4, -7.57, .096],
  [-4.45, -2.22, .096],
]
export const seats = [
  [36.32, -2.04],
  [51.6, -2.02],
  [46.39, -6.43],
  [43.22, -6.1],
  [39.3, -5.93],
  [35.7, -6.02],
  [31.45, -2.019],
]

export function onYardDrive(x, z) {
  if (x < 764 || x > 808 || z < 979 || z > 1018) return false
  const [u, w] = railLocal(x, z)
  return u >= -60.2 && u <= -36.24 && w >= -60.22 && w <= -40
}
export function onForecourt(x, z) {
  if (x < 667 || x > 936 || z < 885 || z > 1161) return false
  const [u, w] = railLocal(x, z)
  return (u >= -50 && u <= 72 && w >= -99 && w <= 0) ||
    (u < -50 && u >= -128 && w >= -70 && w <= -51) ||
    (u >= -61 && u < -50 && w >= -51 && w <= -23)
}
