import { bandpass, dice, grains, puff, seamless, strike } from './synth.js'

// What a sled sounds like while it moves: steel on snow, on ice and on bare
// ground, and the air past your ears. Each one repeats without a seam, and
// the speed sets how loud and how bright it is.
export const sledRate = 32000, sledTime = 5
const seeds = { snow: 51407, ice: 51419, hard: 51421, rush: 51431 }
export const sledSounds = Object.keys(seeds)

export function sledWave(kind, rate = sledRate, seconds = sledTime) {
  const random = dice(seeds[kind]), length = seconds + .4, whole = new Float32Array(Math.round(length * rate))
  // Bands of noise, each swelling at its own slow, uneven pace.
  const bands = {
    snow: [[420, .7, .5, .3], [1150, .6, .75, .35], [2900, .6, .34, .5]],
    ice: [[900, .7, .3, .3], [2600, .8, .5, .4], [5200, 1.1, .3, .5]],
    hard: [[310, .8, .8, .5], [980, .8, .8, .6], [2300, .9, .4, .7]],
    rush: [[150, .6, 1, .5], [430, .6, .5, .6]],
  }[kind].map(([hertz, q, level, sway]) => ({ once: bandpass(hertz, q, rate), again: bandpass(hertz, q, rate), level, sway, now: .5, aim: .5 }))
  const pace = kind === 'hard' ? 420 : kind === 'rush' ? 9000 : 1500, ease = kind === 'hard' ? .006 : kind === 'rush' ? .00012 : .0012
  for (let i = 0; i < whole.length; i++) for (const b of bands) {
    if (i % pace === 0) b.aim = random()
    b.now += ease * (b.aim - b.now)
    whole[i] += b.level * (1 - b.sway + b.sway * 2 * b.now) * b.again(b.once(random() * 2 - 1))
  }
  if (kind === 'snow') {
    // Dry crystals give way under the runners.
    grains(whole, rate, random, { at: 0, length: length - .1, count: Math.round(95 * length), low: 1500, high: 5200, level: .16, decay: 620 })
    for (let i = 0; i < 1.2 * length; i++) puff(whole, rate, random, { at: (length - .3) * random(), attack: .02, decay: 22, length: .2, hertz: 900 + 500 * random(), q: 1.1, level: .28, rough: .5 })
  }
  if (kind === 'ice') for (let i = 0; i < 5 * length; i++) strike(whole, rate, random, { at: (length - .2) * random(), level: .02 + .03 * random(), soft: .002, modes: [[1500 + 900 * random(), 1, 60], [3100 + 900 * random(), .4, 90]] })
  if (kind === 'hard') {
    grains(whole, rate, random, { at: 0, length: length - .1, count: Math.round(60 * length), low: 700, high: 3600, level: .34, decay: 420 })
    for (let i = 0; i < 6 * length; i++) strike(whole, rate, random, { at: (length - .2) * random(), level: .05 + .08 * random(), soft: .0015, modes: [[620 + 120 * random(), 1, 70], [1480 + 260 * random(), .5, 100]] })
  }
  const wave = seamless(whole, Math.round(seconds * rate))
  let most = 0
  for (const v of wave) most = Math.max(most, Math.abs(v))
  for (let i = 0; i < wave.length; i++) wave[i] *= .8 / most
  return wave
}

// Which of them belongs to some ground, how loud it is there and how bright.
const surfaces = { snow: ['snow', 1, 1], road: ['snow', 1.15, 1.25], ice: ['ice', .8, 1], grass: ['snow', .7, .45], hard: ['hard', 1, 1] }
export const sledReach = 42
export function sledTone({ on, speed, heels, ridden, air, distance = 0, make }) {
  // Plastic hisses lower and softer than steel, all over its width.
  const disc = make === 'ledyanka', surface = surfaces[on] ?? surfaces.snow, kind = surface[0], loud = surface[1] * (disc ? .85 : 1), bright = surface[2] * (disc ? .62 : 1)
  const f = Math.max(0, 1 - distance / sledReach), go = Math.min(1, speed / 11)
  // An empty sled on its rope is light and barely whispers.
  let level = air > .06 || speed < .12 ? 0 : (ridden ? .02 + .11 * go ** .8 : .013 * Math.min(1, speed / 1.6)) * loud
  if (heels && speed > .4 && level) level *= 1.55
  return { kind, level: level * f * f / (1 + .05 * distance), tone: (900 + 5200 * go ** .7 + (heels ? 900 : 0)) * bright / (1 + .05 * distance), rate: (disc ? .74 : .86) + .26 * go }
}
export const rushLevel = speed => .085 * Math.max(0, Math.min(1, (speed - 2.5) / 9)) ** 1.5
