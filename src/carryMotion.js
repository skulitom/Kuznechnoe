import { smooth } from './throwPose.js'

// Seconds since a change of grip. A new pack can come out after .4 seconds.
export const pickupTime = .36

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
