// Synthesis for slow or unavailable downloads. A meow is a
// throat buzzing at 400 to 700 Hz behind a mouth that opens and closes again:
// "m" with the lips shut, "ya" as they part and "ow" as they come together.
// A trill is the rolled greeting that a cat gives with its mouth shut.
import { bandpass, dice, even, path, puff, swell, tau } from './synth.js'
import { clamp, fade } from './nearby.js'
import { atOnce, inSlices } from './frameBudget.js'

const rate = 24000, count = 18
// Three recordings per call, each with a full and a softer delivery.
export const voiceTakes = 3, cryTakes = voiceTakes * 2
// Call and purr banks in cats.mp3. The purr banks are gentle, deep and light.
const banks = {
  round: [0, 0], raspy: [1, 1], rolled: [2, 1],
  airy: [3, 0], bright: [4, 2], tiny: [5, 2],
}
export const catRows = {
  mew: [0, .52, 18],
  meow: [9.36, .88, 18],
  plea: [25.2, 1.12, 18],
  trill: [45.36, .56, 18],
  purr: [55.44, 2.5, 9],
}
export function catTake(kind, take, voice) {
  if (!catRows[kind]) return
  const [first, spacing] = catRows[kind]
  const bank = voice && banks[voice][kind === 'purr' ? 1 : 0]
  const index = voice ? bank * voiceTakes + take % voiceTakes : take
  return { offset: first + spacing * index, duration: spacing - .055 }
}

// Points of [time, value] over the length of the sound. `open` is the mouth,
// `smile` how far its corners are drawn back, which brightens the vowel.
export const cries = {
  mew: {
    seconds: .4, level: .75,
    pitch: [[0, 540], [.32, 690], [.6, 665], [1, 560]],
    open: [[0, .05], [.38, .72], [.7, .5], [1, .06]], smile: [[0, .7], [.45, .55], [1, .3]],
    loud: [[0, 0], [.2, .55], [.45, 1], [.75, .6], [1, 0]],
  },
  meow: {
    seconds: .74, level: 1,
    pitch: [[0, 455], [.26, 610], [.5, 625], [.8, 510], [1, 420]],
    open: [[0, .02], [.16, .3], [.38, 1], [.6, .82], [1, .05]], smile: [[0, .9], [.3, .75], [.62, .3], [1, 0]],
    loud: [[0, 0], [.14, .4], [.36, 1], [.62, .74], [.84, .3], [1, 0]],
  },
  // Longer, and hanging at the top: there is sausage in that hand.
  plea: {
    seconds: .96, level: .95,
    pitch: [[0, 480], [.24, 615], [.55, 680], [.8, 665], [1, 540]],
    open: [[0, .02], [.2, .45], [.45, 1], [.75, .75], [1, .08]], smile: [[0, 1], [.4, .8], [.75, .45], [1, .1]],
    loud: [[0, 0], [.14, .42], [.4, .9], [.66, 1], [.86, .45], [1, 0]],
  },
  trill: {
    seconds: .42, level: .5, roll: 25,
    pitch: [[0, 345], [.35, 385], [.75, 480], [1, 560]],
    open: [[0, 0], [.8, .05], [1, .16]], smile: [[0, .3], [1, .5]],
    loud: [[0, 0], [.18, .8], [.7, 1], [1, 0]],
  },
  hiss: {
    seconds: .63, level: .8,
    open: [[0, 0], [.09, 1], [.55, .85], [.8, .55], [1, 0]],
  },
}
export const cryKinds = Object.keys(cries)
// The host already sends the kind and counter. Use only those and the
// permanent voice so a friend joining halfway through hears the same cat.
export function catCall({ voice, pitch, bend }, said) {
  const kind = cryKinds[said % 10]
  const take = (Math.round(pitch * 100) + Math.floor(said / 10)) % cryTakes
  const soft = take >= voiceTakes
  return { kind, take, voice, pitch: pitch * (soft ? .97 : 1.02), bend: bend * (soft ? .62 : 1) }
}

const openness = Object.fromEntries(cryKinds.map(kind => [kind, path(...cries[kind].open)]))
// How far the mouth is open, so many seconds into the sound.
export function mouthAt(kind, seconds, pitch = 1, voice) {
  const t = clamp(seconds * pitch / cries[kind].seconds)
  // These two greetings open into a short voiced chirrup.
  if (kind === 'trill' && (voice === 'rolled' || voice === 'bright')) return .68 * openness.mew(t)
  return openness[kind](t)
}

export function* cryWave(kind, take, wave = new Float32Array(Math.round(1.2 * cries[kind].seconds * rate) + 1)) {
  const { seconds, level: gain, pitch, smile, loud, roll } = cries[kind], random = dice(50021 + 7919 * cryKinds.indexOf(kind) + 104729 * take)
  for (let i = 0; i < 8; i++) random()
  // No cat says it twice alike.
  const length = seconds * (.86 + .3 * random()), tune = .95 + .1 * random(), sway = .03 * (random() - .5), shift = .9 + .2 * random()
  if (kind === 'hiss') {
    // A sharp spit, then breath rushing between the teeth. The low rasp
    // at the back of the throat dies away before the teeth close.
    puff(wave, rate, random, { at: 0, attack: .012, decay: 32, length: .13, hertz: 5800 * tune, q: .8, level: .75, rough: .24 })
    puff(wave, rate, random, { at: .008, attack: .046, decay: 5, length: length * .77, hertz: 1550 * tune, q: 1.2, level: .66, rough: .38 })
    yield
    puff(wave, rate, random, { at: .018, attack: .055, decay: 3.8, length: length - .018, hertz: 4200 * tune, q: 1, level: 1, rough: .12 })
    return even(wave, rate, .2 * gain, .8)
  }
  const size = Math.min(wave.length, Math.round(length * rate))
  const tone = path(...pitch), corners = path(...smile), swelling = path(...loud), open = openness[kind], ends = swell(.03, .07)
  const gains = new Float32Array(count + 1), aims = new Float32Array(count + 1)
  const airs = [bandpass(1500, 1.1, rate), bandpass(3300, 1.3, rate)]
  let phase = random(), wander = 0, target = 0, weight = 1, slip = 1
  for (let i = 0; i < size; i++) {
    const p = i / size, bent = p ** shift
    if (i % 2048 === 0) yield
    if (i % 300 === 0) target = random() - .5
    wander += .006 * (target - wander)
    const hertz = tone(bent) * tune * (1 + sway * (2 * p - 1) + .035 * wander + .006 * p * Math.sin(tau * 6.1 * i / rate)) * slip
    const strong = swelling(bent)
    if (i % 48 === 0) {
      const o = open(bent), wide = corners(p)
      // The jaw raises the first resonance, the drawn lips the second.
      const formants = [[560 + 790 * o, 150 + 110 * o, 1], [1500 + 700 * o + 900 * wide, 300, .5 * (.25 + .75 * o)], [4550, 620, .16 * o], [6900, 900, .05 * o]]
      for (let k = 1; k <= count; k++) {
        const f = k * hertz
        let sum = .035
        for (const [centre, width, gain] of formants) sum += gain / (1 + ((f - centre) / width) ** 2)
        // A gentle voice has few overtones, and fewest as it fades.
        aims[k] = f < rate * .45 ? sum * k ** (-.95 - .55 * (1 - strong)) : 0
      }
    }
    phase += hertz / rate
    if (phase >= 1) {
      phase -= 1
      slip = 1 + .009 * (random() - .5)
      weight = 1 - .1 * random()
    }
    let v = 0
    for (let k = 1; k <= count; k++) {
      gains[k] += .03 * (aims[k] - gains[k])
      if (gains[k]) v += gains[k] * Math.sin(tau * phase * k)
    }
    const white = random() * 2 - 1, breath = .16 * airs[0](white) + .1 * airs[1](white)
    let level = strong * ends(p)
    if (roll) level *= .3 + .7 * (.5 + .5 * Math.cos(tau * roll * (1 + .1 * p) * i / rate)) ** 1.4
    wave[i] = level * (v * weight + breath * (.5 + phase))
  }
  yield
  return even(wave, rate, .2 * gain, .8)
}
export function crySound(context, kind, take) {
  // A hiss is three short bursts of noise. If it wasn't prepared on
  // approach, play it with the impact even on a page with no idle time.
  const render = kind === 'hiss' ? atOnce : inSlices
  return render(function* () {
    const wave = yield* cryWave(kind, take), buffer = context.createBuffer(1, wave.length, rate)
    buffer.getChannelData(0).set(wave)
    return buffer
  }())
}

// Quiet, and from where the cat is. A house wall takes most of it away.
export const cryGain = .3, cryRange = 46
export function cryHeard({ x, z, inside }, s, listening) {
  const dx = x - s.x, dz = z - s.z, distance = Math.hypot(dx, dz)
  if (distance > cryRange) return
  const wall = !!inside !== !!listening
  if (inside && wall) return
  return {
    level: cryGain * 5 / (5 + distance) * fade(distance, cryRange) ** .5 * (wall ? .3 : 1),
    pan: distance < .5 ? 0 : .7 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(1.6, distance),
    dull: wall ? 900 : 2200 + 15000 * Math.exp(-distance / 24),
    ...(!inside && { room: 'open', echo: .03 + .16 * clamp(distance / cryRange) }),
  }
}
