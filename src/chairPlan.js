import { chairs, flatDepth, flatStep, furniture, nearBox, roomAt } from './flatPlan.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { walkers } from './partyPlayers.js'

export { chairs }

const floor = () => stairBay.sill + flatStep * rise
function local(p) {
  if (!p || p.stairStep != null && p.stairStep !== flatStep ||
      p.y != null && Math.abs(p.y - floor()) > 1.1) return
  const pos = stairLocal(p.x, p.z)
  if (pos) return { x: pos[0] - halfWidth, d: -pos[1] - flatDepth }
}

function point(s, c, back) {
  const at = s[c.at] ?? 0
  const offset = back ? c.name === 'chair' ? .225 : .233 : -.035
  const [x, z] = stairPoint(halfWidth + c.x + c.dx * at - (c.dx ? offset : 0),
    -flatDepth - c.d - c.dd * at - (c.dd ? offset : 0))
  return { x, z, y: floor() + (back ? c.name === 'chair' ? 1.045 : .895 : c.seat) }
}
export const chairPoint = (s, i) => point(s, chairs[i], true)
export const chairPad = (s, i) => point(s, chairs[i], false)

function clear(s, c, others) {
  // The pulled-out sofa and the two floor quilts fill the study aisle.
  if (c.name === 'chair' && s.sleepers & 14) return false
  const [l, a, r, b] = furniture[c.name]
  const hit = pose => {
    const p = local(pose)
    return p && nearBox(p.x, p.d, l + c.dx, a, r, b + c.dd)
  }
  return !hit(s) && !hit(s.seat?.exit) && !others.some(hit)
}

function reachable(pose, s, c) {
  const p = local(pose)
  if (!p || roomAt(p.x, p.d) !== c.room || pose.seat || pose.seatYaw != null || pose.jump ||
      pose.jumping || pose.onShoulders || pose.wave || pose.binoculars || pose.target) return false
  const at = point(s, c, true)
  return Math.hypot(pose.x - at.x, pose.z - at.z) <= 1.32
}

export function chairValid(pose, s, index, pull, others = []) {
  const c = chairs[index]
  if (!c || !!s[c.open] === pull || (s[c.at] ?? 0) !== +!!s[c.open] || !reachable(pose, s, c)) return false
  return clear(s, c, pose === s ? others : [...others, pose])
}

export function advanceChairs(s, dt, reduced, others = []) {
  let changed = false
  for (const c of chairs) {
    const at = s[c.at] ?? 0, end = +!!s[c.open]
    if (at === end || !clear(s, c, others)) continue
    const step = reduced ? 1 : dt / (c.name === 'chair' ? .45 : .36)
    s[c.at] = end ? Math.min(1, at + step) : Math.max(0, at - step)
    changed = true
  }
  return changed
}

// Use the top rail to slide the chair and the cushion to sit down. When
// tucked under the desk, either part pulls it out for the player.
function aim(s, offBy) {
  if (s.mode !== 'walk' || s.stairStep !== flatStep) return
  let best
  for (const [index, c] of chairs.entries()) {
    const open = !!s[c.open]
    if (!reachable(s, s, c)) continue
    const rail = chairPoint(s, index), pad = chairPad(s, index)
    const high = offBy(rail), low = offBy(pad)
    const sit = open && low < high
    const off = Math.min(high, low)
    if (off > .19 || best && best.off <= off) continue
    best = { index, act: sit ? 'sit' : open ? 'tuck' : 'pull', off, at: sit ? pad : rail }
  }
  // A hand following the moving backrest must not grab the next chair.
  if (best) {
    const c = chairs[best.index]
    if ((s[c.at] ?? 0) === +!!s[c.open]) return best
  }
}

export function chairTarget(s, offBy) {
  const target = aim(s, offBy)
  if (!target || target.act === 'sit') return
  const { act, index, off, at } = target
  return { kind: 'fixture', what: { act, index }, at, off }
}

export function chairSeat(s, eye, others) {
  const co = Math.cos(s.pitch)
  const target = aim(s, at => {
    const x = s.x - at.x, y = eye - at.y, z = s.z - at.z
    const dot = (x * Math.sin(s.yaw) + z * Math.cos(s.yaw)) * co + y * Math.sin(s.pitch)
    return Math.acos(Math.max(-1, Math.min(1, dot / Math.hypot(x, y, z))))
  })
  if (target?.act !== 'sit') return
  const c = chairs[target.index]
  if (!clear(s, c, walkers(others))) return
  const yaw = (c.dx ? -Math.PI / 2 : Math.PI) - stairBay.angle
  return { ...target.at, chair: c.name, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch: .34,
    comfortable: true, exit: { x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch } }
}
