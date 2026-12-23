import { dice, grains, puff, seamless, strike } from './synth.js'

// A wood fire close by: a low breath of flames, a steady dry crackle, and now
// and then a knot that pops. It repeats without a seam.
export const hearthRate = 32000, hearthTime = 9
export function hearthWave(rate = hearthRate, seconds = hearthTime) {
  const random = dice(80231), whole = new Float32Array(Math.round((seconds + .5) * rate)), length = seconds + .5
  // The flames flutter unevenly.
  let low = 0, deep = 0, gust = .6, aim = .6
  for (let i = 0; i < whole.length; i++) {
    if (i % 2600 === 0) aim = .35 + .65 * random()
    gust += .00022 * (aim - gust)
    low += .021 * (random() * 2 - 1 - low)
    deep += .008 * (low - deep)
    whole[i] = (low - deep) * 1.15 * gust
  }
  grains(whole, rate, random, { at: 0, length: length - .1, count: Math.round(17 * length), low: 1100, high: 5200, level: .16, decay: 760 })
  // Crackles come in little runs.
  for (let i = 0; i < 2.4 * length; i++) grains(whole, rate, random, { at: (length - .4) * random(), length: .05 + .22 * random(), count: 3 + Math.floor(7 * random()), low: 1300, high: 4600, level: .3, decay: 620 })
  for (let i = 0; i < .55 * length; i++) {
    const at = (length - .4) * random(), hard = .25 + .4 * random() ** 2
    strike(whole, rate, random, { at, level: hard * .5, soft: .0009, modes: [[430 + 260 * random(), 1, 120], [1350 + 500 * random(), .6, 210]] })
    puff(whole, rate, random, { at, attack: .0015, decay: 85, length: .06, hertz: 2100, q: .5, level: hard, rough: .4 })
  }
  const wave = seamless(whole, Math.round(seconds * rate))
  let most = 0
  for (const v of wave) most = Math.max(most, Math.abs(v))
  for (let i = 0; i < wave.length; i++) wave[i] *= .8 / most
  return wave
}
// How loud it is some way off, by how high the flames are.
export const hearthReach = 26
export function hearthLevel({ heat, coal, distance }) {
  const f = Math.max(0, 1 - distance / hearthReach)
  return .3 * (.92 * heat + .16 * coal) * f * f / (1 + .12 * distance)
}
