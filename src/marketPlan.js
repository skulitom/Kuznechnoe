import { market, lobby, shopFloor } from './novostroyekPlan.js'
import { nearFitting } from './shopClearance.js'
import { friendInWay } from './swingDoor.js'

// Local metres. u runs along the front, d increases into the shop.
const c = Math.cos(market.a),
  s = Math.sin(market.a)
export const shopId = 197684472
export const axis = (lobby[0] + lobby[1]) / 2
export const doorPlanes = [-lobby[3] - 0.08, 0]
export const halfDoor = (lobby[1] - lobby[0]) / 4
export const salesEnd = 24.54
// Above this height one is on the roof.
export const lid = 25
export const rear = 17.61
export const shelfStart = 6.88,
  shelfPitch = 2.43
export const shelfX = (i) => shelfStart + shelfPitch * i
export function shopCoords(x, z) {
  if (x < 1302 || x > 1339 || z < -19 || z > 24) return null
  const dx = x - market.x,
    dz = z - market.z
  return [dx * c + dz * s, dx * s - dz * c]
}
export const shopPosition = (u, d) => [market.x + u * c + d * s, market.z + u * s - d * c]
export function inShop(x, z, includeLobby = false) {
  const p = shopCoords(x, z)
  if (!p) return false
  const [u, d] = p
  if (includeLobby && d <= 0) return d >= doorPlanes[0] && u > lobby[0] && u < lobby[1]
  return u > 0 && u < salesEnd && d > 0 && d < rear
}

// The two glazed screens share a control. Leave the door open if someone
// is in either track or between them, even when closed from the other side.
const inPassage = d => d > doorPlanes[0] - 0.48 && d < doorPlanes[1] + 0.48
function inWay({ x, z, y }) {
  if (y != null && Math.abs(y - shopFloor) > 1.2) return false
  const p = shopCoords(x, z)
  return p && Math.abs(p[0] - axis) <= 1.34 && inPassage(p[1])
}
export function doorAction(state) {
  if (state.mode !== 'walk') return
  const p = shopCoords(state.x, state.z)
  if (!p) return
  const [u, d] = p
  if (Math.abs(u - axis) > 1.34 || d > 2.9 || d < doorPlanes[0] - 3.1) return
  const forward = Math.cos(state.yaw + market.a)
  if ((d < doorPlanes[0] && forward < 0.2) || (d > 0 && forward > -0.2)) return
  if (state.doorOpen && inPassage(d)) return
  return state.doorOpen ? 'close' : 'open'
}
export function useDoor(state) {
  const action = doorAction(state)
  if (!action) return false
  state.doorOpen = action === 'open'
  return true
}
export function slideDoor(state, dt, reduced, others = []) {
  const old = state.doorSlide || 0
  if (!state.doorOpen && old > 0 && (inWay(state) || friendInWay(others, inWay))) state.doorOpen = true
  const next = state.doorOpen ? 1 : 0
  if (old === next) return false
  state.doorSlide = reduced ? next : old + Math.sign(next - old) * Math.min(dt * 1.62, Math.abs(next - old))
  return true
}
export function doorGap(state) {
  const t = state.doorSlide || 0
  return halfDoor * t * t * (3 - 2 * t)
}

// The retail fit-out is estimated. Keep the walk clearances and rendered
// fixtures in the same plan, independent of the mapped building shell.
export const fixtures = []
const fit = (kind, x, d, width, depth, ...stock) => fixtures.push({ kind, x, d, width, depth, stock })
export const basketRack = { offset: 0.247, halfWidth: 0.283, tube: 0.012, depth: 0.427 }
export const checkout = { depth: 0.91, radius: 0.116 }
export const endBay = { offset: 0.027, reach: 0.191 }
fit('lockers', 5.51, 0.33, 2.98, 0.32)
for (const [x, d] of [[0.54, 1.47], [3.43, 1.33]])
  fit('baskets', x, d, 2 * (basketRack.halfWidth + basketRack.tube), 2 * basketRack.offset + basketRack.depth)
// The marked doorway view puts the tills across the left side, with
// customers walking towards the wall and then back along the exit lane.
export const tillRows = [5.55, 8.36, 12.76]
// Seconds relative to the nearest scan. Stagger the lanes and use
// the same clock for the cashier's reach and the sound at the till.
export function scanPhase(time, lane) {
  const period = 13.7 + lane * 2.34
  const offset = time - 2.4 - lane * 5.1
  return offset - Math.round(offset / period) * period
}
export const gate = { x: 3.2, near: 2.23, far: 3.97 }
export function gateOpening(x, z) {
  const p = shopCoords(x, z)
  if (!p) return 0
  // Open before entering the swing arc, including on the way out.
  const distance = Math.hypot(
    Math.max(gate.x - p[0], 0, p[0] - gate.x - 0.84),
    Math.max(gate.near - p[1], 0, p[1] - gate.far),
  )
  const t = Math.min(1, Math.max(0, (1.41 - distance) / 0.95))
  return t * t * (3 - 2 * t)
}
for (const d of [gate.near, gate.far]) fit('guide', gate.x + 0.42, d, 1.01, 0.15)
for (const [i, d] of tillRows.entries()) {
  fit('checkout', 3.04, d, 3.28, checkout.depth, i + 1)
  fit('chair', 2.94, d + 0.79, 0.72, 0.68)
}
fit('produce', 6.88, 3.01, 3.2, 1.45)
fit('produce', 10.52, 3.01, 3.32, 1.45)
fit('bakery', 23.81, 12.41, 1.037, 7.18)
for (const [i, types] of [
  ['cereal', 'pasta'],
  ['sweet', 'tea'],
  ['snack', 'tins'],
  ['oil', 'juice'],
  ['water', 'soda'],
  ['coffee', 'sweet'],
  ['house', 'paper'],
].entries())
  fit('shelf', shelfX(i), 9.78, 1.02, 7.44, ...types)
for (const [i, type] of ['milk', 'yogurt', 'cheese', 'meat', 'fish', 'ice'].entries())
  fit('cooler', 2.265 + i * 4.02, 16.95, 4.01, 1.18, type)
fit('case', 23.91, 5.43, 1.02, 6.42, 'water')
fit('freezer', 15.32, 3.39, 5.72, 1.08)
fit('freezer', 20.61, 3.39, 3.08, 1.08)
fit('counter', 15.79, 0.68, 8.61, 0.92, 'lemonade')
fit('counter', 22.12, 0.68, 3.92, 0.92, 'coffee')
export const pillars = [
  [1.01, 3.06],
  [6.88, 9.62],
  [22.94, 4.08],
]
for (const [u, d] of pillars) fit('pillar', u, d, 0.346, 0.346)

// A shelf carries stock at both ends. The tills have a curved tray and the
// gate guides run between round posts, so the ends take less room on a turn.
const bounds = fixtures.map(({ kind, x, d, width, depth }) => {
  const w = width / 2, l = depth / 2 + (kind === 'shelf' ? endBay.offset + endBay.reach : 0)
  const round = kind === 'checkout' ? checkout.radius : kind === 'guide' ? l : 0
  return { left: x - w, right: x + w, front: d - l, back: d + l, round }
})

export function shopBlocked(x, z, state, measured = false) {
  const p = shopCoords(x, z)
  if (!p) return false
  const [u, d] = p
  const pad = 0.29
  if (u < -pad || u > market.w + pad || d < -3.25 || d > market.d + pad) return false
  const offset = Math.abs(u - axis)
  if (d < -0.4 && (offset > 2 * halfDoor + pad || d < doorPlanes[0] - 0.37)) return false
  if (doorPlanes.some((plane) => Math.abs(d - plane) < 0.36)) {
    if (offset + pad > doorGap(state)) return true
    // The lintel is lower than a full jump.
    if (state.jump > 0.26 + (state.crouch ?? 0)) return true
  }
  if (d <= 0.4) return offset > 2 * halfDoor - pad
  const edge = measured ? .03 : pad
  if (u < 0.2 + edge || u > salesEnd - edge || d > rear - edge) return true
  return !measured && bounds.some(f => nearFitting(f, u, d, pad))
}
