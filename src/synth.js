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

// Many tiny impacts, as in gravel, dry leaves or spilling water.
export function grains(wave, rate, random, { at, length, count, low, high, level, decay, bias = 1 }) {
  for (let i = 0; i < count; i++) {
    const start = at + length * random() ** bias
    const hertz = low * (high / low) ** random()
    const gain = level * (0.15 + 0.85 * random() ** 3)
    const w = tau * hertz / rate, fall = Math.exp(-decay * (0.6 + 0.8 * random()) / rate)
    const first = Math.round(start * rate)
    let envelope = gain
    for (let j = first; j < wave.length && envelope > gain * 0.002; j++) {
      wave[j] += envelope * Math.min(1, (j - first) / 6) * (Math.sin(w * (j - first)) + 0.7 * (random() - 0.5))
      envelope *= fall
    }
  }
}

// A sticking hinge or board. Each slip rings the wood or metal around it.
export function creak(wave, rate, random, { at, length, from, to, hertz, level, q = 9 }) {
  const first = Math.round(at * rate), count = Math.min(wave.length - first, Math.round(length * rate))
  const bodies = hertz.map(h => bandpass(h, q, rate))
  let phase = 0, wander = 0, target = 0
  for (let j = 0; j < count; j++) {
    const p = j / count
    if (j % 700 === 0) target = random() - 0.5
    wander += 0.0015 * (target - wander)
    phase += (from + (to - from) * p) * (1 + 0.7 * wander) / rate
    let kick = 0
    if (phase >= 1) {
      phase -= 1
      kick = 0.6 + 0.8 * random()
    }
    let sum = 0
    for (const body of bodies) sum += body(kick * q)
    wave[first + j] += level * Math.sin(Math.PI * p) ** 0.7 * sum
  }
}

// A throat: a buzzing source whose overtones are shaped by a few resonances.
export function* voice(wave, rate, random, { at, length, pitch, level, formants, count = 12, rough = 0, growl = 60, breath = 0 }) {
  const first = Math.round(at * rate), size = Math.min(wave.length - first, Math.round(length * rate))
  const gains = new Float32Array(count + 1)
  const air = formants.map(([hertz, width]) => bandpass(hertz, hertz / width, rate))
  let phase = random(), wander = 0, target = 0, noise = 0
  for (let i = 0; i < size; i++) {
    const p = i / size
    if (i % 2048 === 0) yield
    if (i % 240 === 0) target = random() - 0.5
    wander += 0.008 * (target - wander)
    const hertz = pitch(p) * (1 + 0.035 * wander)
    if (i % 48 === 0) {
      for (let k = 1; k <= count; k++) {
        const f = k * hertz
        let sum = 0.05
        for (const [centre, width, gain] of formants) sum += gain / (1 + ((f - centre) / width) ** 2)
        gains[k] = f < rate * 0.45 ? sum / k ** 0.6 : 0
      }
    }
    phase += hertz / rate
    let v = 0
    for (let k = 1; k <= count; k++) if (gains[k]) v += gains[k] * Math.sin(tau * phase * k)
    if (breath) {
      const white = random() * 2 - 1
      noise = 0
      for (const filter of air) noise += filter(white)
      v += breath * 4 * noise
    }
    if (rough) v *= 1 - rough * (0.5 + 0.5 * Math.sin(tau * growl * i / rate + 5 * wander))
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
