import { crackerKinds } from './crackerPlan.js'

// Short synthesised sounds for the firecrackers. Everything is built from
// the same few ingredients: a crack, a thump, and echoes off the houses.
const rate = 32000
const { sin, exp, min, max, PI, hypot } = Math

const recipes = {
  // Head dragged along the strip, then the flare.
  strike: [.95, (t, n) => {
    const drag = t < .13 ? min(1, t * 60) * (.5 + .5 * sin(2 * PI * 95 * t) ** 2) * n.high : 0
    const flare = t > .1 ? (1 - exp(-(t - .1) * 42)) * exp(-(t - .1) * 5.5) : 0
    return .62 * drag + flare * (.62 * n.white + .5 * n.high) + (t > .3 ? .1 * exp(-(t - .3) * 4) * n.high : 0)
  }],
  // Two clicks of a flint, then the fuse catches.
  lighter: [1.05, (t, n) => {
    const click = at => t > at ? exp(-(t - at) * 210) * (.7 * n.white + .5 * sin(2 * PI * 2900 * t)) : 0
    const flame = t > .12 ? (1 - exp(-(t - .12) * 30)) * exp(-(t - .12) * 9) * n.low * 1.5 : 0
    const fuse = t > .3 ? (1 - exp(-(t - .3) * 26)) * exp(-(t - .3) * 3.6) * n.high * .75 : 0
    return .8 * click(.01) + click(.1) + flame + fuse
  }],
  toss: [.22, (t, n) => .55 * sin(PI * min(1, t / .2)) ** 2 * (n.low * 1.2 + .22 * n.high)],
  drop: [.35, (t, n) => .5 * sin(2 * PI * (420 - 480 * t) * t) * exp(-t * 22) + .45 * n.low * exp(-t * 15) + .3 * n.high * exp(-t * 30)],
  // A dry snap, over almost at once.
  pop: [1.1, (t, n) => n.white * exp(-t * 150) + .95 * n.low * exp(-t * 34) + .55 * sin(2 * PI * (62 * t + 3.4 * (1 - exp(-t * 34)))) * exp(-t * 26),
    [[.074, .2], [.131, .13], [.212, .09], [.33, .05]]],
  // The big one is felt as much as heard, and rolls around the yard.
  boom: [2.7, (t, n) => .9 * n.white * exp(-t * 62) + 1.5 * n.low * exp(-t * 9) + 1.05 * sin(2 * PI * (39 * t + 3.1 * (1 - exp(-t * 17)))) * exp(-t * 6.8) +
      .5 * n.deep * exp(-t * 2.1),
    [[.098, .34], [.176, .27], [.291, .2], [.452, .14], [.71, .09]]],
  // A party popper: a small dry clap in a paper tube, then the paper itself.
  popper: [.85, (t, n) => .5 * n.white * exp(-t * 170) + 1.15 * n.low * exp(-t * 48) + .55 * sin(2 * PI * (104 * t + 1.9 * (1 - exp(-t * 52)))) * exp(-t * 34) +
      (t > .014 ? .17 * n.high * (1 - exp(-(t - .014) * 70)) * exp(-(t - .014) * 8) * (.7 + .3 * sin(2 * PI * 31 * t) * sin(2 * PI * 12.7 * t)) : 0),
    [[.081, .1], [.143, .06]]],
  plunk: [.8, (t, n) => .8 * sin(2 * PI * (66 * t + 2.2 * (1 - exp(-t * 20)))) * exp(-t * 15) + .9 * n.deep * exp(-t * 12) + .3 * n.low * (t > .06 ? exp(-(t - .06) * 7) : 0)],
  depth: [1.7, (t, n) => 1.1 * sin(2 * PI * (36 * t + 2.6 * (1 - exp(-t * 14)))) * exp(-t * 6) + 1.2 * n.deep * exp(-t * 6) + .5 * n.low * (t > .12 ? exp(-(t - .12) * 3.4) : 0)],
}

export function crackerNoise(kind) {
  const [seconds, recipe, echoes = []] = recipes[kind]
  const wave = new Float32Array(Math.round(seconds * rate))
  let seed = 713 + kind.length * 91
  const n = { white: 0, low: 0, deep: 0, high: 0 }
  for (let i = 0; i < wave.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    n.white = seed / 2147483648 - 1
    n.low += .13 * (n.white - n.low)
    n.deep += .022 * (n.low * 2.2 - n.deep)
    n.high = n.white - n.low
    const t = i / rate
    wave[i] = recipe(t, n) * min(1, i / 9)
  }
  // Each wall sends back a duller copy.
  if (echoes.length) {
    const dry = wave.slice()
    for (const [delay, level] of echoes) {
      const from = Math.round(delay * rate), soft = .3 - .22 * min(1, delay / .5)
      let dull = 0
      for (let i = from; i < wave.length; i++) wave[i] += level * 2.1 * (dull += soft * (dry[i - from] - dull))
    }
  }
  let peak = 0
  for (const v of wave) peak = max(peak, Math.abs(v))
  const tail = Math.round(.03 * rate)
  for (let i = 0; i < wave.length; i++) wave[i] *= .95 / peak * min(1, (wave.length - i) / tail)
  return wave
}

// Between four walls the echoes come back at once and run together.
const tight = [[.009, .4], [.017, .36], [.028, .31], [.041, .26], [.059, .21], [.083, .16], [.117, .11], [.163, .07]]
for (const kind of ['pop', 'boom', 'popper']) recipes[kind + 'Inside'] = [recipes[kind][0] * .7, recipes[kind][1], tight]
export const crackerSounds = Object.keys(recipes)

// Loudness close by, and the distance at which a sound has faded away.
const levels = {
  strike: [.2, 14], lighter: [.17, 12], toss: [.1, 10], drop: [.16, 22],
  pop: [.5, crackerKinds.petards.reach], boom: [.72, crackerKinds.owls.reach], popper: [.32, 170], plunk: [.34, 90], depth: [.55, 260],
}
export function crackerLevel(kind, distance) {
  const [level, reach] = levels[kind], f = max(0, 1 - distance / reach)
  return level * f * f / (1 + distance / (reach * .11))
}

export function crackerVoice(context, master) {
  const buffers = {}
  // `here` names the room you are in. A wall in between muffles the bang.
  return (kind, point, s, here) => {
    const dx = point.x - s.x, dz = point.z - s.z, distance = hypot(dx, dz, point.up ?? 0)
    const muffled = (here ?? null) !== (point.room ?? null), echo = point.room && recipes[kind + 'Inside'] ? kind + 'Inside' : kind
    const level = crackerLevel(kind, distance) * (muffled ? .42 : 1)
    if (level < .004) return
    if (!buffers[echo]) {
      const wave = crackerNoise(echo)
      buffers[echo] = context.createBuffer(1, wave.length, rate)
      buffers[echo].getChannelData(0).set(wave)
    }
    const source = context.createBufferSource(), volume = context.createGain(), tone = context.createBiquadFilter()
    source.buffer = buffers[echo]
    source.playbackRate.value = .94 + .12 * Math.random()
    volume.gain.value = level
    // Air and walls take the edge off a distant bang.
    tone.type = 'lowpass'
    tone.frequency.value = (muffled ? 900 : 15000) / (1 + distance / 70)
    const pan = context.createStereoPanner?.()
    if (pan) {
      pan.pan.value = .8 * (dx * Math.cos(s.yaw) - dz * sin(s.yaw)) / max(2, distance)
      source.connect(tone).connect(pan).connect(volume)
    } else source.connect(tone).connect(volume)
    volume.connect(master)
    source.start(context.currentTime + distance / 343)
    return source
  }
}
