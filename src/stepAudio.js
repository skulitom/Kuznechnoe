import { bandpass, dice, draw, even, puff, tau } from './synth.js'

const rate = 32000
export const takes = 8

// A step is one press of the foot, not two taps. Four things can answer it:
//   knock   the sole and a hard floor, as [hertz, level, decay per second]
//   thud    a soft landing with no pitch: [level, onset in seconds, the same]
//   grit    loose bits that crack: [count, level, low, high, decay]
//   swish   what bends or slides: [level, low, high, peak in seconds, length]
// `contact` is how long the sole takes to land, in seconds. `toe` is the push
// at the end of the step and `scuff` the quiet turn of a hard sole. Soft ground
// takes the weight slowly (`slow`), its grit starts gently (`ease`) and is all
// of one size (`fine`), and nothing above `dull` hertz gets through.
export const grounds = {
  // Rubber on asphalt is quiet. A little grit gives way under the sole.
  asphalt: { gain: 0.078, contact: 0.012, toe: 0.4, scuff: 0, slow: 2.6, ease: 0.0011, fine: 0.75, dull: 3400, grit: [380, 0.15, 750, 3200, 760], swish: [0.05, 450, 2100, 0.035, 0.17],
    thud: [0.07, 0.009, [[190, 1, 60], [330, 0.7, 85]]] },
  concrete: { gain: 0.055, contact: 0.004, toe: 0.12, scuff: 0.08, dull: 1100, grit: [6, 0.02, 900, 2600, 1100],
    thud: [0.8, 0.007, [[150, 0.8, 60], [260, 1, 80], [420, 0.6, 120]]] },
  tile: { gain: 0.17, contact: 0.0012, toe: 0.15, scuff: 1.4, grit: [6, 0.288, 1800, 5000, 1300],
    knock: [[310, 0.2, 115], [520, 0.45, 145], [860, 0.55, 210], [1450, 0.55, 310], [2500, 0.4, 480], [4100, 0.225, 800]] },
  // Socks on parquet at home, soft soles on the shop floor.
  boards: { gain: 0.035, contact: 0.016, toe: 0.1, scuff: 0, dull: 520, grit: [0, 0, 900, 2000, 900], swish: [0.1, 260, 900, 0.03, 0.13],
    thud: [0.8, 0.02, [[105, 0.7, 42], [175, 1, 55], [290, 0.7, 80]]] },
  carriage: { gain: 0.145, contact: 0.0017, toe: 0.16, dense: 3, grit: [4, 0.05, 1200, 3500, 1200],
    knock: [[70, 0.15, 24], [152, 0.4, 38], [270, 0.9, 54], [450, 1, 82], [760, 0.9, 135], [1300, 0.6, 230], [2200, 0.3, 400]] },
  wood: { gain: 0.08, contact: 0.012, toe: 0.12, scuff: 0, dull: 900, grit: [0, 0, 900, 2000, 900], swish: [0.07, 280, 1000, 0.025, 0.12],
    thud: [0.9, 0.012, [[115, 0.6, 40], [200, 1, 55], [350, 0.7, 85], [600, 0.25, 140]]] },
  metal: { gain: 0.2, contact: 0.0009, toe: 0.17, dense: 3, grit: [5, 0.05, 1500, 4500, 1300],
    knock: [[122, 0.3, 40], [221, 0.8, 46], [387, 1, 58], [655, 1, 75], [1090, 0.9, 105], [1840, 0.7, 155], [2900, 0.45, 240], [4600, 0.2, 400]] },
  gravel: { gain: 0.165, contact: 0.0045, toe: 0.2, scuff: 1.4, grit: [150, 1.98, 380, 3000, 340], swish: [0.054, 500, 2200, 0.02, 0.2],
    knock: [[320, 0.2, 95], [560, 0.3, 145], [960, 0.175, 240]] },
  // Loose granite between the sleepers shifts and clacks.
  ballast: { gain: 0.26, contact: 0.0036, toe: 0.3, scuff: 1.4, grit: [48, 2.16, 330, 2300, 190], swish: [0.036, 500, 2000, 0.02, 0.2],
    knock: [[300, 0.2, 85], [520, 0.3, 135], [900, 0.175, 230]] },
  earth: { gain: 0.14, contact: 0.0039, toe: 0.2, scuff: 1.4, grit: [90, 1.58, 380, 3000, 480], swish: [0.144, 420, 2100, 0.008, 0.12],
    knock: [[168, 0.175, 75], [290, 0.4, 95], [490, 0.55, 130], [830, 0.5, 210], [1400, 0.25, 350]] },
  sand: { gain: 0.056, contact: 0.02, toe: 0.4, scuff: 0, ease: 0.0012, fine: 0.8, dull: 800, grit: [80, 0.012, 400, 1800, 700], swish: [0.5, 170, 620, 0.085, 0.26],
    thud: [0.24, 0.022, [[110, 1, 40], [190, 0.6, 55]]] },
  stone: { gain: 0.2, contact: 0.0018, toe: 0.15, scuff: 1.4, dense: 3, grit: [34, 0.612, 900, 4800, 900],
    knock: [[280, 0.25, 105], [470, 0.5, 130], [780, 0.5, 185], [1340, 0.35, 300], [2300, 0.175, 480]] },
  grass: { gain: 0.056, contact: 0.02, toe: 0.45, scuff: 0, ease: 0.0012, fine: 0.7, dull: 2600, grit: [80, 0.016, 900, 3000, 900], swish: [0.5, 480, 2100, 0.055, 0.25],
    thud: [0.14, 0.014, [[120, 1, 42], [210, 0.6, 60]]] },
  // Needles and moss give way softly, and now and then a twig snaps.
  litter: { gain: 0.145, contact: 0.0075, toe: 0.36, scuff: 1.4, grit: [80, 1.22, 420, 3000, 480], swish: [0.18, 350, 1900, 0.015, 0.16], twig: true,
    knock: [[165, 0.225, 64], [290, 0.45, 90], [480, 0.35, 135], [800, 0.15, 220]] },
  leaves: { gain: 0.155, contact: 0.0544, toe: 0.28, scuff: 1.3, grit: [260, 0.088, 902, 5740, 620], swish: [0.154, 738, 4260, 0.03, 0.28],
    knock: [[74.1, 0.4, 48]] },
  bog: { gain: 0.125, contact: 0.0748, toe: 0.2, scuff: 1.3, grit: [14, 0.032, 328, 1230, 300], swish: [0.28, 180, 902, 0.05, 0.26], water: true,
    knock: [[65.5, 0.9, 40], [117, 0.7, 58]] },
}

// The sole lands over a few milliseconds, on ground that is never quite even,
// and shakes each of the damped modes in turn. The rest of a hard step follows.
function knocks(wave, random, at, level, contact, modes, dense = 1) {
  const first = Math.round(at * rate), size = Math.max(4, Math.round(contact * rate))
  const force = Float32Array.from({ length: size }, (_, i) => Math.sin(Math.PI * (i + 0.5) / size) * (1 + 2.4 * (2 * random() - 1)) * 1.57 / size)
  // A few clear pitches would sound like a toy drum, so split them up.
  for (const [hertz, gain, decay] of modes) for (let n = 0; n < dense; n++) {
    const w = tau * hertz * (dense > 1 ? 0.76 + 0.5 * random() : 0.92 + 0.16 * random()) / rate, r = Math.exp(-decay * dense ** 0.4 * (0.85 + 0.3 * random()) / rate)
    const a = 2 * r * Math.cos(w), b = r * r, drive = level * gain / Math.sqrt(dense) * (0.65 + 0.7 * random()) * Math.sin(w)
    let y1 = 0, y2 = 0
    for (let i = 0; first + i < wave.length; i++) {
      const y = a * y1 - b * y2 + (i < size ? drive * force[i] * 1.6 : 0)
      y2 = y1
      y1 = y
      wave[first + i] += y
      if (i > size && Math.abs(y1) + Math.abs(y2) < 1e-6) break
    }
  }
}
// A soft sole has no pitch of its own. The ground takes it in gently.
function thuds(wave, random, at, level, onset, bands) {
  const first = Math.round(at * rate)
  for (const [hertz, gain, decay] of bands) {
    const body = bandpass(hertz * (0.9 + 0.2 * random()), 0.8, rate), scale = 2.2 * level * gain * Math.sqrt(400 / hertz)
    for (let i = first; i < wave.length; i++) {
      const t = (i - first) / rate, fall = Math.exp(-decay * t)
      if (fall < 0.001) break
      wave[i] += scale * (1 - Math.exp(-t / onset)) * fall * body(2 * random() - 1)
    }
  }
}
// Weight on loose ground: a quick load, a steady roll, a push from the toes.
// It gives the moment of each crack, with `x` running from 0 to 1.
const load = (x, toe, roll, slow) => {
  const hit = 1 / (1 + toe + 0.3)
  if (x < hit) return 0.004 + 0.02 * slow * (x / hit) ** (1.6 / slow ** 0.5)
  if (x < hit * (1 + toe)) return roll + 0.03 * ((x - hit) / (hit * toe) - 0.5)
  return 0.015 + (roll + 0.02) * (x - hit * (1 + toe)) / (1 - hit * (1 + toe))
}
function cracks(wave, random, toe, roll, [count, level, low, high, decay], { slow = 1, ease = 0.00016, fine = 0 } = {}) {
  const rise = ease * rate
  for (let i = 0; i < count; i++) {
    const first = Math.round((load(random(), toe, roll, slow) + 0.012 * random()) * rate)
    // Small bits are high, short and faint. A few larger ones stand out.
    const chance = random(), large = fine * (0.2 + 0.3 * chance) + (1 - fine) * chance ** 3, hertz = high * (low / high) ** (0.25 * random() + 0.75 * large)
    const body = bandpass(hertz, 1.1, rate), fall = Math.exp(-decay * (0.7 + 0.6 * random()) * (hertz / 1500) ** 0.5 / rate)
    let envelope = level * (0.1 + 0.9 * large) * (0.5 + random())
    const end = envelope * 0.004
    for (let j = first; j < wave.length && envelope > end; j++) {
      wave[j] += 2 * body(envelope * Math.min(1, (j - first + 1) / rise) * (2 * random() - 1))
      envelope *= fall
    }
  }
}
// Blades and grains slide past the sole. The sound flutters as they let go.
function swishes(wave, random, toe, roll, [level, low, high, peak, length]) {
  const deep = bandpass(low * 1.5, 0.5, rate), top = bandpass(high * 0.7, 0.5, rate)
  let flutter = 1, target = 1
  for (let i = 0; i < length * rate; i++) {
    const t = i / rate
    if (i % 160 === 0) target = 0.35 + 1.3 * random() ** 1.5
    flutter += 0.012 * (target - flutter)
    const rise = t < peak ? Math.sin(Math.PI / 2 * t / peak) ** 2 : Math.exp(-(((t - peak) / (length * 0.42)) ** 1.3))
    const push = toe * 0.6 * Math.exp(-(((t - roll) / 0.03) ** 2)), white = 2 * random() - 1
    wave[i] += 2.4 * level * (rise + push) * flutter * Math.min(1, (length - t) / 0.03) * (0.6 * deep(white) + top(white))
  }
}

function paint(wave, random, take, ground) {
  const { contact, toe, knock = [], thud, dense, scuff = 1, dull } = ground
  const roll = 0.095 + 0.035 * random(), push = Math.min(0.8, toe * (0.6 + 0.8 * random()))
  const landing = contact * (0.85 + 0.3 * random())
  // The outer edge of the heel lands first and the sole follows at once.
  knocks(wave, random, 0.003, 0.8, landing, knock, dense)
  knocks(wave, random, 0.006 + 0.009 * random(), 0.45 + 0.25 * random(), landing * 1.5, knock, dense)
  knocks(wave, random, roll, push * 0.7, landing * 2.2, knock, dense)
  if (thud) {
    thuds(wave, random, 0.003, ...thud)
    thuds(wave, random, roll, thud[0] * push * 0.5, thud[1] * 2, thud[2])
  }
  // A hard sole turns a little as the weight comes on, and the street gives
  // some of it back. Without this a step is only a tick.
  const rest = 1.1 * scuff * wave.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
  const [count, ...bits] = ground.grit
  cracks(wave, random, push, roll, [Math.round(count * (0.8 + 0.4 * random())), ...bits], ground)
  if (ground.swish) swishes(wave, random, push, roll, ground.swish)
  if (ground.twig && take % 4 === 3) cracks(wave, random, 0, 0.06, [3, 0.9, 900, 2600, 420])
  const air = bandpass(480, 0.35, rate), k = tau * 80 / rate, soften = dull ? 1 - Math.exp(-tau * dull / rate) : 1
  let rumble = 0, deeper = 0, turn = 1, target = 1, once = 0, twice = 0
  for (let i = 0; i < wave.length; i++) {
    const t = i / rate
    if (i % 200 === 0) target = 0.3 + 1.4 * random()
    turn += 0.01 * (target - turn)
    const v = wave[i] + rest * Math.min(1, t / 0.008) * (0.13 * turn * Math.exp(-17 * t) + 0.055 * Math.exp(-7 * t)) * air(2 * random() - 1)
    // Feet are light. Leave out the boom that a short knock would add.
    rumble += k * (v - rumble)
    deeper += k * (v - rumble - deeper)
    once += soften * (v - rumble - deeper - once)
    twice += soften * (once - twice)
    wave[i] = twice
  }
  if (ground.water) bubbles(wave, rate, random, { at: roll, length: 0.16, count: 6, low: 300, high: 900, level: 0.05 })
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
export function stepSound(context, name, take, ground = grounds[name]) {
  const random = dice(1 + surfaces.indexOf(name) * 7919 + take * 104729)
  // Warm up the generator. Close seeds start with close numbers.
  for (let i = 0; i < 8; i++) random()
  return draw(context, 0.42, rate, wave => {
    paint(wave, random, take, ground)
    // Nobody puts every foot down equally hard.
    even(wave, rate, 0.14 * (0.84 + 0.3 * random()))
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

// Maximum footstep mix, snow included. Keep the soft surfaces audible
// under wind while leaving headroom for a landing on metal or ballast.
export const footVolume = .58

// The shape of a step at a given pace. Landings carry the whole body.
export function stepLevel(name, pace, landing, crouched = false) {
  const base = grounds[name].gain
  const gain = footVolume * Math.min(1.5 * base, .09 + .5 * base, .2)
  if (landing) return gain * 2.1
  return gain * (0.62 + 0.13 * Math.min(8, pace)) * (crouched ? 0.45 : 1)
}
