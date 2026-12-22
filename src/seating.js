import { walkers } from './partyPlayers.js'

const { sin, cos, hypot, abs, min, max, PI } = Math
const limit = (u, end) => max(-end, min(end, u))

// Project onto the usable seat, so a long bench can be approached at either
// end and two walkers can sit alongside one another.
export function findSeat(rows, s, surface, blocked, other) {
  if (s.mode !== 'walk' || s.target || s.seat || s.jump || s.swimming || s.wading || s.onIce) return
  let nearest, range = 1.85
  for (const row of rows) {
    const dx = s.x - row.x, dz = s.z - row.z
    if (abs(dx) > 4.5 || abs(dz) > 4.5) continue
    if (row.winter != null && row.winter !== (s.season === 3)) continue
    const c = cos(row.a), t = sin(row.a)
    const end = row.width / 2 - 0.34
    const along = dx * c + dz * t, across = dz * c - dx * t
    let u = limit(along, end)
    const d = hypot(along - u, across)
    if (d > range || s.pitch < -0.68) continue
    // Looking toward the edge of the seat is enough. Directly against it
    // (or standing on it) the seat can be below the field of view.
    const toward = dx * sin(s.yaw) + dz * cos(s.yaw)
    if (d > 0.82 && toward < 0.22 * d) continue
    const rise = row.y - surface(s.x, s.z)
    if (rise > 0.96 || rise < -0.64) continue
    const side = -row.back || (across < 0 ? -1 : 1)
    const yaw = (side > 0 ? PI : 0) - row.a
    const point = (v) => ({ x: row.x + u * c - v * t, z: row.z + u * t + v * c })
    const occupied = []
    for (const p of walkers(other)) {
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
    const spot = point((row.back ? 0.105 : 0.04) * side)
    // Check the approach only up to the bench's own collision margin.
    if (d > 1.1 && blocked(spot.x + (s.x - spot.x) * 0.86 / d, spot.z + (s.z - spot.z) * 0.86 / d)) continue
    const clear = ({ x, z }) => !blocked(x, z) && abs(row.y - surface(x, z) - 0.47) < 0.55
    const exit = [point(side * 0.91), point(side * 1.16), { x: s.x, z: s.z }, point(-side * 0.94)].find(clear)
    if (!exit) continue
    nearest = { ...spot, y: row.y, yaw: Math.atan2(sin(yaw), cos(yaw)), pitch: row.pitch, exit }
    if (row.winter != null) nearest.winter = row.winter
    range = d
  }
  return nearest
}

// Interpolate in camera space only. The simulation stays on a valid
// support throughout and changes to mouse look are preserved.
export function seatView(state, camera, view) {
  const m = state.seatMotion
  if (!m) return
  const k = m.remaining ** 2 * (3 - 2 * m.remaining)
  const yaw = state.yaw + m.turn * k, pitch = state.pitch + m.tilt * k
  camera.x += m.dx * k
  camera.y += m.dy * k
  camera.z += m.dz * k
  view.set(camera.x - sin(yaw) * cos(pitch), camera.y - sin(pitch), camera.z - cos(yaw) * cos(pitch))
}
