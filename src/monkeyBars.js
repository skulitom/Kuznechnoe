import { walkers } from './partyPlayers.js'

// The same row of eleven rungs supplies the painted grips, the route
// across the frame and both views of a hanging player.
export const frameBars = [984.67, -52.82, .362]
export const spacing = .282, barHeight = 1.978
const [x, z, angle] = frameBars
const { sin, cos, abs, hypot, PI, round, min, max, floor } = Math
const c = cos(angle), t = sin(angle)
const along = p => (p.x - x) * c + (p.z - z) * t
const across = p => (p.z - z) * c - (p.x - x) * t
const point = i => ({ x: x + c * i * spacing, z: z + t * i * spacing })
const facing = yaw => sin(yaw + angle) > 0 ? -1 : 1

// Allow for a second person reaching in the opposite direction. Do not
// reserve the whole ladder for one person, or let them pass through a friend.
function clear(at, others, dir, stride) {
  return !walkers(others).some(friend => {
    const p = friend.told ?? friend
    if (!p.hang) return false
    // When closing the gap, allow a rung for an approaching friend.
    // Backing up also needs a rung of its own. A delayed position can
    // show the last grip while both walkers are already reaching.
    let room = .8
    if (stride && stride * (along(p) - along(at)) > 0) {
      if (stride !== facing(p.hang[1])) room += spacing
      if (stride !== dir) room += spacing
    }
    return hypot(p.x - at.x, p.z - at.z) < room
  })
}

export function grabRung(s, surface, terrain, others) {
  if (abs(s.x - x) > 3 || abs(s.z - z) > 3) return
  const u = along(s), v = across(s)
  // Keep the head clear of the ladder and the diagonal stays at both ends.
  const i = min(4, max(-3, round(u / spacing)))
  const at = point(i), dx = s.x - at.x, dz = s.z - at.z
  if (abs(v) > 1 || hypot(dx, dz) > 1.12 || !clear(at, others)) return
  if (hypot(dx, dz) > .44 && dx * sin(s.yaw) + dz * cos(s.yaw) < .1) return
  const y = terrain(x, z) + barHeight, rise = y - surface(at.x, at.z)
  if (rise < 1.65 || rise > 2.45) return
  const dir = abs(sin(s.yaw + angle)) > .52 ? facing(s.yaw) : i > 0 ? -1 : 1
  return { ...at, yaw: -angle - dir * PI / 2, y, lift: 0, count: 0, time: 0,
    crouch: max(0, 2.33 - rise), rung: { i, dir, stride: 0, end: i === (dir > 0 ? 4 : -3) } }
}

export function nextRung(hang, others, forward = 1) {
  const r = hang.rung
  if (r.stride) return false
  const stride = forward * r.dir, i = r.i + stride
  if (i < -3 || i > 4 || !clear(point(i), others, r.dir, stride)) return false
  r.stride = stride
  hang.time = .0001
  return true
}

export function crossRung(hang, dt, surface) {
  const r = hang.rung
  if (!r.stride) return false
  hang.time += dt
  const k = min(1, hang.time / .51)
  Object.assign(hang, point(r.i + r.stride * k * k * (3 - 2 * k)))
  hang.crouch = max(0, surface(hang.x, hang.z) + 2.33 - hang.y)
  if (k === 1) {
    r.i += r.stride
    r.stride = 0
    r.end = r.i === (r.dir > 0 ? 4 : -3)
    hang.time = 0
  }
  return true
}

// Infer the two grips from the centre of the body and the heading, including
// for an interpolated friend. One glove stays on a rung while the other
// swings under it. Reversing travel retraces the same arc with no extra wire data.
export function rungReach(p, yaw, side) {
  if (abs(p.x - x) > 2 || abs(p.z - z) > 2 || abs(across(p)) > .14) return
  const u = 5 + along(p) * facing(yaw) / spacing
  const n = floor(u), k = u - n
  if (side !== (n % 2 ? -1 : 1)) return { ahead: (1 - k) * spacing, drop: 0 }
  return { ahead: (2 * k * k * (3 - 2 * k) - k) * spacing, drop: .108 * sin(k * PI) }
}
