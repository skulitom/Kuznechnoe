// How your own arm moves in a throw. Holding the button draws it back, and
// letting go whips it through: the thing leaves the hand on the way, the fingers
// open, and the arm swings on past that and down. A gentle toss comes from
// below, a hard one goes over the shoulder, a handful of berries is always
// scooped, a paper plane is pushed straight ahead, a disc sweeps across, and a
// burr is flicked off the end of the thumb.
import { mouthful } from './foragePlan.js'

const { max, min } = Math
export const smooth = (t, a, b) => {
  const f = min(1, max(0, (t - a) / (b - a)))
  return f * f * (3 - 2 * f)
}
const ways = { burs: 'flick', samolyotik: 'dart', tarelka: 'disc', ...Object.fromEntries(Object.keys(mouthful).map(id => [id, 'scoop'])) }
export const throwWay = id => ways[id] ?? 'arm'
// From here on a throw is one over the shoulder, more and more.
const hard = force => smooth(force, .08, .5)
// How long after letting go of the button the thing leaves the hand, and when
// the arm is out of sight.
export const leavesAt = (way, force = 0) => way === 'flick' ? 0 : way === 'scoop' ? .09 : way === 'arm' ? .09 - .03 * hard(force) : .07
export const swingTime = .36

// To the right, up and towards the eye, then the turns about those three. The
// first two are in halves of the view from top to bottom, the third in metres.
const drawn = {
  arm(p) {
    const low = min(1, p / .35), high = smooth(p, .4, 1)
    return [.03 * low, .4 * high - .13 * low * (1 - high), .05 * low + .03 * high, .75 * high - .24 * low * (1 - high), 0, -.24 * high]
  },
  scoop: p => [.05 * p, -.13 * p, .06 * p, -.32 * p, 0, 0],
  dart: p => [-.05 * p, .2 * p, .1 * p, .1 * p, 0, 0],
  disc: p => [-.72 * p, .04 * p, .05 * p, 0, .85 * p, .12 * p],
  // Up towards the line of sight, and the thumb presses harder.
  flick: p => [-.14 * p, .13 * p, -.02 * p, .04 * p, 0, 0],
}
const swung = {
  under: [[0, 0, 0, 0, 0, 0, 0], [.09, -.1, .24, -.17, .2, 0, 0], [.17, -.16, .4, -.2, .5, 0, .04], [.25, -.12, .1, -.15, .3, 0, .06], [swingTime, .05, -1, -.03, -.1, 0, .06]],
  over: [[0, 0, 0, 0, 0, 0, 0], [.06, -.24, .3, -.22, -.3, .08, .04], [.13, -.56, 0, -.27, -.85, .2, .2], [.22, -.78, -.55, -.16, -1.15, .3, .36], [swingTime, -.8, -1.25, -.04, -1.1, .3, .4]],
  dart: [[0, 0, 0, 0, 0, 0, 0], [.07, -.13, .2, -.3, 0, 0, 0], [.17, -.17, .1, -.36, -.35, 0, 0], [swingTime, -.05, -1.1, -.08, -.6, 0, 0]],
  disc: [[0, 0, 0, 0, 0, 0, 0], [.07, .12, .1, -.2, 0, -.55, 0], [.16, .62, .06, -.16, 0, -1.15, -.1], [swingTime, .85, -1, -.02, 0, -1.1, -.1]],
}
// Smoothly through all of its points.
function along(keys, t) {
  let i = 1
  while (i < keys.length - 1 && t > keys[i][0]) i++
  const a = keys[i - 1], b = keys[i], long = b[0] - a[0], f = min(1, max(0, (t - a[0]) / long)), before = keys[i - 2], after = keys[i + 1]
  const g = f * f, c = g * f
  return a.slice(1).map((v, k) => {
    const w = b[k + 1], m = before ? (w - before[k + 1]) / (b[0] - before[0]) : 0, n = after ? (after[k + 1] - v) / (after[0] - a[0]) : (w - v) / long
    return (2 * c - 3 * g + 1) * v + (c - 2 * g + f) * long * m + (3 * g - 2 * c) * w + (c - g) * long * n
  })
}
const none = [0, 0, 0, 0, 0, 0]
// `pull` is how far the arm was drawn back, and `age` the time since it was let
// go, or less than nothing before that.
export function throwPose(way, pull, age, force = 0) {
  const back = drawn[way](pull), left = age < 0 ? 1 : 1 - smooth(age, 0, way === 'flick' ? .2 : .075)
  let swing = none
  if (age >= 0) {
    if (way === 'flick') {
      // The hand gives a little as the thumb springs out.
      const kick = smooth(age, 0, .035) * (1 - smooth(age, .06, .26))
      swing = [-.02 * kick, .05 * kick, -.035 * kick, .1 * kick, 0, 0]
    } else if (way === 'arm') {
      const a = along(swung.under, age), b = along(swung.over, age), f = hard(force)
      swing = a.map((v, k) => v + (b[k] - v) * f)
    } else swing = along(swung[way] ?? swung.under, age)
  }
  const [x, y, z, pitch, yaw, roll] = back.map((v, k) => v * left + swing[k]), at = leavesAt(way, force)
  // A palm that was under a ball turns to face ahead as the arm goes up.
  const over = way === 'arm' ? smooth(pull, .4, 1) : 0
  return { x, y, z, pitch, yaw, roll, over, holds: age < at, open: way === 'flick' ? 0 : smooth(age, at - .02, at + .05) }
}

// The thumb takes a twenty-fifth of a second to spring out, 1 being straight. It
// stays a moment, and tucks itself in again under the next burr, which comes up
// out of the fist.
export const flickTime = .27
export const thumbOut = age => age < .035 ? max(0, age) / .035 : 1 - smooth(age, .16, flickTime)
export const burrUp = age => smooth(age, .12, .22)
