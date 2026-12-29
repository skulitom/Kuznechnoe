import { walkers } from './partyPlayers.js'

const { sin, cos, hypot, abs, min, max, PI } = Math
const limit = (u, end) => max(-end, min(end, u))

const canRest = s =>
  s.mode === 'walk' && !s.target && !s.seat && !s.jump && !s.swimming && !s.wading

// Project onto the usable seat, so a long bench can be approached at either
// end and two walkers can sit alongside one another.
export function findSeat(rows, s, surface, blocked, other, nearby = []) {
  if (!canRest(s)) return
  let nearest, range = 1.85
  for (let n = 0; n < rows.length + nearby.length; n++) {
    const row = n < rows.length ? rows[n] : nearby[n - rows.length]
    const dx = s.x - row.x, dz = s.z - row.z
    if (abs(dx) > 4.5 || abs(dz) > 4.5) continue
    if (row.winter != null && row.winter !== (s.season === 3)) continue
    // Only what stands on the ice can be reached from it.
    if (!row.ice !== !s.onIce) continue
    const c = cos(row.a), t = sin(row.a)
    const end = row.width / 2 - 0.34
    const along = dx * c + dz * t, across = dz * c - dx * t
    let u = limit(along, end)
    let d = hypot(along - u, across)
    // Looking toward the edge of the seat is enough. Directly against it
    // (or standing on it) the seat can be below the field of view.
    const toward = dx * sin(s.yaw) + dz * cos(s.yaw)
    if (d > 0.82 && toward < 0.22 * d) continue
    // Couches in one room stand close together. Prefer the one in view.
    // Around a table the closest is often not the one meant: `aim` is stricter.
    // Judge the aim by the nearest place on the seat, not by its middle.
    if (row.room) d += (row.aim ?? 1.2) * (1 - ((dx - u * c) * sin(s.yaw) + (dz - u * t) * cos(s.yaw)) / max(d, 0.01))
    if (d > range || s.pitch < -0.68) continue
    const rise = row.y - surface(s.x, s.z)
    if (rise > 0.96 || rise < -0.64) continue
    const side = -row.back || (across < 0 ? -1 : 1)
    const yaw = (side > 0 ? PI : 0) - row.a
    const point = (v) => ({ x: row.x + u * c - v * t, z: row.z + u * t + v * c })
    const occupied = []
    for (const friend of walkers(other)) {
      const p = friend.told ?? friend
      if (p.seatYaw == null) continue
      const ox = p.x - row.x, oz = p.z - row.z
      if (abs(oz * c - ox * t) < 0.38) occupied.push(ox * c + oz * t)
    }
    if (occupied.length) {
      const options = [u, ...occupied.flatMap(v => [limit(v - 0.74, end), limit(v + 0.74, end)])]
      u = options.filter(v => occupied.every(taken => abs(v - taken) >= 0.52))
        .sort((a, b) => abs(a - along) - abs(b - along))[0]
      if (u == null) continue
    }
    const y = row.y + u * (row.slope ?? 0), edge = row.edge ?? (row.back ? 0.105 : 0.04)
    const spot = point(edge * side)
    // Check the approach only up to the bench's own collision margin.
    // Rows in a room only have a low table in front of them.
    // On a deep slab the far side is further away than on a plank.
    const near = 0.86 + (row.edge ? 2 * row.edge : 0)
    if (d > near + 0.24 && !row.room && blocked(spot.x + (s.x - spot.x) * near / d, spot.z + (s.z - spot.z) * near / d)) continue
    const clear = ({ x, z }) => !blocked(x, z) && abs(y - surface(x, z) - 0.47) < 0.55
    // In front of a seat on the ice there is a hole, so its owner gets up to one side.
    const exits = row.ice ? [-0.74, 0.74].map(k => ({ x: row.x + k * c, z: row.z + k * t })) : [point(side * 0.91), point(side * 1.16), { x: s.x, z: s.z }, point(-side * 0.94)]
    const exit = exits.find(clear)
    if (!exit) continue
    nearest = { ...spot, y, yaw: Math.atan2(sin(yaw), cos(yaw)), pitch: row.pitch, exit }
    if (!row.ice && !row.roof && row.room !== 'toilet' && row.comfortable !== false) nearest.comfortable = true
    if (row.winter != null) nearest.winter = row.winter
    range = d
  }
  return nearest
}

// Lie down from anywhere beside a bed, always with the head on the pillow.
export function findBed(rows, s, blocked, other) {
  if (!canRest(s) || s.onIce || s.pitch < -0.68) return
  let nearest, range = 1.5
  for (const { sofa, head, feet, y, yaw, lookYaw, eye, exits } of rows) {
    const dx = feet.x - head.x, dz = feet.z - head.z
    // On a sofa one only lies down when looking at the pillow, and otherwise sits.
    const aim = t => {
      const u = s.x - head.x - t * dx, v = s.z - head.z - t * dz
      return (u * sin(s.yaw) + v * cos(s.yaw)) / hypot(u, v)
    }
    if (sofa && aim(0) < aim(0.6)) continue
    // Closest point along the mattress, and how far away it is.
    const from = ({ x, z }) => {
      const t = max(0, min(1, ((x - head.x) * dx + (z - head.z) * dz) / (dx * dx + dz * dz)))
      const u = x - head.x - t * dx, v = z - head.z - t * dz
      return { u, v, d: hypot(u, v) }
    }
    const { u, v, d } = from(s)
    if (d > range || u * sin(s.yaw) + v * cos(s.yaw) < 0.5 * d) continue
    if (walkers(other).some(friend => {
      const p = friend.told ?? friend
      return p.seatYaw != null && from(p).d < 0.6
    })) continue
    const exit = exits.find(p => !blocked(p.x, p.z)) ?? { x: s.x, z: s.z }
    nearest = { ...head, y, yaw, lookYaw, eye, pitch: -0.1, lying: true, comfortable: true, exit }
    range = d
  }
  return nearest
}

// Interpolate in camera space only. The simulation stays on a valid
// support throughout and changes to mouse look are preserved.
export function seatView(state, camera, view) {
  const m = state.seatMotion
  if (!m) return
  // Falling over backwards, the heels stay where they are and the head swings
  // down in an arc, faster and faster.
  const k = m.fall ? 1 - (1 - m.remaining) ** 2.2 : m.remaining ** 2 * (3 - 2 * m.remaining)
  if (m.fall) {
    const bulge = 1.36 * k * (1 - k)
    camera.x += bulge * sin(state.yaw)
    camera.z += bulge * cos(state.yaw)
    camera.y += bulge
  }
  // Clear the high steel side before swinging across the wagon rim.
  const lift = m.wagon == null ? k : m.wagon ? k ** 5 : 1 - (1 - k) ** 5
  const yaw = state.yaw + m.turn * k, pitch = state.pitch + m.tilt * k
  camera.x += m.dx * k
  camera.y += m.dy * lift
  camera.z += m.dz * k
  view.set(camera.x - sin(yaw) * cos(pitch), camera.y - sin(pitch), camera.z - cos(yaw) * cos(pitch))
}
