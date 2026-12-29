import { flatDepth, flatStep, roomAt } from './flatPlan.js'
import { bubbles } from './stepAudio.js'
import { halfWidth, stairLocal } from './stairPlan.js'
import { bandpass, dice, grains, seamless, strike } from './synth.js'
import { refill, taps } from './waterPlan.js'

// Running water, drawn sample by sample: the body of the stream, the air it pulls under and the
// drops around it. The top is taken off, for it is the splashing that tells water from a hiss.
const { exp, hypot, max, min, PI, round, sqrt } = Math
const rate = 32000, seconds = 5, over = 0.6, parts = 28
export const runRate = rate
const kinds = {
  // A thin jet on enamel with some water standing in it.
  basin: { body: [[820, 0.5, 1], [1750, 0.6, 0.28]], air: [95, 480, 2100, 0.32], drops: [130, 900, 2900, 0.3] },
  // A longer fall on pressed steel, which drums a little.
  sink: { body: [[560, 0.5, 1], [1350, 0.6, 0.3]], air: [70, 380, 1700, 0.3], drops: [120, 800, 2600, 0.28], steel: [26, 0.12] },
  // Many small drops on the bath, on the curtain and on somebody.
  shower: { body: [[400, 0.5, 1], [1150, 0.5, 0.42]], air: [55, 240, 1100, 0.26], drops: [430, 620, 3000, 0.42] },
  // The cistern fills behind its lid.
  refill: { body: [[460, 0.7, 1], [1250, 0.9, 0.16]], air: [85, 300, 1200, 0.4], drops: [30, 700, 1800, 0.14] },
}
export const runs = Object.keys(kinds)

// Drawn a little at a time, so that no frame waits for it.
export function* runningWave(kind) {
  const { body, air, drops, steel } = kinds[kind], random = dice(51001 + runs.indexOf(kind) * 7331), long = seconds + over
  for (let i = 0; i < 8; i++) random()
  const wave = new Float32Array(round(long * rate))
  for (const [hertz, q, level] of body) {
    // The stream swells and slackens, and breaks up all the time.
    const once = bandpass(hertz, q, rate), twice = bandpass(hertz, q, rate)
    let slow = 1, aim = 1, grit = 1, next = 0
    for (let i = 0; i < wave.length; i++) {
      if (i % 8192 === 0) yield
      if (i % 3600 === 0) aim = 0.72 + 0.56 * random()
      slow += 0.0004 * (aim - slow)
      if (i >= next) {
        next = i + rate * (0.002 + 0.007 * random())
        grit = 0.55 + 1.3 * random() ** 2
      }
      wave[i] += level * slow * grit * twice(once(random() * 2 - 1))
    }
  }
  for (let part = 0; part < parts; part++) {
    const at = (part * (long - 0.1)) / parts, length = (long - 0.1) / parts
    // The first group can take a whole frame while the browser warms up.
    for (let left = round(air[0] * length); left > 0; left -= 5) {
      yield
      bubbles(wave, rate, random, { at, length, count: min(5, left), low: air[1], high: air[2], level: air[3] })
    }
    yield
    grains(wave, rate, random, { at, length, count: round(drops[0] * length), low: drops[1], high: drops[2], level: drops[3], decay: 520 })
    if (steel) for (let i = 0; i < steel[0] * length; i++) {
      yield
      strike(wave, rate, random, { at: at + length * random(), level: steel[1] * random() ** 2, soft: 0.002, modes: [[318, 1, 26], [545, 0.6, 34], [905, 0.3, 48]] })
    }
  }
  let low = 0, lower = 0, k = 1 - exp((-2 * PI * 3600) / rate), sum = 0
  for (let i = 0; i < wave.length; i++) {
    if (i % 8192 === 0) yield
    low += k * (wave[i] - low)
    lower += k * (low - lower)
    wave[i] = lower
  }
  yield
  const loop = seamless(wave, seconds * rate)
  for (let i = 0; i < loop.length; i++) {
    if (i % 8192 === 0) yield
    sum += loop[i] * loop[i]
  }
  const gain = 0.1 / sqrt(sum / loop.length)
  for (let i = 0; i < loop.length; i++) {
    if (i % 8192 === 0) yield
    loop[i] *= gain
  }
  return loop
}

// How loud each of them is for somebody in the flat, and how much of the top comes through the
// doorways. Chosen on the quiet side.
const places = { ...Object.fromEntries(Object.entries(taps).map(([tap, { room, tip: [x, , d] }]) => [tap, { room, x, d }])), refill: { room: 'toilet', x: 0.385, d: -1.105 } }
const loud = { basin: 0.17, sink: 0.18, shower: 0.24, refill: 0.075 }
const next = { bath: ['passage'], toilet: ['passage'], kitchen: ['passage'] }
export function runHeard(kind, { x, z, stairStep, water }) {
  const since = kind === 'refill' ? (water?.flush < refill && water.flush > 1 ? water.flush : null) : water?.[kind], silent = { level: 0, tone: 700, pace: 1 }
  if (since == null) return silent
  const p = stairStep === flatStep && stairLocal(x, z), me = p && [p[0] - halfWidth, -p[1] - flatDepth], here = p && roomAt(...me)
  if (!here) return silent
  const from = places[kind], [pass, tone] = here === from.room ? [1, 9000] : next[from.room].includes(here) ? [0.5, 2200] : [0.2, 850]
  const away = hypot(me[0] - from.x, me[1] - from.d), ending = kind === 'refill' ? min(1, (refill - since) / 2.5) : 1
  // The note of the cistern climbs as it fills.
  return { level: (loud[kind] * pass * max(0, ending)) / (1 + (away / 1.9) ** 2), tone, pace: kind === 'refill' ? 0.92 + (0.3 * since) / refill : 1, side: [from.x, from.d] }
}
// One voice for each that runs. `ready(key, steps)` gives a finished sound, sooner or later.
export function waterVoices(context, output, ready, place) {
  const voices = new Map()
  return (state, active) => {
    const time = context.currentTime
    for (const kind of runs) {
      const { level, tone, pace, side } = active ? runHeard(kind, state) : { level: 0 }, voice = voices.get(kind)
      if (level < 0.0008) {
        if (!voice) continue
        voice.gain.gain.setTargetAtTime(0, time, 0.05)
        voice.src?.stop(time + 0.4)
        voices.delete(kind)
        continue
      }
      let it = voice
      if (!it) {
        const gain = context.createGain(), filter = context.createBiquadFilter(), pan = context.createStereoPanner?.()
        voices.set(kind, it = { gain, filter, pan })
        gain.gain.value = 0
        filter.type = 'lowpass'
        filter.Q.value = -3
        filter.frequency.value = tone
        const chain = filter.connect(gain)
        if (pan) chain.connect(pan).connect(output)
        else chain.connect(output)
        ready('running ' + kind, () => runningWave(kind)).then(buffer => {
          if (voices.get(kind) !== it) return
          const src = it.src = context.createBufferSource()
          src.buffer = buffer
          src.loop = true
          src.connect(filter)
          src.start(0, Math.random() * buffer.duration)
        })
      }
      it.gain.gain.setTargetAtTime(level, time, 0.11)
      it.filter.frequency.setTargetAtTime(tone, time, 0.15)
      it.src?.playbackRate.setTargetAtTime(pace, time, 0.3)
      it.pan?.pan.setTargetAtTime(place(side), time, 0.12)
    }
  }
}
