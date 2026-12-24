import { dice, draw, finish, grains, impact, puff } from './synth.js'

// Skin, rubber and grit on rock and bark, and the breath of whoever hangs there. Every sound has
// a few takes, because hands and boots find a new hold several times a second.
const rate = 32000

const recipes = {
  // A palm, or fingers over an edge.
  hold: { gain: .03, seconds: .22, takes: 4, paint(w, r) {
    impact(w, rate, r, { at: .012, level: .34 + .2 * r(), balance: [-20, -10, -5, -5, -9, -15, -23, -34], decay: 46 })
    puff(w, rate, r, { at: .008, attack: .014, decay: 26, length: .15, hertz: 2300 + 900 * r(), q: .5, level: .5, rough: .85 })
  } },
  // The edge of a sole, and what crumbles under it.
  toe: { gain: .034, seconds: .3, takes: 4, paint(w, r) {
    impact(w, rate, r, { at: .01, level: .45, balance: [-15, -6, -4, -7, -12, -18, -26, -38], decay: 38 })
    puff(w, rate, r, { at: .015, attack: .03, decay: 18, length: .19, hertz: 1500 + 700 * r(), q: .5, level: .6, rough: .9 })
    if (r() < .6) grains(w, rate, r, { at: .06, length: .2, count: 5, low: 1800, high: 5200, level: .16, decay: 260, bias: .8 })
  } },
  // Bark is softer and flakes off.
  bark: { gain: .032, seconds: .28, takes: 4, paint(w, r) {
    impact(w, rate, r, { at: .01, level: .4, balance: [-14, -5, -5, -10, -15, -21, -29, -40], decay: 44 })
    grains(w, rate, r, { at: .01, length: .2, count: 16, low: 1300, high: 4600, level: .22, decay: 420, bias: 1.4 })
  } },
  // A hand closes on a steel rung.
  rung: { gain: .03, seconds: .4, takes: 3, paint(w, r) {
    impact(w, rate, r, { at: .008, level: .4, balance: [-22, -14, -8, -5, -7, -10, -17, -28], decay: 24, tilt: .3 })
    puff(w, rate, r, { at: 0, attack: .02, decay: 24, length: .14, hertz: 1100, q: .5, level: .35, rough: .5 })
  } },
  // A sole shoots off, and grit runs down the face.
  slip: { gain: .06, seconds: .95, takes: 2, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: .025, decay: 8, length: .34, hertz: 1500, q: .5, level: 1, rough: .9 })
    puff(w, rate, r, { at: .02, attack: .03, decay: 10, length: .28, hertz: 3300, q: .5, level: .4, rough: .9 })
    grains(w, rate, r, { at: .12, length: .75, count: 34, low: 1300, high: 5600, level: .5, decay: 210, bias: 1.3 })
  } },
  // Clothes over the edge, with a short breath.
  heave: { gain: .05, seconds: .62, takes: 2, paint(w, r) {
    puff(w, rate, r, { at: .02, attack: .12, decay: 9, length: .5, hertz: 640, q: .5, level: .8, rough: .45 })
    puff(w, rate, r, { at: .14, attack: .1, decay: 12, length: .36, hertz: 1900, q: .5, level: .34, rough: .7 })
  } },
  // Breathing out through the mouth.
  pant: { gain: .026, seconds: .62, takes: 3, paint(w, r) {
    puff(w, rate, r, { at: .01, attack: .1, decay: 8, length: .52, hertz: 760 + 160 * r(), q: 1.1, level: 1, rough: .12 })
    puff(w, rate, r, { at: .03, attack: .12, decay: 10, length: .44, hertz: 2500, q: .8, level: .3, rough: .12 })
  } },
  // Air past the ears in a long fall.
  rush: { gain: .09, seconds: 1.5, takes: 1, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 1.15, decay: 14, length: 1.45, hertz: 460, q: .4, level: 1, rough: .25 })
  } },
  // Flat on the back, or down on the hands.
  thud: { gain: .13, seconds: .6, takes: 2, paint(w, r) {
    impact(w, rate, r, { at: .006, level: 1, balance: [-3, -2, -7, -13, -20, -27, -35, -44], decay: 20 })
    puff(w, rate, r, { at: .01, attack: .02, decay: 12, length: .36, hertz: 520, q: .5, level: .4, rough: .6 })
    grains(w, rate, r, { at: .05, length: .4, count: 14, low: 900, high: 3600, level: .14, decay: 240, bias: 1.2 })
  } },
  // A hold breaks off, and grit runs after it.
  crumble: { gain: .07, seconds: .85, takes: 2, paint(w, r) {
    impact(w, rate, r, { at: .008, level: 1, balance: [-11, -4, -2, -4, -8, -14, -22, -32], decay: 34 })
    impact(w, rate, r, { at: .045 + .03 * r(), level: .55, balance: [-18, -9, -3, -3, -6, -11, -19, -29], decay: 46 })
    grains(w, rate, r, { at: .05, length: .72, count: 32, low: 1100, high: 5200, level: .45, decay: 220, bias: 1.4 })
  } },
  // A stone strikes the rock or the ground on its way down.
  stone: { gain: .1, seconds: .34, takes: 4, paint(w, r) {
    impact(w, rate, r, { at: .006, level: 1, balance: [-15, -8, -2, -2, -6, -12, -20, -30], decay: 42 })
    grains(w, rate, r, { at: .02, length: .24, count: 7, low: 1500, high: 4800, level: .14, decay: 260, bias: 1.2 })
  } },
  // A stone on a plastic helmet.
  helm: { gain: .13, seconds: .3, takes: 2, paint(w, r) {
    impact(w, rate, r, { at: .004, level: 1, balance: [-9, -3, -1, -5, -11, -19, -29, -40], decay: 27, tilt: .25 })
  } },
  // A fist closes on a knot, and the braid creaks under the weight.
  cord: { gain: .032, seconds: .42, takes: 4, paint(w, r) {
    puff(w, rate, r, { at: .004, attack: .018, decay: 24, length: .16, hertz: 1500 + 500 * r(), q: .6, level: .7, rough: .8 })
    impact(w, rate, r, { at: .012, level: .3, balance: [-12, -5, -6, -12, -19, -27, -36, -46], decay: 40 })
    grains(w, rate, r, { at: .06, length: .26, count: 11, low: 420, high: 1300, level: .2, decay: 300, bias: 1.1 })
  } },
  // Boots push off the wall while the rope runs through both hands.
  kick: { gain: .05, seconds: .7, takes: 3, paint(w, r) {
    impact(w, rate, r, { at: .008, level: .8, balance: [-7, -3, -5, -10, -17, -25, -33, -42], decay: 28 })
    puff(w, rate, r, { at: .05, attack: .12, decay: 7, length: .6, hertz: 2100, q: .5, level: .6, rough: .7 })
    grains(w, rate, r, { at: .02, length: .3, count: 9, low: 1500, high: 5000, level: .16, decay: 260, bias: 1.2 })
  } },
}

export const climbKinds = Object.keys(recipes)
export const climbTakes = kind => recipes[kind].takes
export const climbGain = kind => recipes[kind].gain
// A friend on the wall is heard from as far as a quiet wood allows.
export const climbLevel = (kind, distance) => climbGain(kind) * Math.exp(-distance / 9) * (distance > 45 ? 0 : 1)

export function climbSound(context, kind, take = 0) {
  const random = dice(41017 + climbKinds.indexOf(kind) * 7919 + take * 611)
  for (let i = 0; i < 8; i++) random()
  return draw(context, recipes[kind].seconds, rate, wave => {
    recipes[kind].paint(wave, random)
    finish(wave, rate, .8, .001, .02)
  })
}
