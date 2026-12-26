import { story } from './gameMode.js'
import { sketches } from './notePlan.js'
import { inner, powerHouse } from './powerHousePlan.js'
import { front, halfWidth, stairLocal } from './stairPlan.js'

// The two landings share a footprint, and the duty room shares a wall with
// the entrance hall. Check which side the reader is on before aiming.
function beside(s, note) {
  if (note.wall === 'duty') return powerHouse.coords(s.x, s.z)[0] < inner[0].left
  if (note.wall === 'yard') return true
  if (s.stairStep !== (note.wall === 'landing' ? 16 : 0)) return false
  const [u, w] = stairLocal(s.x, s.z)
  return Math.abs(u) < halfWidth && w < 0 && w >= -front
}

export function sketchTarget(s, eye, offBy) {
  if (!story() || s.mode !== 'walk' || s.target || s.seat || s.ride || s.jump || s.wave || s.swimming ||
    s.onShoulders || s.hold || s.cast || s.binoculars || s.climb) return
  for (const note of sketches) {
    const dx = s.x - note.x, dz = s.z - note.z
    if (dx * dx + dz * dz > 4 || !beside(s, note)) continue
    const distance = Math.hypot(dx, dz, eye() - note.y)
    if (distance > 2 || dx * Math.sin(note.face) + dz * Math.cos(note.face) <= .25 * distance) continue
    const off = offBy(note)
    if (off < .055 + Math.atan2(.18, Math.max(.55, distance)))
      return { kind: 'sketch', what: note, at: note, off }
  }
}
