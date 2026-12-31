import { story } from './gameMode.js'
import { wallWriting, writtenYet } from './notePlan.js'
import { inDutyRoom, inner, powerHouse } from './powerHousePlan.js'
import { front, halfWidth, stairLocal } from './stairPlan.js'
import { inTicketOffice } from './ticketPlan.js'

// The landings share a footprint, and the duty room shares a wall with
// the entrance hall. Check which side the reader is on before aiming.
function beside(s, note) {
  if (note.wall === 'duty') return inDutyRoom(s.x, s.z)
  if (!note.indoors) return true
  if (note.wall === 'tickets') return inTicketOffice(s.x, s.z)
  if (note.wall === 'hall') return powerHouse.inside(s.x, s.z) && powerHouse.coords(s.x, s.z)[1] < inner[2].front
  if (s.stairStep !== (note.step ?? 0)) return false
  const [u, w] = stairLocal(s.x, s.z)
  return Math.abs(u) < halfWidth && w < 0 && w >= -front
}

export function sketchTarget(s, eye, offBy) {
  if (!story() || s.mode !== 'walk' || s.target || s.seat || s.ride || s.jump || s.wave || s.swimming ||
    s.onShoulders || s.hold || s.cast || s.binoculars || s.climb) return
  // The two marks on the landing can both be within reach.
  let best
  for (const note of wallWriting) {
    const dx = s.x - note.x, dz = s.z - note.z
    if (dx * dx + dz * dz > 4 || !writtenYet(note, s) || !beside(s, note)) continue
    const distance = Math.hypot(dx, dz, eye() - note.y)
    if (distance > 2 || dx * Math.sin(note.face) + dz * Math.cos(note.face) <= .25 * distance) continue
    const off = offBy(note)
    if ((!best || off < best.off) && off < .055 + Math.atan2(note.scribble ? .3 : .18, Math.max(.55, distance)))
      best = { kind: 'sketch', what: note, at: note, off }
  }
  return best
}
