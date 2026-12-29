import { story } from './gameMode.js'

// Both tea glasses sit 1.2 m above the ground and face south, on the
// opposite side of the scales from the loop and west of the dispatch box.
export const teaLower = { x: 570.9, y: 6.065, z: -1483 }
export const teaUpper = { x: 580.6, y: 46.04, z: -1326 }

// One place per colour, with spares to the west and behind the first rows.
// Leave the space in front of the work order free.
export const teaLandings = [
  ...[-.52, .52, -1.56].flatMap(dx => [.72, 1.76].map(dz => [dx, dz])),
  [-1.05, 2.75], [1.05, 2.75],
].map(([dx, dz]) => ({
  x: teaUpper.x + dx, z: teaUpper.z + dz,
  yaw: Math.atan2(dx, dz), pitch: Math.atan2(.57, Math.hypot(dx, dz)),
}))

// A friend's position includes the height of their feet. For a local
// walker we measure the sight line from the actual eye instead.
export function teaLiftSite(s) {
  if (!story() || s.roof || s.stairStep) return
  const at = s.z < teaUpper.z - 3 ? teaLower : teaUpper
  const dz = s.z - at.z
  if (!(dz > .16 && dz <= 3 && (s.x - at.x) ** 2 + dz ** 2 <= 9)) return
  if (s.y != null && !(Math.abs(s.y + 1.2 - at.y) < 1)) return
  return at === teaLower ? 'lower' : 'upper'
}

export function teaLiftTarget(s, eye, offBy) {
  if (s.mode !== 'walk' || s.seat || s.seatMotion || s.target || s.binoculars || s.pc ||
      s.jump || s.climb || s.onShoulders || s.wave || s.hold || s.cast || s.ride || s.swimming) return
  const what = teaLiftSite(s)
  if (!what) return
  const at = what === 'lower' ? teaLower : teaUpper
  const distance = Math.hypot(s.x - at.x, eye() - at.y, s.z - at.z)
  if (!(distance <= 2.4)) return
  const off = offBy(at)
  // The plate, glass and little cage share one action. Even very close up,
  // keep the top corner of the cage (.26 m from the glass) in the cone.
  if (off < .02 + Math.asin(Math.min(1, .27 / distance))) return { kind: 'teaLift', what, at, off }
}
