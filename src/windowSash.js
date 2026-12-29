import { casements } from './flatPlan.js'

// Both walking and opening a window use the flat's local coordinates.
// Opening a window turns the handle, draws the net curtain aside and then
// swings the sash into the room. One value from 0 to 1 drives all three.
const { cos, hypot, max, min, sin } = Math
const ease = (t) => {
  const u = max(0, min(1, t))
  return u * u * (3 - 2 * u)
}
export const progress = (s, name) => s.windows?.[name]?.swing ?? 0
export const handleTurn = (s, name) => ease(progress(s, name) / 0.25)
export const veilDrawn = (s, name) => ease(progress(s, name) / 0.4)
export const sashAngle = (s, name) => casements[name].angle * ease((progress(s, name) - 0.3) / 0.7)

export const walkerRadius = 0.25
export const sashClearance = walkerRadius - 0.01
// Distance from a point on the floor to the sash at a given angle.
export function clearance({ hinge, along, into, width }, angle, x, d) {
  const dx = x - hinge[0], dd = d - hinge[1]
  const c = cos(angle), n = sin(angle)
  const ux = along[0] * c + into[0] * n, ud = along[1] * c + into[1] * n
  const t = max(0, min(width, dx * ux + dd * ud))
  return hypot(dx - ux * t, dd - ud * t)
}
export function sashBlocked(x, d, s) {
  if (!s.windows) return false
  for (const name in casements) {
    const angle = sashAngle(s, name)
    if (angle && clearance(casements[name], angle, x, d) < sashClearance) return true
  }
  return false
}
