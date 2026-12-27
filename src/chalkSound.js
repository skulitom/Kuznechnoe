import { story } from './gameMode.js'
import { dice, draw, finish, grains, puff, strike } from './synth.js'

const cues = {
  // The edge catches first. A short trail of grit follows the stroke.
  chalk: { level: .065, reach: 6, seconds: .25, paint(w, rate, r) {
    strike(w, rate, r, { at: .003, level: .23, modes: [[890, 1, 145], [2280, .5, 210]] })
    puff(w, rate, r, { at: .012, attack: .045, decay: 7, length: .2, hertz: 2650, rough: .65, level: .65 })
    grains(w, rate, r, { at: .018, length: .18, count: 58, low: 1700, high: 5100, decay: 840, level: .37 })
  } },
  // The palm brushes back once, more lightly.
  wipeChalk: { level: .055, reach: 5, seconds: .42, paint(w, rate, r) {
    for (const [at, level] of [[.004, 1], [.205, .63]]) {
      puff(w, rate, r, { at, attack: .07, decay: 17, length: .19, hertz: 680, q: .52, rough: .35, level })
      puff(w, rate, r, { at, attack: .046, decay: 14, length: .16, hertz: 1770, rough: .62, level: .32 * level })
    }
  } },
  // The slab carries the low thump, barely any of the knuckle itself.
  // Both taps share a buffer to keep the kitchen interval through a slow frame.
  chalkKnock: { level: .083, reach: 9, seconds: .56, paint(w, rate, r) {
    for (const [at, level, tone] of [[.003, 1, 330], [.333, .74, 311]]) {
      strike(w, rate, r, { at, level: .45 * level, soft: .003, modes: [[158, .55, 29], [tone, 1, 43], [676, .23, 67]] })
      puff(w, rate, r, { at, attack: .003, decay: 61, length: .1, hertz: 550, rough: .25, level })
    }
  } },
}

export function chalkLevel(kind, distance) {
  if (!Object.hasOwn(cues, kind)) return
  const { level, reach } = cues[kind]
  return story() ? level * Math.max(0, 1 - distance / reach) ** 2 : 0
}

export function chalkSound(context, kind) {
  const { seconds, paint } = cues[kind]
  return draw(context, seconds, 16000, (wave, rate) => {
    paint(wave, rate, dice(614))
    finish(wave, rate, .8)
  })
}
