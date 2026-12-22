import { aboard } from './stationPlan.js'
import { inStairs } from './stairPlan.js'
import { creak, dice, draw, finish, puff, strike } from './synth.js'

const rate = 32000

// Small things right beside the walker: the flashlight's switch and whatever
// gives a little when they sit or lie down.
export function handWatch() {
  let last
  return s => {
    const now = { light: !!s.flashlight, seat: s.seat ? s.seat.lying ? 'bed' : inStairs(s.x, s.z) ? 'couch' : 'bench' : null }
    const before = last
    last = now
    if (!before) return []
    const events = []
    if (now.light !== before.light) events.push({ kind: 'switch', level: now.light ? 1 : 0.8 })
    if (now.seat !== before.seat) events.push({ kind: now.seat ?? before.seat, level: now.seat ? 1 : 0.6, hollow: !!aboard(s.x, s.z) })
    return events
  }
}

const recipes = {
  switch: { gain: 0.06, seconds: 0.07, paint(w, r) {
    for (const [at, level] of [[0.002, 1], [0.016, 0.45]])
      strike(w, rate, r, { at, level, modes: [[2350, 1, 330], [3900, 0.6, 420], [980, 0.4, 260]] })
  } },
  bench: { gain: 0.07, seconds: 0.5, paint(w, r) {
    strike(w, rate, r, { at: 0.03, level: 0.5, soft: 0.006, modes: [[126, 1, 30], [243, 0.5, 42]] })
    puff(w, rate, r, { at: 0, attack: 0.05, decay: 14, length: 0.3, hertz: 1500, q: 0.5, level: 0.4, rough: 0.5 })
    creak(w, rate, r, { at: 0.1, length: 0.28, from: 66, to: 41, hertz: [520, 1080, 1690], level: 0.1 })
  } },
  couch: { gain: 0.06, seconds: 0.6, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.09, decay: 9, length: 0.5, hertz: 520, q: 0.5, level: 1, rough: 0.4 })
    puff(w, rate, r, { at: 0.08, attack: 0.08, decay: 11, length: 0.4, hertz: 2200, q: 0.5, level: 0.24, rough: 0.7 })
  } },
  bed: { gain: 0.07, seconds: 0.95, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.14, decay: 6, length: 0.8, hertz: 620, q: 0.5, level: 0.9, rough: 0.5 })
    creak(w, rate, r, { at: 0.12, length: 0.32, from: 52, to: 88, hertz: [640, 1230, 2140], level: 0.12 })
    strike(w, rate, r, { at: 0.3, level: 0.1, modes: [[310, 1, 9], [466, 0.7, 11], [702, 0.5, 14]] })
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
