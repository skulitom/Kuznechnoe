import { ankleHeight, hipHeight, hipX, thigh, calf } from './bodyShape.js'

const { abs, atan2, cos, exp, hypot, max, min, PI, sin, sqrt } = Math
const mix = (a, b, t) => a + (b - a) * t
const ramp = (v, a, b) => {
  const t = max(0, min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const wrap = a => atan2(sin(a), cos(a))
const frac = v => v - Math.floor(v)
const longest = thigh + calf - .006
// The ball of the foot and the heel, from the ankle: how far ahead they are.
const ball = .112, heel = -.05

// [metres a second, share of a stride on the ground, how high the ankle is lifted,
// how far the heel rises before the push, how the foot lands (up is negative), bounce,
// how much lower the hips are than on straight legs]
const paces = [[0, .64, .05, .5, -.2, .006, .014], [1.4, .62, .075, .72, -.28, .012, .034], [3.8, .34, .2, .9, -.1, -.026, .062], [8, .2, .42, 1.05, .12, -.045, .075]]
export function stride(speed) {
  let i = 0
  while (i < paces.length - 2 && speed > paces[i + 1][0]) i++
  const a = paces[i], b = paces[i + 1], t = max(0, min(1, (speed - a[0]) / (b[0] - a[0])))
  const [, ground, lift, push, land, bounce, sink] = a.map((v, k) => mix(v, b[k], t))
  // Metres from one print of a foot to the next one of the same foot.
  return { long: .75 + .47 * speed, ground, lift, push, land, bounce, sink }
}
// Where a foot is at a moment of its stride, along the way, with the body at 0.
// On the ground it goes back exactly as fast as the body goes ahead.
export function footAt(u, { long, ground, lift, push, land }, clearance = 0) {
  const far = ground * long, front = .41 * far
  let along, up = 0, tip
  if (u < ground) {
    const t = u / ground
    along = front - long * u
    tip = t < .2 ? land * (1 - ramp(t, 0, .2)) : push * ramp(t, .5, 1.04)
  } else {
    const t = (u - ground) / (1 - ground), slope = -long * (1 - ground) * .3, back = front - far
    along = (2 * t ** 3 - 3 * t * t + 1) * back + (t ** 3 - 2 * t * t + t) * slope + (3 * t * t - 2 * t ** 3) * front + (t ** 3 - t * t) * slope
    // The heel comes up behind first and the foot swings through below the knee.
    up = (lift + clearance) * sin(PI * t ** .78) ** 1.35
    tip = mix(push * .985, land, ramp(t, .12, .92)) + .35 * push * sin(PI * min(1, t / .55)) * (lift > .12 ? 1 : 0)
  }
  // The foot rolls over its ball or its heel, which stays where it is.
  const at = tip > 0 ? ball : heel, c = cos(tip), s = sin(tip)
  return { along, up: up + ankleHeight * (c - 1) + at * s, shift: at * (1 - c) + ankleHeight * s, tip, down: u < ground, near: u < ground ? 0 : min(u - ground, 1 - u) / (1 - ground) }
}

// Two feet that walk, run and go sideways or backwards under a body, and step round
// when it turns on the spot. Everything it gives is in the frame of the figure.
export function footwork(reduced = false) {
  const feet = [-1, 1].map(side => ({ side, x: 0, z: 0, y: 0, yaw: 0, tip: 0, ground: 0, step: 1, from: null, wx: 0, wz: 0, wyaw: 0, wup: 0, down: true }))
  const out = { feet, hips: { x: 0, y: hipHeight, turn: 0, twist: 0, roll: 0 }, pace: 0, going: 0, swing: [0, 0], speed: 0, dip: 0 }
  let phase = 0, speed = 0, going = 0, turn = 0, axis = 0, stand = 0, back = false, waited = 0, placed = false, height = hipHeight, first = true
  const ease = (rate, dt) => reduced ? 1 : 1 - exp(-rate * dt)
  const right = yaw => [cos(yaw), -sin(yaw)], ahead = yaw => [-sin(yaw), -cos(yaw)]
  function rest(foot, x, z, wide = 1, kneel = 0) {
    const [rx, rz] = right(stand), [ax, az] = ahead(stand), out = foot.side * hipX * 1.06 * wide, on = foot.side * -.022 + kneel * (foot.side > 0 ? -.27 : .1)
    return [x + rx * out + ax * on, z + rz * out + az * on, stand - foot.side * .13]
  }
  // `ground` gives the height of the floor at a place, from the soles.
  function walk({ x, z, dx, dz, dt, facing, ground, snow = 0, snap = false, glide = false, duck = 0, kneel = 0, still = false }) {
    const far = hypot(dx, dz), v = still || glide || snap || !placed ? 0 : far / max(.001, dt)
    if (snap || !placed) {
      placed = true
      stand = facing
      speed = v
      going = v > .15 ? 1 : 0
      turn = 0
      for (const foot of feet) {
        [foot.wx, foot.wz, foot.wyaw] = rest(foot, x, z)
        Object.assign(foot, { step: 1, wup: 0, tip: 0, ground: 0 })
      }
    }
    speed += (v - speed) * ease(v > speed ? 16 : 11, dt)
    const moving = v > .15
    if (moving) {
      const travel = atan2(-dx, -dz), way = wrap(travel - facing)
      back = abs(way) > (back ? 1.62 : 1.95)
      const want = max(-.95, min(.95, back ? wrap(way - PI) : way)), heading = back ? wrap(travel + PI) : travel
      if (going < .05) {
        axis = heading
        // The foot that is further behind goes first.
        const [ax, az] = ahead(heading), behind = foot => (foot.wx - x) * ax + (foot.wz - z) * az, first = behind(feet[1]) < behind(feet[0]) ? .5 : 0
        phase = stride(speed).ground - .02 + first
      }
      turn += (want - turn) * ease(11, dt)
      axis += wrap(heading - axis) * ease(20, dt)
      stand = facing + turn
      waited = 0
    } else {
      // The body turns first, the feet follow when it gets too far or takes too long.
      const off = wrap(facing - stand)
      waited = abs(off) > .16 ? waited + dt : 0
      if (abs(off) > .66 || waited > .9 && feet.every(foot => foot.step >= 1)) {
        stand = facing
        waited = 0
      }
      turn += (wrap(stand - facing) * .72 - turn) * ease(9, dt)
    }
    going = moving ? min(1, going + (reduced ? 1 : dt / .14)) : 0
    const pace = stride(speed)
    // Draw a buried boot up through the powder on its forward swing.
    // Keep the planted sole and the timing of the step unchanged.
    const clearance = !reduced && snow > .05 ? min(.23, .72 * (snow - .05)) * (1 - .65 * duck) : 0
    if (moving) phase = frac(phase + (back ? -1 : 1) * far / pace.long)
    out.pace += ((moving ? min(1, speed / 3.2) : 0) - out.pace) * ease(10, dt)
    const body = facing + turn, [rx, rz] = right(body), [ax, az] = ahead(axis), across = hipX * mix(1.04, .62, ramp(speed, 1, 5)), straight = max(0, cos(wrap(axis - body)))
    let low = Infinity
    // Knees are never quite straight, and bend more on the run.
    const tall = hipHeight - mix(.012, pace.sink, going) - .46 * duck
    for (const [i, foot] of feet.entries()) {
      let wx, wz, wyaw, wup, tip, loose = 0
      const u = frac(phase + (foot.side > 0 ? .5 : 0)), f = footAt(u, pace, clearance)
      out.swing[i] = going * max(-1, min(1, f.along / (.5 * pace.ground * pace.long)))
      if (moving) {
        const roll = f.tip * (back ? .45 : 1) * mix(.45, 1, straight), along = f.along + f.shift * straight
        wx = x + ax * along + rx * foot.side * across
        wz = z + az * along + rz * foot.side * across
        wyaw = body - foot.side * mix(.1, .02, ramp(speed, 1, 4))
        wup = f.up * mix(1, .8, duck)
        tip = roll
        loose = f.near
        foot.down = f.down
        if (going < 1) {
          const g = ramp(going, 0, 1)
          wx = mix(foot.wx, wx, g)
          wz = mix(foot.wz, wz, g)
          wyaw = foot.wyaw + wrap(wyaw - foot.wyaw) * g
          wup *= g
          tip *= g
        } else Object.assign(foot, { wx, wz, wyaw })
        foot.wup = wup
        foot.step = 1
        foot.from = null
      } else {
        const home = rest(foot, x, z, 1 + .25 * duck, kneel), gap = hypot(home[0] - foot.wx, home[1] - foot.wz), other = feet[1 - i]
        if (glide || still) [foot.wx, foot.wz, foot.wyaw] = home
        else if (foot.step >= 1 && (foot.wup > .004 || gap > .055 || abs(wrap(home[2] - foot.wyaw)) > .2) && other.step >= 1 && !(other.wup > foot.wup + .01)) {
          foot.step = 0
          foot.from = [foot.wx, foot.wz, foot.wyaw, foot.wup, foot.tip, gap]
        }
        if (reduced) foot.step = 1
        if (foot.step < 1) {
          foot.step = min(1, foot.step + dt / .24)
          const t = foot.step, k = ramp(t, 0, 1), [fx, fz, fyaw, fup, ftip, gone] = foot.from
          foot.wx = mix(fx, home[0], k)
          foot.wz = mix(fz, home[1], k)
          foot.wyaw = fyaw + wrap(home[2] - fyaw) * k
          foot.wup = fup * (1 - k) + (.03 + .09 * min(.5, gone)) * sin(PI * t)
          foot.tip = ftip * (1 - k) + .22 * sin(PI * t)
          foot.down = false
        } else {
          if (reduced) [foot.wx, foot.wz, foot.wyaw] = home
          foot.wup = 0
          foot.tip = 0
          foot.down = true
        }
        ;({ wx, wz, wyaw, wup, tip } = { ...foot })
        // Down on one knee, with that heel up.
        const heeled = foot.side > 0 ? .95 * kneel * foot.step : 0
        if (heeled > tip) {
          const c = cos(heeled), s = sin(heeled), gone = ball * (1 - c) + ankleHeight * s, [fx, fz] = ahead(wyaw)
          tip = heeled
          wup += ankleHeight * (c - 1) + ball * s
          wx += fx * gone
          wz += fz * gone
        }
        loose = foot.step < 1 ? min(foot.step, 1 - foot.step) : 0
      }
      foot.tip = tip
      // Steps and slopes: each foot stands on its own spot.
      const floor = ground?.(wx, wz) ?? 0, level = abs(floor) < .34 ? floor : 0
      foot.ground = snap ? level : foot.ground + (level - foot.ground) * ease(28, dt)
      const c = cos(facing), s = sin(facing), ox = wx - x, oz = wz - z
      foot.x = ox * c - oz * s
      foot.z = ox * s + oz * c
      foot.y = foot.ground + ankleHeight + wup
      foot.yaw = wrap(wyaw - facing)
      // No higher than a stretched leg allows.
      const jx = cos(-turn) * foot.side * hipX, jz = sin(-turn) * foot.side * hipX, flat = hypot(foot.x - jx, foot.z - jz)
      low = min(low, foot.y + sqrt(max(.01, longest ** 2 - flat ** 2)) + .9 * loose)
    }
    const beat = 4 * PI * (phase - pace.ground / 2), bounce = going * pace.bounce * cos(beat)
    const high = min(tall + bounce, max(.3, low))
    height += (high - height) * (snap || first ? 1 : ease(38, dt))
    first = false
    out.hips.y = height
    const side = sin(2 * PI * (phase - pace.ground / 2 + .25))
    out.hips.x = -going * .016 * side * (1 - ramp(speed, 2, 6) * .6)
    out.hips.turn = turn
    out.hips.twist = going * .13 * cos(2 * PI * phase) * mix(.6, 1, ramp(speed, 1, 5)) * straight
    out.hips.roll = going * .035 * side
    out.going = going
    out.speed = speed
    return out
  }
  return { walk, out, forget() { placed = false } }
}

// The angles that take a leg to an ankle: the thigh as two directions and the bend of
// the knee. `dx, dy, dz` go from the hip to the ankle, `kx, kz` is where the knee points.
export function kneeBend(dx, dy, dz) {
  const d = max(.2, min(longest, hypot(dx, dy, dz)))
  return { d, along: (thigh ** 2 - calf ** 2 + d * d) / (2 * d), bend: PI - Math.acos(max(-1, min(1, (thigh ** 2 + calf ** 2 - d * d) / (2 * thigh * calf)))) }
}
