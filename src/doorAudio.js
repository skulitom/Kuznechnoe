import { creak, dice, draw, finish, puff, strike } from './synth.js'

const rate = 32000

// Each leaf the walker can move: the flag that says where it is going, the
// value that says how far it has come, and the sound it makes.
export const leaves = [
  { kind: 'slider', open: 'doorOpen', at: 'doorSlide' },
  { kind: 'shop', open: 'sunOpen', at: 'sunSwing' },
  { kind: 'flap', open: 'sunHatch', at: 'sunLift' },
  { kind: 'timber', open: 'ticketOpen', at: 'ticketSwing' },
  { kind: 'gate', open: 'powerOpen', at: 'powerSwing' },
  { kind: 'steel', open: 'stairOpen', at: 'stairSwing' },
  { kind: 'flat', open: 'apartmentOpen', at: 'apartmentSwing' },
]

// Compare one frame with the last. A door that is already open when the walk
// begins, or while the sound is off, says nothing.
export function doorWatch() {
  let last
  return state => {
    const now = new Map()
    for (const { kind, open, at } of leaves) now.set(kind, { kind, open: !!state[open], at: state[at] || 0 })
    for (const name in state.windows)
      now.set('window ' + name, { kind: 'window', open: state.windows[name].open, at: state.windows[name].swing })
    const events = []
    if (last) for (const [key, { kind, open, at }] of now) {
      const before = last.get(key) ?? { open: false, at: 0 }
      if (open && !before.open) events.push({ kind, move: 'open' })
      if (!open && before.open && at) events.push({ kind, move: 'close' })
      if (!at && before.at) events.push({ kind, move: 'shut' })
    }
    last = now
    return events
  }
}

const latch = (w, r, at, level, hertz = 1500) => {
  strike(w, rate, r, { at, level, modes: [[hertz, 1, 190], [hertz * 1.83, 0.6, 260], [hertz * 0.41, 0.5, 110]] })
  puff(w, rate, r, { at, attack: 0.001, decay: 260, length: 0.03, hertz: 3300, level: level * 0.8 })
}
const slam = (w, r, at, level, low, ring = 1) => strike(w, rate, r, { at, level, soft: 0.003, modes: [
  [low, 1, 24 / ring], [low * 1.72, 0.7, 31 / ring], [low * 2.9, 0.4, 44 / ring], [low * 4.7, 0.2, 63 / ring],
] })
const breath = (w, r, at, length, level, hertz = 420) =>
  puff(w, rate, r, { at, attack: length * 0.4, decay: 3.4 / length, length, hertz, q: 0.4, level })

const recipes = {
  // The motor runs up, rolls the leaves along the rail and lets them settle.
  slider: { gain: 0.085, seconds: 0.92, open: (w, r) => slide(w, r, 1), close: (w, r) => slide(w, r, 0.86), shut: (w, r) => {
    slam(w, r, 0.004, 0.6, 84)
    puff(w, rate, r, { at: 0.004, attack: 0.01, decay: 38, length: 0.14, hertz: 620, level: 0.5 })
  } },
  shop: { gain: 0.11, seconds: 0.75, open: (w, r) => {
    latch(w, r, 0.004, 0.42, 1240)
    breath(w, r, 0.06, 0.6, 0.55)
    creak(w, rate, r, { at: 0.12, length: 0.42, from: 38, to: 66, hertz: [610, 1210, 2100], level: 0.05 })
  }, close: (w, r) => breath(w, r, 0.02, 0.6, 0.6, 360), shut: (w, r) => {
    slam(w, r, 0.004, 0.8, 97)
    latch(w, r, 0.022, 0.4, 1310)
    strike(w, rate, r, { at: 0.006, level: 0.07, modes: [[1840, 1, 26], [2710, 0.7, 34]] })
  } },
  flap: { gain: 0.07, seconds: 0.55, open: (w, r) => {
    creak(w, rate, r, { at: 0.01, length: 0.38, from: 62, to: 96, hertz: [720, 1330, 2260], level: 0.16 })
    slam(w, r, 0.44, 0.24, 190)
  }, close: (w, r) => creak(w, rate, r, { at: 0.01, length: 0.36, from: 92, to: 55, hertz: [690, 1290, 2180], level: 0.16 }),
  shut: (w, r) => slam(w, r, 0.004, 0.9, 176) },
  timber: { gain: 0.115, seconds: 0.85, open: (w, r) => {
    latch(w, r, 0.004, 0.36, 1080)
    latch(w, r, 0.075, 0.2, 1420)
    creak(w, rate, r, { at: 0.12, length: 0.6, from: 29, to: 54, hertz: [480, 960, 1540, 2300], level: 0.13 })
    breath(w, r, 0.1, 0.6, 0.3)
  }, close: (w, r) => {
    creak(w, rate, r, { at: 0.02, length: 0.44, from: 51, to: 31, hertz: [470, 930, 1510], level: 0.11 })
    breath(w, r, 0.02, 0.55, 0.36)
  }, shut: (w, r) => {
    slam(w, r, 0.004, 1, 78)
    latch(w, r, 0.018, 0.4, 1150)
  } },
  gate: { gain: 0.12, seconds: 0.95, open: (w, r) => {
    latch(w, r, 0.004, 0.6, 1730)
    creak(w, rate, r, { at: 0.09, length: 0.66, from: 47, to: 81, hertz: [830, 1590, 2480, 3300], level: 0.13, q: 14 })
  }, close: (w, r) => creak(w, rate, r, { at: 0.02, length: 0.5, from: 78, to: 44, hertz: [810, 1560, 2410], level: 0.12, q: 14 }),
  shut: (w, r) => {
    slam(w, r, 0.004, 0.7, 164, 2.4)
    latch(w, r, 0.012, 0.5, 1620)
    slam(w, r, 0.071, 0.2, 171, 2)
  } },
  // The heavy street door of the stairwell, with a sprung closer.
  steel: { gain: 0.16, seconds: 1.05, open: (w, r) => {
    latch(w, r, 0.004, 0.5, 910)
    strike(w, rate, r, { at: 0.02, level: 0.24, modes: [[218, 1, 17], [407, 0.6, 23]] })
    creak(w, rate, r, { at: 0.1, length: 0.7, from: 24, to: 41, hertz: [390, 870, 1470, 2050], level: 0.11, q: 12 })
    breath(w, r, 0.08, 0.7, 0.34, 310)
  }, close: (w, r) => {
    breath(w, r, 0.02, 0.6, 0.5, 290)
    creak(w, rate, r, { at: 0.03, length: 0.45, from: 39, to: 26, hertz: [380, 850, 1430], level: 0.08, q: 12 })
  }, shut: (w, r) => {
    slam(w, r, 0.004, 1, 71, 2)
    strike(w, rate, r, { at: 0.004, level: 0.34, modes: [[236, 1, 9], [431, 0.7, 12], [688, 0.45, 16], [1117, 0.25, 24]] })
    latch(w, r, 0.026, 0.4, 990)
  } },
  flat: { gain: 0.12, seconds: 0.8, open: (w, r) => {
    latch(w, r, 0.004, 0.5, 1370)
    latch(w, r, 0.11, 0.32, 1010)
    breath(w, r, 0.14, 0.5, 0.42)
    creak(w, rate, r, { at: 0.2, length: 0.4, from: 33, to: 47, hertz: [560, 1130, 1810], level: 0.06 })
  }, close: (w, r) => breath(w, r, 0.02, 0.55, 0.5, 340), shut: (w, r) => {
    slam(w, r, 0.004, 0.9, 86)
    latch(w, r, 0.02, 0.44, 1290)
    latch(w, r, 0.052, 0.16, 1520)
  } },
  // The handle turns, the paint lets go of the frame and the panes shiver.
  window: { gain: 0.095, seconds: 1.05, open: (w, r) => {
    creak(w, rate, r, { at: 0.02, length: 0.16, from: 96, to: 148, hertz: [1310, 2240, 3170], level: 0.1 })
    latch(w, r, 0.2, 0.34, 1640)
    slam(w, r, 0.34, 0.34, 142)
    pane(w, r, 0.345, 0.17)
    creak(w, rate, r, { at: 0.42, length: 0.5, from: 41, to: 63, hertz: [690, 1370, 2050], level: 0.07 })
  }, close: (w, r) => {
    creak(w, rate, r, { at: 0.04, length: 0.5, from: 60, to: 42, hertz: [680, 1340, 2010], level: 0.07 })
    breath(w, r, 0.02, 0.7, 0.25)
  }, shut: (w, r) => {
    slam(w, r, 0.004, 0.7, 128)
    pane(w, r, 0.006, 0.2)
    creak(w, rate, r, { at: 0.1, length: 0.13, from: 140, to: 98, hertz: [1290, 2190, 3120], level: 0.07 })
    latch(w, r, 0.25, 0.32, 1580)
  } },
}

function slide(w, r, pitch) {
  const length = 0.66
  puff(w, rate, r, { at: 0.004, attack: 0.004, decay: 70, length: 0.08, hertz: 950, level: 0.6 })
  puff(w, rate, r, { at: 0.03, attack: 0.16, decay: 2.2, length, hertz: 520 * pitch, q: 0.6, level: 0.7, rough: 0.35 })
  puff(w, rate, r, { at: 0.05, attack: 0.2, decay: 2.6, length, hertz: 1700 * pitch, q: 0.7, level: 0.16 })
  let phase = 0
  for (let j = 0; j < length * rate; j++) {
    const p = j / (length * rate)
    phase += 2 * Math.PI * pitch * (74 + 58 * Math.sin(Math.PI * Math.min(1, p * 1.25)) ** 0.6) / rate
    w[Math.round(0.03 * rate) + j] += 0.15 * Math.sin(Math.PI * p) ** 0.6 *
      (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.26 * Math.sin(5 * phase))
  }
  slam(w, r, 0.7, 0.26, 92)
}
function pane(w, r, at, level) {
  for (const [late, soft] of [[0, 1], [0.034, 0.5], [0.061, 0.28]])
    strike(w, rate, r, { at: at + late, level: level * soft, modes: [[870, 1, 70], [1960, 0.7, 95], [3240, 0.4, 140]] })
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
