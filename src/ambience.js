import { asset } from './assets.js'
import { lightfoot } from './walkerPace.js'
import { dialogue } from './dialogue.js'
import { inSlices, inTurns } from './frameBudget.js'
import { raining, readPreference, roofRunoff, savePreference } from './conditions.js'
import { groundRoll, quarryReport } from './quarryAudio.js'
import { aboard } from './stationPlan.js'
import { inShop } from './marketPlan.js'
import { coolerLoop, registerSounds, storeLevel } from './marketAudio.js'
import { inSunShop } from './sunPlan.js'
import { flatRoom, inStairs } from './stairPlan.js'
import { flatStep } from './flatPlan.js'
import { airing } from './casements.js'
import { inTicketOffice } from './ticketPlan.js'
import { shopAt } from './openShops.js'
import { inGrocer } from './grocerPlan.js'
import { marshRing } from './railMarsh.js'
import { bogLake } from './volkovskoye.js'
import { beachReeds } from './shoreAccess.js'
import { atSpillway, culvertInlet } from './shoreline.js'
import { rattleBeat } from './sprayPlan.js'
import { fireworkAudio } from './fireworkAudio.js'
export { fireworkSound } from './fireworkAudio.js'
import { fade, nearest, outline } from './nearby.js'
import { earshot } from './nearbySound.js'
import { footing } from './footing.js'
import { mouthful } from './foragePlan.js'
import { rodId } from './fishPlan.js'
import { hearthLoop, kitchenRows, stormRain, walkFoley } from './walkFoley.js'
import { footVolume, stepSound, stepLevel, splashes, wetStep, takes as stepTakes } from './stepAudio.js'
import { doorWatch, doorSound, doorGain } from './doorAudio.js'
import { handWatch, handSound, handGain } from './handAudio.js'
import { cycleAudio } from './cycleAudio.js'
import { forageSound, forageLevel, glassSounds } from './forageSound.js'
import { climbLevel, climbSound, climbTakes } from './climbAudio.js'
import { catTake, cryHeard, crySound, cryTakes, voiceTakes } from './catVoice.js'
import { yardHeard, yardSound, yardTakes } from './yardVoice.js'
import { cricketHeard, cricketSound } from './cricketSound.js'
import { hearthLevel, hearthRate, hearthWave } from './hearthSound.js'
import { rushLevel, sledRate, sledTone, sledWave } from './sledSound.js'
import { nearbySwimmers, waterWatch, waterSound, waterGain, waterTakes, waterReach } from './waterAudio.js'
import { under } from './dive.js'
import { hums, humMap, humLoop } from './townHums.js'
import { own as ownTapes, playing as tapeRuns } from './tapePlan.js'
import { deckHeard, musicRate, musicWave, recordings, tapePosition, tunes } from './tapeMusic.js'
import { runRate, waterVoices } from './tapSound.js'
import { foldInside } from './foldRoomPlan.js'
import { spot } from './teaPlan.js'
import { powered } from './powerCut.js'
import { callWatch, callSound, hearing } from './farCalls.js'
import { crossingBells } from './crossingSound.js'
import { homeWatch, homeHeard, homeSound } from './homeSounds.js'
import { radioAt } from './observerPlan.js'
import { observerRadio } from './observerRadio.js'
import { chalkLevel, chalkSound } from './chalkSound.js'
import { birds } from './birdPlan.js'
import { hourOf } from './summerNight.js'
import { gust, limiter, soundStage } from './soundStage.js'

const clamp = (x) => Math.max(0, Math.min(1, x))
// The floor is dry from the outer sliding doors, including the vestibule.
// The names are those the walker gives to the room around something thrown.
export const roomAround = (x, z) => foldInside(x, z) ? 'fold' : inShop(x, z, true) ? 'market' : inSunShop(x, z) ? 'sun' : inTicketOffice(x, z) ? 'hall' : inGrocer(x, z) ? 'grocer' :
  shopAt(x, z)?.name ?? (inStairs(x, z) ? 'stairs' : aboard(x, z) ? 'train' : null)
export const indoors = (x, z) => roomAround(x, z) !== null
const airInside = (x, z, air) => shopAt(x, z)?.airy ? .7 : air

// Sound brightens in octaves as the sash swings open. A window in
// another room lets in much less of the high patter.
export const outsideCutoff = (closed, open, outside) => closed * (open / closed) ** outside

// Clock presets change both the balance and the spacing of calls.
// The missing clock on older walks and route samples means daytime.
const periods = {
  morning: { wind: 0.75, song: 1.14, gap: 1.4, insects: 0.065, frogs: 0.17, leaves: 0.15, frost: 0.13 },
  daytime: { wind: 1, song: 1, gap: 9, insects: 0.12, frogs: 0.07, leaves: 0.31, frost: 0.12 },
  evening: { wind: 0.78, song: 0.48, gap: 16, insects: 0.34, frogs: 0.32, leaves: 0.22, frost: 0.14 },
  night: { wind: 0.57, song: 0, gap: 0, insects: 0.24, frogs: 0.22, leaves: 0.11, frost: 0 },
  // Some thrush or robin is always awake while the sky is light.
  whiteNight: { wind: 0.5, song: 0.17, gap: 21, insects: 0.2, frogs: 0.3, leaves: 0, frost: 0 },
}

export function natureMap(data) {
  const woods = data.areas.filter(([k]) => k === 1 || k === 2 || k === 9).map(([, p]) => outline(p))
  const pond = outline(marshRing)
  // Along the boardwalk the listener is surrounded by the same rustle.
  // Use short bank sections as emitters, weighted by length so a bend
  // with more outline vertices doesn't sound louder than a straight bank.
  // The open northern end joins the lake. It has no bank of its own.
  const sections = marshRing.slice(0, -1).map(([a, b], i) => {
    const [c, d] = marshRing[i + 1]
    return [(a + c) / 2, (b + d) / 2, Math.hypot(c - a, d - b)]
  })
  function pondDirection(x, z, yaw) {
    let weight = 0,
      east = 0,
      south = 0
    for (const [u, v, length] of sections) {
      const dx = u - x,
        dz = v - z
      const r2 = dx * dx + dz * dz + 12
      const w = length / (r2 * r2)
      const gain = w / Math.sqrt(r2)
      east += dx * gain
      south += dz * gain
      weight += w
    }
    return (east * Math.cos(yaw) - south * Math.sin(yaw)) / weight
  }
  const banks = []
  const sheltered = []
  // The gravel causeway passes between two small willow-lined ponds.
  // Retain both shores here, even when the listener is closer to one.
  for (const [, shore, islands] of data.lakes) {
    const local = shore.some(([x, z]) => x > 539 && x < 579 && z > -140 && z < -104)
    for (const p of [shore, ...islands]) {
      if (local) sheltered.push([outline(p)])
      else banks.push(outline(p))
    }
  }
  const sedges = data.lakes.filter(bogLake).map(([, shore]) => outline(shore))
  // Rushes continue down the channel almost to the open lake.
  const channel = [
    outline(
      [
        [273, -108],
        [267, -126],
        [254, -151],
      ],
      false,
    ),
  ]
  const grass = beachReeds.map((line) => outline(line, false))
  const pipe = culvertInlet(data)
  const streams = data.streams
    .filter((_, i) => !data.waterways[i][1])
    .map((p) => {
      // The sound source stops at the exposed lip, before the embankment.
      if (pipe && p.length && atSpillway(...p[0])) return outline([p[0], [pipe.x, pipe.z]], false)
      return outline(p, false)
    })
  return ({ x, z, yaw, season, overcast, weather, timeOfDay, swimming, wading, onRoof, air = 0 }) => {
    const trees = nearest(woods, x, z, 30, true).strength
    const lake = nearest(banks, x, z, 40)
    const creek = nearest(streams, x, z, 17)
    const bog = nearest(sedges, x, z, 24)
    const pool = nearest([pond], x, z, 40)
    const poolPan = pool.strength ? pondDirection(x, z, yaw) : 0
    const poolReeds = fade(pool.distance, 24)
    const fringe = Math.max(bog.strength, poolReeds)
    const bed = nearest(channel, x, z, 16)
    const bank = nearest(grass, x, z, 10)
    // Positive is right in the camera frame. Keep a wide stereo image
    // even when the nearest bank is entirely on one side.
    const pan = ({ dx, dz, distance }) => (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(3, distance)
    // Blend directions by distance while keeping the level of the loudest
    // source. A step across the road should not flip the stereo field.
    const wave = 0.42 - 0.29 * fringe
    let shore = Math.max(lake.strength, pool.strength) * wave
    const openWater = (lake.strength * wave) / (3 + lake.distance)
    const stillWater = (pool.strength * wave) / (3 + pool.distance)
    let weight = openWater + stillWater
    let balance = pan(lake) * openWater + poolPan * stillWater
    let rustle = 0
    for (const water of sheltered) {
      const edge = nearest(water, x, z, 25)
      if (!edge.strength) continue
      const gain = edge.strength * 0.15
      const w = gain / (3 + edge.distance)
      weight += w
      balance += pan(edge) * w
      shore = Math.max(shore, gain)
      rustle = Math.max(rustle, 0.5 * fade(edge.distance, 14))
    }
    const direction = weight ? balance / weight : 0
    const reeds = Math.max(fringe, bed.strength, 0.72 * bank.strength, rustle)
    // An open window lets part of the outdoor mix into the flat. The old water tower
    // has neither a door nor glass, so most of it comes in there.
    const inside = !onRoof && indoors(x, z)
    const outside = inside ? airInside(x, z, air) : 1
    const thaw = season === 3 ? 0 : 1
    const reedsPan =
      (pan(bog) * bog.strength +
        poolPan * poolReeds +
        pan(bed) * bed.strength +
        pan(bank) * bank.strength +
        direction * rustle) *
      0.27
    const rain = raining(weather), storm = weather === 'thunderstorm'
    // Nobody sings through a rainy night, however light it is.
    const hour = periods[rain ? timeOfDay : hourOf({ season, timeOfDay })] ?? periods.daytime
    const snowing = weather === 'snow'
    const wildlife = rain ? 0.14 : snowing ? 0.32 : overcast ? 0.8 : 1
    const canopy = 0.43 + trees * 0.57
    const insects = outside * (snowing ? 0 : wildlife) * [0.21, 1, 0.09, 0][season]
    const wind = (0.22 + trees * 0.07) * hour.wind + (overcast ? 0.06 : 0)
    // Leave headroom for a roll of thunder over two overlapping boot contacts.
    const winterNight = season === 3 && timeOfDay === 'night'
    return {
      snow: (inside ? 0 : 1) * (1 - thaw) * (winterNight ? 0.45 : storm ? .74 : 1),
      sheltered: !outside,
      outside,
      rain: (inside ? .43 + .5 * outside : 1) * (storm ? .77 : rain ? .55 : 0),
      wind: outside * wind * (thaw ? 1 : winterNight ? 0.6 : 0.8) * (storm ? 1.19 : 1),
      birds: outside * [0.39, 0.33, 0.14, 0][season] * canopy * hour.song * wildlife,
      crickets: insects * hour.insects * (0.28 + 0.72 * Math.max(trees, reeds)),
      frogs: outside * (snowing ? 0 : 1) * [1, 0.38, 0, 0][season] * hour.frogs * reeds * (rain ? 0.66 : 1),
      leaves: outside * (season === 2 ? hour.leaves : 0) * canopy * (rain || snowing ? 0.29 : 1),
      frost: outside * (1 - thaw) * hour.frost * (rain ? 0.38 : 1),
      owl: outside * thaw * (timeOfDay === 'night' ? 0.15 : 0) * canopy * wildlife,
      shore: outside * thaw * Math.max(shore, swimming ? 0.45 : wading ? 0.35 : 0),
      reeds: outside * reeds * [0.21, 0.26, 0.31, 0][season],
      reedsPan,
      frogsPan: reedsPan,
      brook: outside * thaw * creek.strength * 0.41,
      shorePan: swimming ? 0 : direction * 0.46,
      brookPan: pan(creek) * 0.68,
    }
  }
}

export const layers = ['wind', 'birds', 'shore', 'brook', 'reeds', 'rain', 'crickets', 'frogs', 'leaves', 'frost', 'owl']
const ambient = [...layers, ...hums, 'store', 'downpour']
const sounds = [...ambient, 'snow']
// Moved by the same gusts, so the trees and the wind rise together.
export const windy = new Set(['wind', 'leaves', 'reeds', 'frost'])
// A landing still thumps. A neighbour's step already carries its own gain.
export const stepGain = (s, landing, nearby) => !nearby && !landing && lightfoot(s) ? .5 : 1

// tools/snow.py packs twelve isolated boot contacts into a single file.
export const snowSlots = 12, snowSeconds = 0.4, snowMaxGain = 0.55 * footVolume

// Local and nearby walkers put the same weight on snow and ice.
export function snowStep(pace, landing, crouched, random = Math.random) {
  const speed = clamp(pace / 8)
  const rate = (landing ? .9 : .94 + .14 * speed) + random() * .065
  const gain = landing ? snowMaxGain : footVolume * (.31 + .16 * speed) * (.92 + random() * .08) * (crouched ? .45 : 1)
  return { rate, gain }
}

// Low, diffuse patter with scattered close drops in each channel. Generate
// once on the first rainy walk so this also works in the offline edition.
export function rainLoop(context) {
  return inSlices(rainSamples(context))
}

function* rainSamples(context) {
  const rate = 24000
  const decay = Float32Array.from({ length: 660 }, (_, j) => Math.exp(-j / 116))
  const buffer = context.createBuffer(2, rate * 11, rate)
  for (let ch = 0; ch < 2; ch++) {
    const samples = buffer.getChannelData(ch)
    let broad = 0, soft = 0
    for (let i = 0; i < samples.length; i++) {
      if (i % 16384 === 0) yield
      broad += (Math.random() * 2 - 1 - broad) * 0.48
      soft += (broad - soft) * 0.083
      samples[i] = 0.054 * (broad + soft)
    }
    for (let i = 0; i < 1600; i++) {
      if (i % 32 === 0) yield
      const first = Math.floor(Math.random() * (samples.length - decay.length))
      const tone = 0.25 + Math.random() * 1.32
      const volume = 0.009 + Math.random() ** 4 * 0.073
      for (let j = 0; j < decay.length; j++) {
        const drop = Math.sin(tone * j * (1 + j * 0.00057)) + Math.random() - 0.5
        samples[first + j] += volume * drop * decay[j]
      }
    }
    // Leave headroom for two simultaneous snow contacts and wind.
    for (let i = 0; i < samples.length; i++) {
      if (i % 16384 === 0) yield
      const fade = Math.min(1, i / 90, (samples.length - 1 - i) / 90)
      samples[i] = 0.12 * Math.tanh(samples[i] / 0.12) * fade
    }
  }
  return buffer
}

// A short crack gives way to deeper, uneven rolls. Filter the same noise
// at several scales so the low end has texture instead of a pitched note.
export function thunderSound(context, seed) {
  const rate = 24000
  const buffer = context.createBuffer(1, rate * 6, rate)
  const samples = buffer.getChannelData(0)
  let air = 0, low = 0, bass = 0, drift = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    air += .28 * (seed / 2147483648 - 1 - air)
    low += .064 * (air - low)
    bass += .035 * (low - bass)
    drift += .012 * (bass - drift)
    const crack = (.39 * (air - low) + 1.9 * (low - bass)) * Math.exp(-4.2 * t)
    const rolls = .69 + .2 * Math.cos(t * 6.2) + .11 * Math.sin(t * 13.7)
    const body = (bass - drift) * 6.4 * rolls * Math.exp(-.56 * t)
    const fade = Math.min(1, t * 58, (samples.length - 1 - i) / rate)
    samples[i] = .16 * Math.tanh(crack + body) * fade
  }
  return buffer
}

// A soft pulse train with a changing breath envelope and a little
// filtered air. Synthesize it once so it also works in the offline build.
export function catPurr(context) {
  const rate = 24000
  const buffer = context.createBuffer(1, rate * 2.34, rate)
  const samples = buffer.getChannelData(0)
  let air = 0, phase = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    const breath = Math.sin(3.72 * t + 0.26)
    const gain = Math.min(1, t * 9, (2.34 - t) * 4) * (0.2 + 0.8 * Math.abs(breath))
    air += 0.12 * (2 * Math.random() - 1 - air)
    phase += (2 * Math.PI / rate) * (25 + 1.3 * breath + 0.39 * Math.sin(t * 10) + air)
    const pulse = (0.5 + 0.5 * Math.cos(phase)) ** 2
    samples[i] = gain * (0.032 * Math.sin(phase * 3) + pulse *
      (0.054 * Math.sin(phase * 5) + 0.024 * Math.sin(phase * 9) + 0.11 * air))
  }
  return buffer
}

// Paint leaving a nozzle: a bright rush of air over a softer body, with the
// uneven pressure of an old can. Loops without a seam.
export function sprayHiss(context) {
  const rate = 32000, length = rate * 2, blend = rate * .15
  const buffer = context.createBuffer(1, length, rate), wave = buffer.getChannelData(0)
  let low = 0, body = 0, seed = 9173, flutter = 0, drift = 0
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
  const noise = new Float32Array(length + blend)
  for (let i = 0; i < noise.length; i++) {
    const white = random()
    low += .42 * (white - low)
    body += .11 * (white - body)
    if (i % 400 === 0) drift = random()
    flutter += .0022 * (drift - flutter)
    noise[i] = ((white - low) * .56 + (low - body) * .3 + body * .12) * (1 + .5 * flutter)
  }
  // Overlap the ends so the loop has no seam.
  for (let i = 0; i < length; i++) {
    const f = Math.min(1, i / blend)
    wave[i] = noise[i] * Math.sqrt(f) + (i < blend ? noise[length + i] * Math.sqrt(1 - f) : 0)
  }
  return buffer
}

// The steel ball in the tin. It strikes one end, then the other, and skips
// a little after each blow. The first strike is at the first turn of the hand.
export function canRattle(context, take = 0) {
  const rate = 32000, buffer = context.createBuffer(1, rate * 1.15, rate)
  const wave = buffer.getChannelData(0)
  let seed = 4001 + 977 * take
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function strike(start, level, end) {
    // The base rings lower than the shoulder.
    const pitch = (end ? 1 : .83) * (.975 + .05 * random())
    const modes = [[1480, .5, 34], [2630, 1, 52], [3890, .7, 70], [5710, .45, 105], [8230, .22, 160]]
    const phases = modes.map(() => random() * 6.28)
    for (let i = Math.floor(start * rate), t = 0; i < wave.length && t < .13; i++, t += 1 / rate) {
      let v = (random() * 2 - 1) * .7 * Math.exp(-1500 * t) + .5 * Math.sin(2 * Math.PI * 340 * t) * Math.exp(-70 * t)
      modes.forEach(([tone, gain, decay], k) => {
        v += gain * Math.sin(2 * Math.PI * tone * pitch * t + phases[k]) * Math.exp(-decay * t)
      })
      wave[i] += level * Math.min(1, t * 6000) * v
    }
  }
  for (let k = 0; k < 9; k++) {
    const start = .12 + rattleBeat * k + .012 * random(), level = (.085 + .035 * random()) * (k > 6 ? .55 : 1)
    strike(start, level, k % 2)
    strike(start + .021 + .012 * random(), level * .38, k % 2)
    if (random() > .4) strike(start + .044 + .01 * random(), level * .18, k % 2)
  }
  return buffer
}

// Short sounds of plastic on tin. The valve opens with a spit of paint, and
// a cap comes off and snaps on again.
export function capSound(context, valve) {
  const rate = 32000, buffer = context.createBuffer(1, rate * (valve ? .09 : .2), rate)
  const wave = buffer.getChannelData(0)
  let seed = 733, low = 0
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
  const taps = valve ? [[.002, 900, .1]] : [[.004, 1150, .12], [.115, 1720, .17], [.123, 2600, .08]]
  for (let i = 0; i < wave.length; i++) {
    const white = random(), t = i / rate
    low += .3 * (white - low)
    if (valve) wave[i] = (white - low) * .16 * Math.min(1, t * 700) * Math.exp(-46 * t)
    for (const [start, tone, level] of taps) {
      const u = t - start
      if (u > 0) wave[i] += level * Math.exp(-190 * u) * (Math.sin(2 * Math.PI * tone * u) + .4 * low)
    }
  }
  return buffer
}

// The short call followed by a long one carries through the closed flat
// windows. Only the horn travels this far. The wagons are heard up close.
export function freightHornMix(state, { x, z }, outside = 1) {
  const { level, pan, dull, echo } = hearing('train', [x, z], state)
  return { level: level * (.65 + .35 * outside), pan, dull: outsideCutoff(850, dull, outside),
    room: 'open', echo, offset: .35, duration: 3.45 }
}

// One continuous pass, including a possible stop on the line. Prepare the
// same take as the distant train while the engine is still out of earshot.
export function passingTrain(context, stage, output, state, morning = false) {
  const take = morning ? 0 : state.watch ? 1 : Math.floor(2 * Math.random())
  let buffer, source, gain, tone, pan, hornEnd, finished
  Promise.resolve(stage.sound('calltrain' + take, () => callSound(context, 'train', take)))
    .then(clip => { buffer = clip })
    .catch(error => console.warn('Could not play a passing train', error))
  return (at, outside = 1) => {
    if (!buffer || finished) return
    const now = context.currentTime
    if (!at) {
      if (source) {
        gain.gain.setTargetAtTime(0, now, .04)
        source.stop(now + .18)
      }
      return
    }
    const { x, z, dx, dz, speed = 10 } = at
    const ahead = (state.x - x) * dx + (state.z - z) * dz
    if (!source) {
      // At ten metres a second the horn sounds a hundred metres ahead
      // and the clatter peaks 15 s in, midway down the 101 m freight.
      // Join a pass already under way without repeating the horn.
      const offset = (100 - ahead) / 10
      if (offset < (morning ? 3.8 : 0) || offset >= buffer.duration) return
      source = context.createBufferSource()
      source.buffer = buffer
      tone = context.createBiquadFilter()
      tone.type = 'lowpass'
      tone.Q.value = -3
      gain = context.createGain()
      gain.gain.value = 0
      pan = context.createStereoPanner?.()
      source.connect(tone).connect(gain)
      const end = pan ? gain.connect(pan) : gain
      end.connect(output)
      source.onended = () => {
        finished = true
        end.disconnect()
      }
      source.start(now, offset)
      hornEnd = now + 3.8 - offset
    }
    // The horn stays at its natural pitch. The wheelbeats follow the
    // speed, falling silent and holding their place when the train waits.
    const horn = now < hornEnd, rate = horn ? 1 : Math.abs(speed) / 10
    const back = horn ? 0 : 101 * clamp(.15 - .7 * ahead / 101)
    const heard = hearing('train', [x - dx * back, z - dz * back], state)
    const level = heard.level * fade(heard.distance, 230) * (.2 + .8 * outside) * Math.sqrt(rate)
    source.playbackRate.setTargetAtTime(rate, now, .07)
    gain.gain.setTargetAtTime(level, now, .06)
    tone.frequency.setTargetAtTime(outsideCutoff(420, heard.dull, outside), now, .09)
    pan?.pan.setTargetAtTime(heard.pan, now, .08)
  }
}

const clearEars = 20000

// A dive muffles more than a close blast. Surfacing restores only the
// frequencies the walker can hear at that point in the recovery.
export function hearingCutoff({ crouch, immersion, ringingEars }) {
  if (under({ crouch, depth: immersion }) > .5) return 520
  return ringingEars > 0 ? 1050 : clearEars
}

export function walkAmbience(data, state, notify, earHeight = () => 0, ground = footing(data), pools, subtitles) {
  const Context = window.AudioContext || window.webkitAudioContext
  const mixAt = natureMap(data), humsAt = humMap(data)
  const draining = roofRunoff()
  const tracks = new Map()
  let context, master, earFilter, cutoff = clearEars, breeze, stage, mix, pauseTimer, last
  let muted = readPreference('nature') === 'off',
    active = false,
    away = false,
    paused = false,
    interacted = false

  async function decode(name) {
    const response = await fetch(asset('audio/' + name + '.mp3'))
    if (!response.ok) throw new Error(response.statusText)
    return context.decodeAudioData(await response.arrayBuffer())
  }
  const foley = walkFoley(decode)
  const voices = subtitles ? dialogue(state, decode, () => active && volume > 0 && { context, master }, subtitles) : null
  let rumble, shot, report, cycle, radio
  // Walls take the top off a far-off sound. Ease through doorways.
  function muffle({ gain, filter, level, cutoff = 3800 }, outside, glide = .11) {
    const t = context.currentTime
    gain.gain.setTargetAtTime(level * (.4 + .6 * outside), t, glide)
    filter.frequency.setTargetAtTime(outsideCutoff(290, cutoff, outside), t, glide)
  }
  function stopThunder() {
    if (!rumble) return
    rumble.gain.gain.setTargetAtTime(0, context.currentTime, .035)
    rumble.source.stop(context.currentTime + .16)
    rumble = null
  }
  function thunder({ x, z, seed, distance }, onRoof) {
    if (!active || state.mode !== 'walk' || state.weather !== 'thunderstorm') return
    stopThunder()
    const source = context.createBufferSource()
    source.buffer = foley.thunder(distance, seed) ?? thunderSound(context, seed)
    source.playbackRate.value = .9 + (seed % 21) * .01
    const gain = context.createGain(), filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = -3
    gain.gain.value = 0
    source.connect(filter).connect(gain)
    const pan = context.createStereoPanner?.()
    if (pan) {
      const lateral = (x - state.x) * Math.cos(state.yaw) - (z - state.z) * Math.sin(state.yaw)
      pan.pan.value = .58 * Math.max(-1, Math.min(1, lateral / Math.max(1, distance)))
      gain.connect(pan).connect(master)
    } else gain.connect(master)
    rumble = { source, gain, filter, level: .9 * fade(distance, 3200), cutoff: 6800 / (1 + distance / 650) }
    muffle(rumble, !onRoof && indoors(state.x, state.z) ? airInside(state.x, state.z, airing(state)) : 1, 0)
    source.onended = () => { if (rumble?.source === source) rumble = null }
    source.start()
  }
  const fireBuffers = {}, playing = new Set()
  const noise = () => fireBuffers.spray ??= sprayHiss(context)
  let fireworks
  // A hiss while the nozzle is held. A thin cap whistles, a wide one roars.
  let hiss, takes = 0
  const caps = [{ rate: 1.24, tone: 6400, gain: .1 }, { rate: 1, tone: 4300, gain: .15 }, { rate: .8, tone: 2300, gain: .21 }]
  function syncSpray() {
    const open = state.spraying || state.can && state.sprayPuff && state.valveAge < .075
    if (!hiss && !open) return
    const cap = caps[state.nozzle ?? 1]
    const time = context.currentTime
    if (hiss && open && hiss.cap !== cap) {
      // Turning the collar mid-stroke changes the existing hiss.
      hiss.src.playbackRate.setTargetAtTime(cap.rate, time, .03)
      hiss.tone.frequency.setTargetAtTime(cap.tone, time, .03)
      hiss.gain.gain.setTargetAtTime(cap.gain, time, .03)
      hiss.cap = cap
    }
    if (hiss && open) return
    if (hiss) {
      // The pressure falls away rather than stopping dead.
      hiss.gain.gain.cancelScheduledValues(time)
      hiss.gain.gain.setTargetAtTime(0, time, .022)
      hiss.src.playbackRate.setTargetAtTime(hiss.src.playbackRate.value * .72, time, .03)
      hiss.src.stop(time + .16)
      hiss = null
      return
    }
    const src = context.createBufferSource(), gain = context.createGain(), tone = context.createBiquadFilter()
    src.buffer = noise()
    src.loop = true
    src.playbackRate.value = cap.rate * (.98 + .04 * Math.random())
    tone.type = 'peaking'
    tone.frequency.value = cap.tone
    tone.Q.value = .8
    tone.gain.value = 7
    // A burst as the valve opens, then a steady flow.
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(cap.gain * 1.45, time + .018)
    gain.gain.setTargetAtTime(cap.gain, time + .018, .05)
    src.connect(tone).connect(gain).connect(master)
    src.start(0, Math.random() * 1.9)
    playOnce(fireBuffers.valve ??= capSound(context, true))
    hiss = { src, gain, tone, cap }
  }
  // The nearest campfire, while there is one to hear.
  let blaze, burning
  // The cassette player, wherever it is. The tape stands at the same place for everybody, and through
  // a wall it is only heard dully.
  let tune
  function syncDeck() {
    const deck = state.deck, time = context.currentTime
    const { level, tone } = active && state.mode === 'walk' && deck && tapeRuns(deck) ? deckHeard(state, deck, roomAround) : { level: 0 }
    if (tune && (level < .0005 || tune.tape !== deck.tape)) {
      tune.gain.gain.setTargetAtTime(0, time, .03)
      tune.src?.stop(time + .25)
      tune = null
    }
    if (level < .0005) return
    if (!tune) {
      const gain = context.createGain(), filter = context.createBiquadFilter(), pan = context.createStereoPanner?.(), it = tune = { tape: deck.tape, gain, filter, pan }
      gain.gain.value = 0
      filter.type = 'lowpass'
      filter.Q.value = -3
      filter.frequency.value = tone
      const chain = filter.connect(gain)
      if (pan) chain.connect(pan).connect(master)
      else chain.connect(master)
      // Start making the first tune without waiting for the second to download.
      it.recording = recordings[tunes[it.tape]]
      foley.prepareMusic(it.recording)
      // Played note by note the first time that somebody listens to it.
      // The hidden tunes are fetched only then.
      Promise.resolve(stage.sound('tape' + deck.tape, async () => {
        const { hidden } = it.tape < ownTapes ? {} : await import('./tapeTunes.js')
        return inSlices(function* () {
          const wave = yield* musicWave(it.tape, hidden), buffer = context.createBuffer(1, wave.length, musicRate)
          buffer.getChannelData(0).set(wave)
          return buffer
        }())
      })).then(buffer => { if (tune === it) it.buffer = buffer }).catch(() => {})
    }
    const second = foley.music(tune.recording)
    const { buffer, offset } = tapePosition(deck.at, tune.buffer, second, tune.recording)
    if (buffer) {
      // Start it where it has got to, and again if it has fallen out of step with the friends.
      const long = buffer.duration
      const drift = tune.src ? time - tune.from - offset : Infinity
      const off = second ? drift : (drift % long + long * 1.5) % long - long / 2
      if (tune.src?.buffer !== buffer || Math.abs(off) > .6) {
        // A listener can join halfway through a note, or the recording may arrive
        // while the first piece is repeating. Ease between the two playheads.
        if (tune.src) {
          tune.fade.gain.setTargetAtTime(0, time, .007)
          tune.src.stop(time + .05)
        }
        const src = tune.src = context.createBufferSource()
        const fade = tune.fade = context.createGain()
        fade.gain.setValueAtTime(0, time)
        fade.gain.linearRampToValueAtTime(1, time + .018)
        src.buffer = buffer
        src.loop = buffer === tune.buffer
        src.connect(fade).connect(tune.filter)
        src.start(time, offset)
        tune.from = time - offset
      }
      // Notes in the first piece ring across its loop point. Let them die
      // away just before the recording, even when it loaded partway through.
      if (second && tune.src.loop) {
        tune.src.loop = false
        tune.fade.gain.setTargetAtTime(0, Math.max(time + .018, tune.from + long - .075), .012)
      }
    }
    const dx = deck.x - state.x, dz = deck.z - state.z
    tune.gain.gain.setTargetAtTime(voices?.playing ? level * .78 : level, time, .12)
    tune.filter.frequency.setTargetAtTime(tone, time, .15)
    tune.pan?.pan.setTargetAtTime(deck.mine ? .12 : .5 * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(1.4, Math.hypot(dx, dz)), time, .12)
  }
  // Taps, the shower and the cistern of the flat.
  let plumbing
  const syncWater = heard => (plumbing ??= waterVoices(context, master, (key, steps) => Promise.resolve(stage.sound(key, () => inSlices(function* () {
    const wave = yield* steps(), buffer = context.createBuffer(1, wave.length, runRate)
    buffer.getChannelData(0).set(wave)
    return buffer
  }()))), at => {
    const p = spot(at), dx = p.x - state.x, dz = p.z - state.z
    return .5 * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(1.2, Math.hypot(dx, dz))
  }))(state, heard)
  function syncHearth() {
    const level = active && burning && state.mode === 'walk' ? hearthLevel(burning) * (indoors(state.x, state.z) ? .35 : 1) : 0, time = context.currentTime
    const recording = level >= .0015 && foley.hearth()
    // Keep the fire audible through a slow load. Let the old source fade
    // as the recording comes in, or as the last coals go out.
    if (blaze && (level < .0015 || recording && recording !== blaze.src.buffer)) {
      const { src, gain } = blaze
      gain.gain.setTargetAtTime(0, time, .2)
      playing.add(src)
      src.onended = () => playing.delete(src)
      src.stop(time + 1.2)
      blaze = null
    }
    if (level < .0015) return
    if (!blaze) {
      const src = context.createBufferSource(), tone = context.createBiquadFilter(), gain = context.createGain(), pan = context.createStereoPanner?.()
      if (!recording && !fireBuffers.hearth) {
        const wave = hearthWave()
        fireBuffers.hearth = context.createBuffer(1, wave.length, hearthRate)
        fireBuffers.hearth.getChannelData(0).set(wave)
      }
      src.buffer = recording || fireBuffers.hearth
      src.loop = true
      if (recording) {
        fireBuffers.hearth = null
        src.loopStart = hearthLoop.offset
        src.loopEnd = hearthLoop.offset + hearthLoop.duration
      }
      tone.type = 'lowpass'
      gain.gain.value = 0
      const chain = src.connect(tone).connect(gain)
      if (pan) chain.connect(pan).connect(master)
      else chain.connect(master)
      src.start(time, src.loopStart + Math.random() * (recording ? hearthLoop.duration : src.buffer.duration))
      blaze = { src, tone, gain, pan }
    }
    const { x, z, distance } = burning
    blaze.gain.gain.setTargetAtTime(level, time, .25)
    blaze.tone.frequency.setTargetAtTime(9000 / (1 + .16 * distance), time, .25)
    blaze.pan?.pan.setTargetAtTime(distance < .4 ? 0 : .6 * ((x - state.x) * Math.cos(state.yaw) - (z - state.z) * Math.sin(state.yaw)) / Math.max(1.2, distance), time, .08)
  }
  // The nearest three sleds that move. Each keeps its own runners sounding.
  let sleds = []
  const runners = new Map(), sledBuffers = {}
  const runnerClips = { snow: 'sledSnow', ice: 'sledIce', hard: 'sledHard' }
  function runner(key, kind) {
    const src = context.createBufferSource(), tone = context.createBiquadFilter(), gain = context.createGain(), pan = context.createStereoPanner?.()
    const clip = kind !== 'rush' && foley.winter(runnerClips[kind])
    if (clip) {
      src.buffer = clip.buffer
      src.loopStart = clip.offset
      src.loopEnd = clip.offset + clip.duration
    } else {
      if (!sledBuffers[kind]) {
        const wave = sledWave(kind)
        sledBuffers[kind] = context.createBuffer(1, wave.length, sledRate)
        sledBuffers[kind].getChannelData(0).set(wave)
      }
      src.buffer = sledBuffers[kind]
    }
    src.loop = true
    tone.type = 'lowpass'
    gain.gain.value = 0
    const chain = src.connect(tone).connect(gain)
    if (pan) chain.connect(pan).connect(master)
    else chain.connect(master)
    src.start(0, clip ? clip.offset + Math.random() * clip.duration : Math.random() * src.buffer.duration)
    runners.set(key, { src, tone, gain, pan })
    return runners.get(key)
  }
  function syncSleds() {
    if (!sleds.length && !runners.size) return
    const time = context.currentTime, wanted = new Map()
    if (active && state.mode === 'walk') {
      const near = sleds.map(sled => ({ ...sled, distance: sled.ridden && (sled.key === 'me' || sled.key === state.ride?.at) ? 0 : Math.hypot(sled.x - state.x, sled.z - state.z) }))
      for (const sled of near.sort((a, b) => a.distance - b.distance).slice(0, 3)) {
        const { kind, level, tone, rate } = sledTone(sled)
        if (level > .0006) wanted.set(sled.key + kind, { kind, level, tone, rate, sled })
      }
      const rush = state.ride ? rushLevel(state.ride.speed) : 0
      if (rush > .0006) wanted.set('rush', { kind: 'rush', level: rush, tone: 1400, rate: 1 })
    }
    for (const [key, it] of runners) if (!wanted.has(key)) {
      it.gain.gain.setTargetAtTime(0, time, .07)
      it.src.stop(time + .6)
      runners.delete(key)
    }
    for (const [key, { kind, level, tone, rate, sled }] of wanted) {
      const it = runners.get(key) ?? runner(key, kind)
      it.gain.gain.setTargetAtTime(level, time, .06)
      it.tone.frequency.setTargetAtTime(tone, time, .08)
      it.src.playbackRate.setTargetAtTime(rate, time, .1)
      if (sled) it.pan?.pan.setTargetAtTime(sled.distance < .4 ? 0 : .7 * ((sled.x - state.x) * Math.cos(state.yaw) - (sled.z - state.z) * Math.sin(state.yaw)) / Math.max(1.2, sled.distance), time, .08)
    }
  }
  function rattle() {
    if (!active || state.mode !== 'walk') return
    const take = takes++ % 3
    playOnce(fireBuffers['rattle' + take] ??= canRattle(context, take))
  }
  function capClick() {
    if (active && state.mode === 'walk') playOnce(fireBuffers.cap ??= capSound(context, false))
  }
  function firework(kind, point, rare, seed) {
    if (active && state.mode === 'walk') fireworks.report(kind, point, rare, seed)
  }
  function playEffect(clip, key, fallback, mix) {
    if (clip) stage.play(clip.buffer, { ...mix, offset: clip.offset, duration: clip.duration })
    else stage.play(stage.sound(key, fallback), mix)
  }
  function playWater(kind, level, pan) {
    const recipe = kind === 'bubble' ? 'drain' : kind, take = Math.floor(Math.random() * waterTakes)
    playEffect(foley.water(kind), recipe + take, () => waterSound(context, recipe, take),
      { level: level * waterGain(recipe), rate: .93 + .14 * Math.random(), pan })
  }
  // A friend's strokes are much quieter than a jump into the lake.
  function water(kind, { x, z }, loud = 1) {
    if (!active || state.mode !== 'walk') return
    const dx = x - state.x, dz = z - state.z, distance = Math.hypot(dx, dz)
    const near = 1 - distance / (waterReach[kind] ?? 70)
    if (!(near > 0)) return
    const pan = distance < .5 ? 0 : .6 * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(1.2, distance)
    const level = kind === 'bubble' ? loud : .3 + .7 * loud
    playWater(kind === 'rise' ? 'drain' : kind, level * near * near, pan)
  }
  // Picking, eating, and burs that fly and cling. A whistle carries far, and
  // the air and the trees dull it on the way.
  // Hands and boots on rock, the walker's own or a friend's.
  let lastTake = -1
  function climb(kind, { x, z }, loud = 1) {
    if (!active || state.mode !== 'walk') return
    const dx = x - state.x, dz = z - state.z, distance = Math.hypot(dx, dz), level = loud * climbLevel(kind, distance)
    if (level < .0015) return
    const takes = climbTakes(kind)
    let take = Math.floor(Math.random() * takes)
    if (take === lastTake && takes > 1) take = (take + 1) % takes
    lastTake = take
    stage.play(stage.sound('climb' + kind + take, () => climbSound(context, kind, take)), {
      level, rate: .92 + .16 * Math.random(),
      pan: distance < .2 ? 0 : .5 * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(1, distance),
    })
  }
  let nextPocket = 0, glass
  function forage(kind, at, loud = 1, nearby) {
    const { x, z } = at
    if (!active || state.mode !== 'walk') return
    // A quick turn of the wheel can pass several things in one reach.
    if (kind === 'drawItem' || kind === 'stowItem') {
      if (context.currentTime < nextPocket) return
      nextPocket = context.currentTime + .18
    }
    const dx = x - state.x, dz = z - state.z, distance = nearby?.distance ?? Math.hypot(dx, dz)
    const chalkGain = chalkLevel(kind, distance)
    const level = (.4 + .6 * loud) * (chalkGain ?? forageLevel(kind, distance)) * (nearby?.gain ?? 1)
    if (level < .002) return
    // A throw gives the recording time to arrive before the first bounce.
    if (kind === 'toss' || kind === 'drawItem') foley.prepareObjects()
    // The hand animation sets the instant of the bite. An animal being
    // fed nearby still has its own quieter, positional sound.
    if ((at === state || nearby) && (kind === 'crunch' || kind === 'munch' || kind === 'sip')) {
      const bite = foley.meal(kind, at.food)
      if (bite) return stage.play(bite.buffer, {
        level: level * 1.45, offset: bite.offset, duration: bite.duration, rate: .96 + .08 * Math.random(),
        pan: nearby?.pan, dull: nearby?.dull,
      })
    }
    // Preserve the timing of repeated taps and mechanical sounds.
    const fixed = kind === 'pip' || kind === 'printer' || kind === 'chalkKnock' || Object.hasOwn(kitchenRows, kind)
    const clip = foley.action(kind) ?? foley.kitchen(kind) ?? foley.handling(kind) ?? foley.deck(kind)
    const make = chalkGain == null ? forageSound : chalkSound
    playEffect(clip, 'forage' + kind, glass[kind] ?? (() => make(context, kind)), {
      level, rate: fixed ? 1 : .92 + .16 * Math.random(),
      ...(kind === 'hoof' && { dull: 1200 + 8700 * Math.exp(-distance / 26) }),
      ...(kind === 'whistle' && { rate: .99 + .02 * Math.random(), dull: 1700 + 14000 * Math.exp(-distance / 130), room: 'open', echo: .08 + .4 * Math.min(1, distance / 260) }),
      pan: nearby?.pan ?? (distance < .5 ? 0 : (kind === 'whistle' ? .85 : .6) * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(1.2, distance)),
      ...(nearby && { dull: nearby.dull }),
    })
  }
  function playOnce(buffer, delay = 0) {
    if (!buffer) return
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(master)
    playing.add(source)
    source.onended = () => playing.delete(source)
    source.start(context.currentTime + delay)
  }
  // The ground and the window panes are right beside the walker. Only the
  // report itself has to come through the wall.
  function groundShake(event) {
    if (!active) return false
    const { roll, panes } = groundRoll(context, event)
    playOnce(roll, event.ground)
    playOnce(panes, event.ground)
    // Worked out before anything moves, so the view never stalls mid-shake.
    report = { event, ...quarryReport(context, event) }
    return true
  }
  function blast(event) {
    if (!active) return
    const { boom, panes } = report?.event === event ? report : quarryReport(context, event)
    report = null
    const source = context.createBufferSource(), pan = context.createStereoPanner?.()
    const gain = context.createGain(), filter = context.createBiquadFilter()
    source.buffer = boom
    filter.type = 'lowpass'
    filter.Q.value = -3
    const sound = shot = { source, gain, filter, level: 1 }
    muffle(sound, event.inside ? airInside(state.x, state.z, airing(state)) : 1, 0)
    source.connect(filter).connect(gain)
    if (pan) {
      pan.pan.value = .4 * event.bearing
      gain.connect(pan).connect(master)
    } else gain.connect(master)
    source.onended = () => { if (shot === sound) shot = null }
    source.start()
    playOnce(panes(event))
  }

  let purrBuffer, voice, lastPurr, cries = 0, chirps = 0, lastCry = null
  function stopPurr() {
    if (!voice) return
    voice.gain.gain.setTargetAtTime(0, context.currentTime, .024)
    voice.src.stop(context.currentTime + .12)
    voice = null
  }
  function purr({ pitch, voice: family }) {
    if (!active) return
    stopPurr()
    const src = context.createBufferSource(), gain = context.createGain()
    src.connect(gain).connect(master)
    voice = { src, gain }
    // A little of each cat's pitch carries over into its breathing.
    src.playbackRate.value = 1 + (pitch - 1) * .36
    if (foley.cats) {
      const count = voiceTakes
      lastPurr = lastPurr == null ? Math.floor(Math.random() * count)
        : (lastPurr + 1 + Math.floor(Math.random() * (count - 1))) % count
      const { offset, duration } = catTake('purr', lastPurr, family)
      src.buffer = foley.cats
      src.start(0, offset, duration)
    } else {
      src.buffer = purrBuffer ??= catPurr(context)
      src.start()
    }
  }

  const catSound = (kind, take) => ['cat' + kind + take, () => crySound(context, kind, take)]
  let stockingHisses = false
  function expectCats() {
    if (!active) return
    foley.prepareCats()
    if (!stockingHisses) {
      stockingHisses = true
      stage.stock(Array.from({ length: cryTakes }, (_, i) => catSound('hiss', i)))
    }
  }
  // Always synthesize hisses. For the other calls use the recording when ready.
  async function meow({ kind, take, pitch, voice, bend, ...cat }) {
    if (!active || state.mode !== 'walk') return
    const heard = cryHeard(cat, state, !last?.onRoof && indoors(state.x, state.z))
    if (!heard) return
    expectCats()
    const mix = { ...heard, rate: pitch, bend }
    if (take >= voiceTakes) mix.level *= .88
    const clip = foley.cats && catTake(kind, take, voice)
    if (clip) {
      stage.play(foley.cats, { ...mix, ...clip })
    } else {
      const now = context.currentTime
      let buffer = stage.sound(...catSound(kind, take))
      if (buffer.then) {
        buffer = await buffer
        if (!active || context.currentTime - now > .3) return
      }
      stage.play(buffer, mix)
    }
    lastCry = kind
    cries++
  }

  // The hens and the dogs of the yards, each from where it is. Through the wall of a room
  // only the crowing and the barking come.
  async function yard({ kind, name, take = Math.floor(Math.random() * yardTakes), big = 1, ...voice }) {
    if (!active || state.mode !== 'walk') return
    if (kind === 'cock') {
      const heard = hearing(kind, [voice.x, voice.z], state)
      if (heard.level > .004) call({ kind, ...heard, level: heard.level * (voice.shut ? .5 : 1), times: [{ delay: 0, take, level: 1 }], rate: 1 })
      return
    }
    const heard = yardHeard(kind ?? name, voice, state)
    if (!heard || heard.level < .002) return
    const rate = (.95 + .1 * Math.random()) / (kind || name === 'growl' ? big ** .8 : 1)
    if (kind) return call({ kind, ...heard, times: [{ delay: 0, take, level: 1 }], rate })
    const inside = !mix || mix.outside < 1
    if (inside && !(mix?.outside > .1)) return
    const now = context.currentTime, buffer = await stage.sound('yard' + name + take, () => yardSound(context, name, take))
    if (!active || context.currentTime - now > .5) return
    stage.play(buffer, { ...heard, rate, level: heard.level * (inside ? mix.outside : 1) })
  }

  // The crickets nearby, one by one. The chorus of all the others is a layer of its own.
  function chirp({ kind, take, pitch, delay, ...from }) {
    if (!active || state.mode !== 'walk') return
    const heard = cricketHeard({ kind, ...from }, state), open = mix?.outside ?? 1
    if (!heard || heard.level * open < .001) return
    stage.play(stage.sound(kind + take, () => cricketSound(context, kind, take)), { ...heard, level: heard.level * open, rate: pitch, delay })
    chirps++
  }

  // Brief intercom buzz on the same master channel as the walking sounds.
  function buzzer() {
    if (!active) return
    const oscillator = context.createOscillator(), gain = context.createGain()
    const t = context.currentTime + 0.03
    oscillator.type = 'triangle'
    oscillator.frequency.value = 185
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.135, t + 0.018)
    gain.gain.setValueAtTime(0.135, t + 0.26)
    gain.gain.linearRampToValueAtTime(0, t + 0.3)
    oscillator.connect(gain).connect(master)
    oscillator.start(t)
    oscillator.stop(t + 0.31)
  }

  // A stone click and a soft chord on the existing Walk mix.
  function rockSignal() {
    if (!active || context.state !== 'running') return
    for (const [delay, from, to, seconds, level] of [
      [0, 990, 540, 0.09, 0.045],
      [0.11, 220, 220, 2.7, 0.037],
      [0.35, 330, 330, 2.2, 0.026],
      [0.74, 660, 660, 1.7, 0.012],
    ]) {
      const note = context.createOscillator(), gain = context.createGain()
      const start = context.currentTime + delay
      note.frequency.setValueAtTime(from, start)
      note.frequency.exponentialRampToValueAtTime(to, start + seconds * 0.68)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(level, start + seconds * 0.17)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
      note.connect(gain).connect(master)
      note.start(start)
      note.stop(start + seconds)
    }
  }

  // A short, softened scrape for packing, a swish on release and a distant thump.
  // The throw comes from the hand, the impact from wherever the ball burst.
  // A direct hit on the listener stays centred.
  const snowLevels = { scoop: .18, throw: .102, powder: .23, wall: .25, coat: .29 }
  function snowEffect(kind, at) {
    if (!active || state.mode !== 'walk' || !mix?.snow) return
    const dx = at ? at.x - state.x : 0, dz = at ? at.z - state.z : 0
    const distance = Math.hypot(dx, dz), reach = kind === 'throw' ? 10 : 25
    if (distance >= reach) return
    const pan = .78 * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(1, distance)
    const level = snowLevels[kind] * mix.snow * (1 - (distance / reach) ** 2) / (1 + distance * .14)
    const clip = foley.winter(kind)
    if (clip) {
      stage.play(clip.buffer, { offset: clip.offset, duration: clip.duration,
        level, pan, rate: .954 + .092 * Math.random(), dull: 16000 / (1 + .13 * distance) })
    } else {
      // The boot recording still works while the winter file is unavailable.
      const buffer = tracks.get('snow')?.buffer, toss = kind === 'throw', hit = !toss && kind !== 'scoop'
      if (buffer) stage.play(buffer, { level, pan, dull: hit ? 1100 : toss ? 3500 : 2100,
        rate: hit ? .83 : toss ? 1.45 : .94, offset: (hit ? 4 : toss ? 8 : 1) * snowSeconds, duration: snowSeconds })
    }
  }

  let footfalls = 0, underfoot = null, nextStep = 0, stepTake = 0
  const stepOf = (surface, take) => [surface + take, () => stepSound(context, surface, take)]
  // Making the first sound of all takes longer than a frame. Do it before anybody walks.
  const firstSteps = () => stage.stock((state.season === 3 ? ['concrete', 'tile', 'boards'] : ['asphalt', 'grass', 'earth', 'litter']).map(surface => stepOf(surface, 0)))
  // Echo from the space around the feet.
  const echoes = { concrete: ['stairs', .5], tile: ['hall', .3], carriage: ['hall', .18], boards: ['hall', .14] }
  function splashInPool(at, strength) {
    if (!active || state.mode !== 'walk' || !pools?.wet(at, raining(state.weather))) return
    const dx = at.x - state.x, dz = at.z - state.z, distance = Math.hypot(dx, dz)
    const level = (.025 + .065 * clamp(strength)) * clamp(1 - distance / 14) ** 2
    if (level < .002) return
    playEffect(foley.puddle(), 'wet0', () => wetStep(context, 0), {
      level, rate: .94 + .14 * Math.random(),
      pan: .7 * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(1, distance),
    })
  }
  function dryStep(surface, pace, landing, inside, crouched, nearby, at) {
    // A friend's foot never advances our stride or delays our own sound.
    if (!nearby && context.currentTime < nextStep) return
    const contact = foley.contact(surface)
    let take = stepTake
    if (nearby) take = Math.floor(Math.random() * stepTakes)
    else {
      nextStep = context.currentTime + .24
      if (!contact) {
        take = surface === underfoot ? (stepTake + 1 + Math.floor(Math.random() * (stepTakes - 1))) % stepTakes : 0
        stepTake = take
        if (surface !== underfoot) stage.stock(Array.from({ length: stepTakes }, (_, i) => stepOf(surface, i)))
      }
      underfoot = surface
    }
    const [room, echo] = inside ? echoes[surface] ?? [] : []
    const level = footsteps * stepLevel(surface, pace, landing, crouched) * (.88 + .2 * Math.random()) * (nearby?.gain ?? 1)
    const step = {
      level: level * stepGain(state, landing, nearby), room, echo, rate: (landing ? .87 : .95) + .1 * Math.random(),
      pan: nearby?.pan ?? (landing ? 0 : footfalls % 2 ? .09 : -.09), dull: nearby?.dull ?? clearEars,
    }
    if (contact) {
      // Needle litter is softer than a layer of dry autumn leaves.
      stage.play(contact.buffer, { ...step, offset: contact.offset, duration: contact.duration,
        dull: Math.min(step.dull, surface === 'litter' ? 3600 : surface === 'leaves' && raining(state.weather) ? 2400 : clearEars) })
    } else stage.play(stage.sound(...stepOf(surface, take)), step)
    const rain = raining(state.weather), pool = !inside && at && pools?.wet(at, rain)
    if (pool || (!inside && rain && splashes(surface))) {
      const wet = pool ? foley.puddle() : foley.contact('wet'), splashTake = take % 3
      // A run kicks more water sideways than a careful step.
      const splash = pool ? Math.min(1, .6 + .08 * pace) : landing ? .75 : Math.min(.75, .28 + .06 * pace)
      if (wet) stage.play(wet.buffer, { ...step, offset: wet.offset, duration: wet.duration, level: level * splash })
      else stage.play(stage.sound('wet' + splashTake, () => wetStep(context, splashTake)), { ...step, level: level * splash })
    }
    if (!nearby) footfalls++
  }
  function iceStep(pace, landing, crouched, at) {
    const now = context.currentTime
    if (!at && now < nextStep) return true
    const clip = foley.winter('boot')
    if (!clip) return false
    const { rate, gain } = snowStep(pace, landing, crouched)
    const level = footsteps * gain * stepGain(state, landing, at)
    stage.play(clip.buffer, { offset: clip.offset, duration: clip.duration, rate,
      level: level * (at ? at.gain * (mix.snow || 1) : mix.snow),
      pan: at ? at.pan : landing ? 0 : footfalls % 2 ? .1 : -.1, dull: at?.dull })
    if (!at) {
      nextStep = now + .24
      underfoot = 'ice'
      footfalls++
    }
    return true
  }
  function nearby(cue, friend, y, roof) {
    if (!active || context.state !== 'running' || state.mode !== 'walk') return
    const here = roof ? null : roomAround(state.x, state.z)
    const there = friend.roof ? null : roomAround(friend.x, friend.z)
    const at = earshot(state, y, friend, here, there, cue)
    const { surface, pace, landing, kind } = cue
    if (kind) return forage(kind, friend, kind === 'clink' ? .4 : kind === 'breath' ? .3 : 1, at)
    if (!footsteps || at.gain < .01) return
    const crouched = friend.crouch > .3
    if (surface === 'ice' && iceStep(pace, landing, crouched, at)) return
    if (surface !== 'snow' && surface !== 'ice') return dryStep(surface, pace, landing, !!there, crouched, at, !friend.roof && friend)
    // The local snow track has a moving pan and gain. Share only its recording.
    const track = tracks.get('snow')
    if (!track) return void load('snow')
    if (!track.buffer) return
    const { gain, rate } = snowStep(pace, landing, crouched)
    stage.play(track.buffer, {
      level: footsteps * gain * at.gain * (mix.snow || 1),
      rate, pan: at.pan, dull: at.dull,
      offset: foley.snow(snowSlots) * snowSeconds, duration: snowSeconds,
    })
  }
  // Keep one sliding sound under both boots. No extra impacts or footprints.
  let glide, nextBrush = 0
  function syncGlide(speed) {
    const time = context.currentTime
    if (!active || state.season !== 3 || speed < .25 || !footsteps) {
      if (glide) {
        glide.gain.gain.setTargetAtTime(0, time, .022)
        glide.src.stop(time + .12)
        glide = null
      }
      return
    }
    if (!glide) {
      const clip = foley.glide()
      if (!clip) return
      const src = context.createBufferSource(), gain = context.createGain()
      src.buffer = clip.buffer
      src.loop = true
      src.loopStart = clip.offset
      src.loopEnd = clip.offset + clip.duration
      gain.gain.value = 0
      src.connect(gain).connect(master)
      src.start(time, clip.offset + Math.random() * clip.duration)
      glide = { src, gain }
    }
    const fast = clamp(speed / 8)
    glide.gain.gain.setTargetAtTime(footsteps * .095 * Math.sqrt(fast), time, .045)
    glide.src.playbackRate.setTargetAtTime(.65 + .55 * fast, time, .06)
  }
  function footfall(pace, landing, stand, share, roof = !!last?.onRoof, brush = 0) {
    const audible = active && context.state === 'running'
    if (!audible && !share) return
    const inside = !roof && indoors(state.x, state.z)
    // Only the walker knows exactly what their foot hit, especially at
    // the edge of a road or when standing on a raised object.
    let surface = state.season === 3 && !inside ? 'snow' : ground(state, roof, stand)
    if (surface === 'brook') surface = 'bog'
    if (surface === 'snow' && (stand?.ice ?? state.onIce)) surface = 'ice'
    share?.((landing ? 'land ' : 'step ') + surface + ' ' + Math.min(8, Math.round(pace)))
    if (!audible) return
    if (surface === 'ice') {
      foley.glide()
      if (iceStep(pace, landing, state.crouch > .3)) return
    }
    if (brush > .06 && !inside && !roof && context.currentTime >= nextBrush && footsteps) {
      nextBrush = context.currentTime + .3
      const side = footfalls % 2 ? .21 : -.21
      playEffect(foley.brush(), 'foragerustle', () => forageSound(context, 'rustle'), {
        level: footsteps * brush * (.057 + .006 * Math.min(4, pace)) * (state.crouch > .3 ? .55 : 1),
        pan: side, to: -side, rate: .86 + .2 * Math.random(), dull: state.season === 3 ? 2700 : 7400,
      })
    }
    if (surface !== 'snow' && surface !== 'ice') return dryStep(surface, pace, landing, inside, state.crouch > .3, null,
      !roof && { x: state.x, z: state.z, y: stand?.level })
    const track = tracks.get('snow')
    if (!track?.buffer) return
    underfoot = 'snow'
    const now = context.currentTime
    // Don't stack footsteps after a long frame or a simulated time jump.
    if (now < track.nextContact) return
    const source = context.createBufferSource()
    source.buffer = track.buffer
    const { rate, gain } = snowStep(pace, landing, state.crouch > .3)
    source.playbackRate.value = rate
    track.gain.gain.setTargetAtTime(footsteps * gain * mix.snow * stepGain(state, landing), now, 0.005)
    track.pan?.pan.setTargetAtTime(landing ? 0 : footfalls % 2 ? 0.1 : -0.1, now, 0.012)
    track.nextContact = now + 0.24
    source.connect(track.gain)
    source.start(now, foley.snow(snowSlots) * snowSeconds, snowSeconds)
    source.onended = () => source.disconnect()
    footfalls++
  }

  // Space individual calls in audio time so suspending the tab freezes
  // the interval too. A muted layer must not keep queuing silent sources.
  function playCall(name, track) {
    if (track.call || !active || !mix[name] || !track.buffer) return
    const owl = name === 'owl'
    const source = context.createBufferSource()
    source.buffer = track.buffer
    const hour = periods[hourOf(state)] ?? periods.daytime
    const rate = owl ? 0.87 + Math.random() * 0.21 : 0.96 + Math.random() * 0.08
    source.playbackRate.value = rate
    const now = context.currentTime
    const gap = owl ? 26 + Math.random() * 37 : (0.34 + Math.random()) * hour.gap
    const start = now + (track.called ? gap : owl ? 1.7 + Math.random() * 2 : 0.18)
    // Spring dawn is more continuous, while autumn has shorter phrases.
    const phrase = (state.season === 2 ? 4 : 7) + Math.random() * 6
    const duration = owl ? track.buffer.duration / rate : phrase
    const offset = owl ? 0 : Math.random() * Math.max(0, track.buffer.duration - duration * rate)
    const envelope = context.createGain()
    source.connect(envelope).connect(track.gain)
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(1, start + (owl ? 0.13 : 0.65))
    envelope.gain.setValueAtTime(1, start + duration - 0.86)
    envelope.gain.linearRampToValueAtTime(0, start + duration)
    track.call = source
    track.start = start
    track.period = state.timeOfDay
    track.called = true
    source.onended = () => {
      envelope.disconnect()
      track.call = null
      playCall(name, track)
    }
    source.start(start, offset)
    source.stop(start + duration)
  }

  async function load(name) {
    const gain = context.createGain()
    gain.gain.value = 0
    const pan = context.createStereoPanner?.(), output = windy.has(name) ? breeze : master
    if (pan) gain.connect(pan).connect(output)
    else gain.connect(output)
    const track = { gain, pan }
    tracks.set(name, track)
    try {
      if (name === 'rain' || name === 'downpour') {
        track.buffer = name === 'rain' ? await decode(name).catch(() => rainLoop(context)) : await decode(name)
        track.filter = context.createBiquadFilter()
        track.filter.type = 'lowpass'
        track.filter.Q.value = -3
        track.filter.connect(gain)
      } else if (name === 'leaves') {
        track.buffer = await decode('autumn').catch(() => decode('leaves'))
      } else if (hums.includes(name)) {
        track.buffer = await humLoop(context, name)
      } else if (name === 'store') {
        track.buffer = coolerLoop(context)
        track.scan = registerSounds(context, gain)
      } else {
        track.buffer = await decode(name)
      }
      if (name === 'snow') return
      if (name !== 'birds' && name !== 'owl') {
        const source = context.createBufferSource()
        source.buffer = track.buffer
        source.loop = true
        source.connect(track.filter ?? gain)
        source.start(0, Math.random() * source.buffer.duration)
      }
      adjust(name, track)
      // Keep the lighter patter up until the heavy rain is actually audible.
      if (name === 'downpour' && tracks.has('rain')) adjust('rain', tracks.get('rain'))
    } catch (error) {
      gain.disconnect()
      pan?.disconnect()
      // Retry on re-entry, not on every metre of a walk.
      track.failed = true
      console.warn('Could not play ambient sound', name, error)
    }
  }

  function adjust(name, track) {
    // Moving during a download must leave the gain at zero until the fade-in.
    if (!track.buffer) return
    if (name === 'snow') {
      if (!mix.snow) track.gain.gain.setTargetAtTime(0, context.currentTime, 0.012)
      return
    }
    if (name === 'birds' || name === 'owl') {
      if (!mix[name]) {
        // Allow a sounding phrase to fade. Cancel pending calls so dawn
        // can start promptly after switching back from a silent night.
        if (track.called) track.call?.stop(context.currentTime + 1.6)
        track.called = false
      } else if (track.call && track.start > context.currentTime && track.period !== state.timeOfDay) {
        // A gap picked at dusk could otherwise delay the dawn chorus.
        track.called = false
        track.call.stop()
      } else playCall(name, track)
    }
    // Keep the same loop playing through doorways, easing the high patter
    // out as the listener moves inside. A roof is still outdoors.
    track.filter?.frequency.setTargetAtTime(outsideCutoff(1650, 18000, mix.outside), context.currentTime, .13)
    const level = name === 'rain' && mix.downpour && tracks.get('downpour')?.buffer ? mix.rain * stormRain.rain : mix[name]
    // Give close contacts room above continuous wind, water and birds.
    // Keep the weather mix and the quieter leaf detail intact.
    const background = layers.includes(name) && name !== 'rain' && name !== 'leaves'
    track.gain.gain.setTargetAtTime(background ? .62 * level : level, context.currentTime, track.filter ? .18 : .38)
    track.pan?.pan.setTargetAtTime(mix[name + 'Pan'] || 0, context.currentTime, 0.18)
  }

  // Follow what the walker does and what goes on around them. These events
  // come from the state that is drawn, so nothing sounds without a cause.
  let doors, hands, waters, swimmers, farther, flocks, lastCall = null, called = 0, breathing = 0
  let neighbours, television, freight, distantTrain, bells, warning = false
  function stopDistantTrain() {
    distantTrain?.stop()
    distantTrain = null
  }
  function crossing(lit, seconds) {
    if (!bells || !lit && !warning) return
    warning = bells(lit && active && state.mode === 'walk', seconds, mix?.outside)
    if (warning && distantTrain) stopDistantTrain()
  }
  let morningTake
  function prepareHorn() {
    return morningTake ??= Promise.resolve(stage.sound('calltrain0', () => callSound(context, 'train', 0)))
      .catch(error => console.warn('Could not play the morning freight', error))
  }
  async function freightHorn(at) {
    if (!active || state.mode !== 'walk') return
    const day = state.watch.day
    const clip = await prepareHorn()
    if (!clip || !active || state.mode !== 'walk' || day !== state.watch.day) return
    stopDistantTrain()
    stage.play(clip, freightHornMix(state, at, mix?.outside))
  }
  function train(at) {
    if (!at || !active || state.mode !== 'walk') {
      freight?.(null)
      freight = null
      return
    }
    if (!freight) {
      stopDistantTrain()
      freight = passingTrain(context, stage, master, state, at.morning)
    }
    freight(at, mix?.outside)
  }
  async function household(event) {
    if (!mix?.outside && !event.floor) return
    const { kind, take } = event, now = context.currentTime
    try {
      const buffer = await stage.sound('home' + kind + take, () => homeSound(context, kind, take))
      if (!active || context.currentTime - now > 1) return
      const heard = homeHeard(event, state, mix.outside)
      if (!heard) return
      const source = stage.play(buffer, heard)
      if (kind === 'tv') television = source
    } catch (error) {
      console.warn('Could not play a household sound', kind, error)
    }
  }
  function liven(time, onRoof) {
    const stairs = !onRoof && inStairs(state.x, state.z)
    for (const { kind, move, from } of doors(state)) {
      const dx = from ? from.x - state.x : 0, dz = from ? from.z - state.z : 0, distance = Math.hypot(dx, dz), near = 1 - distance / 32
      if (!(near > 0)) continue
      const room = kind === 'steel' || kind === 'flat' ? 'stairs' : kind === 'window' || kind === 'gate' ? undefined : 'hall'
      playEffect(foley.door(kind, move), kind + move, () => doorSound(context, kind, move),
        { level: doorGain(kind) * (from ? near * near : 1), rate: .97 + .06 * Math.random(), room, echo: room ? room === 'stairs' ? stairs ? .4 : .2 : .16 : 0,
          ...(distance > .5 && { pan: .6 * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(1.2, distance) }) })
    }
    for (const { kind, level, hollow } of hands(state)) {
      const action = kind === 'switch' ? state.flashlight ? 'lightOn' : 'lightOff' : kind
      playEffect(foley.door(action), kind, () => handSound(context, kind),
        { level: level * handGain(kind), rate: .96 + .08 * Math.random(),
          ...(hollow && { room: 'hall', echo: .18 }) })
    }
    for (const { kind, level, pan = 0 } of waters(state)) playWater(kind, level, pan)
    if (television && !powered(state)) {
      television.stop()
      television = null
    }
    if (time == null) return
    const now = context.currentTime
    if (now > breathing) {
      breathing = now + .5
      breeze.gain.setTargetAtTime(gust(time, state.weather === 'thunderstorm'), now, .8)
    }
    // Leave the morning call recognisable even far from the tracks.
    const scheduled = state.watch && state.timeOfDay === 'morning'
    if (scheduled && !morningTake) prepareHorn()
    for (const event of farther(time, state)) if (event.kind !== 'train' || !scheduled && !freight && !warning) call(event)
    const home = neighbours(time, state, onRoof)
    if (home) household(home)
  }
  // Walls keep out the small birds and dull the rest. Shops drown them out.
  const near = new Set(['tit', 'bullfinch', 'swift', 'sparrow', 'pigeon', 'wings'])
  async function call({ kind, times, level, pan, dull, echo, passing, rate }) {
    const inside = !mix || mix.outside < 1
    let through = 1
    if (inside) {
      if (inShop(state.x, state.z, true) || inSunShop(state.x, state.z) || (shopAt(state.x, state.z) && !shopAt(state.x, state.z).airy)) return
      through = Math.max(mix?.outside ?? 0, near.has(kind) ? 0 : .2)
      if (!through) return
    }
    const tone = inside ? Math.min(dull, 420 + 9000 * (mix?.outside ?? 0)) : dull
    const drift = passing ? (Math.random() < .5 ? -1 : 1) * (kind === 'train' ? .25 : .7) : 0
    lastCall = kind
    called++
    try {
      const takes = [...new Set(times.map(t => t.take))]
      const ready = new Map(await Promise.all(takes.map(async take =>
        [take, await stage.sound('call' + kind + take, () => callSound(context, kind, take))])))
      if (!active || (kind === 'train' && (freight || warning))) return
      for (const { delay, take, level: own } of times) {
        const source = stage.play(ready.get(take), {
          level: level * own * through, delay, rate, dull: tone, room: 'open', echo, pan: pan - drift, to: pan + drift,
        })
        if (kind === 'train') distantTrain = source
      }
    } catch (error) {
      console.warn('Could not play a distant sound', kind, error)
    }
  }

  function update(time, onRoof = false, friends = [], crackers = [], shells = [], iceSpeed = 0) {
    if (!active) return
    cycle.update(state.mode === 'walk' && state.seat?.cycle)
    if (iceSpeed || glide) syncGlide(iceSpeed)
    if (state.food === rodId) foley.prepareAngling()
    if (state.food === 'puzyri' || state.food === 'pistolet') foley.prepareToys()
    if (state.stoking < Infinity || burning?.distance < 6) foley.prepareRoast()
    if (state.hold || friends?.some(p => p.hold && Math.hypot(p.x - state.x, p.z - state.z) < 22)) foley.prepareLifting()
    // There may only be a fraction of a second between seeing a friend
    // pick up an apple and hearing the first bite. Warm it on approach.
    if (state.food || mouthful[state.finds] || friends?.some(p =>
      Math.hypot(p.x - state.x, p.z - state.z) < 10)) {
      foley.prepareMeal()
      foley.prepareHandling()
    }
    if (state.deck && Math.hypot(state.deck.x - state.x, state.deck.z - state.z) < 8) foley.prepareDeck()
    fireworks.update(friends, crackers, shells)
    syncSpray()
    const hz = hearingCutoff(state)
    if (hz !== cutoff) {
      earFilter.frequency.setTargetAtTime(hz, context.currentTime, hz < cutoff ? .05 : .12)
      cutoff = hz
    }
    syncHearth()
    syncDeck()
    radio(volume && state, onRoof)
    syncWater(active && state.mode === 'walk' && !last?.onRoof)
    syncSleds()
    liven(time, onRoof)
    swimmers(state, friends, water)
    if (mix?.store && !onRoof) tracks.get('store')?.scan?.(time, state)
    const { x, z, yaw, season, overcast, weather, timeOfDay, swimming, wading } = state
    const air = onRoof ? 0 : airing(state), power = powered(state), feederOn = !!state.feederOn
    const runoff = Math.ceil(24 * draining(weather, time)) / 24
    if (
      last &&
      Math.abs(x - last.x) + Math.abs(z - last.z) < 0.65 &&
      Math.abs(yaw - last.yaw) < 0.1 &&
      swimming === last.swimming && wading === last.wading &&
      season === last.season &&
      overcast === last.overcast &&
      weather === last.weather &&
      runoff === last.runoff &&
      power === last.power && feederOn === last.feederOn &&
      timeOfDay === last.timeOfDay &&
      onRoof === last.onRoof && air === last.air && indoors(x, z) === indoors(last.x, last.z)
    )
      return
    last = { x, z, yaw, season, overcast, weather, timeOfDay, swimming, wading, onRoof, air, power, feederOn, runoff }
    mix = mixAt(last)
    foley.prepare(last)
    if (!onRoof && indoors(x, z)) foley.prepareFloors()
    if (!onRoof && state.stairStep === flatStep && flatRoom(x, z) === 'kitchen') foley.prepareKitchen()
    if (!onRoof && (inShop(x, z, true) || inSunShop(x, z) || inGrocer(x, z) || shopAt(x, z))) foley.prepareHandling()
    if (mix.shore > 0 || swimming || wading) foley.prepareWater()
    mix.downpour = weather === 'thunderstorm' ? mix.rain * stormRain.downpour : 0
    Object.assign(mix, humsAt({ ...last, mains: +power, stairStep: state.stairStep, sunUpper: state.sunUpper }, onRoof, mix.outside))
    if (weather !== 'thunderstorm') stopThunder()
    else if (rumble) muffle(rumble, mix.outside)
    if (shot) muffle(shot, mix.outside)
    mix.store = onRoof || !power ? 0 : storeLevel(last)
    for (const name of sounds) {
      const track = tracks.get(name)
      if (track) adjust(name, track)
      else if (mix[name] > 0) load(name)
    }
  }

  function sync() {
    const wanted = state.mode === 'walk' && !muted && !away && !paused && !document.hidden
    if (!wanted) {
      if (state.mode === 'walk') voices?.mute()
      else voices?.stop()
      if (active) {
        active = false
        syncGlide(0)
        cycle.update()
        radio()
        stopThunder()
        train(null)
        crossing(false)
        distantTrain = null
        stage.stop()
        television = null
        fireworks.stop()
        hiss?.src.stop(context.currentTime + .09)
        hiss = null
        blaze?.src.stop(context.currentTime + .09)
        blaze = null
        tune?.src?.stop(context.currentTime + .09)
        tune = null
        for (const src of playing) src.stop(context.currentTime + .09)
        playing.clear()
        shot?.source.stop(context.currentTime + .12)
        shot = null
        stopPurr()
        tracks.get('snow')?.gain.gain.setTargetAtTime(0, context.currentTime, 0.02)
        for (const [name, track] of tracks) if (track.failed) tracks.delete(name)
        master.gain.setTargetAtTime(0, context.currentTime, 0.035)
        pauseTimer = setTimeout(() => context.suspend().catch(() => {}), 220)
      }
      return
    }
    if (!Context || (active && context.state === 'running')) return
    if (!context) {
      // Direct Walk links start silently until the first real input.
      if (!interacted) return
      try {
        context = new Context()
        master = context.createGain()
        master.gain.value = 0
        earFilter = context.createBiquadFilter()
        earFilter.type = 'lowpass'
        earFilter.frequency.value = cutoff = hearingCutoff(state)
        master.connect(earFilter).connect(limiter(context))
        breeze = context.createGain()
        breeze.connect(master)
        stage = soundStage(context, master)
        bells = crossingBells(context, stage, state)
        cycle = cycleAudio(context, master, stage, foley, state)
        radio = observerRadio(context, master, { at: radioAt, hiss: noise, earHeight, roomAround })
        fireworks = fireworkAudio(context, master, stage, foley, state, earHeight,
          p => (p === state ? last?.onRoof : p.roof) ? null : roomAround(p.x, p.z))
        firstSteps()
        glass = glassSounds(context)
        // There may be no idle time at all between picking up a bottle
        // and throwing it. Give input a turn between short sound batches.
        inTurns(glass.ahead(), undefined, 1)
      } catch {
        return
      }
    }
    clearTimeout(pauseTimer)
    context.resume().catch(() => {})
    if (!active) foley.retryMissing()
    foley.prepareDoors()
    active = true
    last = null
    // Start afresh, so a door used while muted does not slam on return.
    doors = doorWatch()
    hands = handWatch()
    waters = waterWatch()
    swimmers = nearbySwimmers()
    farther ??= callWatch(data, Math.random, kind => flocks?.heard(kind) ?? [])
    neighbours ??= homeWatch(data)
    update()
    master.gain.setTargetAtTime(volume, context.currentTime, 0.16)
  }

  let volume = 1, footsteps = .8
  function loudness(value, stepVolume = footsteps) {
    volume = value
    if (!value) voices?.mute()
    footsteps = stepVolume
    if (active) master.gain.setTargetAtTime(volume, context.currentTime, 0.05)
  }
  function toggle() {
    setEnabled(!interacted || muted)
  }
  function setEnabled(enabled) {
    muted = !enabled
    interacted = true
    savePreference('nature', enabled ? 'on' : 'off')
    sync()
    notify(muted)
  }

  document.addEventListener('visibilitychange', sync)
  window.addEventListener('pagehide', () => {
    away = true
    sync()
  })
  window.addEventListener('pageshow', () => {
    away = false
    sync()
  })
  for (const event of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    window.addEventListener(
      event,
      (e) => {
        if (!e.isTrusted || e.target.closest?.('#sound') || (state.mode === 'walk' && e.code === 'KeyN'))
          return
        const first = !interacted
        interacted = true
        if (state.mode === 'walk' && !muted && context?.state !== 'running') {
          sync()
          if (first) notify()
        }
      },
      true,
    )
  }
  return {
    update,
    train,
    freightHorn,
    crossing,
    speak: voices?.speak,
    stepDialogue: voices?.step,
    get recentDialogue() { return voices?.recent },
    loudness,
    footfall,
    expectCycle() { if (active) foley.cycle() },
    cycle(kind, at) { if (active && state.mode === 'walk') cycle.cue(kind, at) },
    household(event) {
      if (active && state.mode === 'walk') household(event)
    },
    // A conversation outside the shop has the same pair of voices as
    // the neighbours behind a door. Locate it between the two speakers.
    chat({ x, z }, take) {
      if (active && state.mode === 'walk') household({ kind: 'murmur', site: [x, z], take, rate: 1, yard: true })
    },
    splashInPool,
    nearby,
    snowEffect,
    rattle,
    capClick,
    firework,
    cracker: firework,
    forage,
    climb,
    water,
    // The birds in sight, and those that have just flown up.
    birds(at) {
      flocks = at
      if (active) for (const { kind, x, z, count, coo } of at.calls) {
        if (coo) {
          const heard = hearing('pigeon', [x, z], state)
          if (heard.level > .004) call({ kind: 'pigeon', ...heard, passing: false, rate: .94 + .12 * Math.random(), times: [{ delay: 0, take: Math.floor(3 * Math.random()), level: .4 + .25 * Math.random() }] })
          continue
        }
        const take = birds[kind].length < .2 ? 0 : birds[kind].length < .4 || birds[kind].on === 'water' ? 1 : 2, heard = hearing('wings', [x, z], state)
        if (heard.level < .004) continue
        call({ kind: 'wings', ...heard, passing: false, rate: 1,
          times: Array.from({ length: Math.min(4, count) }, (_, i) => ({ delay: .09 * i + .06 * Math.random(), take, level: .5 + .3 * Math.random() })) })
      }
    },
    // The nearest campfire, or nothing.
    hearth(at) { burning = at },
    sleds(all) {
      sleds = all
      if (active || runners.size) syncSleds()
    },
    get runners() { return [...runners.keys()] },
    thunder,
    purr,
    meow,
    yard,
    chirp,
    expectCats,
    expectWoodland() { if (active) foley.prepareWoodland() },
    rockSignal,
    groundShake,
    blast,
    buzzer,
    stopPurr,
    pause(value) {
      paused = value
      sync()
    },
    sync,
    toggle,
    setEnabled,
    supported: !!Context,
    get enabled() {
      return !muted
    },
    status: () => ({
      muted,
      ...(active && mix?.rain && { rain: mix.rain, sheltered: mix.sheltered, thunder: !!rumble }),
      footfalls,
      underfoot,
      calls: called,
      lastCall,
      cries,
      chirps,
      lastCry,
      playing:
        active &&
        context?.state === 'running' &&
        ambient.some((name) => mix[name] && tracks.get(name)?.buffer),
      layers: ambient.filter((name) => active && mix[name] > 0 && tracks.get(name)?.buffer),
    }),
  }
}
