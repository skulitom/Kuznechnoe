import { bandpass, dice, finish, grains, path, puff, strike, swell, tau, voice } from './synth.js'
import { clamp, fade, nearest, outline } from './nearby.js'
import { inSlices } from './frameBudget.js'
import { raining } from './conditions.js'
import { churchPoint } from './churchPlan.js'

// Life beyond the next street: dogs, birds, the railway and the ice. Every
// call has a real place on the map, so it comes from the right direction and
// grows duller and quieter with distance.
const centre = points => [
  points.reduce((sum, p) => sum + p[0], 0) / points.length,
  points.reduce((sum, p) => sum + p[1], 0) / points.length,
]
const homes = new Set(['house', 'detached', 'bungalow'])
const bright = new Set(['morning', 'daytime'])

export function callSites(data) {
  const yards = data.buildings.filter(([, , type]) => homes.has(type)).map(([, p]) => centre(p))
  const flats = data.buildings.filter(([, , type]) => type === 'apartments').map(([, p]) => centre(p))
  for (const [kind, p] of data.areas) if (kind === 7) yards.push(centre(p))
  // One point every 300 m along the through line, away from the sidings.
  const line = []
  for (const [points, platform] of data.rails) {
    if (platform) continue
    let left = 150
    const length = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0)
    if (length < 1900) continue
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], dx = points[i][0] - a, dz = points[i][1] - b, size = Math.hypot(dx, dz)
      for (; left <= size; left += 300) line.push([a + dx * left / size, b + dz * left / size])
      left -= size
    }
  }
  return {
    yards, flats, line,
    woods: data.areas.filter(([kind]) => kind === 1 || kind === 9).map(([, p]) => outline(p)),
    lakes: data.lakes.filter(([, p]) => p.length > 9).map(([, p]) => outline(p)),
    church: [churchPoint(-10, 0)],
  }
}

const between = (random, low, high) => low + (high - low) * random()
function pick(points, x, z, near, far, random) {
  const heard = points.filter(p => {
    const d = Math.hypot(p[0] - x, p[1] - z)
    return d >= near && d <= far
  })
  return heard[Math.floor(random() * heard.length)]
}
function around(x, z, near, far, random) {
  const angle = tau * random(), d = between(random, near, far)
  return [x + d * Math.cos(angle), z + d * Math.sin(angle)]
}
function inWoods({ woods }, x, z, near, far, random) {
  for (let i = 0; i < 6; i++) {
    const p = around(x, z, near, far, random)
    if (nearest(woods, ...p, 1, true).strength === 1) return p
  }
}
function overWater({ lakes }, x, z, reach, random) {
  const { strength, distance = 0, dx = 0, dz = 0 } = nearest(lakes, x, z, reach, true)
  if (!strength) return
  for (let i = 0; i < 8; i++) {
    const p = around(x, z, 25, 60 + distance * 1.6, random)
    if (nearest(lakes, ...p, 1, true).strength === 1) return p
  }
  // Fall back to the nearest bank.
  return [x + dx, z + dz]
}

// gap: seconds between calls. ref: metres at which the level has halved.
// Calls that repeat list how many times, and how far apart in seconds.
export const calls = {
  dog: {
    gain: 0.3, ref: 95, range: 720, takes: 3, repeat: [2, 6], every: [0.42, 1.1],
    gap: s => s.timeOfDay === 'night' ? 95 : s.timeOfDay === 'evening' ? 60 : 85,
    when: s => s.weather !== 'thunderstorm',
    site: ({ yards }, s, random) => pick(yards, s.x, s.z, 40, 700, random),
  },
  cock: {
    gain: 0.24, ref: 120, range: 700, takes: 2, repeat: [1, 2], every: [4.5, 9],
    gap: s => s.timeOfDay === 'morning' ? 34 : 210,
    when: s => bright.has(s.timeOfDay) && !raining(s.weather),
    site: ({ yards }, s, random) => pick(yards, s.x, s.z, 60, 680, random),
  },
  cuckoo: {
    gain: 0.2, ref: 130, range: 640, takes: 1, repeat: [4, 12], every: [1.16, 1.24], steady: true,
    gap: s => s.timeOfDay === 'morning' ? 42 : 70,
    when: s => s.season < 2 && s.timeOfDay !== 'night' && !raining(s.weather) && s.weather !== 'snow',
    site: (sites, s, random) => inWoods(sites, s.x, s.z, 90, 420, random),
  },
  woodpecker: {
    gain: 0.23, ref: 80, range: 380, takes: 3, repeat: [1, 3], every: [3.5, 8],
    gap: s => s.season === 0 ? 38 : 80,
    when: s => s.season !== 2 && bright.has(s.timeOfDay) && !raining(s.weather),
    site: (sites, s, random) => inWoods(sites, s.x, s.z, 35, 240, random),
  },
  crow: {
    gain: 0.21, ref: 80, range: 420, takes: 3, repeat: [2, 4], every: [0.55, 0.85],
    gap: s => s.season === 1 ? 110 : 46,
    when: s => s.timeOfDay !== 'night' && !raining(s.weather),
    site: (_, s, random) => around(s.x, s.z, 45, 300, random),
  },
  tit: {
    gain: 0.1, ref: 38, range: 150, takes: 2, repeat: [1, 3], every: [1.6, 3.4],
    gap: s => s.season === 3 ? 30 : 44,
    when: s => (s.season === 3 || s.season === 0) && bright.has(s.timeOfDay) && !raining(s.weather),
    site: (_, s, random) => around(s.x, s.z, 12, 70, random),
  },
  bullfinch: {
    gain: 0.085, ref: 34, range: 130, takes: 2, repeat: [2, 5], every: [1.9, 3.6],
    gap: () => 52,
    when: s => s.season === 3 && s.timeOfDay !== 'night' && s.weather !== 'thunderstorm' && s.weather !== 'rain',
    site: (_, s, random) => around(s.x, s.z, 10, 55, random),
  },
  gull: {
    gain: 0.2, ref: 95, range: 460, takes: 3, repeat: [2, 6], every: [0.4, 0.8],
    gap: () => 34,
    when: s => s.season !== 3 && s.timeOfDay !== 'night' && s.weather !== 'thunderstorm',
    site: (sites, s, random) => overWater(sites, s.x, s.z, 170, random),
  },
  swift: {
    gain: 0.1, ref: 60, range: 260, takes: 2, repeat: [1, 3], every: [1.2, 3], passing: true,
    gap: s => s.timeOfDay === 'evening' ? 24 : 40,
    when: s => s.season === 1 && s.timeOfDay !== 'night' && !raining(s.weather),
    site: ({ flats }, s, random) => pick(flats, s.x, s.z, 0, 170, random),
  },
  mosquito: {
    gain: 0.035, ref: 9, range: 40, takes: 2, repeat: [1, 1], every: [1, 1], passing: true,
    gap: () => 55,
    when: s => s.season === 1 && (s.timeOfDay === 'evening' || s.timeOfDay === 'night') &&
      !raining(s.weather) && !s.swimming,
    site: ({ woods, lakes }, s, random) =>
      (nearest(woods, s.x, s.z, 12, true).strength || nearest(lakes, s.x, s.z, 30, true).strength) &&
      around(s.x, s.z, 0.6, 2, random) || undefined,
  },
  bell: {
    gain: 0.3, ref: 210, range: 1500, takes: 1, repeat: [5, 9], every: [2.3, 2.3], steady: true,
    gap: () => 330,
    when: s => s.timeOfDay === 'morning' || s.timeOfDay === 'evening',
    site: ({ church }) => church[0],
  },
  // Far enough down the line that no train should be in sight.
  train: {
    gain: 0.42, ref: 620, range: 4200, takes: 2, repeat: [1, 1], every: [1, 1], passing: true,
    gap: s => s.timeOfDay === 'night' ? 190 : 260,
    when: () => true,
    site: ({ line }, s, random) => pick(line, s.x, s.z, 900, 2600, random),
  },
  ice: {
    gain: 0.27, ref: 120, range: 520, takes: 4, repeat: [1, 3], every: [0.8, 4],
    gap: s => s.timeOfDay === 'night' || s.timeOfDay === 'evening' ? 26 : 44,
    when: s => s.season === 3 && !raining(s.weather),
    site: (sites, s, random) => overWater(sites, s.x, s.z, 130, random),
  },
}
export const callKinds = Object.keys(calls)

// Level, balance and tone of a call from one place on the map.
export function hearing(kind, [x, z], s) {
  const { gain, ref, range } = calls[kind]
  const dx = x - s.x, dz = z - s.z, distance = Math.hypot(dx, dz)
  return {
    distance,
    level: gain * ref / (ref + distance) * fade(distance, range) ** 0.5,
    pan: 0.8 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(4, distance),
    // Air and trees strip the top from a far-off sound.
    dull: 1200 + 13000 * Math.exp(-distance / 210),
    echo: 0.12 + 0.5 * clamp(distance / 420),
  }
}

// Decide what is heard next, on the simulation clock. Changing the season or
// the time of day drops a wait that belonged to the old conditions.
export function callWatch(data, random = Math.random) {
  const sites = callSites(data), due = new Map()
  let previous, setting
  return (time, s) => {
    const now = [s.season, s.weather, s.timeOfDay].join()
    if (now !== setting || previous == null || Math.abs(time - previous) > 2) {
      due.clear()
      setting = now
    }
    previous = time
    const events = []
    for (const kind of callKinds) {
      const call = calls[kind]
      if (!call.when(s)) continue
      if (!due.has(kind)) {
        // Nobody should wait minutes for the first sign of life.
        due.set(kind, time + 3 + call.gap(s) * between(random, 0.08, 0.7))
        continue
      }
      if (time < due.get(kind)) continue
      due.set(kind, time + call.gap(s) * between(random, 0.55, 1.6))
      const site = call.site(sites, s, random)
      if (!site) continue
      const heard = hearing(kind, site, s)
      if (heard.level < 0.004) continue
      const count = Math.round(between(random, ...call.repeat)), times = []
      let delay = 0, take = Math.floor(random() * call.takes)
      for (let i = 0; i < count; i++) {
        times.push({ delay, take, level: call.steady ? 1 : between(random, 0.7, 1) })
        delay += between(random, ...call.every)
        // The same dog barks again. Other callers vary between takes.
        if (kind !== 'dog') take = (take + 1) % call.takes
      }
      events.push({ kind, site, ...heard, times, passing: !!call.passing, rate: call.steady ? 1 : between(random, 0.94, 1.07) })
    }
    return events
  }
}

const rate = 24000
const takes = {
  *dog(w, r, take) {
    // A yard dog, a big one on a chain and a small one behind a fence.
    const size = [1, 0.66, 1.55][take]
    yield* voice(w, rate, r, {
      at: 0.004, length: 0.2 / size ** 0.4, count: 14, level: swell(0.07, 0.55), breath: 0.32, rough: 0.35, growl: 74,
      pitch: path([0, 340 * size], [0.2, 610 * size], [1, 270 * size]),
      formants: [[780 * size ** 0.4, 260, 1], [1650 * size ** 0.4, 420, 0.7], [2900, 700, 0.25]],
    })
  },
  *cock(w, r, take) {
    const size = 1 + 0.12 * take
    let at = 0.01
    for (const [length, from, top, to, level] of [[0.17, 520, 610, 560, 0.55], [0.15, 640, 720, 690, 0.7], [0.3, 760, 910, 850, 0.9], [1.05, 800, 930, 520, 1]]) {
      const loud = swell(0.12, 0.3)
      yield* voice(w, rate, r, {
        at, length, count: 9, level: p => level * loud(p), breath: 0.12, rough: 0.2, growl: 92,
        pitch: path([0, from * size], [0.25, top * size], [0.7, (top + to) / 2 * size], [1, to * size]),
        formants: [[1150, 420, 1], [2300, 600, 0.8], [3700, 800, 0.35]],
      })
      at += length + 0.045
    }
  },
  *cuckoo(w, r) {
    for (const [at, length, hertz, level] of [[0.01, 0.17, 668, 1], [0.35, 0.27, 548, 0.86]])
      yield* voice(w, rate, r, {
        at, length, count: 3, breath: 0.03, level: p => level * swell(0.2, 0.45)(p),
        pitch: path([0, hertz * 0.96], [0.2, hertz], [1, hertz * 0.975]), formants: [[600, 260, 1]],
      })
  },
  *woodpecker(w, r, take) {
    const log = [1, 0.78, 1.24][take], count = 13 + 3 * take
    let at = 0.01
    for (let i = 0; i < count; i++) {
      yield
      strike(w, rate, r, {
        at, level: 0.9 * Math.min(1, 0.5 + i / 5) * (1 - 0.55 * i / count), soft: 0.0005,
        modes: [[610 * log, 1, 88], [1130 * log, 0.8, 120], [1980 * log, 0.4, 190], [3100 * log, 0.15, 260]],
      })
      at += 0.053 - 0.0009 * i
    }
  },
  *crow(w, r, take) {
    yield* voice(w, rate, r, {
      at: 0.005, length: [0.34, 0.42, 0.28][take], count: 18, breath: 0.6, rough: 0.75, growl: 68 + 9 * take, level: swell(0.16, 0.4),
      pitch: path([0, 420 + 25 * take], [0.3, 505 + 25 * take], [1, 375]),
      formants: [[1250, 330, 1], [1900, 480, 0.6], [3100, 800, 0.28]],
    })
  },
  *tit(w, r, take) {
    // The saw-sharpening song of the great tit, or its shorter winter call.
    const notes = take ? [[0, 0.07, 5200], [0.1, 0.07, 5100], [0.21, 0.16, 3500], [0.4, 0.16, 3450]]
      : Array.from({ length: 8 }, (_, i) => [i * 0.155, i % 2 ? 0.075 : 0.1, i % 2 ? 3650 : 4700])
    for (const [at, length, hertz] of notes) yield* voice(w, rate, r, {
      at: 0.005 + at, length, count: 2, breath: 0.02, level: swell(0.2, 0.4),
      pitch: path([0, hertz * 0.97], [0.3, hertz * 1.02], [1, hertz * 0.97]), formants: [[hertz, 700, 1]],
    })
  },
  *bullfinch(w, r, take) {
    yield* voice(w, rate, r, {
      at: 0.005, length: 0.3, count: 2, breath: 0.05, level: swell(0.3, 0.6),
      pitch: path([0, 2460 - 90 * take], [0.35, 2350 - 90 * take], [1, 1930]), formants: [[2200, 500, 1]],
    })
  },
  *gull(w, r, take) {
    const long = [0.36, 0.26, 0.52][take]
    yield* voice(w, rate, r, {
      at: 0.005, length: long, count: 9, breath: 0.1, rough: 0.25, growl: 110, level: swell(0.12, 0.5),
      pitch: path([0, 830], [0.22, 1280 + 70 * take], [0.55, 1160], [1, 760]),
      formants: [[1500, 480, 1], [2700, 650, 0.7], [4200, 900, 0.3]],
    })
  },
  *swift(w, r, take) {
    // Two or three birds racing past the roofs together.
    for (let bird = 0; bird < 2 + take; bird++) {
      const hertz = 5300 + 420 * bird - 160 * take
      let phase = 0
      const first = Math.round((0.01 + 0.09 * bird) * rate), size = Math.round(0.95 * rate)
      const shape = swell(0.35, 0.5)
      for (let i = 0; i < size && first + i < w.length; i++) {
        if (i % 4096 === 0) yield
        const p = i / size, trill = Math.sin(tau * (47 + 5 * bird) * i / rate)
        phase += (hertz + 480 * Math.sin(Math.PI * p) + 720 * trill) / rate
        w[first + i] += shape(p) * (0.6 + 0.4 * trill) * (Math.sin(tau * phase) + 0.16 * (r() * 2 - 1))
      }
    }
  },
  *mosquito(w, r, take) {
    let phase = 0, wander = 0
    for (let i = 0; i < w.length; i++) {
      if (i % 4096 === 0) yield
      const p = i / w.length
      wander += 0.0009 * (r() * 2 - 1 - wander)
      phase += (560 + 45 * take + 60 * Math.cos(Math.PI * p) + 900 * wander) / rate
      const level = Math.exp(-(((p - 0.5) / 0.19) ** 2))
      w[i] = level * (Math.sin(tau * phase) + 0.6 * Math.sin(2 * tau * phase) + 0.42 * Math.sin(3 * tau * phase) + 0.2 * Math.sin(5 * tau * phase))
    }
  },
  *bell(w, r) {
    // A medium church bell. The hum outlasts the clang of the clapper.
    for (const [ratio, level, decay] of [
      [0.5, 0.5, 0.55], [1, 1, 0.85], [1.19, 0.7, 1.15], [1.5, 0.34, 1.5], [2, 0.75, 1.7], [2.51, 0.3, 2.6], [2.66, 0.25, 2.9], [3.01, 0.32, 3.4], [4.17, 0.2, 5], [5.43, 0.12, 7.5],
    ]) {
      yield
      strike(w, rate, r, { at: 0.004, level, soft: 0.002, modes: [[392 * ratio, 1, decay], [392 * ratio * 1.0021, 0.4, decay]] })
    }
    puff(w, rate, r, { at: 0.004, attack: 0.001, decay: 90, length: 0.05, hertz: 2600, level: 0.9 })
  },
  *train(w, r, take) {
    // Two long notes on the horn, then wagons over the joints in the rails.
    const horn = take ? [[0.4, 1.5], [2.4, 0.7]] : [[0.4, 0.8], [1.6, 2.1]]
    for (const [at, length] of horn) for (const hertz of [311, 370]) yield* voice(w, rate, r, {
      at, length, count: 9, breath: 0.03, level: p => 0.5 * Math.min(1, p * length / 0.09) * Math.min(1, (1 - p) * length / 0.22),
      pitch: path([0, hertz * 0.975], [0.08, hertz], [0.93, hertz], [1, hertz * 0.96]), formants: [[640, 420, 1], [1300, 520, 0.4]],
    })
    const start = 3.2, length = w.length / rate - start - 0.2
    const shape = p => Math.sin(Math.PI * clamp(p)) ** 1.5
    const low = bandpass(74, 0.6, rate), mid = bandpass(210, 0.6, rate)
    for (let i = 0; i < length * rate; i++) {
      if (i % 4096 === 0) yield
      const white = r() * 2 - 1
      w[Math.round(start * rate) + i] += shape(i / (length * rate)) * (1.5 * low(white) + 0.8 * mid(white))
    }
    const wagon = 0.86
    for (let t = 0; t < length - 0.8; t += wagon * (0.985 + 0.03 * r())) {
      yield
      for (const [late, level] of [[0, 1], [0.105, 0.85], [0.31, 0.95], [0.415, 0.8]]) strike(w, rate, r, {
        at: start + t + late, level: 0.4 * level * shape(t / length) * (0.8 + 0.4 * r()), soft: 0.006,
        modes: [[118, 1, 26], [231, 0.7, 38], [487, 0.25, 60]],
      })
    }
  },
  *ice(w, r, take) {
    // A crack runs through the sheet. High notes travel faster in ice, so it
    // arrives as a falling chirp. Slower strains boom and groan.
    if (take < 3) {
      const top = [3300, 2300, 4300][take], end = [190, 130, 260][take]
      for (const [at, level] of [[0.01, 1], [0.21 + 0.09 * take, 0.4], [0.52, 0.18]]) {
        let phase = 0
        for (let i = 0; i < 0.62 * rate; i++) {
          if (i % 4096 === 0) yield
          const t = i / rate
          phase += (end + (top - end) / (1 + t * 34) ** 1.7) / rate
          w[Math.round(at * rate) + i] += level * Math.min(1, t * 900) * Math.exp(-8.5 * t) * Math.sin(tau * phase)
        }
      }
      puff(w, rate, r, { at: 0.01, attack: 0.001, decay: 130, length: 0.05, hertz: 3000, level: 0.5 })
    }
    yield
    const deep = take === 3 ? 1 : 0.4
    strike(w, rate, r, { at: 0.02, level: deep, soft: 0.02, modes: [[63, 1, 3.2], [97, 0.7, 4.4], [151, 0.4, 7]] })
    if (take === 3) {
      let phase = 0
      for (let i = 0; i < 1.7 * rate; i++) {
        if (i % 4096 === 0) yield
        const t = i / rate
        phase += (92 + 46 * Math.sin(2.7 * t) + 13 * Math.sin(17 * t)) / rate
        w[Math.round(0.3 * rate) + i] += 0.5 * Math.sin(Math.PI * t / 1.7) ** 2 * (Math.sin(tau * phase) + 0.5 * Math.sin(2 * tau * phase))
      }
      grains(w, rate, r, { at: 0.02, length: 0.5, count: 12, low: 900, high: 3800, level: 0.25, decay: 300, bias: 2 })
    }
  },
}
const seconds = {
  dog: 0.3, cock: 1.95, cuckoo: 0.68, woodpecker: 0.95, crow: 0.46, tit: 1.35, bullfinch: 0.33, gull: 0.56,
  swift: 1.4, mosquito: 1.9, bell: 6.5, train: 27, ice: 2.4,
}

export function callSound(context, kind, take) {
  return inSlices(function* () {
    const random = dice(12001 + callKinds.indexOf(kind) * 7919 + take * 104729)
    for (let i = 0; i < 8; i++) random()
    const buffer = context.createBuffer(1, Math.round(seconds[kind] * rate), rate)
    const wave = buffer.getChannelData(0)
    yield* takes[kind](wave, random, take)
    yield
    finish(wave, rate, 0.9, 0.002, 0.05)
    return buffer
  }())
}
