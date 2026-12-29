import { aboard } from './stationPlan.js'
import { inStairs } from './stairPlan.js'
import { dice, draw, finish, impact, puff } from './synth.js'

const rate = 32000

// Small things right beside the walker: the flashlight's switch and whatever
// gives a little when they sit or lie down.
export function handWatch() {
  let last
  return s => {
    const now = { light: !!s.flashlight, seat: s.seat && !s.seat.snow && !s.seat.cycle && !s.seat.play ? s.seat.lying ? 'bed' : inStairs(s.x, s.z) ? 'couch' : 'bench' : null,
      hang: !!s.hang, pulling: !!s.hang?.time }
    const before = last
    last = now
    if (!before) return []
    const events = []
    if (now.light !== before.light) events.push({ kind: 'switch', level: now.light ? 1 : 0.8 })
    if (now.seat !== before.seat) events.push({ kind: now.seat ?? before.seat, level: now.seat ? 1 : 0.6, hollow: !!aboard(s.x, s.z) })
    if (now.hang !== before.hang) events.push({ kind: 'bar', level: now.hang ? 1 : 0.5 })
    else if (now.pulling && !before.pulling) events.push({ kind: 'bar', level: 0.3 })
    return events
  }
}

const recipes = {
  switch: { gain: 0.045, seconds: 0.07, paint(w, r) {
    for (const [at, level] of [[0.002, 0.5], [0.009, 1], [0.031, 0.25]])
      impact(w, rate, r, { at, level, balance: [-40, -30, -18, -11, -9, -6, -4, -8], decay: 90 })
  } },
  bench: { gain: 0.055, seconds: 0.45, paint(w, r) {
    impact(w, rate, r, { at: 0.05, level: 0.5, balance: [-12, -6, -4, -7, -13, -19, -26, -36], decay: 34 })
    puff(w, rate, r, { at: 0, attack: 0.07, decay: 12, length: 0.36, hertz: 1100, q: 0.5, level: 0.7, rough: 0.5 })
  } },
  couch: { gain: 0.06, seconds: 0.6, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.09, decay: 9, length: 0.5, hertz: 420, q: 0.5, level: 1, rough: 0.4 })
    puff(w, rate, r, { at: 0.08, attack: 0.08, decay: 11, length: 0.4, hertz: 1700, q: 0.5, level: 0.24, rough: 0.7 })
  } },
  bed: { gain: 0.065, seconds: 0.95, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.14, decay: 6, length: 0.8, hertz: 480, q: 0.5, level: 0.9, rough: 0.5 })
    puff(w, rate, r, { at: 0.2, attack: 0.16, decay: 8, length: 0.6, hertz: 1500, q: 0.5, level: 0.3, rough: 0.7 })
  } },
  // Palms on cold steel, and the timber taking the weight.
  bar: { gain: 0.05, seconds: 0.55, paint(w, r) {
    impact(w, rate, r, { at: 0.03, level: 0.4, balance: [-9, -5, -6, -10, -16, -24, -32, -40], decay: 26 })
    puff(w, rate, r, { at: 0, attack: 0.04, decay: 14, length: 0.3, hertz: 900, q: 0.5, level: 0.6, rough: 0.5 })
  } },
}
export const handKinds = Object.keys(recipes)
export const handGain = kind => recipes[kind].gain
export function handSound(context, kind) {
  const random = dice(15001 + handKinds.indexOf(kind) * 7919)
  for (let i = 0; i < 8; i++) random()
  return draw(context, recipes[kind].seconds, rate, wave => {
    recipes[kind].paint(wave, random)
    finish(wave, rate, 0.8, 0.001, 0.02)
  })
}
