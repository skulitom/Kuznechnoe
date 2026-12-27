import { foldRoom } from './foldRoomPlan.js'
import { story } from './gameMode.js'
import { scalePoint } from './quarryPath.js'
import { bearing, datum, deck, railPoint } from './stationPlan.js'

const { cos, sin, hypot, atan2, min, max } = Math
const [x, z] = railPoint(30, 0)
const sites = [
  { id: 'station', x, z, y: datum + deck + 1.5, yaw: -bearing },
  { id: 'scales', x: scalePoint.x + 2.4, z: scalePoint.z + 1, y: scalePoint.y + .35, yaw: .4 },
  { id: 'fold', x: foldRoom.x, z: foldRoom.front - 2, y: foldRoom.y + 1.45, yaw: 0 },
]

// Find clear air once, while the walker is settling. Keep the loop in
// that spot when they get up, turn away or come back from the map.
function beside(s, player) {
  let at, far = .9
  if (player.dropPoint) {
    for (const turn of [0, -.45, .45]) {
      const spot = player.dropPoint(turn, 3)
      if (!spot) continue
      const distance = hypot(spot.x - s.x, spot.z - s.z)
      if (distance > far) {
        at = spot
        far = distance
      }
      if (distance > 1.5) break
    }
  }
  const distance = player.dropPoint ? 1.25 : 3
  const x = at?.x ?? s.x - distance * sin(s.yaw), z = at?.z ?? s.z - distance * cos(s.yaw)
  const y = s.seat?.y != null ? s.seat.y + (s.seat.eye ?? .81) : (at?.y ?? player.surface(s.x, s.z)) + 1.45
  return { id: 'echo', x, z, y, yaw: s.yaw }
}

// Input can get here before the first paint. Keep one transient point for
// both, including when the renderer is handed a snapshot of the walk.
const echoes = new WeakMap()
function echoAt(s, player) {
  let echo = echoes.get(s) ?? echoes.get(player)
  if (!echo || s.attuned > echo.left) {
    echo = beside(s, player)
    echoes.set(s, echo)
    echoes.set(player, echo)
  }
  echo.left = s.attuned
  if (!sites.some(at => hypot(at.x - echo.x, at.z - echo.z) < 1.5)) return echo
}

function fade(d, from, to) {
  const t = min(1, max(0, (d - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

// Never ask the renderer which objects were in view last frame. Use the
// same centre for drawing, measuring reach and placing the focus ring.
export function visitLoops(s, player, reduced, visit) {
  if (!player || !story()) return
  const awake = s.attuned > 0
  if (!awake) {
    echoes.delete(s)
    echoes.delete(player)
    if (!s.loopMask) return
  }
  if (s.mode !== 'walk' || s.target || s.seat?.woken) return
  const echo = awake && echoAt(s, player)
  const t = awake && !reduced ? s.attuned : 0, limit = awake ? 30 : 6
  for (const site of echo ? [echo, ...sites] : sites) {
    if (Math.abs(site.x - s.x) >= limit || Math.abs(site.z - s.z) >= limit) continue
    const d = hypot(s.x - site.x, s.z - site.z)
    if (d <= .55 || d >= limit) continue
    const scale = fade(d, .55, 1) * (awake
      ? (.28 + .5 * (1 - fade(d, 1.75, 4))) * (1 - fade(d, 18, 30))
      : .19 * (1 - fade(d, 3, 6)))
    const at = { x: site.x, y: site.y + .055 * sin(t * 1.6), z: site.z }
    visit(site, at, d, scale, t)
  }
}

function blocked(player, s, eye, at, d) {
  if (!player.wallAt) return false
  for (let step = .15; step < d; step += .15) {
    const f = step / d
    if (player.wallAt(s.x + (at.x - s.x) * f, eye + (at.y - eye) * f, s.z + (at.z - s.z) * f)) return true
  }
  return false
}

export function anomalyTarget(s, player, eye, reduced = false) {
  if (s.jump || s.ride || s.swimming || s.climb || s.hang || s.hold || s.cast || s.wave ||
      s.seatMotion || s.seat?.fallen || s.onShoulders || s.binoculars || s.pc) return
  let best
  visitLoops(s, player, reduced, (site, at, d, scale) => {
    const reach = hypot(d, at.y - eye)
    if (reach > 3.25 || scale < .06) return
    const dx = at.x - s.x, dz = at.z - s.z
    const ahead = -sin(s.yaw) * dx - cos(s.yaw) * dz
    const aside = cos(s.yaw) * dx - sin(s.yaw) * dz
    const off = hypot(atan2(aside, ahead), atan2(eye - at.y, d) - s.pitch)
    if (off < .055 + atan2(scale * .42, reach) && (!best || off < best.off) && !blocked(player, s, eye, at, d))
      best = { kind: 'anomaly', what: site.id, at, off }
  })
  return best
}
