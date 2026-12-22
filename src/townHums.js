import { bandpass, dice, seamless, strike, tau } from './synth.js'
import { bubbles } from './stepAudio.js'
import { fade, nearest, outline } from './nearby.js'
import { inSlices } from './frameBudget.js'
import { raining } from './conditions.js'
import { tanks } from './substationPlan.js'
import { transformerId } from './transformerHouse.js'
import { flatDepth, flatStep, roomAt } from './flatPlan.js'
import { halfWidth, inStairs, stairLocal } from './stairPlan.js'
import { freezer, sunCoords, inSunShop } from './sunPlan.js'
import { inTicketOffice } from './ticketPlan.js'
import { aboard } from './stationPlan.js'

// Steady sounds that belong to one place: machines, clocks and dripping
// roofs. The loop starts the first time that a walk comes within earshot.
export const hums = ['transformer', 'corona', 'fridge', 'clock', 'carriage', 'sill', 'eaves']

// Metres across the hall and towards the balcony, as in the flat's plan.
// One clock hangs over the keys in the hall, the other above the desk.
const fridge = [0.39, -4.96], clocks = { hall: [0.79, -0.5], living: [3.13, 3.36] }
function inFlat({ x, z, stairStep }) {
  if (stairStep !== flatStep) return
  const p = stairLocal(x, z)
  if (!p) return
  const at = [p[0] - halfWidth, -p[1] - flatDepth]
  return roomAt(...at) && { at, room: roomAt(...at) }
}

export function humMap(data) {
  const walls = data.buildings.map(([, p]) => outline(p))
  const cables = data.lines.filter(([, high]) => high).map(([p]) => outline(p, false))
  const booth = data.buildings.find(([id]) => id === transformerId)?.[1]
  const boxes = tanks.map(([x, z]) => ({ x, z, range: 62, level: 0.3 }))
  if (booth) boxes.push({
    x: booth.reduce((sum, p) => sum + p[0], 0) / booth.length,
    z: booth.reduce((sum, p) => sum + p[1], 0) / booth.length,
    range: 17, level: 0.13,
  })
  return (s, onRoof = false, outside = 1) => {
    const { x, z, yaw, season, weather, timeOfDay } = s
    const lateral = (dx, dz, near) => (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(near, Math.hypot(dx, dz))
    const mix = {}
    for (const name of hums) mix[name] = 0

    let weight = 0, balance = 0
    for (const box of boxes) {
      const dx = box.x - x, dz = box.z - z, level = box.level * fade(Math.hypot(dx, dz), box.range) ** 1.4
      mix.transformer = Math.max(mix.transformer, level * outside)
      balance += level * lateral(dx, dz, 6)
      weight += level
    }
    mix.transformerPan = weight ? 0.7 * balance / weight : 0

    const wet = raining(weather), damp = wet || weather === 'mist' || weather === 'snow'
    if (damp && outside) {
      const cable = nearest(cables, x, z, 26)
      mix.corona = outside * cable.strength * (wet ? 0.1 : 0.14)
      mix.coronaPan = cable.dx == null ? 0 : 0.6 * lateral(cable.dx, cable.dz, 9)
    }

    const under = !onRoof
    const flat = under && inFlat(s)
    if (flat) {
      const [u, d] = flat.at
      const away = Math.hypot(u - fridge[0], d - fridge[1])
      mix.fridge = (flat.room === 'kitchen' ? 0.2 : 0.075) / (1 + (away / 3.6) ** 2)
      mix.clock = Math.max(...Object.entries(clocks).map(([room, [a, b]]) =>
        (flat.room === room ? 0.15 : 0.07) / (1 + (Math.hypot(u - a, d - b) / 3.4) ** 2)))
    } else if (under && inTicketOffice(x, z)) mix.clock = 0.13
    else if (under && inSunShop(x, z)) {
      const [u, d] = sunCoords(x, z), [left, right, front, back] = freezer
      const away = Math.hypot(Math.max(left - u, 0, u - right), Math.max(front - d, 0, d - back))
      mix.fridge = (s.sunUpper ? 0.045 : 0.21) / (1 + (away / 3) ** 2)
    } else if (under && aboard(x, z)) mix.carriage = 0.2

    if (wet) {
      // Rain drums on the tin outside each window and on the carriage roof.
      if (flat) mix.sill = flat.room === 'hall' ? 0.05 : 0.17
      else if (under && inStairs(x, z)) mix.sill = 0.09
      else if (under && aboard(x, z)) mix.sill = 0.2
      else if (under && inTicketOffice(x, z)) mix.sill = 0.07
    }
    // Eaves run in the rain. On a mild spring day the last of the snow drips.
    const thaw = season === 0 && !damp && (timeOfDay == null || timeOfDay === 'daytime' || timeOfDay === 'morning')
    if ((wet || thaw) && outside === 1 && !onRoof) {
      const wall = nearest(walls, x, z, 9)
      mix.eaves = wall.strength * (wet ? 0.25 : 0.17)
      mix.eavesPan = wall.dx == null ? 0 : 0.6 * lateral(wall.dx, wall.dz, 1.5)
    }
    return mix
  }
}

const rate = 24000
// Mains hum needs whole cycles in the loop. Everything else is noise, which
// can overlap its own beginning.
function* drone(random, seconds, partials, bands) {
  const length = seconds * rate, blend = Math.round(0.4 * rate)
  const air = new Float32Array(length + blend)
  for (const [hertz, q, level] of bands) {
    const filter = bandpass(hertz, q, rate)
    for (let i = 0; i < air.length; i++) {
      if (i % 8192 === 0) yield
      air[i] += level * filter(random() * 2 - 1)
    }
  }
  const wave = seamless(air, length)
  for (const [hertz, level, sway = 0] of partials) {
    const phase = random() * tau
    for (let i = 0; i < length; i++) {
      if (i % 8192 === 0) yield
      const t = i / rate
      wave[i] += level * (1 + sway * Math.sin(tau * t / seconds + phase)) * Math.sin(tau * hertz * t + phase)
    }
  }
  return wave
}

const loops = {
  transformer: random => drone(random, 4, [
    [100, 0.1, 0.12], [200, 0.052, 0.3], [300, 0.034, 0.4], [400, 0.012, 0.5], [500, 0.009], [600, 0.012, 0.6], [100.25, 0.02],
  ], [[190, 0.7, 0.05]]),
  *corona(random) {
    // Tiny discharges cluster around both peaks of every mains cycle.
    const wave = yield* drone(random, 5, [[100, 0.006]], [[5200, 0.8, 0.04]])
    for (let i = 0; i < 2300; i++) {
      if (i % 64 === 0) yield
      const cycle = Math.floor(random() * 500), at = (cycle + 0.2 * random()) / 100
      const swell = 0.3 + 0.7 * Math.sin(tau * at / 5) ** 2
      const first = Math.round(at * rate), level = 0.16 * swell * random() ** 4
      for (let j = 0; j < 40 && first + j < wave.length; j++) wave[first + j] += level * Math.exp(-j / 7) * (random() * 2 - 1)
    }
    return wave
  },
  fridge: random => drone(random, 6, [
    [50, 0.04, 0.1], [100, 0.052, 0.18], [150, 0.02, 0.3], [250, 0.011, 0.3], [49.5, 0.018], [350, 0.005],
  ], [[150, 0.5, 0.05], [720, 0.5, 0.012]]),
  *clock(random) {
    const wave = new Float32Array(2 * rate)
    for (const [at, pitch, level] of [[0.02, 1, 0.3], [1.02, 0.9, 0.25]]) {
      yield
      strike(wave, rate, random, { at, level, modes: [[2150 * pitch, 1, 210], [3480 * pitch, 0.6, 290], [610 * pitch, 0.5, 95]] })
      strike(wave, rate, random, { at: at + 0.031, level: level * 0.3, modes: [[2600 * pitch, 1, 260], [820 * pitch, 0.5, 130]] })
    }
    return wave
  },
  // Air from the heaters under the seats, over a converter below the floor.
  carriage: random => drone(random, 6, [
    [100, 0.024, 0.2], [300, 0.011, 0.5], [600, 0.004, 0.6],
  ], [[210, 0.5, 0.12], [900, 0.4, 0.05], [2600, 0.6, 0.009]]),
  *sill(random) {
    const wave = new Float32Array(9 * rate)
    for (let i = 0; i < 165; i++) {
      if (i % 6 === 0) yield
      const heavy = random() < 0.16, pitch = (heavy ? 330 : 620) * (1 + 0.9 * random())
      strike(wave, rate, random, {
        at: 0.02 + 8.7 * random(), soft: 0.0006, level: (heavy ? 0.2 : 0.12) * (0.2 + 0.8 * random() ** 2),
        modes: [[pitch, 1, heavy ? 34 : 58], [pitch * 2.32, 0.6, 85], [pitch * 4.1, 0.3, 150]],
      })
    }
    return wave
  },
  *eaves(random) {
    // Each drip keeps its own time. A few fall into water, the rest on stone.
    const wave = new Float32Array(9 * rate)
    for (let drip = 0; drip < 9; drip++) {
      const every = 0.55 + 0.95 * random(), level = 0.09 + 0.22 * random() ** 2, pool = drip < 5
      const pitch = 640 + 1500 * random()
      for (let at = every * random(); at < 8.8; at += every * (0.86 + 0.28 * random())) {
        yield
        if (pool) bubbles(wave, rate, random, { at, length: 0.004, count: 1, low: pitch * 0.94, high: pitch * 1.06, level: level * 1.6 })
        strike(wave, rate, random, {
          at, level: level * (pool ? 0.35 : 0.9), modes: [[pitch * 1.4, 1, 190], [pitch * 2.9, 0.6, 280], [pitch * 0.37, 0.4, 120]],
        })
      }
    }
    return wave
  },
}

export function humLoop(context, name) {
  return inSlices(function* () {
    const random = dice(7001 + hums.indexOf(name) * 7919)
    for (let i = 0; i < 8; i++) random()
    const wave = yield* loops[name](random)
    const buffer = context.createBuffer(1, wave.length, rate)
    buffer.getChannelData(0).set(wave)
    return buffer
  }())
}
