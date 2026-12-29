import { pointOn, rides, seatAt, slideTime, turn } from './ridePlan.js'
import { partySize } from './partyPlayers.js'

// Append only. Four seats on one axle take four consecutive numbers.
// Angles and seconds travel in thousandths, like the walkers' feet.
const names = ['hillLeft', 'hillRight', 'seesaw', 'roundabout', 'tower', 'court', 'street',
  'northSlide', 'northLeft', 'northRight', 'southSlide', 'southLeft', 'southRight']
const spot = ({ key, seat }) => 4 * names.indexOf(key) + seat
const at = code => {
  const key = names[Math.floor(code / 4)], seat = code % 4
  if (key && seat >= 0 && seat < rides[key].count) return { key, seat }
}
const numbers = (row, n) => Array.isArray(row) && row.length === n && row.every(Number.isSafeInteger)
export const writePlay = p => [spot(p), Math.round(1000 * p.q), Math.round(1000 * p.v), p.input]
export function readPlay(row, p) {
  if (!numbers(row, 4)) return
  const where = at(row[0])
  if (!where) return
  const ride = rides[where.key], slide = ride.kind === 'slide'
  const [, phase, speed, input] = row
  if (slide) {
    if (phase < 0 || phase > 1000 * slideTime || speed || input) return
  } else if (Math.abs(phase) > Math.round(ride.limit * 1000) || Math.abs(speed) > 1000 * ride.fastest ||
      input > 1 || input < (ride.kind === 'roundabout' ? -2 : -1)) return
  const play = { ...where, q: phase / 1000, v: speed / 1000, input }
  // A seat claim is only valid at the actual board. A bad attachment
  // must never move another walker or hold a place across town.
  const { x, z, yaw } = seatAt(play)
  if (Math.hypot(x - p.x, z - p.z) < .02 && Math.abs(turn(yaw - p.seatYaw)) < .005) return play
}

// Repeat for the duration of a push so a lost position costs no gesture.
// The changing number makes repeated poses one impulse, never a motor.
export const writeNudge = p => [spot(p), p.slot, p.seq]
export function readNudge(row, p) {
  if (!numbers(row, 3) || p.jumping || p.climbing || p.swimming || p.onShoulders || p.seatYaw != null) return
  const where = at(row[0]), [, slot, seq] = row
  if (!where || rides[where.key].kind === 'slide' || slot < 0 || slot >= partySize || seq < 0 || seq > 255) return
  // The seat can be opposite its starting point. Measure from the axle,
  // which stays in the same place between the push and its arrival.
  const ride = rides[where.key]
  const { x, z } = ride.kind === 'roundabout' ? pointOn(ride, 0, 0) : seatAt({ ...where, q: 0 })
  if (Math.hypot(x - p.x, z - p.z) < 3.3) return { ...where, slot, seq }
}
