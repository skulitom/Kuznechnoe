import { balance, bandpass, dice, draw, even, puff, tau } from './synth.js'

const rate = 32000
export const takes = 6

// A sole on the ground is all noise. The heel lands and the foot rolls down,
// the toes push off, and whatever lies loose underneath gives way in many
// small dry cracks. The ground decides how hard, how loose and how bright.
//   octaves  the balance from 40 Hz to 16 kHz, in decibels
//   hard     how fast the first contact dies away, per second
//   settle   level and decay of the shoe and ground coming to rest
//   toe      level of the push at the end of the step
//   loose    small cracks per step, and how long each one lasts
//   drag     brushing between the heel and the toes
//   body     hollow floors answer at [hertz, sharpness, level]
const grounds = {
  asphalt: { gain: 0.2, octaves: [-15, -10, -4, -5, -9, -13, -17, -27],
    hard: 420, settle: [0.2, 48], toe: 0.4, loose: [26, 1500], drag: 0.05 },
  concrete: { gain: 0.18, octaves: [-13, -8, -3, -5, -12, -18, -23, -34],
    hard: 460, settle: [0.18, 42], toe: 0.36, loose: [7, 1600], drag: 0.03 },
  tile: { gain: 0.125, octaves: [-17, -11, -5, -4, -8, -13, -19, -29],
    hard: 640, settle: [0.12, 55], toe: 0.32, loose: [3, 1900], drag: 0.02 },
  // Slippers on parquet at home, soft soles on the shop floor.
  boards: { gain: 0.1, octaves: [-9, -5, -4, -8, -16, -23, -31, -42],
    hard: 210, settle: [0.24, 50], toe: 0.3, loose: [0, 900], drag: 0.03, body: [[168, 3, 0.8], [317, 3.5, 0.6]] },
  carriage: { gain: 0.13, octaves: [-8, -5, -4, -7, -14, -20, -28, -38],
    hard: 300, settle: [0.26, 38], toe: 0.36, loose: [2, 1300], drag: 0.03, body: [[143, 4, 0.9], [262, 4, 0.6]] },
  wood: { gain: 0.15, octaves: [-11, -7, -3, -6, -13, -19, -26, -37],
    hard: 380, settle: [0.2, 44], toe: 0.36, loose: [4, 1400], drag: 0.03, body: [[203, 4, 0.8], [348, 4.5, 0.9], [590, 5, 0.4]] },
  metal: { gain: 0.14, octaves: [-11, -7, -5, -5, -9, -13, -19, -28],
    hard: 420, settle: [0.2, 30], toe: 0.34, loose: [3, 1500], drag: 0.03, body: [[217, 7, 0.8], [471, 8, 0.8], [905, 8, 0.4]] },
  gravel: { gain: 0.21, octaves: [-22, -16, -10, -5, -4, -8, -12, -20],
    hard: 260, settle: [0.2, 30], toe: 0.62, loose: [150, 620], drag: 0.07 },
  // Loose granite between the sleepers shifts and clacks.
  ballast: { gain: 0.2, octaves: [-19, -13, -8, -4, -4, -9, -14, -23],
    hard: 280, settle: [0.2, 26], toe: 0.7, loose: [58, 330], drag: 0.05 },
  earth: { gain: 0.125, octaves: [-13, -8, -4, -5, -10, -15, -20, -28],
    hard: 230, settle: [0.26, 46], toe: 0.42, loose: [34, 1000], drag: 0.06 },
  sand: { gain: 0.15, octaves: [-16, -11, -6, -5, -7, -11, -15, -21],
    hard: 90, settle: [0.3, 32], toe: 0.6, loose: [210, 1500], drag: 0.13 },
  stone: { gain: 0.15, octaves: [-15, -9, -4, -4, -9, -14, -19, -29],
    hard: 560, settle: [0.15, 50], toe: 0.42, loose: [18, 1700], drag: 0.05 },
  grass: { gain: 0.165, octaves: [-19, -14, -9, -6, -6, -8, -11, -17],
    hard: 120, settle: [0.28, 34], toe: 0.6, loose: [90, 1300], drag: 0.15 },
  // Needles and moss give way softly, and now and then a twig snaps.
  litter: { gain: 0.145, octaves: [-15, -10, -5, -5, -8, -11, -15, -22],
    hard: 140, settle: [0.3, 36], toe: 0.55, loose: [95, 1000], drag: 0.1, twig: true },
  leaves: { gain: 0.215, octaves: [-21, -16, -11, -7, -6, -6, -9, -14],
    hard: 130, settle: [0.26, 24], toe: 0.75, loose: [260, 900], drag: 0.12 },
  bog: { gain: 0.17, octaves: [-16, -10, -4, -4, -9, -15, -22, -32],
    hard: 90, settle: [0.36, 26], toe: 0.6, loose: [20, 420], drag: 0.12, water: true },
}

// The first contact is over in a few milliseconds. The rest comes to rest
// slowly and much more quietly.
function contact(wave, random, at, level, hard, [rest, slow]) {
  const first = Math.round(at * rate)
  for (let i = first; i < wave.length; i++) {
    const t = (i - first) / rate, fall = (1 - rest) * Math.exp(-hard * t) + rest * Math.exp(-slow * t)
    if (fall < 0.001) break
    wave[i] += level * Math.min(1, t / 0.0004) * fall * (2 * random() - 1)
  }
}
// Loose ground cracks most as the weight comes on and again under the toes.
// A few cracks are strong and most are faint.
function crumble(wave, random, at, toe, push, [count, decay]) {
  for (let i = 0; i < count; i++) {
    const late = random() < 0.35 + 0.3 * push
    const first = Math.round((late ? toe : at) * rate - Math.log(1 - 0.98 * random()) * (late ? 0.034 : 0.026) * rate)
    const fall = Math.exp(-decay * (0.7 + 1.1 * random()) / rate)
    let envelope = Math.min(1, 0.05 * (1 - random()) ** -0.75) * (late ? push : 1) * (random() < 0.5 ? -1 : 1)
    for (let j = first; j < wave.length && Math.abs(envelope) > 0.001; j++) {
      wave[j] += envelope * (0.4 + 1.2 * random() - (j - first) % 2)
      envelope *= fall
    }
  }
}
function brush(wave, random, at, end, level) {
  const first = Math.round(at * rate), size = Math.round((end - at) * rate)
  let catching = 1, next = 0
  for (let j = 0; j < size && first + j < wave.length; j++) {
    if (j >= next) {
      next = j + rate * (0.002 + 0.007 * random())
      catching = 0.25 + 1.5 * random() ** 2
    }
    wave[first + j] += level * catching * Math.sin(Math.PI * j / size) ** 2 * (2 * random() - 1)
  }
}
function paint(wave, random, take, { octaves, hard, settle, toe, loose, drag, body, twig, water }) {
  // The edge of the heel, the flat of the sole a moment later, then the toes.
  const flat = 0.007 + 0.011 * random(), push = 0.115 + 0.045 * random()
  contact(wave, random, 0.003, 0.75 + 0.25 * random(), hard, settle)
  contact(wave, random, 0.003 + flat, 0.45 + 0.3 * random(), hard * 0.8, settle)
  contact(wave, random, push, toe * (0.75 + 0.4 * random()), hard * 0.6, settle)
  crumble(wave, random, 0.004, push, toe, loose)
  brush(wave, random, 0.015, push + 0.09, drag)
  if (twig && take === 3) for (const late of [0, 0.009, 0.031]) contact(wave, random, 0.06 + late, 0.7 - 12 * late, 900, [0.03, 120])
  if (body) {
    const dry = wave.slice()
    for (const [hertz, sharpness, level] of body) {
      const ring = bandpass(hertz * (0.94 + 0.12 * random()), sharpness, rate)
      for (let i = 0; i < wave.length; i++) wave[i] += 5 * level * ring(dry[i])
    }
  }
  balance(wave, rate, octaves.map(level => level + 3 * (random() - 0.5)))
  if (water) {
    let peak = 0
    for (const v of wave) peak = Math.max(peak, Math.abs(v))
    bubbles(wave, rate, random, { at: push, length: 0.16, count: 5, low: 300, high: 900, level: 0.16 * peak })
  }
}

// Trapped air rings for a moment as it reaches the surface. Small bubbles are
// high and short. Most are faint, or the water would sound like a flute.
export function bubbles(wave, rate, random, { at, length, count, low, high, level }) {
  for (let i = 0; i < count; i++) {
    const first = Math.round((at + length * random()) * rate)
    const from = low * (high / low) ** random(), sweep = 0.05 + 0.22 * random() ** 2
    const fall = from * (0.05 + 0.05 * random()), gain = level * (0.12 + 0.88 * random() ** 4)
    let phase = 0
    for (let j = 0; first + j < wave.length; j++) {
      const t = j / rate, ring = Math.exp(-fall * t)
      if (ring < 0.004) break
      phase += tau * from * (1 + sweep * Math.min(1, t * fall / 3)) / rate
      wave[first + j] += gain * Math.min(1, t * from / 1.5) * ring * Math.sin(phase)
    }
  }
}

export const surfaces = Object.keys(grounds)
export const stepGain = name => grounds[name].gain
export function stepSound(context, name, take) {
  const random = dice(1 + surfaces.indexOf(name) * 7919 + take * 104729)
  // Warm up the generator. Close seeds start with close numbers.
  for (let i = 0; i < 8; i++) random()
  return draw(context, 0.42, rate, wave => {
    paint(wave, random, take, grounds[name])
    even(wave, rate, 0.14)
    // Take the edge off a single sharp click, and keep the weight of the step.
    for (let i = 0; i < wave.length; i++) wave[i] = 0.75 * Math.tanh(wave[i] / 0.75)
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
