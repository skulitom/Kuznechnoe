import { creak, dice, draw, even, grains, puff, strike } from './synth.js'

const rate = 32000
export const takes = 6

// Every step is a heel, a roll of the foot and a push from the toes. The
// ground decides what each of them stirs up. Levels are relative to walking
// on snow, which is a recording. Every take has the same loudness before `gain`.
const thud = (w, r, at, level, hertz = 92) => strike(w, rate, r, {
  at, level, soft: 0.004, modes: [[hertz, 1, 42], [hertz * 1.9, 0.36, 66]],
})
const grounds = {
  asphalt: { gain: 0.18, seconds: 0.3, paint(w, r, toe) {
    thud(w, r, 0.004, 0.5, 108)
    puff(w, rate, r, { at: 0.004, attack: 0.002, decay: 120, length: 0.06, hertz: 1900, level: 1.5 })
    puff(w, rate, r, { at: 0.03, attack: 0.03, decay: 30, length: 0.2, hertz: 3300, level: 0.42, rough: 0.8 })
    puff(w, rate, r, { at: toe, attack: 0.012, decay: 55, length: 0.1, hertz: 2700, level: 0.72, rough: 0.7 })
    grains(w, rate, r, { at: 0.01, length: toe, count: 5, low: 2300, high: 5600, level: 0.13, decay: 600 })
  } },
  concrete: { gain: 0.2, seconds: 0.3, paint(w, r, toe) {
    thud(w, r, 0.004, 0.6, 121)
    strike(w, rate, r, { at: 0.004, level: 0.3, modes: [[690, 1, 150], [1430, 0.7, 210], [2350, 0.4, 290]] })
    puff(w, rate, r, { at: 0.004, attack: 0.002, decay: 140, length: 0.05, hertz: 2300, level: 1.2 })
    puff(w, rate, r, { at: toe, attack: 0.01, decay: 60, length: 0.1, hertz: 2900, level: 0.64, rough: 0.6 })
  } },
  tile: { gain: 0.142, seconds: 0.26, paint(w, r, toe) {
    thud(w, r, 0.004, 0.4, 134)
    strike(w, rate, r, { at: 0.004, level: 0.42, modes: [[1180, 1, 170], [2260, 0.6, 240], [3480, 0.24, 330]] })
    puff(w, rate, r, { at: 0.004, attack: 0.0015, decay: 170, length: 0.04, hertz: 2800, level: 1 })
    strike(w, rate, r, { at: toe, level: 0.13, modes: [[1390, 1, 210], [2620, 0.5, 300]] })
    puff(w, rate, r, { at: toe, attack: 0.008, decay: 80, length: 0.08, hertz: 3100, level: 0.34 })
  } },
  // Slippers on parquet at home, soft soles on the shop floor.
  boards: { gain: 0.142, seconds: 0.36, paint(w, r, toe, take) {
    strike(w, rate, r, { at: 0.004, level: 0.7, soft: 0.005, modes: [[88, 1, 36], [171, 0.7, 48], [302, 0.3, 70]] })
    puff(w, rate, r, { at: 0.006, attack: 0.012, decay: 46, length: 0.13, hertz: 640, level: 0.7 })
    puff(w, rate, r, { at: toe, attack: 0.02, decay: 48, length: 0.12, hertz: 980, level: 0.4 })
    if (take === 2 || take === 5)
      creak(w, rate, r, { at: 0.07, length: 0.2, from: 74, to: 46, hertz: [430, 890, 1390], level: 0.11 })
  } },
  carriage: { gain: 0.18, seconds: 0.36, paint(w, r, toe) {
    strike(w, rate, r, { at: 0.004, level: 0.7, soft: 0.003, modes: [[71, 1, 21], [143, 0.8, 28], [262, 0.5, 38], [517, 0.2, 60]] })
    puff(w, rate, r, { at: 0.004, attack: 0.004, decay: 80, length: 0.08, hertz: 1100, level: 0.7 })
    strike(w, rate, r, { at: toe, level: 0.2, soft: 0.004, modes: [[137, 1, 34], [281, 0.6, 46]] })
  } },
  wood: { gain: 0.24, seconds: 0.42, paint(w, r, toe, take) {
    const board = 0.9 + 0.045 * take
    strike(w, rate, r, { at: 0.004, level: 0.8, soft: 0.002, modes: [
      [112 * board, 1, 24], [203 * board, 0.85, 33], [356 * board, 0.55, 46], [612 * board, 0.3, 72], [1080 * board, 0.12, 120],
    ] })
    puff(w, rate, r, { at: 0.004, attack: 0.002, decay: 110, length: 0.06, hertz: 1500, level: 0.7 })
    strike(w, rate, r, { at: toe, level: 0.26, soft: 0.003, modes: [[197 * board, 1, 38], [340 * board, 0.6, 52]] })
    puff(w, rate, r, { at: toe, attack: 0.012, decay: 60, length: 0.1, hertz: 1900, level: 0.24, rough: 0.6 })
    if (take % 3 === 1)
      creak(w, rate, r, { at: 0.09, length: 0.25, from: 58, to: 92, hertz: [510, 1040, 1720], level: 0.13 })
  } },
  metal: { gain: 0.215, seconds: 0.5, paint(w, r, toe, take) {
    const sheet = 0.88 + 0.05 * take
    strike(w, rate, r, { at: 0.004, level: 0.6, soft: 0.002, modes: [
      [93 * sheet, 1, 16], [217 * sheet, 0.8, 19], [389 * sheet, 0.5, 24], [743 * sheet, 0.3, 34], [1310 * sheet, 0.15, 52],
    ] })
    puff(w, rate, r, { at: 0.004, attack: 0.002, decay: 100, length: 0.07, hertz: 2100, level: 0.6 })
    strike(w, rate, r, { at: toe, level: 0.22, soft: 0.004, modes: [[241 * sheet, 1, 23], [431 * sheet, 0.5, 31]] })
  } },
  gravel: { gain: 0.25, seconds: 0.36, paint(w, r, toe) {
    thud(w, r, 0.006, 0.4, 88)
    puff(w, rate, r, { at: 0.004, attack: 0.012, decay: 26, length: 0.28, hertz: 1450, level: 0.8, rough: 1 })
    grains(w, rate, r, { at: 0.004, length: 0.1, count: 26, low: 1300, high: 5200, level: 0.36, decay: 520, bias: 1.4 })
    grains(w, rate, r, { at: toe, length: 0.13, count: 20, low: 1700, high: 6400, level: 0.27, decay: 620, bias: 1.2 })
  } },
  // Loose granite between the sleepers shifts and clacks.
  ballast: { gain: 0.215, seconds: 0.44, paint(w, r, toe) {
    thud(w, r, 0.006, 0.36, 98)
    grains(w, rate, r, { at: 0.004, length: 0.12, count: 13, low: 780, high: 2900, level: 0.62, decay: 260, bias: 1.3 })
    grains(w, rate, r, { at: toe, length: 0.2, count: 12, low: 950, high: 3600, level: 0.45, decay: 310 })
    puff(w, rate, r, { at: 0.01, attack: 0.02, decay: 21, length: 0.32, hertz: 1100, level: 0.42, rough: 1 })
  } },
  earth: { gain: 0.18, seconds: 0.32, paint(w, r, toe) {
    thud(w, r, 0.005, 0.8, 81)
    puff(w, rate, r, { at: 0.004, attack: 0.01, decay: 48, length: 0.12, hertz: 720, level: 0.7 })
    puff(w, rate, r, { at: toe, attack: 0.02, decay: 42, length: 0.14, hertz: 1700, level: 0.46, rough: 0.9 })
    grains(w, rate, r, { at: 0.012, length: 0.18, count: 8, low: 1500, high: 4300, level: 0.13, decay: 640 })
  } },
  sand: { gain: 0.17, seconds: 0.4, paint(w, r, toe) {
    thud(w, r, 0.008, 0.3, 74)
    puff(w, rate, r, { at: 0.004, attack: 0.045, decay: 22, length: 0.3, hertz: 1050, q: 0.5, level: 0.8, rough: 0.3 })
    puff(w, rate, r, { at: toe, attack: 0.05, decay: 24, length: 0.26, hertz: 2100, q: 0.5, level: 0.5, rough: 0.35 })
  } },
  stone: { gain: 0.17, seconds: 0.26, paint(w, r, toe) {
    thud(w, r, 0.004, 0.36, 128)
    strike(w, rate, r, { at: 0.004, level: 0.22, modes: [[930, 1, 230], [1870, 0.8, 300], [3120, 0.5, 380]] })
    puff(w, rate, r, { at: 0.004, attack: 0.0015, decay: 150, length: 0.05, hertz: 2500, level: 1.1 })
    puff(w, rate, r, { at: toe, attack: 0.018, decay: 44, length: 0.12, hertz: 4100, level: 0.6, rough: 1 })
  } },
  grass: { gain: 0.15, seconds: 0.4, paint(w, r, toe) {
    thud(w, r, 0.008, 0.36, 76)
    puff(w, rate, r, { at: 0, attack: 0.055, decay: 19, length: 0.3, hertz: 2500, q: 0.5, level: 0.7, rough: 0.55 })
    puff(w, rate, r, { at: toe, attack: 0.04, decay: 25, length: 0.24, hertz: 4000, q: 0.6, level: 0.54, rough: 0.7 })
    grains(w, rate, r, { at: 0.03, length: 0.24, count: 12, low: 2600, high: 7000, level: 0.07, decay: 800 })
  } },
  // Needles and moss give way softly, and now and then a twig snaps.
  litter: { gain: 0.175, seconds: 0.42, paint(w, r, toe, take) {
    thud(w, r, 0.008, 0.66, 72)
    puff(w, rate, r, { at: 0, attack: 0.04, decay: 22, length: 0.28, hertz: 1500, q: 0.5, level: 0.6, rough: 0.7 })
    puff(w, rate, r, { at: toe, attack: 0.03, decay: 27, length: 0.22, hertz: 2700, q: 0.6, level: 0.42, rough: 0.9 })
    grains(w, rate, r, { at: 0.02, length: 0.27, count: 15, low: 1700, high: 5200, level: 0.14, decay: 560 })
    if (take === 3) strike(w, rate, r, { at: 0.07, level: 0.5, modes: [[1270, 1, 170], [2480, 0.8, 230], [4100, 0.4, 320]] })
  } },
  leaves: { gain: 0.21, seconds: 0.5, paint(w, r, toe) {
    thud(w, r, 0.008, 0.36, 74)
    puff(w, rate, r, { at: 0, attack: 0.05, decay: 13, length: 0.4, hertz: 3700, q: 0.45, level: 0.7, rough: 1 })
    grains(w, rate, r, { at: 0.004, length: 0.2, count: 46, low: 2100, high: 8200, level: 0.29, decay: 680, bias: 1.2 })
    grains(w, rate, r, { at: toe, length: 0.26, count: 40, low: 2500, high: 9000, level: 0.24, decay: 740 })
  } },
  bog: { gain: 0.2, seconds: 0.48, paint(w, r, toe) {
    thud(w, r, 0.01, 0.56, 69)
    puff(w, rate, r, { at: 0, attack: 0.04, decay: 21, length: 0.3, hertz: 820, q: 0.8, level: 0.7, rough: 0.6 })
    bubbles(w, rate, r, { at: toe, length: 0.24, count: 9, low: 330, high: 1250, level: 0.36 })
  } },
}

// Drops and trapped air rise in pitch as they close.
export function bubbles(wave, rate, random, { at, length, count, low, high, level }) {
  for (let i = 0; i < count; i++) {
    const first = Math.round((at + length * random()) * rate), seconds = 0.018 + 0.05 * random()
    const from = low * (high / low) ** random(), sweep = 0.4 + 0.9 * random(), gain = level * (0.2 + 0.8 * random() ** 2)
    let phase = 0
    for (let j = 0; j < seconds * rate && first + j < wave.length; j++) {
      const p = j / (seconds * rate)
      phase += 2 * Math.PI * from * (1 + sweep * p) / rate
      wave[first + j] += gain * Math.min(1, p * 12) * (1 - p) ** 2 * Math.sin(phase)
    }
  }
}

export const surfaces = Object.keys(grounds)
export const stepGain = name => grounds[name].gain
export function stepSound(context, name, take) {
  const { seconds, paint } = grounds[name]
  const random = dice(1 + surfaces.indexOf(name) * 7919 + take * 104729)
  // Warm up the generator. Close seeds start with close numbers.
  for (let i = 0; i < 8; i++) random()
  return draw(context, seconds, rate, wave => {
    paint(wave, random, 0.105 + 0.03 * random(), take)
    even(wave, rate, 0.14)
  })
}

// A film of rain on hard ground, heard over the step itself.
const puddled = new Set(['asphalt', 'stone', 'gravel', 'earth', 'ballast', 'wood', 'metal'])
export const splashes = name => puddled.has(name)
export function wetStep(context, take) {
  const random = dice(5501 + take * 104729)
  for (let i = 0; i < 8; i++) random()
  return draw(context, 0.36, rate, wave => {
    puff(wave, rate, random, { at: 0.002, attack: 0.012, decay: 34, length: 0.2, hertz: 2900, q: 0.5, level: 0.8, rough: 0.6 })
    puff(wave, rate, random, { at: 0.12, attack: 0.02, decay: 30, length: 0.18, hertz: 4300, q: 0.6, level: 0.46, rough: 0.8 })
    bubbles(wave, rate, random, { at: 0.02, length: 0.24, count: 8, low: 900, high: 3400, level: 0.17 })
    even(wave, rate, 0.14)
  })
}

// The shape of a step at a given pace. Landings carry the whole body.
export function stepLevel(name, pace, landing, crouched = false) {
  const { gain } = grounds[name]
  if (landing) return gain * 2.1
  return gain * (0.62 + 0.13 * Math.min(8, pace)) * (crouched ? 0.45 : 1)
}
