import { creak, dice, draw, finish, impact, puff, tau } from './synth.js'
import { dialling, figures, keys } from './powerHousePlan.js'
import { doorSounds } from './openShops.js'
import { lamps } from './flatLamps.js'
import { flatDepth } from './flatPlan.js'
import { halfWidth, stairEntry, stairPoint } from './stairPlan.js'
import { shopPoint } from './shopPlan.js'
import { doorX } from './sunPlan.js'

const [x, z] = shopPoint(doorX, 0)
const shopDoor = { x, z }
const entrance = ([x, z]) => ({ x, z })
const frontDoor = entrance(stairPoint(stairEntry.x, stairEntry.w))
const flatDoor = entrance(stairPoint(halfWidth, -flatDepth))

const rate = 32000

// Each leaf the walker can move: the flag that says where it is going, the
// value that says how far it has come, and the sound it makes.
export const leaves = [
  { kind: 'slider', open: 'doorOpen', at: 'doorSlide' },
  { kind: 'shop', open: 'sunOpen', at: 'sunSwing' },
  { kind: 'flap', open: 'sunHatch', at: 'sunLift' },
  { kind: 'timber', open: 'ticketOpen', at: 'ticketSwing' },
  { kind: 'timber', open: 'grocerOpen', at: 'grocerSwing' },
  ...doorSounds,
  { kind: 'rope', open: 'ladderDown', at: 'ladder' },
  { kind: 'gate', open: 'powerOpen', at: 'powerSwing' },
  { kind: 'receiver', open: 'dutyPhoneOpen', at: 'dutyPhoneSwing' },
  { kind: 'dial', open: 'dutyDialOpen', at: 'dutyDialSwing' },
  ...keys.map(({ open, at }) => ({ kind: 'switch', open, at })),
  { kind: 'steel', open: 'stairOpen', at: 'stairSwing' },
  { kind: 'flat', open: 'apartmentOpen', at: 'apartmentSwing' },
]

// Compare one frame with the last. A door that is already open when the walk
// begins, or while the sound is off, says nothing.
export function doorWatch() {
  let last
  return state => {
    const now = new Map()
    for (const { kind, open, at } of leaves) now.set(at, { kind, open: !!state[open], at: state[at] || 0 })
    // Grandma can move both doors while the listener is across town.
    if (state.grandma?.basket) {
      now.get('stairSwing').from = frontDoor
      now.get('apartmentSwing').from = flatDoor
    }
    const shop = now.get('sunSwing')
    if (state.sunPassing) shop.open = true
    if (state.sunPassing || !shop.open && shop.at && last?.get('sunSwing').from) shop.from = shopDoor
    for (const name in state.windows)
      now.set('window ' + name, { kind: 'window', open: state.windows[name].open, at: state.windows[name].swing })
    for (const name in state.lamps) now.set('lamp ' + name, { kind: lamps[name]?.flame ? 'candle' : 'switch', open: state.lamps[name], at: +state.lamps[name] })
    const events = []
    if (last) for (const [key, { kind, open, at }] of now) {
      const before = last.get(key) ?? { open: false, at: 0 }
      // A door that a friend has moved is heard from where they stand.
      const from = now.get(key).from || (!open && before.from) || state.doorsBy?.[key]
      const say = move => events.push({ kind, move, ...(from && { from }) })
      if (open && !before.open) say('open')
      if (!open && before.open && at) say('close')
      if (!at && before.at) say('shut')
    }
    last = now
    return events
  }
}

// What meets what, as decibels per octave from 40 Hz to 16 kHz.
const click = [-36, -29, -20, -12, -8, -6, -5, -9]
const timber = [-9, -6, -5, -7, -11, -14, -18, -25]
const board = [-20, -11, -5, -5, -10, -15, -20, -27]
const sheet = [-15, -9, -6, -5, -7, -10, -13, -19]
const slab = [-6, -4, -5, -8, -10, -13, -16, -23]
const glass = [-32, -26, -17, -10, -6, -5, -8, -14]

// A tongue springs over its plate and the handle drops back behind it.
const latch = (w, r, at, level) => {
  for (const [late, soft] of [[0, 0.6], [0.006 + 0.007 * r(), 1], [0.024 + 0.022 * r(), 0.34], [0.06 + 0.03 * r(), 0.13]])
    impact(w, rate, r, { at: at + late, level: level * soft, balance: click, decay: 62 })
}
// The leaf meets its frame, bounces, and whatever is loose on it rattles.
const slam = (w, r, at, level, balance, decay, tilt) => {
  impact(w, rate, r, { at, level, balance, decay, tilt })
  impact(w, rate, r, { at: at + 0.012 + 0.01 * r(), level: level * 0.5, balance, decay: decay * 1.3, tilt })
  impact(w, rate, r, { at: at + 0.045 + 0.03 * r(), level: level * 0.2, balance, decay: decay * 1.6, tilt })
}
const breath = (w, r, at, length, level, hertz = 420) =>
  puff(w, rate, r, { at, attack: length * 0.4, decay: 3.4 / length, length, hertz, q: 0.4, level })

const recipes = {
  // The motor runs up, rolls the leaves along the rail and lets them settle.
  slider: { gain: 0.085, seconds: 0.95, open: (w, r) => slide(w, r, 1), close: (w, r) => slide(w, r, 0.86),
    shut: (w, r) => slam(w, r, 0.004, 0.8, [-12, -6, -4, -7, -12, -17, -23, -32], 22) },
  shop: { gain: 0.105, seconds: 0.75, open: (w, r) => {
    latch(w, r, 0.004, 0.5)
    breath(w, r, 0.06, 0.6, 0.5)
  }, close: (w, r) => breath(w, r, 0.02, 0.6, 0.6, 360), shut: (w, r) => {
    slam(w, r, 0.004, 0.9, timber, 8.5)
    latch(w, r, 0.02, 0.34)
    impact(w, rate, r, { at: 0.01, level: 0.18, balance: glass, decay: 14, tilt: 0.3 })
  } },
  flap: { gain: 0.065, seconds: 0.55, open: (w, r) => {
    breath(w, r, 0.01, 0.4, 0.16, 700)
    impact(w, rate, r, { at: 0.02, level: 0.3, balance: board, decay: 40 })
    slam(w, r, 0.42, 0.5, board, 30)
  }, close: (w, r) => breath(w, r, 0.01, 0.4, 0.3, 700),
  shut: (w, r) => slam(w, r, 0.004, 0.9, board, 16) },
  // An old door that has swollen in its frame.
  timber: { gain: 0.095, seconds: 0.85, open: (w, r) => {
    latch(w, r, 0.004, 0.45)
    impact(w, rate, r, { at: 0.085, level: 0.4, balance: timber, decay: 30 })
    creak(w, rate, r, { at: 0.16, length: 0.5, from: 27, to: 44, hertz: [430, 790, 1310, 2150], level: 0.12 })
    breath(w, r, 0.1, 0.6, 0.3)
  }, close: (w, r) => {
    creak(w, rate, r, { at: 0.05, length: 0.34, from: 41, to: 27, hertz: [420, 770, 1290], level: 0.07 })
    breath(w, r, 0.02, 0.55, 0.4)
  }, shut: (w, r) => {
    slam(w, r, 0.004, 1, timber, 7.5)
    latch(w, r, 0.016, 0.3)
  } },
  gate: { gain: 0.1, seconds: 0.95, open: (w, r) => {
    latch(w, r, 0.004, 0.7)
    impact(w, rate, r, { at: 0.05, level: 0.4, balance: sheet, decay: 16, tilt: 0.25 })
    creak(w, rate, r, { at: 0.12, length: 0.56, from: 36, to: 58, hertz: [560, 990, 1720, 2600], level: 0.13, q: 7 })
  }, close: (w, r) => {
    creak(w, rate, r, { at: 0.02, length: 0.46, from: 55, to: 35, hertz: [550, 970, 1690], level: 0.1, q: 7 })
    breath(w, r, 0.02, 0.5, 0.3, 700)
  }, shut: (w, r) => {
    slam(w, r, 0.004, 0.9, sheet, 8, 0.25)
    latch(w, r, 0.014, 0.4)
    slam(w, r, 0.11, 0.2, sheet, 16, 0.25)
  } },
  // The heavy street door of the stairwell, with a sprung closer.
  steel: { gain: 0.13, seconds: 1.05, open: (w, r) => {
    latch(w, r, 0.004, 0.55)
    impact(w, rate, r, { at: 0.03, level: 0.5, balance: slab, decay: 15, tilt: 0.35 })
    breath(w, r, 0.08, 0.8, 0.4, 310)
  }, close: (w, r) => breath(w, r, 0.02, 0.7, 0.5, 290), shut: (w, r) => {
    slam(w, r, 0.004, 1, slab, 5.5, 0.35)
    latch(w, r, 0.02, 0.34)
  } },
  flat: { gain: 0.085, seconds: 0.8, open: (w, r) => {
    latch(w, r, 0.004, 0.55)
    latch(w, r, 0.13, 0.3)
    breath(w, r, 0.14, 0.55, 0.42)
  }, close: (w, r) => breath(w, r, 0.02, 0.55, 0.5, 340), shut: (w, r) => {
    slam(w, r, 0.004, 0.95, timber, 9.5)
    latch(w, r, 0.018, 0.36)
  } },
  // Wooden rungs knock on the wall one after another.
  rope: { gain: 0.09, seconds: 1.3, open: (w, r) => {
    for (let i = 0; i < 9; i++) impact(w, rate, r, { at: 0.02 + i * 0.085 + 0.02 * r(), level: 0.3 + 0.3 * r(), balance: board, decay: 34 })
  }, close: (w, r) => {
    for (let i = 0; i < 6; i++) impact(w, rate, r, { at: 0.03 + i * 0.16 + 0.03 * r(), level: 0.16 + 0.14 * r(), balance: board, decay: 38 })
  }, shut: (w, r) => impact(w, rate, r, { at: 0.004, level: 0.5, balance: board, decay: 26 }) },
  // The handle turns, the paint lets go of the frame and the panes shiver.
  window: { gain: 0.1, seconds: 1.05, open: (w, r) => {
    impact(w, rate, r, { at: 0.03, level: 0.2, balance: click, decay: 40 })
    latch(w, r, 0.2, 0.34)
    slam(w, r, 0.34, 0.6, board, 26)
    pane(w, r, 0.345, 0.3)
    breath(w, r, 0.4, 0.5, 0.12, 900)
  }, close: (w, r) => breath(w, r, 0.02, 0.7, 0.3, 700), shut: (w, r) => {
    slam(w, r, 0.004, 0.8, board, 13)
    pane(w, r, 0.006, 0.34)
    latch(w, r, 0.25, 0.3)
  } },
  // The receiver leaves its fork and the hook springs up. Laid back, it nudges the bell.
  receiver: { gain: 0.07, seconds: 0.9, open: (w, r) => {
    for (const [at, level] of [[0.004, 0.7], [0.05, 0.35], [0.11, 0.5]]) impact(w, rate, r, { at, level, balance: [-34, -22, -10, -5, -6, -9, -14, -22], decay: 60 })
  }, close: (w, r) => impact(w, rate, r, { at: 0.004, level: 0.12, balance: click, decay: 60 }), shut: (w, r) => {
    for (const [at, level] of [[0.004, 0.9], [0.045, 0.5]]) impact(w, rate, r, { at, level, balance: [-26, -15, -7, -5, -7, -11, -17, -25], decay: 48 })
    for (let i = 0; i < w.length; i++) { const t = i / rate - 0.012; if (t > 0) w[i] += 0.055 * Math.exp(-t * 7) * (Math.sin(tau * 1840 * t) + 0.5 * Math.sin(tau * 2415 * t) + 0.24 * Math.sin(tau * 4310 * t)) }
  } },
  // Three figures: the spring is wound up to the stop, then the governor lets it run back.
  dial: { gain: 0.05, seconds: dialling, open: (w, r) => {
    const each = dialling / figures.length
    figures.forEach((n, k) => {
      const at = k * each, back = 0.5 * each, pulses = n + 1
      puff(w, rate, r, { at: at + 0.02, attack: 0.1, decay: 9, length: 0.36 * each, hertz: 1900, q: 0.8, level: 0.07 })
      impact(w, rate, r, { at: at + 0.36 * each, level: 0.4, balance: click, decay: 60 })
      for (let i = 0; i < pulses; i++) impact(w, rate, r, { at: at + 0.37 * each + (i + 0.6) * back / pulses, level: 0.22 + 0.05 * r(), balance: [-40, -30, -18, -9, -5, -6, -8, -14], decay: 90 })
      impact(w, rate, r, { at: at + 0.88 * each, level: 0.34, balance: click, decay: 70 })
    })
  }, close: (w, r) => impact(w, rate, r, { at: 0.004, level: 0.06, balance: click, decay: 90 }), shut: (w, r) => impact(w, rate, r, { at: 0.004, level: 0.1, balance: click, decay: 90 }) },
  // A wide plastic key tips over its spring and knocks on the plate.
  switch: { gain: 0.045, seconds: 0.16, open: (w, r) => key(w, r, 1), close: (w, r) => key(w, r, 0.5), shut: (w, r) => key(w, r, 0.86) },
  // A match runs along its box and catches. A candle goes out with one breath.
  candle: { gain: 0.045, seconds: 1.15, open: (w, r) => {
    puff(w, rate, r, { at: 0.01, attack: 0.05, decay: 5, length: 0.3, hertz: 2600, q: 0.6, level: 0.8, rough: 0.75 })
    puff(w, rate, r, { at: 0.24, attack: 0.05, decay: 5.5, length: 0.85, hertz: 720, q: 0.5, level: 1, rough: 0.12 })
    puff(w, rate, r, { at: 0.23, attack: 0.03, decay: 11, length: 0.4, hertz: 1900, q: 0.6, level: 0.5, rough: 0.3 })
  }, close: (w, r) => breath(w, r, 0.01, 0.34, 0.4, 620), shut: (w, r) => {
    breath(w, r, 0.01, 0.34, 1, 620)
    breath(w, r, 0.02, 0.26, 0.4, 1400)
  } },
}
function key(w, r, tone) {
  impact(w, rate, r, { at: 0.003, level: 0.35, balance: click, decay: 95 })
  impact(w, rate, r, { at: 0.016 + 0.004 * r(), level: 0.9 * tone, balance: [-26, -17, -9, -6, -6, -8, -11, -17], decay: 70 })
}

function slide(w, r, pitch) {
  const length = 0.68
  impact(w, rate, r, { at: 0.004, level: 0.4, balance: board, decay: 45 })
  // A belt motor under a cover, rollers on the rail, and the brush seals.
  puff(w, rate, r, { at: 0.02, attack: 0.18, decay: 2.2, length, hertz: 240 * pitch, q: 1.2, level: 1, rough: 0.2 })
  puff(w, rate, r, { at: 0.03, attack: 0.16, decay: 2.2, length, hertz: 620 * pitch, q: 0.6, level: 0.8, rough: 0.35 })
  puff(w, rate, r, { at: 0.05, attack: 0.2, decay: 2.6, length, hertz: 1900 * pitch, q: 0.6, level: 0.26 })
  impact(w, rate, r, { at: 0.72, level: 0.3, balance: timber, decay: 32 })
}
function pane(w, r, at, level) {
  for (const [late, soft] of [[0, 1], [0.021 + 0.02 * r(), 0.6], [0.05 + 0.02 * r(), 0.36], [0.08 + 0.03 * r(), 0.2]])
    impact(w, rate, r, { at: at + late, level: level * soft, balance: glass, decay: 24, tilt: 0.3 })
}

export const doorKinds = Object.keys(recipes)
export const doorGain = kind => recipes[kind].gain
export function doorSound(context, kind, move) {
  const { seconds, [move]: paint } = recipes[kind]
  const random = dice(3001 + doorKinds.indexOf(kind) * 7919 + ['open', 'close', 'shut'].indexOf(move) * 104729)
  for (let i = 0; i < 8; i++) random()
  return draw(context, seconds, rate, wave => {
    paint(wave, random)
    // A leaf on the move is softer than the moment it meets its frame.
    finish(wave, rate, move === 'shut' ? 0.95 : move === 'open' ? 0.62 : 0.4, 0.001, 0.06)
  })
}
