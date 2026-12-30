import { swingDoor } from './swingDoor.js'
import { sashBlocked } from './windowSash.js'
import { kitchenBlocked } from './kitchenDoors.js'
import { flatStep, flatDepth, flatEntry, flatHeight, yardWindows, cactusWindow, flatBlocked, roomAt, underLintel, pullout, nearBox } from './flatPlan.js'

// Last projecting bay at 4 Novostroyek, centred on outline vertex 34.
// u runs right, w out into the yard. The first flight is on the right.
export const stairBay = { x: 1210.7, z: 87.5, angle: Math.atan2(9, -3.6), sill: 26.981 }
export const stairEntry = { x: 0.72, w: 0.074, width: 1.06, height: 2.16 }
export const front = 2.02,
  rear = 4.58,
  back = 6.72,
  halfWidth = 1.52
export const pitch = 2.895,
  run = (rear - front) / 8,
  rise = pitch / 16
export const flights = 9,
  lastStep = flights * 8
export const ceiling = 15.7
// Stair fittings use depth into the building (d = -w), as in stairwell.js.
export const gap = 0.105
export const rail = { edge: gap + 0.026, turn: 0.128, radius: 0.036 }
export const mailboxes = { d: 1.1, width: 0.95, lock: -1.327 }
export const heating = {
  first: 0.445, spacing: 0.069, count: 11, face: 0.253,
  pipeX: 1.04, pipeD: 0.25, x: 1.278, d: 0.36, radius: 0.024,
}
export const cupboardHandle = { x: -0.526, d: front - 0.136, width: 0.186, depth: 0.042 }
export const landingHandle = { offset: 0.299, out: 0.183, width: 0.14, depth: 0.031 }
// Two small windows light each storey, one low over the half landing and one
// high, at even heights up the brown panel. A last one lights the top floor.
export const stairLights = Array.from({ length: 9 }, (_, i) => {
  const low = pitch + 0.21 + (i * pitch) / 2
  return { low, high: low + 0.93, half: 0.685 }
})
const c = Math.cos(stairBay.angle),
  sn = Math.sin(stairBay.angle)

export function stairPoint(u, w) {
  return [stairBay.x + u * c - w * sn, stairBay.z + u * sn + w * c]
}
export function stairLocal(x, z) {
  const dx = x - stairBay.x,
    dz = z - stairBay.z
  if (Math.abs(dx) < 16 && Math.abs(dz) < 14) return [dx * c + dz * sn, dz * c - dx * sn]
}
// Project the two front window reveals onto their different wall planes.
// The stair landings are half a flight above the decorative panel grid.
export function yardOpening({ x, z, angle }, base) {
  if (Math.abs(angle - stairBay.angle) > 0.01) return
  const p = stairLocal(x, z)
  if (!p) return
  for (const win of Object.values(yardWindows)) {
    if (Math.abs(-p[1] - flatDepth - win.outside) > 0.02) continue
    const mid = halfWidth + win.x - p[0], level = stairBay.sill + flatStep * rise - base
    return { left: mid - win.width / 2, right: mid + win.width / 2, sill: level + win.sill, head: level + win.head }
  }
}

// The surveyed end wall is slightly skewed relative to the bedroom.
// Intersect both jambs with that plane along the flat's x axis.
export function gableOpening({ x, z, angle, length }, base) {
  const turn = angle - stairBay.angle + Math.PI / 2
  if (Math.abs(turn) > 0.02) return
  const p = stairLocal(x, z)
  if (!p) return
  const { d, width, outside, sill, head } = cactusWindow
  const mid = (flatDepth + d + p[1]) / Math.cos(turn)
  const radius = width / (2 * Math.cos(turn))
  if (mid < radius || mid + radius > length || Math.abs(p[0] + mid * Math.sin(turn) - halfWidth - outside) > 0.02) return
  const level = stairBay.sill + flatStep * rise - base
  return { left: mid - radius, right: mid + radius, sill: level + sill, head: level + head }
}

// The lounge wraps around the back of the stairwell at one level only.
function inFlatFootprint(u, w) {
  return (u >= halfWidth || w < -back) && !!roomAt(u - halfWidth, -w - flatDepth)
}

export function inStairs(x, z) {
  const p = stairLocal(x, z)
  if (!p) return false
  const [u, w] = p
  return (u > -halfWidth && u < halfWidth && w <= 0 && w > -back) || inFlatFootprint(u, w)
}
export const stairDoor = swingDoor({ ...stairEntry, level: stairBay.sill }, stairLocal, stairBay.angle, 'stair', (s) => !s.stairStep)

// Ease into the indoor viewpoint and pace over the first few steps.
export function flatInterior(s) {
  if (s.stairStep !== flatStep) return 0
  const p = stairLocal(s.x, s.z)
  if (!p || !inFlatFootprint(...p)) return 0
  const x = p[0] - halfWidth, d = -p[1] - flatDepth
  const t = Math.min(1, Math.max(x, Math.abs(d) - 0.46) / 1.2)
  return t * t * (3 - 2 * t)
}

export function flatRoom(x, z) {
  const p = stairLocal(x, z)
  return p && roomAt(p[0] - halfWidth, -p[1] - flatDepth)
}
function doorCoords(x, z) {
  const p = stairLocal(x, z)
  if (p) return [p[1] + flatDepth, halfWidth - p[0]]
}
// The open leaf reaches over the last two treads. Keep its collision and
// closing guard active there, but only offer the handle on the landing.
const byFlat = step => step >= flatStep - 2 && step <= flatStep
export const apartmentDoor = swingDoor({ ...flatEntry, level: stairBay.sill + flatStep * rise }, doorCoords, stairBay.angle + Math.PI / 2, 'apartment',
  s => s.stairStep === flatStep && Math.abs(doorCoords(s.x, s.z)?.[0]) < 0.76,
  s => byFlat(s.stairStep))

// Both ends of each flight meet a level landing. Of the vertically stacked
// treads at this point, stay on the one nearest the last supported step.
export function stairStep(x, z, previous = 0) {
  if (!inStairs(x, z)) return 0
  const [u, w] = stairLocal(x, z)
  if (u >= halfWidth || w < -back) return flatStep
  const i = Math.max(0, Math.min(8, Math.ceil((-w - front) / run)))
  const offset = i === 0 || u > 0 ? i : 16 - i
  const storey = Math.max(
    0,
    Math.min(Math.floor((lastStep - offset) / 16), Math.round((previous - offset) / 16)),
  )
  return storey * 16 + offset
}
export function stairFromHeight(x, z, y = stairBay.sill) {
  return stairStep(x, z, (y - stairBay.sill) / rise)
}
export function stairFloor(x, z, previous) {
  const p = stairLocal(x, z)
  if (!p) return
  const [u, w] = p
  if (w <= 0 && inStairs(x, z)) return stairBay.sill + stairStep(x, z, previous) * rise
  if (w > 0 && Math.abs(u) <= 1.78 && w <= 1.94) return stairBay.sill - (w > 1.63 ? 0.11 : 0)
}
export function stairCeiling(x, z, step) {
  const p = stairLocal(x, z)
  if (!p) return Infinity
  const [u, w] = p
  if (!step && Math.abs(u - stairEntry.x) < 0.81 && Math.abs(w) < 0.36)
    return stairBay.sill + stairEntry.height
  if (w > 0 && w < 1.68 && Math.abs(u) < 1.89) return stairBay.sill + 2.45
  if (!inStairs(x, z)) return Infinity
  if (step === flatStep && (u > halfWidth - 0.32 || w < -back)) {
    const h = underLintel(u - halfWidth, -w - flatDepth) ? flatEntry.height : flatHeight
    return stairBay.sill + flatStep * rise + h
  }
  return stairBay.sill + Math.min(ceiling - 0.006, stairStep(x, z, step) * rise + pitch - 0.37)
}
function landingBlocked(u, d, step) {
  if (d < front && !step) {
    const { d: mid, width, lock } = mailboxes
    if (nearBox(u, d, -halfWidth, mid - width / 2, lock, mid + width / 2)) return true
    const handle = cupboardHandle
    if (nearBox(u, d, handle.x - handle.width / 2, handle.d - handle.depth / 2,
      handle.x + handle.width / 2, front)) return true
  } else if (d < front) {
    const { first, spacing, count, face, pipeX, pipeD, x, d: pipe, radius } = heating
    if (nearBox(u, d, first - 0.0375, 0, first + (count - 1) * spacing + 0.0375, face + 0.031)) return true
    // Two short diagonal pipes join the radiator to the vertical riser.
    const dx = x - pipeX, dd = pipe - pipeD
    const t = Math.max(0, Math.min(1, ((u - pipeX) * dx + (d - pipeD) * dd) / (dx * dx + dd * dd)))
    if ((u - pipeX - dx * t) ** 2 + (d - pipeD - dd * t) ** 2 < (radius + 0.21) ** 2) return true
  } else if (d > rear && (step !== flatStep || u < 0)) {
    // Only the player's own flat has a moving door, handled separately.
    const { offset, width, out, depth } = landingHandle
    const mid = flatDepth - offset
    if (nearBox(Math.abs(u), d, halfWidth - out - depth / 2, mid - width / 2, halfWidth, mid + width / 2)) return true
  }
  // The first and last rails end against the cupboard and the top guard.
  if (step < 4 && nearBox(u, d, -halfWidth, front - 0.068, -gap, rear)) return true
  if (step > lastStep - 4) {
    if (u < 0 && d <= rear) return true
    if (nearBox(u, d, -halfWidth, rear, rail.edge, rear, 0.245)) return true
  }
  // Elsewhere the grip curves across the well and out over each landing.
  // Preserve the clearance down each straight flight as the walker turns.
  const reach = Math.max(front - d, d - rear, 0)
  const radius = rail.radius + 0.183
  if (!reach) return Math.abs(u) < rail.edge + radius
  if (step < 4 || step > lastStep - 4) return (u - rail.edge) ** 2 + reach ** 2 < radius ** 2
  return (u / (rail.edge + radius)) ** 2 + (reach / (rail.turn + radius)) ** 2 < 1
}
export function stairBlocked(x, z, s, step = s.stairStep || 0) {
  const p = stairLocal(x, z)
  if (!p) return false
  const [u, w] = p
  if (inFlatFootprint(u, w)) {
    const unfolded = !!(s.sleepers & (1 << pullout.slot))
    return step !== flatStep || flatBlocked(u - halfWidth, -w - flatDepth, unfolded, s.season, s) ||
      kitchenBlocked(s, u - halfWidth, -w - flatDepth) || sashBlocked(u - halfWidth, -w - flatDepth, s) ||
      apartmentDoor.blocked(w + flatDepth, halfWidth - u, s)
  }
  if (w > 1.6 || w < -back || Math.abs(u) > 1.8) return false
  if (byFlat(step) && u < halfWidth && apartmentDoor.blocked(w + flatDepth, halfWidth - u, s)) return true
  if (step === flatStep && u > 0 && u < halfWidth && Math.abs(w + flatDepth) < flatEntry.width / 2 - 0.28)
    return false
  if (!step && stairDoor.blocked(u, w, s)) return true
  if (w > 0.42) return false
  if (w > -0.45 && (step || Math.abs(u - stairEntry.x) > stairEntry.width / 2 - 0.26)) return true
  if (w >= 0) return false
  if (Math.abs(u) > halfWidth - 0.32 || w < -back + 0.42) return true
  return landingBlocked(u, -w, step)
}
