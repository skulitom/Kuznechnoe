import { calm } from './bodyView.js'

const { abs, atan2, cos, exp, hypot, max, min, PI, sin } = Math
const limit = (v, end) => max(-end, min(end, v))
const ramp = (v, a, b) => {
  const t = max(0, min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Blinks and glances come at odd moments, but the same ones for the same friend.
const dice = seed => () => {
  seed = Math.imul(seed ^ seed >>> 15, 1 | seed)
  seed ^= seed + Math.imul(seed ^ seed >>> 7, 61 | seed)
  return ((seed ^ seed >>> 14) >>> 0) / 4294967296
}
// How fast each part of a face gets where it is going, in parts a second.
const quick = { closed: 60, gazeX: 34, gazeY: 34, wide: 16, open: 22, pucker: 14 }
// How far the eyes turn without the head.
export const sideways = .62, upward = .42

// Which way a point is from a head at `from` that looks along `yaw` and `pitch`.
export function toward(from, yaw, pitch, to) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, a = atan2(-dx, -dz) - yaw
  return { x: atan2(sin(a), cos(a)), y: atan2(dy, hypot(dx, dz)) - pitch, d: hypot(dx, dy, dz) }
}

// A face from what somebody is doing. `now` holds:
// eyes: which way somebody is who can look back, watch: what they are dealing with,
// reading: how wide the page is, and shares from 0 to 1 of everything else.
export function feelings(seed = 1, reduced = false) {
  const roll = dice(seed * 7919 + 13), goal = calm()
  let clock = 0, blinkAt = 1 + 3 * roll(), glanceAt = 0, wander = { x: 0, y: 0 }, meets = true, turnAt = 0, shock = Infinity
  return {
    // A bang close by.
    startle() { shock = 0 },
    get startled() { return shock < .9 },
    feel(face, dt, { eyes, watch, reading = 0, joy = 0, glad = 0, chew = 0, bite = 0, sip = 0, blow = 0, strain = 0, peer = 0, thrill = 0, asleep = 0, under = 0, worry = 0 } = {}, still = reduced) {
      clock += dt
      shock += dt
      if (!reduced && clock > glanceAt) {
        glanceAt = clock + .5 + 2.6 * roll()
        wander = { x: (roll() - .5) * .34, y: (roll() - .55) * .16 }
      }
      if (clock > turnAt) {
        // Nobody stares. They look back most of the time and away in between.
        meets = !meets || roll() < .35
        turnAt = clock + (meets ? 1.8 + 3.2 * roll() : .5 + .9 * roll())
      }
      Object.assign(goal, calm())
      let x = reduced ? 0 : wander.x, y = reduced ? 0 : wander.y
      if (watch) {
        x = watch.x + .15 * x
        y = watch.y + .15 * y
        if (reading) {
          // Along a line, then back to the next one.
          const line = clock * .62, along = line % 1
          x = watch.x + reading * ((along < .86 ? along / .86 : (1 - along) / .14) - .5)
          y = watch.y + .035 * (1.5 - Math.floor(line) % 4)
        }
      } else if (eyes && abs(eyes.x) < 1.05 && abs(eyes.y) < .8 && (meets || joy > .3)) ({ x, y } = eyes)
      goal.gazeX = limit(x, sideways)
      goal.gazeY = limit(y, upward)
      const near = eyes && !watch && abs(eyes.x) < 1.05 ? 1 - ramp(eyes.d, 2, 6) : 0
      goal.smile = max(.22 + .2 * near, .3 * glad, joy)
      goal.open = max(.32 * ramp(joy, .75, 1), .55 * thrill)
      goal.brow = max(.14, .25 * joy, .5 * thrill, .3 * near * joy)
      if (reading) {
        // Interested, not cross: seen from the front the brows of a bowed head look lower.
        goal.brow = .3
        goal.squint = .14
        goal.smile *= .4
      }
      if (peer) {
        goal.squint = max(goal.squint, .75 * peer)
        goal.frown = max(goal.frown, .35 * peer)
      }
      if (worry) {
        goal.sad = worry
        goal.brow = max(goal.brow, .35 * worry)
        goal.smile *= 1 - worry
      }
      if (strain) {
        // Brows down and the mouth pulled wide.
        goal.squint = max(goal.squint, .6 * strain)
        goal.frown = max(goal.frown, .8 * strain)
        goal.smile = goal.smile * (1 - strain) - .35 * strain
      }
      if (bite) goal.open = max(goal.open, .85 * bite)
      if (chew) {
        goal.open = .07 + .13 * chew * (.5 + .5 * sin(15 * clock))
        goal.smile = max(goal.smile * .6, .15)
      }
      if (sip) {
        goal.pucker = .8 * sip
        goal.open = .16 * sip
        goal.smile *= 1 - sip
        goal.squint = max(goal.squint, .3 * sip)
      }
      if (blow) {
        goal.pucker = blow
        goal.open = .1 * blow
        goal.smile = 0
      }
      if (shock < .9) {
        const s = 1 - ramp(shock, .35, .9)
        goal.wide = s
        goal.brow = max(goal.brow, s)
        goal.open = max(goal.open, .45 * s)
        goal.smile *= 1 - s
      } else goal.wide = .5 * thrill
      if (under) {
        goal.squint = max(goal.squint, .6 * under)
        goal.open = 0
      }
      if (asleep) {
        for (const key of ['smile', 'brow', 'frown', 'squint', 'wide']) goal[key] *= 1 - asleep
        goal.open = .14 * asleep * (.6 + .4 * sin(1.5 * clock))
        goal.closed = asleep
        goal.gazeX *= 1 - asleep
        goal.gazeY *= 1 - asleep
      } else if (!reduced && shock > .5) {
        const since = clock - blinkAt
        if (since > .17) {
          // Now and then twice in a row.
          blinkAt = clock + (roll() < .16 ? .12 : 1.6 + 4.2 * roll() * (reading ? 1.4 : 1))
        } else if (since > 0) goal.closed = sin(PI * since / .17) ** .6
      }
      for (const key in goal) face[key] += (goal[key] - face[key]) * (still ? 1 : 1 - exp(-(quick[key] ?? 8) * dt))
      return face
    },
  }
}
