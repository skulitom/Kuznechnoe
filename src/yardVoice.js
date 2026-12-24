// The voices of the yards near by: a dog's growl, whine and chain, a garage door that it throws
// itself against, and the talk of the hens. The bark and the crowing are the ones that are
// heard from afar as well, in farCalls.js.
import { balance, dice, finish, grains, impact, path, puff, strike, swell, tau, voice } from './synth.js'
import { clamp, fade } from './nearby.js'
import { inSlices } from './frameBudget.js'

const rate = 24000
export const yardTakes = 3
// `level` is how loud it is beside you and `reach` how far it carries, in metres.
const recipes = {
  // Deep in the chest with the mouth shut, rolling, and rising a little at the end.
  growl: { level: .15, reach: 34, seconds: 1.9, *paint(w, r, take) {
    const low = 74 + 7 * take, roll = 23 + 3 * r(), length = 1.45 + .35 * r(), loud = path([0, 0], [.2, .55], [.55, 1], [.8, .8], [1, 0])
    yield* voice(w, rate, r, {
      at: .01, length, count: 26, rough: .62, breath: .2, level: p => loud(p) * (.62 + .38 * Math.sin(tau * roll * p * length)),
      pitch: path([0, low], [.5, low * 1.12], [.85, low * 1.22], [1, low]), mouth: path([0, .8], [.6, 1.05], [1, .85]),
      formants: [[310, 140, 1], [760, 260, .5], [1650, 520, .16]],
    })
    balance(w, rate, [-15, -7, -3, -6, -13, -22, -34, -50])
  } },
  whine: { level: .05, reach: 18, seconds: .75, *paint(w, r) {
    const tune = .95 + .1 * r()
    yield* voice(w, rate, r, {
      at: .01, length: .5 + .2 * r(), count: 6, breath: .07, rough: .05, level: swell(.25, .55),
      pitch: path([0, 640 * tune], [.3, 960 * tune], [.6, 880 * tune], [1, 610 * tune]), formants: [[950, 340, 1], [2300, 700, .22]],
    })
  } },
  gobble: { level: .06, reach: 14, seconds: 2.6, *paint(w, r) {
    for (let i = 0, at = .02; i < 9; i++, at += .22 + .1 * r()) {
      yield
      puff(w, rate, r, { at, attack: .012, decay: 26, length: .13, hertz: 640 + 500 * r(), q: .8, level: .8, rough: .5 })
      grains(w, rate, r, { at: at + .03, length: .07, count: 9, low: 900, high: 3600, level: .34, decay: 700 })
    }
  } },
  // Links that run over each other and pull tight.
  chain: { level: .075, reach: 46, seconds: .8, *paint(w, r) {
    for (let i = 0; i < 26; i++) {
      const t = r(), at = .004 + .42 * t * t, pitch = 1900 + 2300 * r()
      strike(w, rate, r, { at, level: .2 + .5 * r() * (1 - t), soft: .0004, modes: [[pitch, 1, 95], [pitch * 1.52, .6, 130], [pitch * 2.17, .3, 170]] })
    }
    impact(w, rate, r, { at: .02, level: .5, decay: 60, balance: [-40, -30, -16, -8, -4, -4, -10, -20] })
  } },
  wire: { level: .07, reach: 40, seconds: .9, *paint(w, r) {
    for (const at of [.004, .06 + .03 * r()]) strike(w, rate, r, { at, level: .45, soft: .0015, modes: [[212, .8, 9], [347, .7, 11], [590, .5, 15], [1130, .35, 24], [2460, .2, 40]] })
    grains(w, rate, r, { at: .004, length: .32, count: 60, low: 1500, high: 6200, level: .5, decay: 420, bias: 1.8 })
  } },
  // A sheet of iron on a frame, with a bolt that jumps in it.
  thump: { level: .17, reach: 75, seconds: 1.1, *paint(w, r) {
    for (const [at, level] of [[.004, 1], [.11 + .04 * r(), .4]]) {
      impact(w, rate, r, { at, level, decay: 26, tilt: .45, balance: [-9, -3, -5, -10, -16, -23, -32, -44] })
      strike(w, rate, r, { at, level: .16 * level, soft: .002, modes: [[87, 1, 8], [141, .8, 9], [233, .6, 12], [388, .4, 16], [655, .22, 24]] })
    }
    grains(w, rate, r, { at: .02, length: .24, count: 22, low: 1300, high: 4200, level: .3, decay: 260, bias: 1.6 })
  } },
  // "Ko", under the breath, once or twice.
  cluck: { level: .05, reach: 24, seconds: .62, *paint(w, r, take) {
    for (let i = 0, at = .01; i <= take; i++, at += .17 + .05 * r()) {
      const tune = .9 + .2 * r()
      yield* voice(w, rate, r, { at, length: .075 + .03 * r(), count: 8, breath: .22, rough: .4, level: p => (1 - .2 * i) * swell(.18, .6)(p), pitch: path([0, 330 * tune], [.3, 470 * tune], [1, 300 * tune]), formants: [[880, 330, 1], [1750, 520, .45], [3000, 800, .12]] })
    }
  } },
  // Alarm: "ko-ko-ko-KEH-ko".
  cackle: { level: .1, reach: 60, seconds: 1.5, *paint(w, r) {
    let at = .008
    for (let i = 0; i < 7; i++) {
      const high = i === 3 || i === 6, tune = .94 + .12 * r(), length = high ? .25 + .06 * r() : .07 + .02 * r()
      yield* voice(w, rate, r, {
        at, length, count: 9, breath: .24, rough: .46, level: p => (high ? 1 : .55) * swell(.12, high ? .5 : .55)(p),
        pitch: high ? path([0, 520 * tune], [.3, 860 * tune], [.7, 800 * tune], [1, 560 * tune]) : path([0, 400 * tune], [.3, 560 * tune], [1, 390 * tune]), formants: [[1150, 420, 1], [2200, 620, .55], [3500, 900, .16]],
      })
      at += length + .035 + .05 * r()
    }
  } },
  flutter: { level: .075, reach: 26, seconds: .75, *paint(w, r) {
    for (let i = 0; i < 13; i++) puff(w, rate, r, { at: .004 + .047 * i + .008 * r(), attack: .009, decay: 62, length: .055, hertz: 520 + 420 * r(), q: .6, level: 1 - .055 * i, rough: .35 })
  } },
  cheep: { level: .02, reach: 15, seconds: .4, *paint(w, r, take) {
    for (let i = 0, at = .008; i <= take; i++, at += .12) {
      const tune = .95 + .1 * r()
      yield* voice(w, rate, r, { at, length: .075, count: 2, breath: .03, rough: .04, level: swell(.25, .5), pitch: path([0, 3050 * tune], [.35, 3850 * tune], [1, 2950 * tune]), formants: [[3400, 900, 1]] })
    }
  } },
  // A bill on hard ground.
  peck: { level: .022, reach: 8, seconds: .4, *paint(w, r) {
    for (let i = 0, at = .004; i < 3; i++, at += .08 + .05 * r()) impact(w, rate, r, { at, level: 1, decay: 120, balance: [-40, -24, -10, -3, -4, -10, -18, -30] })
  } },
}
export const yardVoices = Object.keys(recipes)

export function* yardWave(kind, take) {
  const { seconds, paint } = recipes[kind], random = dice(61001 + 7919 * yardVoices.indexOf(kind) + 104729 * take), wave = new Float32Array(Math.round(seconds * rate))
  for (let i = 0; i < 8; i++) random()
  yield* paint(wave, random, take)
  yield
  return finish(wave, rate, .8, .001, .03)
}
export function yardSound(context, kind, take) {
  return inSlices(function* () {
    const wave = yield* yardWave(kind, take), buffer = context.createBuffer(1, wave.length, rate)
    buffer.getChannelData(0).set(wave)
    return buffer
  }())
}

// A bark at a few steps makes one start. It still stays well under the thunder.
export const barkLevel = .36, barkReach = 230
export function yardHeard(kind, { x, z, level = 1, shut }, s) {
  const dx = x - s.x, dz = z - s.z, distance = Math.hypot(dx, dz), bark = kind === 'dog', reach = bark ? barkReach : recipes[kind].reach
  if (distance > reach) return
  return {
    distance,
    level: level * (bark ? barkLevel * 13 / (13 + distance) * fade(distance, reach) ** .5 : recipes[kind].level * (1 - distance / reach) ** 1.5) * (shut ? .8 : 1),
    pan: distance < .5 ? 0 : .75 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(1.8, distance),
    // Iron doors keep back the edge of a bark.
    dull: Math.min(shut ? 1500 : 16000, 1600 + 15000 * Math.exp(-distance / 90)),
    room: 'open', echo: .04 + .3 * clamp(distance / 160),
  }
}
