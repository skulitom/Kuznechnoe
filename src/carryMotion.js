import { smooth } from './throwPose.js'
import { food, softPacket } from './foodPlan.js'
import { isGlass } from './glassPlan.js'

// Seconds since a change of grip. A new pack can come out after .4 seconds.
export const pickupTime = .36
// A glance after the grip is complete. It never delays input.
export const paperGlance = .84

export const contactTime = .115

// Relative heft in the hand. An empty carton keeps almost none of the
// weight of its contents. Glass and the steel flask are still substantial.
export function pickupWeight(id, left) {
  if (id === 'lens') return .78
  const item = food(id)
  if (!item) return .5
  const kind = item.of ?? id, { way, portions } = food(kind)
  if (way === 'drink') {
    const shell = kind === 'thermos' ? .52 : isGlass(kind) ? .34 : .08
    const fill = item.of ? 0 : Math.max(0, Math.min(1, (left ?? portions) / portions))
    return shell + (1 - shell) * fill
  }
  if (item.of) return isGlass(id) ? .34 : .1
  if (softPacket(id)) return .12
  if (isGlass(id) || way === 'dial' || way === 'strand') return .74
  return .5
}

// Only the loaded part of a reach changes pace. Both ends and the instant
// of contact stay fixed, even for a tap followed immediately by a throw.
export function liftAge(age, weight) {
  const f = smooth(age, .14, pickupTime)
  return age + (.5 - weight) * .046 * 4 * f * (1 - f)
}

// The hand reaches out for a shelf or a find. Close the fingers before
// pulling back. An occupied palm only makes a short trip for the next bunch.
// x and y are in half screen widths and heights, z is in metres.
export function pickupPose(age, source, level) {
  const pocket = source !== 'reach' && source !== 'more' && source !== 'scoop'
  const more = source === 'more', scoop = source === 'scoop'
  const out = more ? smooth(age, 0, .13) : 1
  const close = smooth(age, .02, .13)
  const reach = out * (1 - smooth(age, more ? .13 : pocket ? 0 : .055, .31))
  const lift = out * (1 - smooth(age, more ? .12 : .01, .26))
  // The wrist turns a little later than the elbow and yields as the
  // weight comes to rest. Keep the top of a plate or a glass level.
  const turn = out * (1 - smooth(age, .09, .32))
  const settle = smooth(age, .13, .245) * (1 - smooth(age, .245, pickupTime))
  const arc = 4 * reach * (1 - reach), tilt = level ? .23 : 1
  return {
    x: (pocket ? .19 : more ? -.23 : -.43) * reach - .085 * arc,
    y: (pocket ? -.96 : scoop ? -.63 : more ? .09 : .31) * lift + .085 * settle + .09 * arc,
    z: (pocket ? .055 : more ? -.13 : -.265) * reach + .014 * settle,
    pitch: tilt * ((scoop ? -.54 : pocket ? -.45 : -.22) * turn + .075 * settle),
    yaw: (pocket ? -.23 : .18) * turn - .09 * arc,
    roll: tilt * ((pocket ? -.26 : .16) * turn + .092 * settle),
    open: more ? 0 : (scoop ? .46 : pocket ? .17 : .38) * (1 - close),
  }
}

// Follow the actual step cycle, so stopping, strafing or running never
// puts the hands on a separate clock from the boots. The wrist trails
// the eyes briefly on a turn. Keep this state local to one camera.
export function carrySway() {
  let last, heading, pitch, phase, pace = 0, horizontal = 0, vertical = 0
  const limit = n => Math.max(-1, Math.min(1, n))
  const move = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 }
  return (s, play, enabled, steady, hanging) => {
    const time = play?.time
    if (!enabled || !Number.isFinite(time)) {
      last = undefined
      return
    }
    const dt = time - last, yaw = s.yaw || 0, look = s.pitch || 0, stride = play.stride || 0
    if (dt > 0 && dt < .25) {
      const turn = yaw - heading, across = Math.atan2(Math.sin(turn), Math.cos(turn))
      const follow = 1 - Math.exp(-dt * 12)
      // A warp or a new view has no follow-through.
      horizontal += ((Math.abs(across) > .7 ? 0 : limit(across / (4 * dt))) - horizontal) * follow
      vertical += ((Math.abs(look - pitch) > .7 ? 0 : limit((look - pitch) / (3 * dt))) - vertical) * follow
      pace += (Math.max(0, limit((stride - phase) / (14 * dt))) - pace) * follow
    } else if (dt !== 0) horizontal = vertical = pace = 0
    last = time
    phase = stride
    heading = yaw
    pitch = look
    const breath = Math.sin(1.76 * time) + .22 * Math.sin(3.52 * time + .7)
    const step = pace * Math.sin(.5 * stride - .48), rise = pace * Math.sin(stride - .72)
    // A case swings low, a bowl or a palmful of fruit is carried level.
    const amount = steady ? .54 : hanging ? 1.32 : 1
    move.x = amount * (.046 * step + .064 * horizontal + .004 * breath)
    move.y = amount * (-.032 * rise + .057 * vertical + .012 * breath)
    move.z = amount * (.017 * step - .003 * breath)
    move.yaw = amount * (.029 * step - .059 * horizontal)
    move.pitch = amount * (.025 * rise + .048 * vertical + .009 * breath)
    move.roll = amount * (.036 * step - .046 * horizontal - .006 * breath)
    return move
  }
}
