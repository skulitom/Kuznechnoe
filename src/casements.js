import { casements, flatDepth, flatStep, windowSpans } from './flatPlan.js'
import { drapeCovers } from './drapes.js'
import { flatRoom, halfWidth, rise as stairRise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { clearance, progress, sashAngle, walkerRadius } from './windowSash.js'
export { handleTurn, sashAngle, sashBlocked, veilDrawn } from './windowSash.js'

const { abs, cos, max, min, sin } = Math
function flatPosition(s) {
  if (s.stairStep !== flatStep || !flatRoom(s.x, s.z)) return
  const [u, w] = stairLocal(s.x, s.z)
  return [u - halfWidth, -w - flatDepth]
}

// Something thrown at an open window goes out through the gap beside the sash.
export function throughWindow(x, y, z, s) {
  if (!s.windows) return false
  const p = stairLocal(x, z)
  if (!p) return false
  const a = p[0] - halfWidth, b = -p[1] - flatDepth, h = y - stairBay.sill - flatStep * stairRise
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

// Find where to stand while the sash passes. Undefined means stay put.
function stepAside(s, name, target, free) {
  const casement = casements[name], [x, d] = flatPosition(s)
  const start = sashAngle(s, name)
  let hit = false
  for (let i = 0; i <= 12; i++) hit ||= clearance(casement, start + (target - start) * i / 12, x, d) < walkerRadius
  if (!hit) return
  const { hinge, width } = casement
  const angle = Math.atan2(d - hinge[1], x - hinge[0]), radius = width + walkerRadius + 0.03
  for (let i = 0; i < 17; i++) {
    const a = angle + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.12
    const [X, Z] = stairPoint(halfWidth + hinge[0] + radius * cos(a), -flatDepth - hinge[1] - radius * sin(a))
    if (flatRoom(X, Z) === name && free(X, Z)) return { x: X, z: Z }
  }
}
export function useWindow(s, free, move) {
  const name = windowInView(s)
  if (!name) return false
  const state = (s.windows ??= {})[name] ??= { open: false, swing: 0 }
  const open = !state.open
  const spot = stepAside(s, name, open ? casements[name].angle : 0, free)
  state.open = open
  if (spot) move(spot)
  return true
}
export function advanceWindows(s, dt, reduced) {
  if (!s.windows) return false
  let changed = false
  const at = flatPosition(s)
  for (const name in s.windows) {
    const state = s.windows[name], old = state.swing, target = +state.open
    if (old === target) continue
    state.swing = reduced ? target : old + Math.sign(target - old) * min(dt / 1.15, abs(target - old))
    // Wait for anyone who walks into the way of the moving sash.
    if (at && clearance(casements[name], sashAngle(s, name), ...at) < walkerRadius - 0.01) {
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
