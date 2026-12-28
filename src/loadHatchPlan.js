import { story } from './gameMode.js'
import { bearing, datum, railPoint, serviceWagons } from './stationPlan.js'

// Third bay from the near end of the first rust-red wagon. +Z faces
// the station platform. The origin sits 90 mm forward of the wagon wall.
const [u, w, turn] = serviceWagons[0]
const along = 2.5 * 1.324, across = 1.62
const [x, z] = railPoint(u + along * Math.cos(turn) - across * Math.sin(turn),
  w + along * Math.sin(turn) + across * Math.cos(turn))
export const loadHatch = { x, y: datum + 1.82, z }
export const loadYaw = -bearing - turn
const nx = Math.sin(loadYaw), nz = Math.cos(loadYaw)
export const hatchHandle = { x: x + .191 * nz + .141 * nx, y: loadHatch.y + .049, z: z - .191 * nx + .141 * nz }

export function nearHatch(s) {
  if (!story() || s.roof || s.stairStep) return false
  const dx = s.x - x, dz = s.z - z
  // Peers report their soles. The local walker checks eye height below.
  return dx * dx + dz * dz <= 9 && dx * nx + dz * nz > .2 &&
    (s.y == null || Math.abs(s.y - datum) < 1)
}

export function loadHatchTarget(s, eye, offBy) {
  if (s.mode !== 'walk' || s.seat || s.seatMotion || s.target || s.binoculars || s.pc ||
      s.jump || s.climb || s.onShoulders || s.wave || s.hold || s.cast || s.ride || s.swimming ||
      !nearHatch(s)) return
  const y = eye()
  if (y < datum + .8 || y > datum + 2.6) return
  const d = Math.hypot(s.x - x, y - loadHatch.y, s.z - z)
  if (!(d <= 2.4)) return
  // Close up, the raised handle can appear well to the right of the sample.
  const off = Math.min(offBy(loadHatch), offBy(hatchHandle))
  if (off < .025 + Math.atan2(.24, d)) return { kind: 'loadHatch', what: 'hatch', at: loadHatch, off }
}
