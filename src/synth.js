// Small parts for sounds drawn sample by sample. Everything here is original
// and needs no download, so it also plays in the offline edition.
export const tau = 2 * Math.PI

const clamp = x => Math.max(0, Math.min(1, x))

// A seeded generator keeps each take the same between visits and tests.
export function dice(seed) {
  let state = seed >>> 0
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function draw(context, seconds, rate, paint) {
  const buffer = context.createBuffer(1, Math.ceil(seconds * rate), rate)
  paint(buffer.getChannelData(0), rate)
  return buffer
}

// Resonant filter, after the Audio EQ Cookbook. Unity gain at the centre.
export function bandpass(hertz, q, rate) {
  const w = tau * Math.min(hertz, rate * 0.45) / rate
  const alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha
  const gain = alpha / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - alpha) / a0
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return x => {
    const y = gain * (x - x2) - a1 * y1 - a2 * y2
    x2 = x1
    x1 = x
    y2 = y1
    return y1 = y
  }
}

// Filtered noise that swells and dies away. Decay is in nepers per second.
export function puff(wave, rate, random, { at, attack, decay, length, hertz, q = 0.7, level, rough = 0 }) {
  const first = Math.round(at * rate), count = Math.min(wave.length - first, Math.round(length * rate))
  // Twice through the filter, or the skirts turn everything into hiss.
  const narrow = bandpass(hertz, q, rate), again = bandpass(hertz, q, rate)
  let grit = 1, next = 0
  for (let j = 0; j < count; j++) {
    const t = j / rate
    // Rough surfaces catch and slip instead of hissing evenly.
    if (rough && j >= next) {
      next = j + rate * (0.0015 + 0.006 * random())
      grit = 1 - rough + rough * 2.4 * random() ** 3
    }
    const rise = Math.min(1, t / attack)
    const fall = t > attack ? Math.exp(-decay * (t - attack)) : 1
    const end = Math.min(1, (count - j) / (0.01 * rate))
    wave[first + j] += level * grit * rise * rise * fall * end * again(narrow(random() * 2 - 1))
  }
}

// A struck object: [hertz, level, decay] for each way that it rings.
export function strike(wave, rate, random, { at, modes, level, soft = 0.0008 }) {
  const first = Math.round(at * rate)
  for (const [hertz, gain, decay] of modes) {
    const w = tau * hertz * (0.985 + 0.03 * random()) / rate, phase = random() * 0.6
    const count = Math.min(wave.length - first, Math.ceil(7 / decay * rate))
    for (let j = 0; j < count; j++) {
      const t = j / rate
      wave[first + j] += level * gain * Math.min(1, t / soft) * Math.exp(-decay * t) * Math.sin(w * j + phase)
    }
  }
}

// Many tiny impacts, as in gravel, dry leaves or spilling water. Each is a
// scrap of noise. A pure tone this short would sound like a drop of water.
export function grains(wave, rate, random, { at, length, count, low, high, level, decay, bias = 1 }) {
  for (let i = 0; i < count; i++) {
    const first = Math.round((at + length * random() ** bias) * rate)
    const body = bandpass(low * (high / low) ** random(), 0.8, rate)
    const fall = Math.exp(-decay * (0.8 + 0.9 * random()) / rate)
    let envelope = level * (0.15 + 0.85 * random() ** 3) * 1.8
    const end = envelope * 0.002
    for (let j = first; j < wave.length && envelope > end; j++) {
      wave[j] += body(envelope * (2 * random() - 1))
      envelope *= fall
    }
  }
}

// Set the balance of a sound directly: its level in decibels in each octave
// from 40 Hz to 16 kHz. Recorded steps on dry ground are strongest between
// 250 and 1000 Hz. Too much below that booms and too much above it splashes.
export const octaves = [71, 180, 360, 720, 1440, 2830, 5600, 11000]
export function balance(wave, rate, levels) {
  const source = wave.slice()
  wave.fill(0)
  for (const [b, hertz] of octaves.entries()) {
    const once = bandpass(hertz, 1.4, rate), twice = bandpass(hertz, 1.4, rate)
    const band = new Float32Array(wave.length)
    let sum = 0
    for (let i = 0; i < wave.length; i++) sum += (band[i] = twice(once(source[i]))) ** 2
    if (!sum) continue
    const gain = 10 ** (levels[b] / 20) / Math.sqrt(sum)
    for (let i = 0; i < wave.length; i++) wave[i] += gain * band[i]
  }
  return wave
}

// Two things meeting. Contact shakes every pitch at once, and the high ones
// die first, so a bright knock leaves a dull tail. The balance is in decibels
// for each octave, and decay is that of the lowest notes, per second.
const spread = 1.1
export function impact(wave, rate, random, { at, level, balance, decay, tilt = 0.5 }) {
  const first = Math.round(at * rate)
  for (const [b, hertz] of octaves.entries()) {
    const body = bandpass(hertz, spread, rate), slow = decay * (hertz / 180) ** tilt
    // Even out how much noise each octave lets through.
    const gain = level * 10 ** (balance[b] / 20) / Math.sqrt(Math.PI * hertz / spread / rate / 3)
    const quick = Math.exp(-5 * slow / rate), rest = Math.exp(-slow / rate)
    let knock = 0.72 * gain, tail = 0.28 * gain
    for (let j = first; j < wave.length && tail > 0.0015 * level; j++) {
      wave[j] += body((knock + tail) * (random() * 2 - 1))
      knock *= quick
      tail *= rest
    }
  }
}

// A dry hinge or board sticks and slips. The slips are uneven, some fail to
// come at all, and each one is a tiny scrape that the wood or metal colours.
export function creak(wave, rate, random, { at, length, from, to, hertz, level, q = 5 }) {
  const first = Math.round(at * rate), count = Math.min(wave.length - first, Math.round(length * rate))
  const bodies = hertz.map(h => bandpass(h * (0.93 + 0.14 * random()), q, rate))
  let phase = 0, pace = 1, scrape = 0
  for (let j = 0; j < count; j++) {
    const p = j / count
    phase += (from + (to - from) * p) * pace / rate
    if (phase >= 1) {
      phase -= 1
      pace = Math.max(0.45, Math.min(1.8, pace + 0.7 * (random() - 0.5)))
      scrape = random() < 0.2 ? 0 : 0.3 + random() ** 2
    }
    scrape *= 0.985
    let sum = 0
    const push = (scrape + 0.03) * (random() * 2 - 1)
    for (const body of bodies) sum += body(push * q)
    wave[first + j] += level * Math.sin(Math.PI * p) ** 0.7 * sum
  }
}

// A throat: a buzzing source whose overtones are shaped by a few resonances.
// No two cycles of a real one are alike. Rough throats skip and double them,
// breath rushes past in time with them, and the mouth moves as it calls.
export function* voice(wave, rate, random, { at, length, pitch, level, formants, count = 12, rough = 0, breath = 0, mouth = () => 1 }) {
  const first = Math.round(at * rate), size = Math.min(wave.length - first, Math.round(length * rate))
  const gains = new Float32Array(count + 1)
  const air = formants.map(([hertz, width]) => bandpass(hertz, hertz / width, rate))
  let phase = random(), wander = 0, target = 0, slip = 1, weight = 1, odd = false
  for (let i = 0; i < size; i++) {
    const p = i / size
    if (i % 2048 === 0) yield
    if (i % 240 === 0) target = random() - 0.5
    wander += 0.008 * (target - wander)
    const hertz = pitch(p) * (1 + 0.05 * wander) * slip
    if (i % 48 === 0) {
      const open = mouth(p)
      for (let k = 1; k <= count; k++) {
        const f = k * hertz
        let sum = 0.03
        for (const [centre, width, gain] of formants) sum += gain / (1 + ((f - centre * open) / width) ** 2)
        gains[k] = f < rate * 0.45 ? sum / k ** 0.6 : 0
      }
    }
    phase += hertz / rate
    if (phase >= 1) {
      phase -= 1
      odd = !odd
      slip = 1 + (0.012 + 0.07 * rough) * (random() * 2 - 1)
      weight = 1 - rough * (0.75 * random() + (odd ? 0.25 : 0))
    }
    let v = 0
    for (let k = 1; k <= count; k++) if (gains[k]) v += gains[k] * Math.sin(tau * phase * k)
    v *= weight
    if (breath) {
      const white = (random() * 2 - 1) * (0.5 + phase)
      for (const filter of air) v += breath * 4 * filter(white)
    }
    wave[first + i] += level(p) * v
  }
}
// Shapes over the length of a note, with p running from 0 to 1.
export const swell = (rise, fall) => p => Math.min(1, p / rise) * Math.min(1, (1 - p) / fall)
export const path = (...points) => p => {
  let i = 1
  while (i < points.length - 1 && p > points[i][0]) i++
  const [a, u] = points[i - 1], [b, v] = points[i], t = clamp((p - a) / (b - a))
  return u + (v - u) * t * t * (3 - 2 * t)
}

// Remove any offset, open and close on silence, and set the peak.
export function finish(wave, rate, peak, open = 0.001, close = 0.012) {
  let mean = 0, most = 0
  for (const v of wave) mean += v
  mean /= wave.length
  const last = wave.length - 1
  for (let i = 0; i <= last; i++) {
    wave[i] = (wave[i] - mean) * Math.min(1, i / (open * rate), (last - i) / (close * rate))
    most = Math.max(most, Math.abs(wave[i]))
  }
  if (most) for (let i = 0; i <= last; i++) wave[i] *= peak / most
  return wave
}

// Bring takes of one sound to the same loudness, by their loudest 50 ms.
export function even(wave, rate, loud, ceiling = 0.98) {
  finish(wave, rate, 1)
  const span = Math.round(rate * 0.05)
  let sum = 0, most = 0
  for (let i = 0; i < wave.length; i++) {
    sum += wave[i] ** 2 - (i >= span ? wave[i - span] ** 2 : 0)
    most = Math.max(most, sum)
  }
  const gain = Math.min(ceiling, loud / Math.sqrt(most / span))
  for (let i = 0; i < wave.length; i++) wave[i] *= gain
  return wave
}

// Overlap the two ends of a texture so that it can repeat without a seam.
export function seamless(source, length) {
  const blend = source.length - length, wave = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const f = Math.min(1, i / blend)
    wave[i] = source[i] * Math.sqrt(f) + (i < blend ? source[length + i] * Math.sqrt(1 - f) : 0)
  }
  return wave
}

// Quiet sounds pass through this untouched. When several loud ones meet, the
// tops are rounded off instead of clipping. The curve covers inputs up to 2.
export const limitRange = 2, limitKnee = 0.72
export const limited = x => {
  const size = Math.abs(x), room = 1 - limitKnee
  return size <= limitKnee ? x : Math.sign(x) * (limitKnee + room * Math.tanh((size - limitKnee) / room))
}
export function limitCurve(points = 8193) {
  return Float32Array.from({ length: points }, (_, i) => limited(limitRange * (2 * i / (points - 1) - 1)))
}

// The tail of a space, as seen by a convolver. Early taps give its size.
export function space(context, { seconds, decay, taps, dull, seed }) {
  const rate = context.sampleRate ?? 48000, random = dice(seed)
  const buffer = context.createBuffer(2, Math.ceil(seconds * rate), rate)
  for (let ear = 0; ear < 2; ear++) {
    const wave = buffer.getChannelData(ear)
    let low = 0
    for (let i = 0; i < wave.length; i++) {
      const t = i / rate
      // High notes are lost first, so the tail grows darker.
      const k = 1 - Math.exp(-tau * dull * Math.exp(-1.6 * t / seconds) / rate)
      low += k * (random() * 2 - 1 - low)
      wave[i] = low * Math.exp(-decay * t) * Math.min(1, t / taps.at(-1)) *
        Math.min(1, (wave.length - 1 - i) / (0.05 * rate))
    }
    for (const tap of taps) {
      const at = Math.round(tap * (0.93 + 0.14 * random()) * rate), gain = 0.9 * Math.exp(-decay * tap)
      for (let j = 0; j < 40; j++) wave[at + j] += gain * Math.exp(-j / 9) * (random() * 2 - 1)
    }
  }
  return buffer
}
