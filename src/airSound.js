import { bandpass, dice, seamless, tau } from './synth.js'

// What an aerial hears, as loops: a call that nobody takes, a stone, and the bins. All of it is dark
// and comes and goes. It is as loud as the tapes, so that the ear can compare.
export const airRate = 24000
const { exp, max, min, round, sin, sqrt } = Math

function* murmur(random, seconds, bands, sway) {
  const length = seconds * airRate, blend = round(0.4 * airRate), air = new Float32Array(length + blend)
  for (const [hertz, q, level] of bands) {
    const filter = bandpass(hertz, q, airRate)
    for (let i = 0; i < air.length; i++) {
      if (i % 8192 === 0) yield
      air[i] += level * filter(random() * 2 - 1)
    }
  }
  const wave = seamless(air, length)
  // Whole swells in one round.
  for (let i = 0; i < length; i++) wave[i] *= 1 - sway * (0.5 + 0.5 * sin(tau * 3 * i / length)) * (0.6 + 0.4 * sin(tau * 5 * i / length + 1))
  return wave
}
const loops = {
  // Somebody rings, and it is a long way off.
  *call(random) {
    const wave = yield* murmur(random, 6, [[260, 0.7, 0.5], [620, 0.8, 0.16]], 0.7)
    for (const at of [0.4, 3.4]) for (let i = 0, n = round(1.05 * airRate); i < n; i++) {
      const t = i / airRate, edge = min(1, t * 14, (1.05 - t) * 14)
      wave[round(at * airRate) + i] += 0.2 * edge * (1 - 0.25 * sin(tau * 6 * t)) * sin(tau * 425 * t)
    }
    return wave
  },
  // Two low notes that lean on each other and let go.
  *stone(random) {
    const wave = yield* murmur(random, 8, [[150, 0.8, 0.22]], 0.8), length = wave.length
    for (const [hertz, level, turns, phase] of [[98, 0.2, 2, 0], [147, 0.13, 3, 1.4], [220.5, 0.05, 5, 2.6]]) for (let i = 0; i < length; i++) {
      if (i % 8192 === 0) yield
      wave[i] += level * (0.5 - 0.5 * sin(tau * turns * i / length + phase)) ** 2 * sin(tau * hertz * i / airRate)
    }
    return wave
  },
  // Dry ticks that never fall into a beat, now and then a run of them.
  *bin(random) {
    const wave = new Float32Array(7 * airRate), length = wave.length
    for (const at of [0.3, 1.18, 1.31, 2.4, 3.05, 3.17, 3.26, 3.33, 4.6, 5.52, 5.7, 6.35]) {
      yield
      const first = round((at + 0.02 * random()) * airRate), level = 0.6 + 0.4 * random(), filter = bandpass(760 + 420 * random(), 2.2, airRate)
      for (let i = 0; i < 1400; i++) wave[(first + i) % length] += 2.4 * level * exp(-i / 190) * filter(i < 60 ? random() * 2 - 1 : 0)
    }
    return wave
  },
}
const loud = { call: 0.1, stone: 0.1, bin: 0.05 }
export function* airWave(kind) {
  const random = dice(9103 + 811 * kind.length)
  for (let i = 0; i < 8; i++) random()
  const wave = yield* loops[kind](random)
  let sum = 0, most = 0
  for (const v of wave) { sum += v * v; most = max(most, v < 0 ? -v : v) }
  const gain = min(loud[kind] / sqrt(sum / wave.length), 0.8 / most)
  for (let i = 0; i < wave.length; i++) wave[i] *= gain
  return wave
}
