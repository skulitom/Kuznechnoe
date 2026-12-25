import { flatStep } from './flatPlan.js'
import { flatRoom } from './stairPlan.js'
import { spot } from './teaPlan.js'

// Water in the flat: the tap over the basin, the one over the kitchen sink, the shower and the
// cistern. Measured across the flat, up from its floor and along it, like the furniture.
// `tip` is where the water leaves, and `base` how high it lands.
export const taps = {
  basin: { room: 'bath', tip: [0.352, 0.893, -2.606], base: 0.737, hands: 0.79, runs: 90 },
  sink: { room: 'kitchen', tip: [0.355, 1.069, -3.386], base: 0.789, hands: 0.91, runs: 90 },
  shower: { room: 'bath', tip: [0.271, 2.012, -2.08], base: 0.186, runs: 240 },
}
export const tapNames = Object.keys(taps)
export const at = ([x, y, d]) => spot([x, d], y)

// Standing in the bath, facing the shower. The bottom of the bath is a little above the floor.
export const tubFloor = 0.183
const stand = spot([0.98, -1.98], tubFloor), out = spot([1.2, -2.68])
const ahead = spot([0, -1.98])
export const tub = { ...stand, tub: true, yaw: Math.atan2(stand.x - ahead.x, stand.z - ahead.z), pitch: 0.02, eye: 1.62, exit: out }
export const mixer = at([0.24, 1, -2.262]), head = at([0.27, 2, -2.08])
// Along the bath, for whoever looks at it from outside.
export const along = [0.5, 1, 1.5].map(x => at([x, 0.45, -2]))
export const bowl = at([0.41, 0.84, -2.72]), sink = at([0.4, 0.95, -3.386])

export const wc = { ...spot([0.7, -1.105]), button: at([0.385, 0.82, -1.155]), middle: at([0.62, 0.5, -1.105]) }
// Seconds for which the water rushes down, and until the cistern is full again.
export const rush = 3.6, refill = 15

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
// Whether a walker or a friend stands in the bath, or sits on the toilet.
export const inTub = p => flat(p, stand) < 0.4 && Math.abs(p.y - stand.y) < 0.3
export const onToilet = p => p.seatYaw != null && flat(p, wc) < 0.3 && Math.abs(p.y - wc.y - 0.5) < 0.4
export const roomOf = s => s.stairStep === flatStep && flatRoom(s.x, s.z)

// What everybody on a walk shares: for how many seconds each tap has been open, and how long ago
// the toilet was flushed.
export const fresh = () => ({ basin: null, sink: null, shower: null, flush: Infinity })
export const full = water => water.flush >= refill
export function apply(water, act, tap) {
  if (act === 'on' && taps[tap] && water[tap] === null) water[tap] = 0
  else if (act === 'off' && taps[tap] && water[tap] !== null) water[tap] = null
  else if (act === 'flush' && !tap && full(water)) water.flush = 0
  else return false
  return true
}
// Moves the time on. Nobody leaves the water running for ever: returns the taps that have just
// been turned off for whoever forgot.
export function flow(water, dt) {
  water.flush += dt
  return tapNames.filter(tap => {
    if (water[tap] === null || (water[tap] += dt) < taps[tap].runs) return false
    water[tap] = null
    return true
  })
}

const deed = /^(?:(flush)|(basin|sink|shower) (on|off))$/
export function readDeed(text) {
  const [whole, flush, tap, turn] = typeof text === 'string' && deed.exec(text) || []
  if (whole) return flush ? { act: 'flush' } : { act: turn, tap }
}
export const writeDeed = ({ act, tap }) => act === 'flush' ? act : `${tap} ${act}`

// Tenths of a second for each tap and for the cistern, or a dash. After that, what has just been
// done and by whom.
const tenths = v => v === null || !(v < 999) ? '-' : Math.round(v * 10)
export const writeWater = water => [...tapNames.map(tap => tenths(water[tap])), full(water) ? '-' : tenths(water.flush)].join(' ')
export function readWater(text) {
  if (typeof text !== 'string') return
  const [whole, basin, sink, shower, flush, slot, what] = /^(-|\d{1,4}) (-|\d{1,4}) (-|\d{1,4}) (-|\d{1,3})(?: ([0-3]) (.+))?$/.exec(text) ?? []
  if (!whole) return
  const read = v => v === '-' ? null : v / 10, water = { basin: read(basin), sink: read(sink), shower: read(shower), flush: read(flush) ?? Infinity }
  if (tapNames.some(tap => water[tap] > taps[tap].runs)) return
  if (what === undefined) return { water }
  const done = readDeed(what)
  return done && { water, done: { ...done, by: +slot } }
}
