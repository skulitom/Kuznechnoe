import { court, courtNet, courtRim, sportLift } from './stadiumPlan.js'
import { playYard } from './stationGardens.js'

const { cos, sin, hypot, abs, sqrt, tan } = Math
export const rim = { forward: .434, height: 2.68, radius: .216, tube: .015 }
const ballRadius = .079
export const netKey = site => site === playYard[2] ? 'northNet' : 'southNet'

export function hoops(H) {
  const rings = [playYard[2], playYard[5]].map((site, id) => {
    const [x, z] = site.point(0, rim.forward)
    return { x, z, y: H(...site.xz) + rim.height, id, key: netKey(site), rim,
      fx: -sin(site.angle), fz: cos(site.angle) }
  })
  for (const side of [-1, 1]) {
    const [x, z] = court.point(side * courtRim.at, 0)
    rings.push({ x, z, y: court.height + sportLift + courtRim.height, id: rings.length,
      key: courtNet(side), rim: courtRim, fx: -side * cos(court.angle), fz: -side * sin(court.angle) })
  }
  return rings
}

// A set shot judges the weight of the ball. The player still aims, so
// an off-centre attempt can bank off the board or catch the near rim.
export function aimHoop(rings, s, eye) {
  for (const ring of rings) {
    const x = s.x - ring.x, z = s.z - ring.z, d = hypot(x, z)
    if (d < 1.35 || d > 7.5 || x * ring.fx + z * ring.fz < .28 * d) continue
    const ahead = x * sin(s.yaw) + z * cos(s.yaw)
    if (ahead < .94 * d || abs(s.pitch) > 1.19) continue
    const across = x * cos(s.yaw) - z * sin(s.yaw), high = eye - ahead * tan(s.pitch) - ring.y
    if (hypot(across, high) > .49 + d * .045) continue
    const miss = .32 + d * .03
    return { ...ring, dx: miss * (across * cos(s.yaw) - high * sin(s.yaw)),
      dz: miss * (-across * sin(s.yaw) - high * cos(s.yaw)) }
  }
}
export function shootFrom(hand, aim) {
  const dx = aim.x + aim.dx - hand.x, dz = aim.z + aim.dz - hand.z
  const time = .74 + .076 * hypot(dx, dz)
  return { ...hand, vx: dx / time, vy: (aim.y - hand.y) / time + 4.905 * time, vz: dz / time }
}

// Find the descending crossing within a single ballistic leg, including
// the quantised legs in a visitor's copy of a throw. The hoop is empty
// space: shots from underneath and balls rolling on the ground don't count.
function through(from, span, ring) {
  const disc = from.vy * from.vy + 19.62 * (from.y - ring.y)
  if (disc <= 0) return
  const t = (from.vy + sqrt(disc)) / 9.81
  if (t <= 0 || t > span + .003) return
  const x = from.x + t * from.vx, z = from.z + t * from.vz
  if (hypot(x - ring.x, z - ring.z) < ring.rim.radius - ring.rim.tube - ballRadius) return t
}

export function basketTime(item, rings, thick) {
  if (item.k !== 'myach' || !item.legs || item.to != null || item.swish === 0) return
  // The solver splits the flight at the net. Use that instant, since
  // replaying a rounded arc can put a rim shot on either side of the steel.
  // Check the descending approach and the recorded position at a real hoop.
  if (item.swish !== undefined) {
    const before = item.legs[item.swish - 1], after = item.legs[item.swish]
    // Velocity can be rounded to tenths, the time to milliseconds. The
    // landing and the position relative to it each round to centimetres.
    if (before?.length !== 7 || after?.length !== 7 || after[4] > 0 || before[4] - 9.81 * before[6] > .06) return
    const x = item.x + after[0], y = item.y + after[1] + thick, z = item.z + after[2]
    for (const ring of rings) {
      if (abs(y - ring.y) > .006 || hypot(x - ring.x, z - ring.z) > ring.rim.radius - ring.rim.tube - ballRadius + .015) continue
      const at = item.legs.slice(0, item.swish).reduce((t, leg) => t + (leg.length === 5 ? leg[3] : leg[6]), 0)
      if (at > 0) return { at, ring }
    }
    return
  }
  // Older friends send just the path.
  let elapsed = 0
  for (const leg of item.legs) {
    if (leg.length === 7) {
      const [x, y, z, vx, vy, vz, span] = leg
      const from = { x: item.x + x, y: item.y + y + thick, z: item.z + z, vx, vy, vz }
      for (const ring of rings) {
        const at = through(from, span, ring)
        if (at) return { at: elapsed + at, ring }
      }
    }
    elapsed += leg.length === 5 ? leg[3] : leg[6]
  }
}

// A swish takes out most of the sideways velocity. If it misses, test
// the ball's radius against the steel, between the flight solver's steps.
export function meetRim(rings, from, t, tick, x, y, z, v) {
  for (const ring of rings) {
    if (abs(y - ring.y) > .23 || abs(x - ring.x) > .45 || abs(z - ring.z) > .45) continue
    if (v.vy < 0 && y <= ring.y) {
      const at = through(from, t, ring)
      if (at && at >= t - tick - .00001) return { at, net: ring }
    }
    const { rim } = ring
    for (const back of [tick * .5, 0]) {
      const dx = x - v.vx * back - ring.x, dz = z - v.vz * back - ring.z
      const rise = y - v.vy * back - 4.905 * back ** 2 - ring.y
      const radius = hypot(dx, dz), length = hypot(radius - rim.radius, rise)
      if (length >= rim.tube + ballRadius || !length) continue
      const k = (radius - rim.radius) / (radius * length)
      const nx = dx * k, ny = rise / length, nz = dz * k
      if (v.vx * nx + v.vy * ny + v.vz * nz < 0) return { at: t - back, nx, ny, nz }
    }
  }
}

// The ball travels on the usual throw channel, so the same ball can
// be caught or picked up. Only the host totals confirmed baskets.
export function basketball({ s, H, hinges, guest = () => false, send = () => {},
  sound = () => {}, cheer = () => {}, reduced }) {
  const rings = hoops(H), totals = rings.map(() => 0)
  const row = () => JSON.stringify(totals)
  function match(text) {
    // Rooms on the earlier build only sent the two station scores.
    const parsed = typeof text === 'string' && /^\[(\d{1,6}),(\d{1,6})(?:,(\d{1,6}),(\d{1,6}))?\]$/.exec(text)
    if (!parsed) return false
    for (const { id } of rings) totals[id] = Number(parsed[id + 1] ?? 0)
    return true
  }
  function step(dt) {
    let active = false
    for (const ring of rings) if (ring.left > 0) {
      ring.left = Math.max(0, ring.left - dt)
      const t = .85 - ring.left
      hinges?.get(ring.key)?.(ring.left ? -.36 * Math.exp(-5 * t) * sin(16 * t) : 0)
      active = true
    }
    return active
  }
  function watch(item, before, confirmed, thick) {
    const hit = item.basket ??= basketTime(item, rings, thick) ?? false
    if (!hit) return
    const { at, ring } = hit
    if (confirmed && !item.asked && before < at && item.age >= at) {
      if (!guest()) {
        totals[ring.id] = Math.min(999999, totals[ring.id] + 1)
        send(row())
      }
      if (!reduced) ring.left = .85
      sound('swishNet', ring)
      if (s.mode === 'walk' && hypot(s.x - ring.x, s.z - ring.z) < 16) cheer(item.by)
    }
    return at
  }
  function fresh() {
    totals.fill(0)
    step(1)
  }
  return { rings, step, watch, fresh, row, match, requested: () => false, score: id => totals[id] }
}
