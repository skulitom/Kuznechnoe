import { friendInWay, swingDoor } from './swingDoor.js'
import { story } from './gameMode.js'
import { powered } from './powerCut.js'

// The outline, garage and ends of the long spans are from town.json.
// The rest is a visual approximation in metres, fitted to the overhead view.
export const garageId = 2307005
const post = [374.6, -114.5]
export function powerBoundary(data) {
  return data.areas?.find(
    ([k, p]) => k === 12 && p.some(([x, z]) => Math.hypot(x - post[0], z - post[1]) < 0.5),
  )?.[1]
}

// Keep crowns as well as trunks off the lawn. Allow for the slanted west
// fence without clearing the trees down the bank on Zelyonaya Street.
export function powerClearing(x, z, margin = 0) {
  // The west end of the garage projects almost a metre past the fence.
  if (x >= 436.3 - margin && x <= 486.5 + margin &&
      z >= -116.9 - margin && z <= -108.9 + margin) return true
  return x >= 374.6 - margin && x <= 536.6 + margin &&
    z >= -116.9 - margin && z <= -27.9 + margin &&
    x >= 374.6 + 0.0624 * (z + 114.5) - margin &&
    z <= -27.9 - 0.014 * (x - 380) + margin &&
    z >= -114.5 - (x - 374.6) * 0.0215 - margin &&
    z >= -116.9 + 0.0683 * (x - 486.4) - margin &&
    z >= -114.1 + 0.846 * (x - 527.4) - margin
}

export const yardDrive = [
  [377.5, -114.56], [379, -103], [381, -92], [384, -85], [390, -79],
  [395, -76.7], [402, -75.8], [433, -75.5], [478, -75.7],
  [485, -76.5], [491, -80], [495, -86], [497, -93], [496, -98], [492, -103], [486.5, -105.5],
]
export const yardSpur = [[469, -75.6], [469.1, -62], [472, -51], [472.8, -36]]
export const tanks = [[410.2, -85.6], [451.5, -85.9]]
// Offset the groups and leave the open east end visible beside the narrow pond.
export const cabinets = [
  [387.3, -106, 3], [387.7, -97, 4], [431.2, -96, 2], [506.6, -108, 3], [518.2, -96, 2],
  [389, -68, 3], [436.4, -65, 2], [474.4, -68, 2], [504.2, -67, 3], [517, -44, 3],
]
export const stands = [
  [402, -101], [446.5, -101.9], [511.1, -91.8], [465.1, -85.9],
  [482.1, -85.6], [517.8, -63.6],
  [397.8, -67.6], [409.5, -67.6], [448, -67.8], [457.8, -67.8], [484.6, -68.4],
  [387.6, -55.5], [423.4, -56], [480.1, -54.8], [489, -54.8], [496.4, -54.8], [508.7, -55.9], [526.4, -59.4],
  [398.8, -43.2], [411.6, -43.3], [442.4, -43.7], [458.4, -44.2],
]
export const portals = [
  [401.5, -95.8, 12], [445.7, -96, 12], [486.8, -94, 9], [510, -96, 8.6],
  [399, -69, 10.4], [410.5, -69, 10.4], [449.3, -69, 10.4], [460.8, -69, 10.4],
  [485.8, -69, 10.4], [520.5, -69, 8], [504, -63.4, 9.8],
  [399, -42.1, 10.4], [410.5, -42.1, 10.4], [443.6, -42.3, 11], [456.4, -42.3, 11],
]

// Looking south from the lane, the left end of the garage is the east corner.
// Local +u goes right towards the garage. +w faces out onto the lane.
const angle = Math.atan2(2.8, 41) + Math.PI
const c = Math.cos(angle), sn = Math.sin(angle)
export const powerEntry = {
  x: 0, w: 0, width: 1.38, height: 2.3, angle,
  left: -6.1, right: 2.85, buttonX: -1.075,
}
export function powerPoint(u, w) {
  const along = u - powerEntry.right
  return [486.4 + c * along - sn * w, -116.9 + sn * along + c * w]
}
const [doorX, doorZ] = powerPoint(0, 0)
function doorCoords(x, z) {
  const dx = x - doorX, dz = z - doorZ
  if (Math.abs(dx) > 5 || Math.abs(dz) > 5) return
  return [dx * c + dz * sn, dz * c - dx * sn]
}
// The two gravel tracks inside the fence.
export function onPowerDrive(x, z) {
  if (x < 375 || x > 500 || z < -116 || z > -34) return false
  return [[yardDrive, 1.95], [yardSpur, 1.6]].some(([line, half]) => line.some(([a, b], i) => {
    if (!i) return false
    const [c, d] = line[i - 1], u = a - c, v = b - d, t = Math.max(0, Math.min(1, ((x - c) * u + (z - d) * v) / (u * u + v * v)))
    return Math.hypot(x - c - t * u, z - d - t * v) < half
  }))
}
export function onPowerApron(x, z, margin = 0) {
  const p = doorCoords(x, z)
  return !!p && Math.abs(p[0]) < 1.32 + margin && p[1] < 3.55 + margin && p[1] > -1.8 - margin
}
export function underPowerLintel(x, z) {
  const p = doorCoords(x, z)
  return !!p && Math.abs(p[0]) < 1 && p[1] < 0.7 && p[1] > -0.35
}

const gate = swingDoor(powerEntry, doorCoords, angle, 'power')
export const powerAngle = gate.rotation
export function powerAction(s) {
  const action = gate.action(s)
  return action === 'open' && doorCoords(s.x, s.z)[1] > 0 ? 'buzz' : action
}
export const usePowerDoor = gate.use
export function advancePowerDoor(s, dt, reduced, friends = []) {
  if (s.powerOpen) {
    const near = ({ x, z }) => {
      const p = doorCoords(x, z)
      return !!p && Math.hypot(...p) <= 3.5
    }
    if (!near(s) && !friendInWay(friends, near)) s.powerOpen = false
  }
  const moved = gate.advance(s, dt, reduced, friends)
  return (story() && advanceDrive(s, dt, reduced, friends)) || moved
}
export function powerDoorBlocked(x, z, state) {
  if (Math.abs(x - driveGate.x) < 3.4 && Math.abs(z - driveGate.z) < .6 && story()) {
    const [u, w] = atDrive(x, z)
    return Math.abs(w) < .43 && Math.abs(u) + .3 > driveGap(state)
  }
  const p = doorCoords(x, z)
  return !!p && gate.blocked(p[0], p[1], state)
}

// Trim the two concrete runs at the actual wall ends, not at the nearest
// whole panel. The garage itself fills the rest of the northern edge.
export const garageWest = [436.32, -115.82]

// Two whole bays, measured from the end of the concrete run. Leaves slide
// in pairs into pockets on either side. The gap is measured from the centre.
const dx = garageWest[0] - post[0], dz = garageWest[1] - post[1]
const length = Math.hypot(dx, dz), half = length / Math.ceil(length / 3.08), along = dx / length, rise = dz / length
export const driveGate = { x: post[0] + along * half, z: post[1] + rise * half, half, angle: Math.atan2(dz, dx), travel: 1.9 }
const endPost = [driveGate.x + along * half, driveGate.z + rise * half]
const atDrive = (x, z) => {
  const u = x - driveGate.x, w = z - driveGate.z
  return [u * along + w * rise, w * along - u * rise]
}
export const driveOpen = s => s.timeOfDay === 'night' || !powered(s) || !!(s.dutyCorridorOpen && s.dutyRoomsOpen)
export function driveGap(s) {
  const t = s.driveSlide ?? +driveOpen(s)
  return driveGate.travel * t * t * (3 - 2 * t)
}
function inDrive({ x, z }) {
  const [u, w] = atDrive(x, z)
  return Math.abs(u) < driveGate.travel && Math.abs(w) < .65
}
// The walk log samples every quarter second. A sprint can clear the
// threshold between samples. Intersect the step with the actual gap.
export function crossedDrive(s, [x, z]) {
  if (!story() || Math.abs(s.x - driveGate.x) > 8 || Math.abs(s.z - driveGate.z) > 8) return false
  const [a, b] = atDrive(x, z), [u, w] = atDrive(s.x, s.z)
  return b !== w && b * w <= 0 && Math.abs(a + (u - a) * b / (b - w)) + .3 <= driveGap(s)
}
function advanceDrive(s, dt, reduced, friends) {
  const target = +driveOpen(s), old = s.driveSlide ?? target
  if (!target && old && (inDrive(s) || friendInWay(friends, inDrive))) return false
  s.driveSlide = reduced ? target : old + Math.sign(target - old) * Math.min(dt, Math.abs(target - old))
  return old !== s.driveSlide
}
export function concreteRuns(boundary) {
  return boundary.map((a, i) => {
    const b = boundary[(i + 1) % boundary.length]
    if (b[0] === 486.4) return [a, powerPoint(powerEntry.left, 0)]
    if (a[0] === 486.4) return [garageWest, story() ? endPost : b]
    return [a, b]
  })
}

export function powerObstacles(data, boundary) {
  const rings = concreteRuns(boundary)
  for (const u of [powerEntry.left, powerEntry.right])
    rings.push([powerPoint(u, 0), powerPoint(Math.sign(u) * powerEntry.width / 2, 0)])

  const pad = (x, z, w, d) => rings.push([
    [x - w / 2, z - d / 2], [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2], [x - w / 2, z + d / 2],
  ])
  for (const [x, z] of tanks) pad(x, z, 10.6, 7.4)
  for (const [x, z, count] of cabinets) pad(x, z, 1.67, count * 1.2 + 0.62)
  for (const [x, z] of stands) for (const u of [-1.71, 1.71]) pad(x + u, z, 0.94, 2.06)
  const feet = (x, z, span) => {
    for (const side of [-1, 1]) pad(x + side * span / 2, z, 1.06, 1.32)
  }
  for (const portal of portals) feet(...portal)
  for (const [line, high] of data.lines ?? []) {
    if (!high) continue
    for (const [x, z] of [line[0], line.at(-1)]) {
      if (!powerClearing(x, z)) continue
      feet(z < -75 ? tanks[0][0] : x, z, 13.1)
    }
  }
  return rings
}
