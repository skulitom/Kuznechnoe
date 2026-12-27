import { clamp } from './scenery.js'

// How the legs take a landing, by its speed in metres a second. A jump on the spot is nothing. Up to
// four metres the knees do it. From there on they give way, and after more than seven metres the
// walker lies on the back for a moment and looks at the sky. These are the visible reactions to a landing.
export const bends = 7.6, buckles = 12.2, sprawls = 16.6
// Snow, moss and sand take a part of it. `sink` is how deep the boots go in.
export const felt = (speed, sink = 0) => speed / (1 + 4 * sink)

export function landing(speed, sink, padGrade = 0) {
  const hit = felt(speed, sink)
  // Pads take time off the new limp only. The impact, loss of footing
  // and injury are still determined by the surface and the fall.
  const limp = hit > buckles ? Math.min(16, 3 + 1.6 * (hit - buckles)) : 0
  const relief = padGrade === 2 ? 6 : padGrade === 1 ? 3 : 0
  return {
    hit,
    // How far the view dips, in metres.
    dip: clamp((hit - bends) * .032, 0, .2),
    // How long the knees stay bent, and for how long the walker limps, in seconds.
    bent: hit > buckles ? .25 + .03 * (hit - buckles) : 0,
    limp: Math.max(0, limp - relief),
    flat: hit > sprawls,
  }
}
// The dip of the view some seconds after the landing: down at once and slowly back.
export const dipAt = age => age > .7 ? 0 : age / .07 * Math.exp(1 - age / .07)
// A limping walker, from 0 to 1. The pain goes away bit by bit.
export const sore = limp => Math.min(1, (limp ?? 0) / 4)
