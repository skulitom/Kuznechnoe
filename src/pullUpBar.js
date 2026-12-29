import { rungReach } from './monkeyBars.js'
import { walkers } from './partyPlayers.js'

const { sin, cos, hypot, abs, min, max, PI } = Math
const limit = (v, end) => max(-end, min(end, v))

// Three uprights carry a high bar and a low one, just west of the volleyball
// court. Heights and spans come from the winter panoramas of 2017.
export const beachBar = {
  at: [-832.2, -1539.15], angle: 2.48,
  posts: [[-1.5, 2.4], [0, 2.86], [1.85, 2.8]],
  rails: [{ from: -1.5, to: 0, height: 1.89 }, { from: 0, to: 1.85, height: 2.62 }],
}
// The radius of the painted pipes, judged from the hands on the bar.
export const barPost = 0.07
export function barPoint(u, v = 0, { at: [x, z], angle } = beachBar) {
  return [x + cos(angle) * u - sin(angle) * v, z + sin(angle) * u + cos(angle) * v]
}
export function barRows(terrain, frame = beachBar) {
  const base = terrain(...frame.at)
  return frame.rails.map(({ from, to, height, v = 0 }) => {
    const [x, z] = barPoint((from + to) / 2, v, frame)
    return { x, z, a: frame.angle, width: to - from, y: base + height }
  })
}

// Straight arms put the eyes half a metre below the bar. At the top the chin
// is just over it.
export const hangDrop = 0.5, pullHeight = 0.58
export const barAhead = 0.3
const eye = 1.77, handSpread = 0.23
const up = 0.72, hold = 0.16, down = 0.86
export const pullTime = up + hold + down
const ease = t => t * t * (3 - 2 * t)
export const pullAt = t => t <= 0 || t >= pullTime ? 0
  : t < up ? ease(t / up) : t < up + hold ? 1 : ease((pullTime - t) / down)

// Use the same space around the grip when choosing a place and when
// resolving simultaneous claims. Two people can hang back to back.
function atGrip(p, x, z, c, t) {
  const dx = p.x - x, dz = p.z - z
  return p.hang && abs(dz * c - dx * t) < .5 && abs(dx * c + dz * t) <= .6
}

// The camera glides straight to the hanging position. Leave room for
// the shoulders along that path, even if the final position is clear.
function inWay(from, to, x, z, radius) {
  const dx = to.x - from.x, dz = to.z - from.z
  const ox = x - from.x, oz = z - from.z, along = ox * dx + oz * dz
  if (along <= 0) return false
  const t = min(1, along / (dx * dx + dz * dz))
  return hypot(ox - t * dx, oz - t * dz) < radius
}

// The nearest place on a bar within reach of somebody standing below it.
export function findBar(rows, s, surface, other) {
  if (s.mode !== 'walk' || s.target || s.seat || s.hang || s.jump || s.swimming || s.wading || s.onIce) return
  const range = 1.05
  let nearest, closest = Infinity
  for (const { x, z, a, width, y } of rows) {
    const dx = s.x - x, dz = s.z - z
    if (abs(dx) > 4 || abs(dz) > 4) continue
    const c = cos(a), t = sin(a)
    const along = dx * c + dz * t, across = dz * c - dx * t
    if (hypot(limit(along, width / 2) - along, across) > range) continue
    // Two people fit side by side on the high bar and one on the low bar.
    const others = walkers(other)
    const u = (width > 1.7 ? [-width / 4, width / 4] : [0])
      .filter(v => !others.some(friend => atGrip(friend.told ?? friend, x + v * c, z + v * t, c, t)))
      .sort((p, q) => abs(p - along) - abs(q - along))[0]
    if (u == null) continue
    // When the near half is occupied, we have to reach at least the midpoint.
    if (along * u < 0 && hypot(dx, dz) > range) continue
    const d = hypot(along - u, across)
    if (d >= closest || d > 0.5 && dx * sin(s.yaw) + dz * cos(s.yaw) < 0.25 * d) continue
    const side = across < 0 ? -1 : 1
    const spot = { x: x + u * c - side * barAhead * t, z: z + u * t + side * barAhead * c }
    const ex = width / 2 * c, ez = width / 2 * t
    if (inWay(s, spot, x - ex, z - ez, handSpread + barPost) ||
        inWay(s, spot, x + ex, z + ez, handSpread + barPost) ||
        others.some(friend => {
          const p = friend.told ?? friend
          return p.hang && inWay(s, spot, p.x, p.z, .5)
        })) continue
    const ground = surface(spot.x, spot.z)
    const rise = y - ground
    if (rise < 1.5 || rise > 3.05) continue
    const yaw = (side > 0 ? 0 : PI) - a
    nearest = {
      ...spot, y, yaw: Math.atan2(sin(yaw), cos(yaw)),
      // Bend the knees where the bar is too low for straight legs.
      crouch: limit(max(0, ground + 0.06 - (y - hangDrop - eye)), 0.67),
      time: 0, count: 0, again: false, lift: 0,
    }
    closest = d
  }
  return nearest
}

// Two players can take the same grip before either sees the other.
// Use the same tie breaker as shared rides, ignoring display interpolation.
export function lostGrip(hang, others, slot) {
  return walkers(others).some(friend => {
    const p = friend.told ?? friend
    if (!(friend.slot < slot && p.hang)) return false
    if (hang.rung) return hypot(p.x - hang.x, p.z - hang.z) < .8
    const c = cos(hang.yaw), t = -sin(hang.yaw)
    return atGrip(p, hang.x + barAhead * t, hang.z - barAhead * c, c, t)
  })
}

// Height of the soles.
export const hangFeet = ({ y, lift, crouch }) => y - hangDrop - eye + crouch + pullHeight * lift

// One press is one pull-up. A press on the way down carries on into the next.
export function startPull(hang) {
  if (!hang.time) hang.time = 1e-6
  else if (hang.time > up) hang.again = true
}
export function advancePull(hang, dt) {
  if (!hang.time) return false
  const before = hang.time
  hang.time += dt
  if (before < up && hang.time >= up) hang.count++
  if (hang.time >= pullTime) {
    hang.time = hang.again ? hang.time - pullTime + 1e-6 : 0
    hang.again = false
  }
  hang.lift = pullAt(hang.time)
  return true
}
// Both hands on the bar, from the left one to the right one.
export function handsOnBar({ x, y, z, yaw }, spread = handSpread) {
  const fx = -sin(yaw), fz = -cos(yaw)
  return [-1, 1].map(side => {
    const { ahead = barAhead, drop = 0 } = rungReach({ x, z }, yaw, side) ?? {}
    return { side, x: x + fx * ahead - fz * spread * side, y: y - drop, z: z + fz * ahead + fx * spread * side }
  })
}
