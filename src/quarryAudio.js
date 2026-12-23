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

// What works loose in an old house: how strongly each thing leans on its stop
// (mm/s2), its play (mm), how long a knock lasts (s), how well it bounces, and
// the notes it gives as hertz, spread, level and decay.
const sash = {
  lean: 1900, play: 0.7, contact: 0.0005, bounce: 0.44, level: 1,
  notes: [[155, 60, 0.6, 72], [370, 130, 0.75, 98], [810, 260, 0.8, 118], [1480, 420, 0.8, 150], [2600, 700, 0.5, 210]],
}
// Glasses in a cupboard stand on their own weight, close enough to touch.
const glasses = {
  lean: 3100, play: 0.35, contact: 0.0005, bounce: 0.6, level: 0.1,
  notes: [[1750, 700, 0.6, 26], [3300, 900, 0.4, 38], [5100, 1200, 0.16, 60]],
}

// Pushed off its stop by a slow swing of pressure, a loose thing knocks to and
// fro until it settles. A weak swing gives one tap and a strong one a clatter.
function knocks(seconds, swing, { lean, play, bounce }, loose, random) {
  const step = 1 / 6000, hits = [], gap = play * (0.6 + 0.8 * random())
  const sway = [6.5, 9.2, 13.1, 17.6].map(hertz => [2 * Math.PI * hertz * (0.9 + 0.2 * random()), 2 * Math.PI * random()])
  let x = 0, v = 0, force = 0
  for (let i = 0; i < seconds / step; i++) {
    if (i % 12 === 0) {
      const t = i * step
      force = 0
      for (const [w, phase] of sway) force += 0.5 * Math.sin(w * t + phase)
      force *= swing(t) * loose
    }
    if (!x && !v && force <= 1) continue
    v += lean * (force - 1) * step
    x += v * step
    if (x > 0 && x < gap) continue
    const speed = Math.abs(v)
    x = x <= 0 ? 0 : gap
    v *= -bounce
    if (speed > 3) hits.push([i * step, speed / 40])
    else if (!x) v = 0
  }
  return hits
}

function ring(wave, rate, hits, { contact, notes }, random) {
  const push = new Float32Array(wave.length), spans = []
  for (const [t, speed] of hits) {
    // A hard knock is over sooner, which makes it brighter. Putty and old
    // paint take the worst of it.
    const first = Math.round(t * rate), length = Math.max(4, contact * rate * speed ** -0.2)
    const force = 1.5 * speed ** 1.2 / (1 + 0.8 * speed ** 1.2)
    for (let j = 0; j < length && first + j < push.length; j++)
      push[first + j] += force * Math.sin(Math.PI * j / length) * (0.7 + 0.6 * random()) / length
    const last = Math.min(wave.length, first + Math.ceil(rate * 7 / notes[0][3]))
    if (spans.length && spans.at(-1)[1] >= first) spans.at(-1)[1] = last
    else spans.push([first, last])
  }
  for (const [hertz, spread, level, decay] of notes) {
    const w = 2 * Math.PI * (hertz + spread * (random() - 0.5)) / rate, r = Math.exp(-decay / rate)
    const turn = 2 * r * Math.cos(w), fall = r * r, gain = level * Math.sin(w)
    for (const [first, last] of spans)
      for (let j = first, a = 0, b = 0; j < last; j++) {
        const y = turn * a - fall * b + gain * push[j]
        b = a
        a = y
        wave[j] += y * Math.min(1, (last - j) / 60)
      }
  }
}

function panes(context, seconds, drive, { rattle, pan, inside }, random) {
  if (rattle < 0.02) return null
  const rate = 24000, buffer = context.createBuffer(2, Math.ceil(seconds * rate), rate)
  const ears = [buffer.getChannelData(0), buffer.getChannelData(1)]
  const reach = 2.7 * rattle ** 0.5, swing = t => reach * drive(t)
  const things = [sash, sash, sash, sash, ...inside ? [glasses, glasses] : []]
  for (const [i, thing] of things.entries()) {
    const hits = knocks(seconds - 0.2, swing, thing, i ? 0.65 + 0.65 * random() : 1.1, random)
    // The nearest window first, then others along the wall or in the next room.
    const metres = i && thing === sash ? 3 + 13 * random() : 0
    const side = Math.max(-0.8, Math.min(0.8, (i ? 0.5 : 0.9) * pan + (i ? 1.3 : 0.4) * (random() - 0.5)))
    if (!hits.length) continue
    const wave = new Float32Array(buffer.length)
    ring(wave, rate, hits, thing, random)
    const level = 0.1 * rattle ** 0.5 * thing.level / (1 + metres / 5)
    const air = smooth(5200 / (1 + metres / 6), rate), late = Math.round(metres / 343 * rate)
    // One soft reflection from the wall across the yard, or across the room.
    const back = late + Math.round(rate * (inside ? 0.007 + 0.009 * random() : 0.03 + 0.04 * random()))
    let a = 0, b = 0, dull = 0
    for (let j = 0; j < wave.length; j++) {
      a += air * (wave[j] - a)
      b += air * (a - b)
      dull += 0.2 * (b - dull)
      if (j + late < wave.length) {
        ears[0][j + late] += level * (1 - side) * b
        ears[1][j + late] += level * (1 + side) * b
      }
      if (j + back < wave.length) {
        ears[0][j + back] += 0.3 * level * (1 + side) * dull
        ears[1][j + back] += 0.3 * level * (1 - side) * dull
      }
    }
  }
  for (const ear of ears)
    for (let j = 1; j <= 400; j++) ear[ear.length - j] *= (j - 1) / 400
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
  // The walker may turn or go indoors before any of this is heard.
  return { boom, panes: now => panes(context, Math.min(3.4, seconds), drive, now, random) }
}
