import { story } from './gameMode.js'
import { bearing, coaches, datum, deck, express, railLocal, railPoint } from './stationPlan.js'

// Second window of car 01, opposite the platform stairs. Five millimetres
// outside the glazing, below the horizontal bar of the opening light.
const car = coaches[0], bay = (car.b - car.a) / car.bays
const centre = car.a + 1.5 * bay, floor = datum + deck
const [x, z] = railPoint(centre, express.w - 1.558)
export const coachGlass = { x, y: floor + 1.255, z }
export const coachYaw = Math.PI - bearing
// In the glass frame, seen from the platform. From the window seat the
// middle of either palm can be well outside a narrow aim at the centre.
export const coachPalms = [{ x: -.133, y: -.005, z: 0 }, { x: .139, y: .03, z: -.01 }]
const c = Math.cos(coachYaw), s = Math.sin(coachYaw)
const palms = coachPalms.map(p => ({
  x: x + c * p.x + s * p.z, y: coachGlass.y + p.y, z: z - s * p.x + c * p.z,
}))

export function coachSide(s) {
  if (!story() || s.roof || s.stairStep || !((s.x - x) ** 2 + (s.z - z) ** 2 <= 9)) return
  // Friends send the standing floor or the cushion height with their pose.
  if (s.y != null && !(Math.abs(s.y - floor) < .65)) return
  const [u, w] = railLocal(s.x, s.z)
  if (Math.abs(u - centre) > bay / 2) return
  if (s.seat || s.seatYaw != null) {
    // Both places in the same row look past the end of the backrest.
    if (Math.abs(u - car.rows[2].u - .05) < .08 && w > express.w - 1.25 && w < express.w - .65)
      return 'inside'
    return
  }
  // The strip between the platform edge and the aisle is solid.
  if (w <= 1.901) return 'outside'
  if (Math.abs(w - express.w) <= .341) return 'inside'
}

export function coachGlassTarget(s, eye, offBy) {
  if (s.mode !== 'walk' || s.seatMotion || s.seat?.lying || s.target || s.binoculars || s.pc ||
      s.jump || s.climb || s.onShoulders || s.wave || s.hold || s.cast || s.ride || s.swimming) return
  const what = coachSide(s)
  if (!what) return
  const y = eye()
  // Crouched in the aisle, the seat backs can cover the print.
  if (what === 'inside' && !s.seat && y < floor + 1.5) return
  const d = Math.hypot(s.x - x, y - coachGlass.y, s.z - z)
  if (!(d <= 2.4)) return
  const off = Math.min(offBy(coachGlass), offBy(palms[0]), offBy(palms[1]))
  if (off < Math.min(.19, .025 + Math.atan2(.135, d))) return { kind: 'coachGlass', what, at: coachGlass, off }
}
