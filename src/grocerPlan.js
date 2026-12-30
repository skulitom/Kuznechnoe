import { bearing, railPoint } from './stationPlan.js'
import { swingDoor } from './swingDoor.js'
import { nearFitting } from './shopClearance.js'

// The maroon corner shop on Privokzalnaya, as seen from the road. x runs to
// the right along the front and d runs in from it, in metres.
export const grocerId = 585774707
export const lot = { u: -30.38, w: -55.06, level: 11.077, turn: -0.032 }
export const shell = { width: 11.87, depth: 5.146, wall: 0.2, height: 2.72 }
export const sill = 0.12
export const grocerLevel = lot.level + sill
export const grocerAngle = bearing + lot.turn + Math.PI
// The green door hangs in front of its frame and folds back along the wall.
export const entry = { x: 3.215, w: 0.17, width: 1.32, height: 2.27, outwardAngle: 167 * Math.PI / 180 }
// It is propped open during the day, as in the street view.
export const openAllDay = { grocerOpen: true, grocerSwing: 1, grocerOut: true }
export const doorstep = { left: 2.29, right: 4.1, out: 0.75, top: 0.1 }
// The one known picture of the inside looks along the customers' side, a
// narrow aisle by the road wall. From the far end come drinks fridges, a deli
// case, two chest freezers and then the counter, all in one unbroken line.
export const cooler = { left: 0.2, right: 0.9, front: 0.26, back: 3.16 }
export const store = { left: 0.2, right: 2.42, front: 3.2, back: 4.946 }
export const deli = { left: 1.5, right: 2.42, front: 0.24, back: 2.72 }
export const bonnet = { left: 2.48, right: 4.12, front: 2.08, back: 2.78 }
export const chest = { left: 4.2, right: 6.5, front: 2.1, back: 2.84 }
export const counter = { left: 6.55, right: 9.6, front: 2.08, back: 2.72 }
// In counter coordinates. The labels face the customer's side of the aisle.
export const counterTop = 1.03
export const scales = { x: 8.6, d: 2.42 }
export const till = { x: 7.78, d: 2.26 }
export const radiators = [{ left: 4.02, right: 4.54, front: 0.2, back: 0.4 }, { left: 8.1, right: 9.04, front: 0.2, back: 0.4 }]
// Beyond the counter nothing is known, so the rest is a guess.
export const rack = { left: 9.7, right: 11, front: 0.2, back: 0.66 }
export const crates = { left: 11, right: 11.67, front: 0.78, back: 2.02 }
export const sacks = { left: 11.05, right: 11.67, front: 2.75, back: 3.7 }
export const bags = ['sugar', 'flour'].map((id, i) => ({
  id, x: sacks.left + 0.3, d: (sacks.front + sacks.back) / 2 + (i - 0.5) * 0.47, rx: 0.215, rd: 0.235,
}))
export const roadWindow = { x: 5.42, width: 0.92, overhang: 0.12, depth: 0.22 }
const ledgeHalf = roadWindow.width / 2 + roadWindow.overhang
export const greens = { left: 9.9, right: 11.67, front: 4.05, back: 4.946 }
const bin = { left: 1.83, right: 2.36, front: -0.83, back: -0.31 }
const fittings = [
  { ...deli, left: 0.2, back: shell.depth }, { ...counter, left: deli.right, back: shell.depth }, ...radiators,
  { left: roadWindow.x - ledgeHalf, right: roadWindow.x + ledgeHalf, front: shell.wall, back: shell.wall + roadWindow.depth },
  ...bags.map(({ x, d, rx, rd }) => ({ left: x - rx, right: x + rx, front: d - rd, back: d + rd, round: rx })),
  rack, crates, greens,
]

const [originX, originZ] = railPoint(lot.u, lot.w)
const c = Math.cos(grocerAngle), s = Math.sin(grocerAngle)
export function grocerPoint(x, d) {
  const u = x - shell.width / 2, w = shell.depth / 2 - d
  return [originX + c * u - s * w, originZ + s * u + c * w]
}
export function grocerCoords(x, z) {
  const a = x - originX, b = z - originZ
  if (Math.abs(a) > 14 || Math.abs(b) > 14) return
  return [c * a + s * b + shell.width / 2, shell.depth / 2 + s * a - c * b]
}
const inDoorway = (x, d) => Math.abs(x - entry.x) < entry.width / 2 + 0.05 && d > -0.32 && d < 0.35
export function inGrocer(x, z) {
  const p = grocerCoords(x, z)
  return !!p && p[0] > 0 && p[0] < shell.width && p[1] > 0 && p[1] < shell.depth
}
export function grocerFloor(x, z) {
  const p = grocerCoords(x, z)
  if (!p) return
  if (inGrocer(x, z) || inDoorway(...p)) return grocerLevel
  const [u, d] = p
  if (u > doorstep.left && u < doorstep.right && d <= 0 && d > -doorstep.out) return lot.level + doorstep.top
}
// The roof can be climbed, so the ceiling only counts from below.
export const grocerLid = grocerLevel + 2.7
export const onGrocerRoof = height => height > grocerLid
export function grocerCeiling(x, z, feet = grocerLevel) {
  const p = grocerCoords(x, z)
  if (!p || onGrocerRoof(feet)) return Infinity
  if (inDoorway(...p)) return grocerLevel + entry.height
  return inGrocer(x, z) ? grocerLevel + shell.height : Infinity
}

export const grocerDoor = swingDoor({ ...entry, level: grocerLevel }, (x, z) => {
  const p = grocerCoords(x, z)
  return p && [p[0], -p[1]]
}, grocerAngle, 'grocer')

const within = (r, x, d, room) => x > r.left - room && x < r.right + room && d > r.front - room && d < r.back + room
// Something small at `height` flies over the litter bin, or into it.
export function grocerBlocked(x, z, state, height = -Infinity, measured = false) {
  const p = grocerCoords(x, z)
  if (!p) return false
  const [u, d] = p, { width, depth, wall } = shell
  if (u < -0.4 || u > width + 1.6 || d < -2 || d > depth + 0.4) return false
  if (grocerDoor.blocked(u, -d, state) || height < lot.level + 0.6 && within(bin, u, d, 0.24)) return true
  if (!within({ left: 0, right: width, front: 0, back: depth }, u, d, 0.38)) return false
  const room = measured ? .03 : .3
  if (d < wall + room) return Math.abs(u - entry.x) > entry.width / 2 - (measured ? room : .265)
  if (u < wall + room || u > width - wall - room || d > depth - wall - room) return true
  return !measured && fittings.some(r => nearFitting(r, u, d))
}
