import { shopPoint, shopAngle, curb } from './shopPlan.js'
import { grocerPoint, grocerAngle } from './grocerPlan.js'

const { sin, cos, tan, atan, abs, min, max, PI } = Math
// Speeds in m/s. Hard pedalling on level tarmac settles just below
// 11 m/s after drag, leaving a little headroom for descents.
export const cycleLimit = 12.4
const wheelbase = 1.04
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
  const dx = wheelbase / 2 * sin(yaw), dz = wheelbase / 2 * cos(yaw)
  const front = ground.level(x - dx, z - dz), back = ground.level(x + dx, z + dz)
  if (abs(front - y) > .29 || abs(back - y) > .29 ||
      ground.stops(x - dx, z - dz, y) || ground.stops(x + dx, z + dz, y)) return
  return { y, pitch: atan((front - back) / wheelbase) }
}

// The bars steer immediately, but the rider takes time to shift weight.
// Limit the lateral swing of the seated camera, including at a sudden stop.
function balance(p, curvature, t) {
  const target = clamp(.35 * atan(p.speed ** 2 * curvature / 9.81), -.24, .24)
  const change = (target - p.lean) * (1 - Math.exp(-14 * t))
  p.lean += clamp(change, -1.8 * t, 1.8 * t)
  if (!target && abs(p.lean) < .003) p.lean = 0
}

// W pedals, a held S stops, and a new press of S walks the bike back.
// Steering acts on the fork. The rider's gaze can turn independently.
export function pedal(p, dt, right, back, fast, ground) {
  const push = clamp(-back, 0, 1), brake = back > .15 ? min(1, back) : 0
  const bars = -clamp(right, -1, 1)
  if (!brake) p.backing = false
  else if (!p.braking) p.backing = p.speed <= 0
  p.braking = brake > 0
  // A part-way stick can hold a slow pace. Easing off never brakes
  // the wheel when it is already outrunning the pedals.
  const throttle = (fast ? 11.8 : 8.35) * (.32 + .68 * push)
  const effort = push * (fast ? 5.6 : 4.32)
  const lowGear = min(1, push * 6) * (1 - push)
  const initial = p.yaw
  let distance = 0, driven = 0
  // The front wheel travels farther on a bend. Keep its probes within 11 cm.
  while (dt > 1e-6) {
    const speed = p.speed, t = min(dt, .11 / max(4, (abs(speed) + .25) / cos(p.steer)))
    dt -= t

    // The rear wheel drives. Both tyres resist rolling and the front
    // takes more weight when braking, even across the edge of a road.
    const dx = wheelbase / 2 * sin(p.yaw), dz = wheelbase / 2 * cos(p.yaw)
    const front = ground.front(p.x - dx, p.z - dz), rear = ground.rear(p.x + dx, p.z + dz)

    // Keep full lock for tight manoeuvres. At speed, limit the requested
    // lateral acceleration (v² / radius) to what the front tyre can hold.
    // Ease the fork through changes of grip and centre it a little faster.
    const v2 = speed ** 2
    const lateral = 7.8 * front.grip * (1 - .25 * brake)
    const lock = min(.62 / (1 + .045 * v2), atan(wheelbase * lateral / max(.01, v2)))
    p.steer += (bars * lock - p.steer) * (1 - Math.exp(-(bars ? 12 : 16) * t))
    if (abs(p.steer) < .001 && !bars) p.steer = 0
    const curvature = tan(p.steer) / wheelbase
    const scrub = .02 * (v2 * curvature) ** 2

    const rolling = .5 * (front.roll + rear.roll + (front.loss + rear.loss) * abs(speed))
    const drag = rolling + .012 * v2 + scrub
    const hill = 8.5 * sin(p.pitch)
    // A light stick selects an easier gear to get moving against the
    // slope or soft ground. Blend back to normal gearing at jogging pace.
    const boost = lowGear * clamp(rolling + hill, 0, 1.6) * max(0, 1 - speed / 3.5)
    const pull = (effort * (.48 + .52 * rear.grip) + boost) * clamp((throttle - speed) / 2.5, 0, 1)
    if (p.backing || speed < 0) {
      // Walk the bike back at the requested pace. Plant both feet on
      // release so it cannot freewheel backwards into a wall.
      const walk = p.backing ? -1.45 * brake : 0
      p.speed = clamp(walk, speed - 2.3 * t, speed + 6 * t)
    } else if (brake) {
      // A held brake stays locked at rest even downhill.
      const stop = drag + (4.8 * front.grip + 2.8 * rear.grip) * brake
      p.speed = max(0, speed - max(1.5, stop + hill) * t)
    } else if (speed || push) {
      p.speed = clamp(speed + (pull - drag - hill) * t, 0, cycleLimit)
    }
    const d = (speed + p.speed) * .5 * t
    if (!d) {
      balance(p, 0, t)
      continue
    }
    const turn = d * curvature
    const yaw = p.yaw + turn, to = p.yaw + turn / 2
    // Roll the rear axle along its arc, then locate the frame midpoint
    // half a wheelbase ahead. Pivoting around the middle kicks the rear
    // tyre sideways into a kerb even when steering away from it.
    const half = sin(turn / 2), travel = turn ? 2 * half / curvature : d
    const shift = wheelbase * half
    const x = p.x - travel * sin(to) - shift * cos(to)
    const z = p.z - travel * cos(to) + shift * sin(to)
    const at = footingAt(ground, x, z, yaw, p.level)
    if (!at) {
      p.speed = 0
      balance(p, 0, t + dt)
      break
    }
    p.x = x
    p.z = z
    p.level = at.y
    p.pitch = at.pitch
    p.yaw = yaw
    balance(p, curvature, t)
    distance += d
    if (pull > 0 || d < 0) driven += d
  }
  p.pedalling = push > 0 && p.speed > 0 && p.speed < throttle
  p.wheel += distance / .345
  p.crank += driven / .91
  return p.yaw - initial
}
