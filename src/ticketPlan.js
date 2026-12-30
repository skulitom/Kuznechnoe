import { depot, planCoordinates } from './plazas.js'
import { datum } from './stationPlan.js'
import { swingDoor } from './swingDoor.js'

// Station coordinates in metres. Positive w faces the platform.
export const entry = { x: -3.84, w: 4.07, width: 1.18, height: 2.22 }
export const sill = 0.68
export const hallLevel = datum + sill
export const booths = { left: 0.24, front: -1.38, width: 2.54 }
export const chairRows = [
  // x, w, angle of the row, count. Backs face the wall.
  [-4.86, -0.98, Math.PI / 2, 5],
  [4.86, 0.85, -Math.PI / 2, 4],
  [2.22, 3.34, 0, 6],
]
export const chairPitch = 0.72
export const chairs = []
for (const [x, w, angle, count] of chairRows) {
  for (let i = 0; i < count; i++) {
    const along = (i - (count - 1) / 2) * chairPitch
    const u = x + along * Math.cos(angle),
      v = w + along * Math.sin(angle)
    const c = Math.cos(depot.angle),
      s = Math.sin(depot.angle)
    chairs.push({
      x: depot.x + c * u - s * v,
      z: depot.z + s * u + c * v,
      a: depot.angle + angle,
      width: 0.68,
      back: 1,
      pitch: 0,
      y: hallLevel + 0.462,
    })
  }
}

function coords(x, z) {
  if (Math.abs(x - depot.x) < 9 && Math.abs(z - depot.z) < 9) return planCoordinates(depot, x, z)
}
export function inTicketOffice(x, z) {
  const p = coords(x, z)
  return !!p && Math.abs(p[0]) < 5.5 && Math.abs(p[1]) < 4.02
}
// The roof can be climbed, so the ceiling only counts from below.
export function ticketCeiling(x, z, feet = -Infinity) {
  const p = coords(x, z)
  if (!p || feet > datum + 4.4) return Infinity
  const [u, w] = p
  if (Math.abs(u - entry.x) < 0.87 && Math.abs(w - entry.w) < 0.43) return hallLevel + entry.height
  if (Math.abs(u) < 5.5 && Math.abs(w) < 4.02) return hallLevel + 3.32
  if (u > -5.32 && u < -0.25 && w > 4 && w < 6) return datum + 3.35
  return Infinity
}

const door = swingDoor({ ...entry, level: hallLevel }, coords, depot.angle, 'ticket')
export const { rotation: ticketAngle, action: ticketAction, use: useTicketDoor, advance: swingTicketDoor } = door
export function ticketBlocked(x, z, s) {
  const p = coords(x, z)
  if (!p) return false
  const [u, w] = p
  if (Math.abs(u) > 5.78 || Math.abs(w) > 5.64) return false
  const dx = u - entry.x
  if (Math.abs(w) < 4.37) {
    if (Math.abs(u) > 5.04 || w < -3.54) return true
    if (w > 3.54 && Math.abs(dx) > entry.width / 2 - 0.265) return true
    if (u > booths.left - 0.32 && w < booths.front + 0.55) return true
    for (const [cx, cw, a, count] of chairRows) {
      const along = (u - cx) * Math.cos(a) + (w - cw) * Math.sin(a)
      const across = (w - cw) * Math.cos(a) - (u - cx) * Math.sin(a)
      if (Math.abs(along) < (count * chairPitch) / 2 + 0.18 && Math.abs(across) < 0.59) return true
    }
  }
  return door.blocked(u, w, s)
}
