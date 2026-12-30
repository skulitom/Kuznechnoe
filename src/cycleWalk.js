// Walk on the open side of the frame. On stairs each tyre and the
// walker's feet must make a legal step from their own previous tread.
const { abs, sin, cos, min, max } = Math
export const besideBike = .43
const wheel = .52
const clamp = a => max(-1, min(1, a))

export function wheelFooting(ground, { x, z, yaw }, before, others) {
  const dx = wheel * sin(yaw), dz = wheel * cos(yaw)
  const y = ground.level(x, z), front = ground.level(x - dx, z - dz), rear = ground.level(x + dx, z + dz)
  if (abs(front - y) > .6 || abs(rear - y) > .6 || abs(front - rear) > .87 ||
      ground.stops(x, z, before?.y ?? y, others) ||
      ground.stops(x - dx, z - dz, before?.front ?? front, others) ||
      ground.stops(x + dx, z + dz, before?.rear ?? rear, others)) return
  return { y, front, rear, pitch: Math.atan2(front - rear, 2 * wheel) }
}

function room(ground, at, side, feet, others) {
  const x = at.x + side * besideBike * cos(at.yaw), z = at.z - side * besideBike * sin(at.yaw)
  const y = ground.level(x, z)
  if (abs(y - feet.y) > ground.step || ground.stops(x, z, feet.walker ?? feet.y, others)) return
  feet.walker = y
  return true
}

function ahead(ground, at, turn, d, side, before, others) {
  const yaw = at.yaw + turn
  const to = { x: at.x - d * sin(yaw), z: at.z - d * cos(yaw), yaw }
  const feet = wheelFooting(ground, to, before, others)
  if (!feet) return
  feet.walker = before.walker ?? ground.level(at.x + side * besideBike * cos(at.yaw), at.z - side * besideBike * sin(at.yaw))
  if (room(ground, to, side, feet, others)) return { ...to, feet }
}

// For an automatic dismount look a few steps ahead. Only offer to walk
// over a real change of level, never to evade a fence or a blocked road.
export function pushSide(ground, p, others, direction = 0) {
  const feet = wheelFooting(ground, p, null, others)
  if (!feet) return
  for (const side of [-1, 1]) {
    if (!room(ground, p, side, { ...feet }, others)) continue
    if (!direction) return side
    let probe = { ...p, feet }
    for (let step = 0; step < 6; step++) {
      probe = ahead(ground, probe, 0, direction * .06, side, probe.feet, others)
      if (!probe) break
      const { front, y, rear } = probe.feet
      if (max(abs(front - y), abs(rear - y), abs(y - feet.y)) > .14) return side
    }
  }
}

// A/D pivot the bike even while stationary. When the corner is too
// tight for both inputs together, still allow turning or backing out.
export function walkBike(ground, p, dt, right, back, others) {
  const bars = -clamp(right), speed = -clamp(back) * (back > 0 ? 1.15 : 1.65)
  let feet = wheelFooting(ground, p), turned = 0, travel = 0
  p.steer += (.34 * bars - p.steer) * (1 - Math.exp(-12 * dt))
  if (abs(p.steer) < .002) p.steer = 0
  p.speed = 0
  if (!feet || !bars && !speed) return 0
  while (dt > 1e-6) {
    const t = min(dt, .03), turn = 1.85 * bars * t, d = speed * t
    dt -= t
    let to = ahead(ground, p, turn, d, p.push, feet, others)
    // Swap hands at a narrow railing if both the current and the next
    // foothold are free on the other side. Never move the bike sideways.
    if (!to && room(ground, p, -p.push, { ...feet, walker: undefined }, others)) {
      to = ahead(ground, p, turn, d, -p.push, { ...feet, walker: undefined }, others)
      if (to) p.push *= -1
    }
    if (!to && turn && d) to = ahead(ground, p, turn, 0, p.push, feet, others) || ahead(ground, p, 0, d, p.push, feet, others)
    if (!to) break
    turned += to.yaw - p.yaw
    if (to.x !== p.x || to.z !== p.z) {
      travel += d
      p.speed = speed
    }
    feet = to.feet
    p.x = to.x
    p.z = to.z
    p.yaw = to.yaw
    p.level = feet.y
    p.slope = p.pitch = feet.pitch
  }
  p.wheel += travel / .345
  return turned
}
