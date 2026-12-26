import { shopPoint, shopAngle, curb } from './shopPlan.js'
import { grocerPoint, grocerAngle } from './grocerPlan.js'

const { sin, cos, tan, atan, abs, min, max, sign, PI } = Math
const clamp = (v, a, b) => min(b, max(a, v))
export const racks = [
  [...shopPoint(3.66, curb - .36), shopAngle, 0x436879],
  [...shopPoint(15.65, curb - .36), shopAngle, 0x953c35],
  [...grocerPoint(7.4, -.4), grocerAngle, 0x53735a],
]

// Pull the bicycle clear on the side where the walker stands, and point
// both shop bikes towards the opening in the rail. The grocer has a wall.
export function fromRack(id, walker) {
  const [x, z, angle] = racks[id], nx = -sin(angle), nz = cos(angle)
  const side = (walker.x - x) * nx + (walker.z - z) * nz
  const out = id === 2 || side > .36 ? 1.2 : -.65
  return { x: x + nx * out, z: z + nz * out, yaw: (id === 1 ? PI / 2 : -PI / 2) - angle }
}

export function cycleAt(id, { x, z, yaw }, y) {
  return { id, x, z, yaw, y, level: y, speed: 0, wheel: 0, crank: 0, steer: 0, lean: 0, pitch: 0, pedalling: false }
}

// One bicycle length covers three collision probes. A runner can get
// over a step that would stop a front wheel, or ride right off a ledge.
export function footingAt(ground, x, z, yaw, previous) {
  const y = ground.level(x, z)
  if (abs(y - previous) > .18 || ground.stops(x, z, previous)) return
  const dx = .52 * sin(yaw), dz = .52 * cos(yaw)
  const front = ground.level(x - dx, z - dz), back = ground.level(x + dx, z + dz)
  if (abs(front - y) > .29 || abs(back - y) > .29 ||
      ground.stops(x - dx, z - dz, y) || ground.stops(x + dx, z + dz, y)) return
  return { y, pitch: atan((front - back) / 1.04) }
}

// W pedals, a held S stops, and a new press of S walks the bike back.
// Steering acts on the fork. The rider's gaze can turn independently.
export function pedal(p, dt, right, back, fast, ground) {
  const push = clamp(-back, 0, 1), brake = back > .15
  if (!brake) p.backing = false
  else if (!p.braking) p.backing = p.speed <= .05
  p.braking = brake
  const throttle = fast ? 10.6 : 7.4
  const rough = ground.rough(p.x, p.z)
  const initial = p.yaw
  let distance = 0
  // Cap travel at 11 cm a step, including on a slow frame.
  while (dt > 1e-6) {
    const t = min(dt, .11 / max(4, abs(p.speed) + .2))
    dt -= t
    const steer = -clamp(right, -1, 1) * .62 / (1 + .045 * p.speed ** 2)
    p.steer += (steer - p.steer) * (1 - Math.exp(-10 * t))
    if (abs(p.steer) < .001 && !right) p.steer = 0
    if (brake) p.speed = max(p.backing ? -1.45 : 0, p.speed - (p.backing ? 2.3 : 7.8) * t)
    else {
      const drive = push * (fast ? 4.6 : 3.55) * clamp((throttle - p.speed) / 2.5, 0, 1)
      const drag = .46 + .012 * p.speed ** 2 + rough * (.65 + .14 * abs(p.speed))
      const coast = sign(p.speed) * max(0, abs(p.speed) - t * drag)
      // Feet steady the bicycle on a hill when it comes to rest.
      p.speed = min(11.5, max(min(0, coast), coast + t * (drive - (p.speed > .1 || push ? 7 * sin(p.pitch) : 0))))
    }
    if (!p.speed) continue
    const d = p.speed * t, turn = d * tan(p.steer) / 1.04
    const yaw = p.yaw + turn, to = p.yaw + turn / 2
    const x = p.x - d * sin(to), z = p.z - d * cos(to)
    const at = footingAt(ground, x, z, yaw, p.level)
    if (!at) {
      p.speed = 0
      break
    }
    p.x = x
    p.z = z
    p.level = at.y
    p.pitch = at.pitch
    p.yaw = yaw
    distance += d
  }
  p.pedalling = push > 0 && p.speed > 0 && p.speed < throttle
  p.wheel += distance / .345
  if (p.pedalling || distance < 0) p.crank += distance / .91
  p.lean = clamp(atan(p.speed ** 2 * tan(p.steer) / 10.2), -.24, .24)
  return p.yaw - initial
}
