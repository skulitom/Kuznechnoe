import { walkers } from './partyPlayers.js'
import { eastBars, frames } from './rungPlan.js'
export { frameBars, spacing, barHeight } from './rungPlan.js'

const { sin, cos, abs, hypot, PI, round, min, max, floor } = Math

// Allow for a second person reaching in the opposite direction. Do not
// reserve the whole ladder for one person, or let them pass through a friend.
function clear({ along, facing, step }, at, others, dir, stride) {
  return !walkers(others).some(friend => {
    const p = friend.told ?? friend
    if (!p.hang) return false
    // When closing the gap, allow a rung for an approaching friend.
    // Backing up also needs a rung of its own. A delayed position can
    // show the last grip while both walkers are already reaching.
    let room = .8
    if (stride && stride * (along(p) - along(at)) > 0) {
      if (stride !== facing(p.hang[1])) room += step
      if (stride !== dir) room += step
    }
    return hypot(p.x - at.x, p.z - at.z) < room
  })
}

export function grabRung(s, surface, terrain, others, rows = frames) {
  const frame = rows.find(f => abs(s.x - f.x) < 3 && abs(s.z - f.z) < 3)
  if (!frame) return
  const { x, z, first, last, angle, step, point, facing } = frame
  const u = frame.along(s), v = frame.across(s)
  if (abs(v) > 1 || frame === eastBars && u < -2 * step) return
  const i = min(last, max(first, first + round(u / step - first)))
  const at = point(i), dx = s.x - at.x, dz = s.z - at.z
  if (hypot(dx, dz) > 1.12 || !clear(frame, at, others)) return
  if (hypot(dx, dz) > .44 && dx * sin(s.yaw) + dz * cos(s.yaw) < .1) return
  const y = terrain(x, z) + frame.y, rise = y - surface(at.x, at.z)
  if (rise < 1.65 || rise > 2.45) return
  const dir = abs(sin(s.yaw + angle)) > .52 ? facing(s.yaw) : i > 0 ? -1 : 1
  const yaw = -angle - dir * PI / 2
  return { ...at, yaw: Math.atan2(sin(yaw), cos(yaw)), y, lift: 0, count: 0, time: 0,
    crouch: max(0, 2.33 - rise), rung: { frame, i, dir, stride: 0, end: i === (dir > 0 ? last : first) } }
}

// Read the same clearance for the prompt and the actual reach. A friend
// can move out of the way without us moving or pressing anything.
export function openRung(r, others, forward = 1) {
  const stride = forward * r.dir, i = r.i + stride
  return i >= r.frame.first && i <= r.frame.last && clear(r.frame, r.frame.point(i), others, r.dir, stride)
}

export function nextRung(hang, others, forward = 1) {
  const r = hang.rung
  if (r.stride || !openRung(r, others, forward)) return false
  r.stride = forward * r.dir
  hang.time = .0001
  return true
}

export function crossRung(hang, dt, surface) {
  const r = hang.rung
  if (!r.stride) return false
  hang.time += dt
  const k = min(1, hang.time / .51)
  Object.assign(hang, r.frame.point(r.i + r.stride * k * k * (3 - 2 * k)))
  hang.crouch = max(0, surface(hang.x, hang.z) + 2.33 - hang.y)
  if (k === 1) {
    r.i += r.stride
    r.stride = 0
    r.end = r.i === (r.dir > 0 ? r.frame.last : r.frame.first)
    hang.time = 0
  }
  return true
}

// Infer the two grips from the centre of the body and the heading, including
// for an interpolated friend. One glove stays on a rung while the other
// swings under it. Reversing travel retraces the same arc with no extra wire data.
export function rungReach(p, yaw, side) {
  const frame = frames.find(f => abs(p.x - f.x) < 2 && abs(p.z - f.z) < 2)
  if (!frame || abs(frame.across(p)) > .14) return
  const { step, stagger } = frame, i = frame.along(p) / step
  if (i < frame.first - .06 || i > frame.last + .06) return
  const u = 5 + i * frame.facing(yaw) - stagger
  const n = floor(u), k = u - n
  if (side !== (n % 2 ? -1 : 1)) return { ahead: (1 - k - stagger) * step, drop: 0 }
  return { ahead: (2 * k * k * (3 - 2 * k) - k - stagger) * step, drop: .108 * sin(k * PI) }
}
