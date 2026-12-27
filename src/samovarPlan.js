import { story } from './gameMode.js'
import { depot, planCoordinates } from './plazas.js'
import { ticketTrays } from './railwayLead.js'
import { stationPoint } from './railwayPath.js'
import { booths, hallLevel, inTicketOffice } from './ticketPlan.js'

// The passenger shelf of the first ticket window, left of its sliding tray.
// +Z faces the waiting room. The projecting tap stays inside the counter's collision margin.
const shelf = (x, y, z) => ({
  ...stationPoint(booths.left + .43 + x, booths.front + .178 + z),
  y: hallLevel + 1.031 + y,
})
export const samovarAt = shelf(0, 0, 0)
export const samovarYaw = -depot.angle
export const samovarStamp = shelf(0, .38, .122)
export const samovarTap = shelf(0, .21, .22)
export const samovarGlass = shelf(.245, .076, .02)

// A friend sends the height of their soles. The local walker's height
// comes from the sight line instead. Exclude the return wall and staff side.
export function onSamovarSide(s) {
  if (s.roof || s.stairStep || (s.y != null && !(Math.abs(s.y - hallLevel) < 1))) return false
  // Friend positions are rounded to the nearest millimetre.
  return inTicketOffice(s.x, s.z) && Math.hypot(s.x - samovarStamp.x, s.z - samovarStamp.z) <= 3.8 &&
    planCoordinates(depot, s.x, s.z)[1] >= booths.front + .55 - .001
}

const fittings = [
  [samovarTap, 'tap', .115],
  [samovarStamp, 'tap', .115],
  [samovarGlass, 'glass', .074],
]

export function samovarTarget(s, eye, offBy) {
  if (s.mode !== 'walk' || !story() || s.seat || s.seatMotion || s.target || s.binoculars ||
      s.pc || s.jump || s.climb || s.onShoulders || s.wave || s.hold || s.cast || s.ride ||
      s.swimming || !onSamovarSide(s)) return
  const y = eye()
  let best
  for (const [at, what, radius] of fittings) {
    const distance = Math.hypot(s.x - at.x, y - at.y, s.z - at.z)
    if (distance > 2) continue
    const off = offBy(at)
    if (off < .015 + Math.atan2(radius, distance) && (!best || off < best.off))
      best = { kind: 'samovar', what, at, off }
  }
  // From the far left, the tap can line up with the ticket behind it.
  if (best && offBy(ticketTrays[0]) < best.off) return
  return best
}
