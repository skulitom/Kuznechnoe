import { bandpass, dice, impact, seamless, tau } from './synth.js'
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
import { chest, cooler, grocerCoords, inGrocer } from './grocerPlan.js'
import { aboard } from './stationPlan.js'
import { phoneAt, powerHouse } from './powerHousePlan.js'
import { feederSupply } from './feeder.js'
import { powered } from './powerCut.js'

// Steady sounds that belong to one place: machines, clocks and dripping
// roofs. The loop starts the first time that a walk comes within earshot.
export const hums = ['transformer', 'corona', 'fridge', 'clock', 'carriage', 'sill', 'eaves', 'dialtone', 'ringing']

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

// How far a visitor is from a cabinet on the floor plan.
const reach = ([u, d], { left, right, front, back }) =>
  Math.hypot(Math.max(left - u, 0, u - right), Math.max(front - d, 0, d - back))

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
    // The control house is never quiet: the walls and the floor pass the hum on.
    const inside = !onRoof && powerHouse.inside(x, z)
    if (inside) {
      mix.transformer = Math.max(mix.transformer, powerHouse.floorAt(x, z) === 'tile' ? 0.21 : 0.15)
      const near = 1 / (1 + (Math.hypot(x - phoneAt.x, z - phoneAt.z) / 0.9) ** 2)
      if (s.dutyPhoneOpen && !s.dutyDialOpen && !s.dutyLine) mix[s.dutyCall ? 'ringing' : 'dialtone'] = 0.05 * near
      mix.clock = 0.08 * near ** 0.3
    }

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
      const [left, right, front, back] = freezer
      const away = reach(sunCoords(x, z), { left, right, front, back })
      mix.fridge = (s.sunUpper ? 0.045 : 0.21) / (1 + (away / 3) ** 2)
    } else if (under && inGrocer(x, z)) {
      const at = grocerCoords(x, z)
      mix.fridge = 0.21 / (1 + (Math.min(reach(at, chest), reach(at, cooler)) / 3) ** 2)
    } else if (under && aboard(x, z)) mix.carriage = 0.2
    // The silence is how you notice a power cut by day.
    if (!powered(s)) {
      mix.corona = mix.fridge = 0
      mix.transformer = inside && feederSupply(s) > .5 ? .15 : 0
    }

    if (wet) {
      // Rain drums on the tin outside each window and on the carriage roof.
      if (flat) mix.sill = flat.room === 'hall' ? 0.05 : 0.17
      else if (under && inStairs(x, z)) mix.sill = 0.09
      else if (under && aboard(x, z)) mix.sill = 0.2
      else if (under && inTicketOffice(x, z)) mix.sill = 0.07
      else if (under && inGrocer(x, z)) mix.sill = 0.13
    }
    // Eaves run in the rain. On a mild spring day the last of the snow drips.
    const thaw = season === 0 && !damp && (timeOfDay == null || timeOfDay === 'daytime' || timeOfDay === 'morning')
    const runoff = s.runoff ?? 0
    if ((wet || thaw || runoff) && outside === 1 && !onRoof) {
      const wall = nearest(walls, x, z, 9)
      mix.eaves = wall.strength * (wet ? 0.25 : Math.max(thaw ? .17 : 0, .22 * runoff))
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
    // The escapement drops on one side, then on the other, inside a thin case.
    for (const [at, level, balance] of [
      [0.02, 0.42, [-44, -32, -19, -10, -8, -5, -6, -14]], [1.02, 0.35, [-44, -31, -16, -8, -7, -6, -8, -17]],
    ]) {
      yield
      impact(wave, rate, random, { at, level, balance, decay: 75 })
      impact(wave, rate, random, { at: at + 0.024 + 0.008 * random(), level: level * 0.35, balance, decay: 90 })
    }
    return wave
  },
  // Air from the heaters under the seats, over a converter below the floor.
  carriage: random => drone(random, 6, [
    [100, 0.024, 0.2], [300, 0.011, 0.5], [600, 0.004, 0.6],
  ], [[210, 0.5, 0.12], [900, 0.4, 0.05], [2600, 0.6, 0.009]]),
  // What the receiver says: a steady 425 Hz, or a long tone and four seconds of nothing.
  dialtone: random => drone(random, 2, [[425, 0.16], [850, 0.012]], [[1500, 0.5, 0.012]]),
  *ringing(random) {
    const wave = yield* drone(random, 5, [], [[1500, 0.5, 0.012]])
    for (let i = 0; i < wave.length; i++) { const t = i / rate - 0.4, edge = Math.min(1, t * 60, (1 - t) * 60); if (edge > 0) wave[i] += 0.17 * edge * Math.sin(tau * 425 * t) }
    return wave
  },
  *sill(random) {
    const wave = new Float32Array(9 * rate)
    // Drops on thin tin. The sheet is nailed down, so it knocks and does not ring.
    for (let i = 0; i < 230; i++) {
      if (i % 6 === 0) yield
      const heavy = random() < 0.16, lean = 5 * (random() - 0.5)
      impact(wave, rate, random, {
        at: 0.02 + 8.7 * random(), level: (heavy ? 0.34 : 0.2) * (0.12 + 0.88 * random() ** 3), decay: heavy ? 42 : 70, tilt: 0.4,
        balance: (heavy ? [-26, -14, -6, -4, -7, -12, -17, -24] : [-38, -24, -12, -6, -5, -8, -12, -19]).map((v, b) => v + lean * (b - 4) / 3),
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
        impact(wave, rate, random, {
          at, level: level * (pool ? 0.48 : 1.45), decay: 80, balance: [-40, -28, -16, -9, -6, -5, -8, -14],
        })
        if (pool) bubbles(wave, rate, random, { at: at + 0.012, length: 0.02, count: 3, low: pitch * 0.8, high: pitch * 1.3, level: level * 1.1 })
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
