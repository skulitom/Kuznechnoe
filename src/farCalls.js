import { balance, bandpass, dice, finish, impact, path, puff, strike, swell, tau, voice } from './synth.js'
import { clamp, fade, nearest, outline } from './nearby.js'
import { inSlices } from './frameBudget.js'
import { raining } from './conditions.js'
import { churchPoint } from './churchPlan.js'
import { whiteNight } from './summerNight.js'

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
  const homesteads = [...yards, ...flats], area = p => Math.abs(p.reduce((sum, [x, z], i) => {
    const [a, b] = p[(i + 1) % p.length]
    return sum + x * b - a * z
  }, 0)) / 2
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
    lonely: (x, z) => homesteads.every(([a, b]) => Math.hypot(a - x, b - z) > 110),
    meadows: data.areas.filter(([kind, p]) => kind === 8 && area(p) > 9000).map(([, p]) => outline(p)),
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
// Shy birds of the night, in the open or among the trees but never beside a house.
function awayFromHomes(places, { lonely }, x, z, near, far, random) {
  for (let i = 0; i < 14; i++) {
    const p = around(x, z, near, far, random)
    if (nearest(places, ...p, 1, true).strength === 1 && lonely(...p)) return p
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
// Calls that repeat list how many times, and how far apart in seconds. Takes
// come in groups of `each`, one group for every animal. It calls again in its
// own voice, but never twice in quite the same way.
export const calls = {
  dog: {
    gain: 0.24, ref: 95, range: 720, takes: 12, each: 4, repeat: [2, 7], every: [0.36, 1.3],
    gap: s => s.timeOfDay === 'night' ? 95 : s.timeOfDay === 'evening' ? 60 : 85,
    when: s => s.weather !== 'thunderstorm',
    site: ({ yards }, s, random) => pick(yards, s.x, s.z, 110, 700, random),
  },
  cock: {
    gain: 0.17, ref: 120, range: 1000, takes: 4, each: 2, repeat: [1, 2], every: [4.5, 9],
    gap: s => s.timeOfDay === 'morning' ? 34 : 210,
    when: s => bright.has(s.timeOfDay) && !raining(s.weather),
    site: ({ yards }, s, random) => pick(yards, s.x, s.z, 190, 780, random),
    // The roosters of the yards crow by themselves, where they stand: see hens.js.
    own: true,
  },
  cuckoo: {
    gain: 0.2, ref: 130, range: 640, takes: 3, repeat: [4, 12], every: [1.16, 1.24], steady: true,
    gap: s => s.timeOfDay === 'morning' ? 42 : s.timeOfDay === 'night' ? 150 : 70,
    when: s => s.season < 2 && (s.timeOfDay !== 'night' || whiteNight(s)) && !raining(s.weather) && s.weather !== 'snow',
    site: (sites, s, random) => inWoods(sites, s.x, s.z, 90, 420, random),
  },
  woodpecker: {
    gain: 0.34, ref: 80, range: 380, takes: 3, repeat: [1, 3], every: [3.5, 8],
    gap: s => s.season === 0 ? 38 : 80,
    when: s => s.season !== 2 && bright.has(s.timeOfDay) && !raining(s.weather),
    site: (sites, s, random) => inWoods(sites, s.x, s.z, 35, 240, random),
  },
  crow: {
    gain: 0.18, ref: 80, range: 460, takes: 8, each: 4, repeat: [2, 5], every: [0.5, 1.1],
    gap: s => s.season === 1 ? 110 : 46,
    when: s => s.timeOfDay !== 'night' && !raining(s.weather),
    site: (_, s, random) => around(s.x, s.z, 80, 340, random),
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
    gain: 0.17, ref: 95, range: 460, takes: 8, each: 4, repeat: [2, 6], every: [0.42, 0.95],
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
    gain: 0.42, ref: 120, range: 520, takes: 4, repeat: [1, 3], every: [0.8, 4],
    gap: s => s.timeOfDay === 'night' || s.timeOfDay === 'evening' ? 26 : 44,
    when: s => s.season === 3 && !raining(s.weather),
    site: (sites, s, random) => overWater(sites, s.x, s.z, 130, random),
  },
  // Only from birds that are really there to be seen.
  duck: {
    gain: 0.11, ref: 32, range: 190, takes: 6, each: 3, repeat: [2, 6], every: [0.24, 0.42],
    gap: () => 34, when: s => s.season !== 3 && s.weather !== 'thunderstorm', site: () => null,
  },
  crane: {
    gain: 0.2, ref: 150, range: 900, takes: 4, each: 2, repeat: [2, 5], every: [0.9, 2.2],
    gap: () => 17, when: s => s.season !== 3 && s.timeOfDay !== 'night', site: () => null,
  },
  sparrow: {
    gain: 0.05, ref: 12, range: 60, takes: 8, each: 4, repeat: [3, 9], every: [0.18, 0.6],
    gap: () => 13, when: s => s.timeOfDay !== 'night', site: () => null,
  },
  pigeon: {
    gain: 0.075, ref: 12, range: 50, takes: 3, repeat: [1, 3], every: [1.9, 3.4],
    gap: () => 24, when: s => s.timeOfDay !== 'night', site: () => null,
  },
  // Wings of a small bird, a pigeon and a crow, heard as they go up.
  wings: { gain: 0.15, ref: 9, range: 70, takes: 3, repeat: [1, 1], every: [1, 1], gap: () => 60, when: () => false, site: () => null },
  // Both sing only in the light nights of early summer. New calls go last: the place in this
  // list decides how each one sounds.
  corncrake: {
    gain: 0.085, ref: 75, range: 460, takes: 2, repeat: [3, 9], every: [4.2, 4.2], steady: true,
    gap: () => 52, when: s => whiteNight(s) && !raining(s.weather),
    site: (sites, s, random) => awayFromHomes(sites.meadows, sites, s.x, s.z, 60, 330, random),
  },
  nightjar: {
    gain: 0.034, ref: 80, range: 480, takes: 2, repeat: [1, 3], every: [9.4, 13], steady: true,
    gap: () => 64, when: s => whiteNight(s) && !raining(s.weather),
    site: (sites, s, random) => awayFromHomes(sites.woods, sites, s.x, s.z, 90, 360, random),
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
// `seen` lists where birds of a kind are in sight. Mostly it is one of those that calls.
export function callWatch(data, random = Math.random, seen = () => []) {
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
      if (call.own || !call.when(s)) continue
      if (!due.has(kind)) {
        // Nobody should wait minutes for the first sign of life.
        due.set(kind, time + 3 + call.gap(s) * between(random, 0.08, 0.7))
        continue
      }
      if (time < due.get(kind)) continue
      due.set(kind, time + call.gap(s) * between(random, 0.55, 1.6))
      const birds = seen(kind), site = birds.length && random() < .8 ? birds[Math.floor(random() * birds.length)] : call.site(sites, s, random)
      if (!site) continue
      const heard = hearing(kind, site, s)
      if (heard.level < 0.004) continue
      const count = Math.round(between(random, ...call.repeat)), times = []
      const each = call.each ?? call.takes, one = Math.floor(random() * call.takes / each) * each
      let delay = 0, take = Math.floor(random() * each)
      for (let i = 0; i < count; i++) {
        times.push({ delay, take: one + take, level: call.steady ? 1 : between(random, 0.7, 1) })
        delay += between(random, ...call.every)
        if (each > 1) take = (take + 1 + Math.floor(random() * (each - 1))) % each
      }
      events.push({ kind, site, ...heard, times, passing: !!call.passing, rate: call.steady ? 1 : between(random, 0.94, 1.07) })
    }
    return events
  }
}

const rate = 24000
const takes = {
  *dog(w, r, take) {
    // A yard dog, a big one on a chain and a small one behind a fence. Each
    // bark opens with a rasp and finds its pitch a moment later.
    const size = [1, 0.7, 1.35][take >> 2], length = (0.17 + 0.06 * r()) / size ** 0.4
    const top = 545 * size * (0.94 + 0.12 * r()), f = size ** 0.45
    const loud = path([0, 0], [0.1, 0.35], [0.28, 0.95], [0.42, 1], [0.58, 0.55], [0.78, 0.18], [1, 0])
    yield* voice(w, rate, r, {
      at: 0.004, length, count: 12, level: loud, breath: 0.16, rough: 0.34 + 0.12 * r(),
      pitch: path([0, top * 0.72], [0.3, top * 0.96], [0.5, top], [1, top * 0.8]), mouth: path([0, 0.8], [0.35, 1.12], [1, 0.78]),
      formants: [[640 * f, 210, 1], [1330 * f, 320, 0.5], [2500 * f, 600, 0.16]],
    })
    yield* voice(w, rate, r, {
      at: 0.002, length: length * 0.4, count: 8, level: swell(0.2, 0.7), breath: 0.5, rough: 0.9,
      pitch: () => top * 0.5, formants: [[850 * f, 420, 0.5], [1700 * f, 700, 0.3]],
    })
    balance(w, rate, [-44, -36, -10 - 5 * (size - 1), -2, -7, -17, -28, -42])
  },
  *cock(w, r, take) {
    const size = 1 + 0.13 * (take >> 1)
    let at = 0.01
    for (const [length, from, top, to, level] of [[0.15, 430, 560, 500, 0.4], [0.13, 560, 700, 660, 0.6], [0.27, 690, 890, 830, 0.9], [0.8 + 0.3 * r(), 790, 900, 470, 1]]) {
      const loud = swell(0.16, 0.45), tune = size * (0.97 + 0.06 * r())
      yield* voice(w, rate, r, {
        at, length: length * (0.9 + 0.2 * r()), count: 9, level: p => level * loud(p), breath: 0.17, rough: 0.3,
        pitch: path([0, from * tune], [0.22, top * tune], [0.6, (top * 0.6 + to * 0.4) * tune], [1, to * tune]),
        mouth: path([0, 0.8], [0.3, 1.08], [1, 0.8]), formants: [[1250, 460, 1], [2350, 620, 0.7], [3600, 800, 0.2]],
      })
      at += length + 0.03 + 0.04 * r()
    }
    balance(w, rate, [-52, -46, -32, -9, -4, -5, -14, -30])
  },
  *cuckoo(w, r) {
    const tune = 0.99 + 0.02 * r()
    for (const [at, length, hertz, level] of [[0.01, 0.16, 668, 0.86], [0.34, 0.25, 548, 1]])
      yield* voice(w, rate, r, {
        at: at + 0.02 * r(), length, count: 3, breath: 0.05, rough: 0.03, level: p => level * swell(0.32, 0.6)(p),
        pitch: path([0, hertz * 0.93 * tune], [0.3, hertz * tune], [1, hertz * 0.955 * tune]), formants: [[600, 200, 1]],
      })
  },
  *woodpecker(w, r, take) {
    // A dead trunk is dry and hollow. It knocks, and does not ring.
    const count = 12 + 4 * take, lean = 2.5 * (take - 1)
    let at = 0.01
    for (let i = 0; i < count; i++) {
      yield
      impact(w, rate, r, {
        at, level: (0.85 + 0.3 * r()) * Math.min(1, 0.45 + i / 5) * (1 - 0.6 * i / count), decay: 46, tilt: 0.7,
        balance: [-34, -20, -7 + lean, -2, -5 - lean, -12, -20, -32],
      })
      at += (0.053 - 0.0009 * i) * (0.96 + 0.08 * r())
    }
  },
  *crow(w, r, take) {
    // One hoarse and low, one younger. The voice sits far above its own pitch.
    const young = take >> 2, low = young ? 545 : 305, tune = 0.96 + 0.08 * r()
    yield* voice(w, rate, r, {
      at: 0.005, length: (young ? 0.21 : 0.29) * (0.88 + 0.3 * r()), count: 14, breath: 0.26, rough: 0.42,
      level: path([0, 0], [0.14, 0.85], [0.3, 1], [0.62, 0.72], [1, 0]),
      pitch: path([0, low * 1.02 * tune], [0.35, low * tune], [1, low * 0.85 * tune]), mouth: path([0, 0.84], [0.45, 1.12], [1, 0.86]),
      formants: [[1480, 300, 1], [2150, 480, 0.42], [3300, 800, 0.13]],
    })
    balance(w, rate, [-52, -44, -32, -17, -2, -6, -16, -31])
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
    // Its second overtone is louder than the note itself.
    const far = 1 - 0.1 * (take >> 2), tune = far * (0.96 + 0.08 * r())
    yield* voice(w, rate, r, {
      at: 0.005, length: 0.23 + 0.13 * r(), count: 6, breath: 0.07, rough: 0.13, level: path([0, 0], [0.16, 0.6], [0.35, 1], [0.7, 0.85], [1, 0]),
      pitch: path([0, 1010 * tune], [0.3, 1390 * tune], [0.62, 1420 * tune], [1, 1030 * tune]), mouth: path([0, 0.8], [0.4, 1.05], [1, 0.82]),
      formants: [[2650, 600, 1], [1400, 380, 0.55], [4300, 900, 0.16]],
    })
    balance(w, rate, [-52, -44, -38, -27, -7, -2, -13, -32])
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
  *bell(w, r) {
    // A medium church bell. The hum outlasts the clang of the clapper.
    for (const [ratio, level, decay] of [
      [0.5, 0.5, 0.55], [1, 1, 0.85], [1.19, 0.7, 1.15], [1.5, 0.34, 1.5], [2, 0.75, 1.7], [2.51, 0.3, 2.6], [2.66, 0.25, 2.9], [3.01, 0.32, 3.4], [4.17, 0.2, 5], [5.43, 0.12, 7.5],
    ]) {
      yield
      strike(w, rate, r, { at: 0.004, level, soft: 0.002, modes: [[392 * ratio, 1, decay], [392 * ratio * 1.0021, 0.4, decay]] })
    }
    impact(w, rate, r, { at: 0.004, level: 0.5, balance: [-40, -28, -16, -9, -6, -5, -9, -18], decay: 26 })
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
      for (const [late, level] of [[0, 1], [0.105, 0.85], [0.31, 0.95], [0.415, 0.8]]) impact(w, rate, r, {
        at: start + t + late, level: 0.75 * level * shape(t / length) * (0.7 + 0.6 * r()), decay: 21, tilt: 0.6,
        balance: [-7, -4, -5, -10, -17, -26, -36, -50],
      })
    }
  },
  *ice(w, r, take) {
    // The sheet settles with a deep, dull boom that rolls off along the lake,
    // often with a dry crack at the start.
    const boom = [-3, -4, -9, -17, -28, -38, -48, -60]
    for (const [at, level] of [[0.02, 1], [0.11 + 0.12 * r(), 0.5], [0.38 + 0.2 * r(), 0.34], [0.8 + 0.3 * r(), 0.16]]) {
      yield
      impact(w, rate, r, { at, level: level * (take === 3 ? 1.3 : 0.8), balance: boom, decay: 5.5, tilt: 0.7 })
    }
    if (take < 3) impact(w, rate, r, { at: 0.012, level: 0.22, balance: [-34, -22, -11, -6, -7, -12, -20, -32], decay: 28 })
  },
  *duck(w, r, take) {
    // The duck quacks loudly. The drake has only a soft, hoarse voice.
    const drake = take > 2, low = (drake ? 205 : 268) * (0.95 + 0.1 * r())
    yield* voice(w, rate, r, {
      at: 0.004, length: (drake ? 0.13 : 0.19) * (0.85 + 0.3 * r()), count: 16, breath: drake ? 0.5 : 0.18, rough: drake ? 0.5 : 0.24,
      level: path([0, 0], [0.1, 0.8], [0.3, 1], [0.6, 0.6], [1, 0]), pitch: path([0, low * 0.94], [0.25, low * 1.06], [1, low * 0.82]), mouth: path([0, 0.8], [0.3, 1.1], [1, 0.8]),
      formants: [[1150, 260, 1], [1980, 380, 0.7], [3100, 700, 0.2]],
    })
    balance(w, rate, [-52, -46, -30, -14, -4, -4, -14, -30])
  },
  *crane(w, r, take) {
    // A bugle with a roll in it, from a windpipe longer than the neck.
    const high = take > 1 ? 1.16 : 1, long = 0.62 + 0.24 * r(), top = 820 * high * (0.97 + 0.06 * r())
    const loud = path([0, 0], [0.08, 0.6], [0.25, 0.85], [0.7, 1], [1, 0])
    yield* voice(w, rate, r, {
      at: 0.006, length: long, count: 8, breath: 0.07, rough: 0.12, level: p => loud(p) * (0.62 + 0.38 * Math.sin(tau * 27 * p * long)),
      pitch: path([0, top * 0.72], [0.22, top * 0.8], [0.4, top], [0.85, top * 1.03], [1, top * 0.86]), mouth: path([0, 0.85], [0.5, 1.05], [1, 0.9]),
      formants: [[960, 300, 1], [1750, 420, 0.6], [2700, 600, 0.22]],
    })
    balance(w, rate, [-54, -46, -34, -12, -2, -6, -17, -34])
  },
  *sparrow(w, r, take) {
    const hertz = 3300 + 260 * (take >> 2) + 500 * r(), up = r() < 0.5 ? 1.22 : 0.84
    yield* voice(w, rate, r, {
      at: 0.004, length: 0.07 + 0.05 * r(), count: 3, breath: 0.05, rough: 0.12, level: swell(0.2, 0.4),
      pitch: path([0, hertz * 0.9], [0.35, hertz * 1.2], [1, hertz * up]), formants: [[4200, 1500, 1]],
    })
  },
  *pigeon(w, r) {
    let at = 0.01
    for (const [length, hertz, level] of [[0.28, 268, 0.6], [0.46, 318, 1], [0.24, 282, 0.7]]) {
      const tune = hertz * (0.97 + 0.06 * r())
      yield* voice(w, rate, r, {
        at, length, count: 3, breath: 0.09, rough: 0.12, level: p => level * swell(0.35, 0.6)(p) * (0.75 + 0.25 * Math.sin(tau * 21 * p * length)),
        pitch: path([0, tune * 0.93], [0.4, tune * 1.05], [1, tune * 0.92]), formants: [[330, 160, 1], [640, 260, 0.12]],
      })
      at += length + 0.03
    }
  },
  *wings(w, r, take) {
    const [count, gap, slow] = [[17, 0.052, 60], [11, 0.098, 40], [7, 0.2, 17]][take]
    const tones = [[-46, -34, -22, -12, -6, -5, -10, -20], [-34, -18, -8, -5, -7, -12, -19, -30], [-20, -9, -5, -9, -14, -21, -30, -42]][take]
    let at = 0.012
    for (let i = 0; i < count; i++) {
      yield
      impact(w, rate, r, { at, level: (0.8 + 0.35 * r()) * Math.min(1, 0.55 + i / 4) * (1 - i / count) ** 0.8, decay: slow, tilt: 0.6, soft: 0.004, balance: tones })
      at += gap * (1 + 0.02 * i) * (0.93 + 0.14 * r())
    }
  },
  *corncrake(w, r) {
    // Two dry rasps, like a nail drawn over a comb, and again a second later.
    for (let pair = 0; pair < 4; pair++) for (const [at, count] of [[0.02, 15], [0.31, 19]]) {
      yield
      for (let i = 0; i < count; i++) {
        const start = 1.05 * pair + at + 0.0088 * i + 0.0007 * r(), level = (0.8 + 0.2 * r()) * Math.min(1, 0.35 + i / 5)
        strike(w, rate, r, { at: start, level: 0.4 * level, soft: 0.0004, modes: [[3150, 1, 620], [2380, 0.6, 700], [4150, 0.65, 760], [5300, 0.25, 900]] })
        puff(w, rate, r, { at: start, attack: 0.0006, decay: 480, length: 0.012, hertz: 3600, q: 0.9, level: 0.5 * level })
      }
    }
  },
  *nightjar(w, r, take) {
    // One even purr with hardly a breath in it. Every second or two it shifts down and up.
    const size = Math.round(8.8 * rate)
    let phase = 0, beat = 0, low = 0, turn = 1.1 + r(), lowered = 0
    for (let i = 0; i < size && i < w.length; i++) {
      if (i % 4096 === 0) yield
      const t = i / rate
      if (t > turn) {
        lowered = 1 - lowered
        turn = t + (lowered ? 0.5 + 0.5 * r() : 1.6 + 1.9 * r())
      }
      low += (lowered - low) * 0.0012
      beat += (28.5 + 13 * low + 0.8 * take) / rate
      const p = beat % 1, note = Math.sin(Math.PI * Math.min(1, p / 0.82)) ** 1.6
      phase += (1890 - 190 * low + 45 * take + 130 * Math.sin(tau * p)) / rate
      const swells = Math.min(1, t / 0.7, (8.8 - t) / 0.25)
      w[i] += swells * note * (Math.sin(tau * phase) + 0.13 * Math.sin(2 * tau * phase) + 0.1 * (r() * 2 - 1))
    }
  },
}
const seconds = {
  dog: 0.34, cock: 2.1, cuckoo: 0.68, woodpecker: 0.95, crow: 0.42, tit: 1.35, bullfinch: 0.33, gull: 0.4,
  swift: 1.4, bell: 6.5, train: 27, ice: 2.4, duck: 0.3, crane: 0.95, sparrow: 0.2, pigeon: 1.15, wings: 1.7, corncrake: 4.2, nightjar: 9,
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
