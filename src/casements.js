import { casements, flatDepth, flatStep, windowSpans } from './flatPlan.js'
import { drapeCovers } from './drapes.js'
import { flatRoom, halfWidth, rise as stairRise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { clearance, progress, sashAngle, sashClearance, walkerRadius } from './windowSash.js'
import { friendInWay } from './swingDoor.js'
export { handleTurn, sashAngle, sashBlocked, veilDrawn } from './windowSash.js'

const { abs, cos, max, min, sin } = Math
const floor = stairBay.sill + flatStep * stairRise
const flatPosition = s => s.stairStep === flatStep && flatCoords(s.x, s.z)
function flatCoords(x, z) {
  if (!flatRoom(x, z)) return
  const [u, w] = stairLocal(x, z)
  return [u - halfWidth, -w - flatDepth]
}

// Something thrown at an open window goes out through the gap beside the sash.
export function throughWindow(x, y, z, s) {
  if (!s.windows) return false
  const p = stairLocal(x, z)
  if (!p) return false
  const a = p[0] - halfWidth, b = -p[1] - flatDepth, h = y - floor
  for (const name in s.windows) {
    if (!casements[name] || progress(s, name) < 0.7) continue
    const { hinge, along, into, width, low, high } = casements[name], dx = a - hinge[0], dd = b - hinge[1]
    const across = dx * along[0] + dd * along[1]
    if (across > 0.02 && across < width - 0.02 && abs(dx * into[0] + dd * into[1]) < 0.9 && h > low && h < high) return true
  }
  return false
}

// Offer the window under the middle of the view, from close enough to reach.
export function windowInView(s) {
  if (s.mode !== 'walk' || s.target || s.seat || s.jump) return
  const at = flatPosition(s)
  const name = at && flatRoom(s.x, s.z)
  const casement = casements[name]
  if (!casement || drapeCovers(s, name)) return
  const { from, to, sill, head } = windowSpans[name], { into, reach } = casement
  const away = (at[0] - from[0]) * into[0] + (at[1] - from[1]) * into[1]
  const heading = -s.yaw - stairBay.angle
  const vx = sin(heading), vd = cos(heading)
  const approach = -(vx * into[0] + vd * into[1])
  if (away <= 0 || away > reach || approach < 0.35) return
  const t = away / approach
  const x = at[0] + vx * t, d = at[1] + vd * t, y = 1.62 - (s.crouch || 0) - t * Math.tan(s.pitch)
  const margin = 0.12
  if (x < min(from[0], to[0]) - margin - abs(into[0]) || x > max(from[0], to[0]) + margin + abs(into[0]) ||
      d < min(from[1], to[1]) - margin - abs(into[1]) || d > max(from[1], to[1]) + margin + abs(into[1]) ||
      y < sill || y > head + 0.2) return
  return name
}
export function windowAction(s) {
  const name = windowInView(s)
  return name && (s.windows?.[name]?.open ? 'closeWindow' : 'openWindow')
}

function inSwing(casement, start, target, x, d) {
  // The closest approach is when the sash points at us or at one end
  // of its travel. A sash swinging away needs no extra room to close.
  const { hinge, along, into } = casement
  const dx = x - hinge[0], dd = d - hinge[1]
  const toward = Math.atan2(dx * into[0] + dd * into[1], dx * along[0] + dd * along[1])
  const nearest = max(min(start, target), min(max(start, target), toward))
  return clearance(casement, nearest, x, d) < sashClearance
}

// No step is needed if the sash misses us. If it would hit us and there
// is no clear step, leave the window as it was.
function stepAside(s, name, target, free) {
  const casement = casements[name], [x, d] = flatPosition(s)
  if (!inSwing(casement, sashAngle(s, name), target, x, d)) return
  const { hinge, width } = casement
  const angle = Math.atan2(d - hinge[1], x - hinge[0])
  // A friend can leave only a narrow strip between the open sash and
  // the balcony door. Try the edge of the swing, then a little further.
  for (const extra of [.03, 0, .1, .2, .3, .4, .5]) {
    const radius = width + walkerRadius + extra
    const step = extra ? .01 : .004
    for (let i = 0; i <= 2.4 / step; i++) {
      const a = angle + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step
      const [X, Z] = stairPoint(halfWidth + hinge[0] + radius * cos(a), -flatDepth - hinge[1] - radius * sin(a))
      if (flatRoom(X, Z) === name && free(X, Z)) return { x: X, z: Z }
    }
  }
  return false
}
export function useWindow(s, free, move) {
  const name = windowInView(s)
  if (!name) return false
  const open = !s.windows?.[name]?.open
  const spot = stepAside(s, name, open ? casements[name].angle : 0, free)
  if (spot === false) return false
  const state = (s.windows ??= {})[name] ??= { open: false, swing: 0 }
  state.open = open
  if (spot) move(spot)
  return true
}
export function advanceWindows(s, dt, reduced, others = []) {
  if (!s.windows) return false
  let changed = false
  const at = flatPosition(s)
  for (const name in s.windows) {
    const state = s.windows[name], old = state.swing, target = +state.open
    if (old === target) continue
    const start = sashAngle(s, name)
    state.swing = reduced ? target : old + Math.sign(target - old) * min(dt / 1.15, abs(target - old))
    // Someone can enter the swing after the handle has been turned.
    const end = sashAngle(s, name)
    const stops = p => p && inSwing(casements[name], start, end, ...p)
    if (start !== end && (stops(at) || friendInWay(others, ({ x, y, z }) =>
      (y == null || abs(y - floor) <= 1.2) && stops(flatCoords(x, z))))) {
      state.swing = old
      continue
    }
    changed = true
  }
  return changed
}

// How much of the outdoors is heard inside, mostly in the room itself.
export function airing(s) {
  if (!s.windows || s.stairStep !== flatStep) return 0
  const room = flatRoom(s.x, s.z)
  if (!room) return 0
  let level = 0
  for (const name in s.windows)
    level = max(level, (name === room ? 0.62 : 0.2) * sashAngle(s, name) / casements[name].angle)
  return Math.round(level * 20) / 20
}
