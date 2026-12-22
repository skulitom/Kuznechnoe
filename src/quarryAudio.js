import { groundSwell } from './quarry.js'

const slice = 1 / 250
const smooth = (hertz, rate) => 1 - Math.exp(-2 * Math.PI * hertz / rate)

// Production shots fire their holes a few hundredths of a second apart, so
// even at the pit the sound is a ragged roll rather than one bang.
function firing(random) {
  const holes = [], count = 30 + Math.floor(random() * 16)
  let t = 0.012
  for (let i = 0; i < count; i++) {
    holes.push([t, (0.45 + 0.55 * random()) * (1 - 0.6 * (i / count) ** 1.5)])
    t += 0.015 + 0.021 * random() + (i % 11 === 10 ? 0.03 + 0.05 * random() : 0)
  }
  return holes
}

// Loose sashes tap their frames as slow pressure swings push them to and
// fro. Panes are damped by their putty, so each tap is a dull, short tick.
function panes(context, seconds, drive, { rattle, pan }, random) {
  if (rattle < 0.02) return null
  const rate = 24000, buffer = context.createBuffer(2, Math.ceil(seconds * rate), rate)
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
  const tick = new Float32Array(rate * 0.07)
  for (let pane = 0; pane < 4; pane++) {
    const modes = [[205, 90, 0.75, 75], [720, 400, 1, 125], [1650, 800, 0.4, 210], [2900, 1100, 0.13, 340]]
      .map(([low, spread, level, decay]) => [2 * Math.PI * (low + spread * random()) / rate, level, decay / rate])
    let scrape = 0
    for (let j = 0; j < tick.length; j++) {
      scrape += 0.3 * (random() * 2 - 1 - scrape)
      tick[j] = 0.5 * scrape * Math.exp(-0.018 * j)
      for (const [w, level, decay] of modes) tick[j] += 0.4 * level * Math.sin(w * j) * Math.exp(-decay * j)
      tick[j] *= Math.min(1, j / 14) * Math.min(1, (tick.length - 1 - j) / 200)
    }
    const sway = 9 + 7 * random(), slack = 0.26 + 0.3 * random()
    const near = pane ? 0.25 + 0.45 * random() : 1
    const side = Math.max(-0.8, Math.min(0.8, 0.5 * pan + 0.7 * (random() - 0.5)))
    const strike = (t, level) => {
      const first = Math.round(t * rate)
      for (let j = 0; j < tick.length && first + j < left.length; j++) {
        left[first + j] += level * (1 - side) * tick[j]
        right[first + j] += level * (1 + side) * tick[j]
      }
    }
    for (let t = random() / sway; t < seconds - 0.1; t += (0.33 + 0.34 * random()) / sway) {
      const push = drive(t) * (0.6 + 0.7 * random())
      if (push < slack) continue
      const level = 0.3 * rattle * near * (push - slack)
      strike(t, level)
      strike(t + 0.004 + 0.011 * random(), level * (0.25 + 0.4 * random()))
    }
  }
  return buffer
}

// Felt more than heard: a dull murmur under the feet, stronger indoors.
export function groundRoll(context, event, random = Math.random) {
  const { distance, strength, inside } = event
  const rate = 8000, seconds = 2.2 + distance / 1500
  const roll = context.createBuffer(1, Math.ceil(seconds * rate), rate)
  const wave = roll.getChannelData(0)
  const k = smooth(42, rate), floor = smooth(16, rate)
  let a = 0, b = 0, c = 0, drift = 0
  for (let i = 0; i < wave.length; i++) {
    a += k * (random() * 2 - 1 - a)
    b += k * (a - b)
    c += k * (b - c)
    drift += floor * (c - drift)
    wave[i] = (inside ? 2.2 : 1.1) * strength * groundSwell(i / rate, distance) * (c - drift) *
      Math.min(1, (wave.length - 1 - i) / 2000)
  }
  // The ground alone only stirs the loosest windows.
  const drive = t => 0.62 * groundSwell(t, distance)
  return { roll, panes: panes(context, seconds, drive, event, random) }
}

// Air and trees strip the crack from a distant shot and stretch out the rest.
// What reaches town is a muffled roll, with slow echoes off the ridges.
export function quarryReport(context, event, random = Math.random) {
  const { distance, strength } = event
  const rate = 12000, seconds = 4.6 + distance / 1100
  const frames = Math.ceil(seconds / slice) + 1
  const boom = context.createBuffer(2, Math.ceil(seconds * rate), rate)
  const left = boom.getChannelData(0), right = boom.getChannelData(1)

  // Follow energy in 4 ms slices, first for the shot itself.
  const shot = new Float32Array(frames), echo = new Float32Array(frames)
  const pulses = new Float32Array(left.length)
  const rise = 0.006 + distance / 60000, spread = 0.018 + distance / 34000
  let length = 0
  for (const [at, charge] of firing(random)) {
    // The nearest holes are heard first, but the roll still takes a moment
    // to build after two kilometres of wind and uneven ground.
    const level = charge * (0.3 + 0.7 * Math.min(1, at / (0.02 + distance / 9000)))
    // A few crossing paths blur every hole into the next.
    for (let path = 0; path < 4; path++) {
      const late = path * random() * (0.004 + distance / 70000)
      pulses[Math.round((at + rise + late) * rate)] += level * (path ? 1.5 * random() - 1 : 1)
    }
    for (let j = Math.ceil(at / slice); j < frames; j++) {
      const t = j * slice - at
      const energy = level * level * Math.min(1, t / rise) * Math.exp(-t / spread)
      if (t > rise && energy < 0.0004) break
      shot[j] += energy
      length = Math.max(length, j + 1)
    }
  }
  // Then for all the longer ways round: scattering from the forest and a few
  // broad reflections, each later one weaker and more drawn out.
  const response = new Float32Array(frames)
  const linger = 0.42 + distance / 5200
  for (let j = 0; j < frames; j++) response[j] = 0.0026 * Math.min(1, j * slice / 0.12) * Math.exp(-j * slice / linger)
  for (let i = 0, at = 0.45 + 0.3 * random(); i < 6; i++, at += 0.3 + 0.55 * random()) {
    const width = 0.05 + 0.055 * at, level = 0.0095 * (0.4 + 0.6 * random()) * Math.exp(-at / (linger * 1.5))
    for (let j = 0; j < frames; j++) response[j] += level * Math.exp(-(((j * slice - at) / width) ** 2))
  }
  for (let i = 0; i < length; i++)
    for (let j = i; j < frames; j++) echo[j] += shot[i] * response[j - i]

  // Both ears hear the shot through the same air. Echoes come from all round.
  const clear = Math.min(1800, 1050 * (458 / distance) ** 0.8)
  const direct = smooth(clear, rate), sub = smooth(55, rate), floor = smooth(17, rate)
  const front = new Float32Array(left.length)
  let a = 0, b = 0, c = 0, low = 0, peak = 0
  for (let i = 0; i < front.length; i++) {
    const at = i / rate / slice, j = at | 0
    const now = Math.sqrt(shot[j] + (shot[j + 1] - shot[j]) * (at - j))
    a += direct * (6 * pulses[i] + (random() * 2 - 1) * now - a)
    b += direct * (a - b)
    c += direct * (b - c)
    low += sub * (c - low)
    front[i] = c + 0.8 * low
  }
  for (const wave of [left, right]) {
    let haze = 0, drift = 0
    a = b = c = low = 0
    for (let i = 0; i < wave.length; i++) {
      const at = i / rate / slice, j = at | 0
      const late = Math.sqrt(echo[j] + (echo[j + 1] - echo[j]) * (at - j))
      // The longer the way round, the duller the echo.
      if (i % 240 === 0) haze = smooth(Math.max(80, 0.72 * clear * Math.exp(-i / rate / 3.5)), rate)
      a += haze * ((random() * 2 - 1) * late - a)
      b += haze * (a - b)
      c += haze * (b - c)
      low += sub * (c - low)
      const v = front[i] + 1.7 * (c + 0.7 * low)
      drift += floor * (v - drift)
      wave[i] = (v - drift) * Math.min(1, (wave.length - 1 - i) / (0.8 * rate))
      peak = Math.max(peak, Math.abs(wave[i]))
    }
  }
  const level = 0.44 * strength ** 0.32 / peak
  for (const wave of [left, right])
    for (let i = 0; i < wave.length; i++) wave[i] *= level

  let most = 0
  for (const energy of shot) most = Math.max(most, energy)
  const drive = t => Math.sqrt((shot[Math.round(t / slice)] + echo[Math.round(t / slice)]) / most)
  return { boom, panes: panes(context, Math.min(3.4, seconds), drive, event, random) }
}
