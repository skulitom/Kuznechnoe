import { dice, draw, finish, puff } from './synth.js'
import { bubbles } from './stepAudio.js'
import { under } from './dive.js'
import { inWater } from './splash.js'

const rate = 32000
export const waterTakes = 4

// Follow the walker through the water. Distances give each wading step and
// swimming stroke, so nothing sounds while standing still or after a jump
// across the map.
export function waterWatch() {
  let last, travelled = 0, steps = 0
  return state => {
    const { x, z, swimming = false, wading = false, jump = 0 } = state
    const wet = swimming || wading, before = last
    const down = wet && under({ crouch: state.crouch, depth: state.immersion }) > 0.5
    last = { x, z, swimming, wading, wet, down, jump, frozen: state.season === 3 }
    const moved = before && Math.hypot(x - before.x, z - before.z)
    if (!before || last.frozen || before.frozen || moved > 3) {
      travelled = steps = 0
      return []
    }
    const events = []
    const depth = Math.min(1, state.immersion ?? 0)
    // A jump lands in the water once, when the feet stop falling.
    if (wet && before.jump > 0.02 && jump <= 0.02) {
      events.push({ kind: 'splash', level: swimming ? 1 : 0.62 })
    } else if (down !== before.down && wet && before.wet) events.push({ kind: down ? 'dip' : 'drain', level: 0.8 })
    else if (swimming && before.wading && moved > 0) {
      events.push({ kind: 'stroke', level: 0.8 })
    } else if (before.wet && !wet) {
      events.push({ kind: 'drain', level: 0.7 })
    }
    if (!wet || jump > 0.02 || events.length) {
      travelled = steps = 0
      return events
    }
    if (swimming !== before.swimming) travelled = steps = 0
    if (!moved) return events
    travelled += moved
    // Catch the first foot entering the shallows, then leave a full pace
    // between splashes so the two tails don't mask the next foot.
    const stride = swimming ? 1.35 : 1.6
    const next = !swimming && !steps ? 0.72 : stride
    if (travelled >= next) {
      travelled = (travelled - next) % stride
      const pan = steps++ % 2 ? 0.12 : -0.12
      events.push({ kind: swimming || down ? 'stroke' : 'wade', pan, level: down ? 0.45 : swimming ? 0.8 : 0.5 + 0.5 * depth })
    }
    return events
  }
}

export const waterReach = { wade: 14, stroke: 24, bubble: 12 }

// Friends send poses, not a packet per stroke. Follow each swimmer's own
// distance and leave dives, bubbles and landings to splashWatch.
export function nearbySwimmers() {
  const watches = new Map()
  return (state, friends, play) => {
    if (state.season === 3 || !friends?.length) {
      watches.clear()
      return
    }
    for (const slot of watches.keys()) if (!friends.some(p => p.slot === slot)) watches.delete(slot)
    for (const p of friends) {
      if (!inWater(p) || Math.hypot(p.x - state.x, p.z - state.z) >= waterReach.stroke) {
        watches.delete(p.slot)
        continue
      }
      if (!watches.has(p.slot)) watches.set(p.slot, waterWatch())
      const events = watches.get(p.slot)({ x: p.x, z: p.z, swimming: p.swimming, wading: !p.swimming,
        crouch: p.crouch, immersion: p.depth })
      for (const { kind, level } of events) {
        if (kind === 'stroke' || kind === 'wade') play(kind, p, level)
      }
    }
  }
}

const recipes = {
  // A leg pushing through the shallows, then the water closing behind it.
  wade: { gain: 0.15, seconds: 0.72, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.09, decay: 10, length: 0.5, hertz: 760, q: 0.5, level: 0.9, rough: 0.35 })
    puff(w, rate, r, { at: 0.1, attack: 0.08, decay: 12, length: 0.42, hertz: 2300, q: 0.5, level: 0.42, rough: 0.6 })
    bubbles(w, rate, r, { at: 0.12, length: 0.42, count: 34, low: 420, high: 2600, level: 0.13 })
  } },
  // Two hands part the water. Drops fall from them on the way back.
  stroke: { gain: 0.14, seconds: 1.25, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.24, decay: 5, length: 0.95, hertz: 520, q: 0.5, level: 1, rough: 0.25 })
    puff(w, rate, r, { at: 0.12, attack: 0.2, decay: 7, length: 0.75, hertz: 1700, q: 0.5, level: 0.36, rough: 0.5 })
    bubbles(w, rate, r, { at: 0.36, length: 0.75, count: 40, low: 520, high: 3200, level: 0.11 })
  } },
  splash: { gain: 0.3, seconds: 1.8, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.006, decay: 22, length: 0.3, hertz: 210, q: 0.6, level: 1.5 })
    puff(w, rate, r, { at: 0, attack: 0.012, decay: 6.5, length: 0.9, hertz: 1250, q: 0.4, level: 1, rough: 0.3 })
    puff(w, rate, r, { at: 0.03, attack: 0.08, decay: 4.2, length: 1.3, hertz: 3600, q: 0.4, level: 0.5, rough: 0.6 })
    bubbles(w, rate, r, { at: 0.1, length: 0.8, count: 46, low: 240, high: 1300, level: 0.17 })
    bubbles(w, rate, r, { at: 0.34, length: 1.3, count: 90, low: 800, high: 4200, level: 0.1 })
  } },
  drain: { gain: 0.09, seconds: 1.15, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.05, decay: 6, length: 0.7, hertz: 1900, q: 0.5, level: 0.7, rough: 0.8 })
    bubbles(w, rate, r, { at: 0.04, length: 1, count: 54, low: 800, high: 3800, level: 0.17 })
  } },
  // Water closes overhead, then a breath rises past the ears.
  dip: { gain: 0.16, seconds: 1.3, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.05, decay: 9, length: 0.6, hertz: 330, q: 0.6, level: 1.1, rough: 0.2 })
    puff(w, rate, r, { at: 0.02, attack: 0.04, decay: 13, length: 0.4, hertz: 1500, q: 0.5, level: 0.4, rough: 0.5 })
    bubbles(w, rate, r, { at: 0.14, length: 1, count: 40, low: 190, high: 900, level: 0.2 })
  } },
}

export const waterKinds = Object.keys(recipes)
export const waterGain = kind => recipes[kind].gain
export function waterSound(context, kind, take) {
  const { seconds, paint } = recipes[kind]
  const random = dice(9001 + waterKinds.indexOf(kind) * 7919 + take * 104729)
  for (let i = 0; i < 8; i++) random()
  return draw(context, seconds, rate, wave => {
    paint(wave, random)
    finish(wave, rate, 0.8, 0.002, 0.05)
  })
}
