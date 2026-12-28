import { story } from './gameMode.js'
import { scalePoint } from './quarryPath.js'

// The apron between the scales and the loop. A walker coming off the bench
// ticket can see the heel marks, but never arrives with a foot on the plate.
export const plate = { x: scalePoint.x + 1.03, y: 4.76, z: scalePoint.z + 1.85 }
export const plateEdge = .48
export const latch = { x: scalePoint.x + .343, y: scalePoint.y + .56, z: scalePoint.z - .012 }
export const freightDial = { x: latch.x, y: latch.y + .153, z: latch.z - .047 }

export const atScale = (p, r) => Math.abs(p.x - scalePoint.x) < r && Math.abs(p.z - scalePoint.z) < r
const onFoot = p => !(p.seat || p.seatYaw != null || p.ride != null || p.roof || p.stairStep ||
  p.hid || p.busy === 'away' || p.climbing || p.climb || p.onShoulders || p.hang || p.press || p.swimming)

// The gauge reacts to the release, never to an empty platform, a join in
// mid-air, a disconnect, or a walker simply passing through. The far end
// only needs the feet, jump and crouch already sent to the other walkers.
export function weighFoot(previous, p, local) {
  if (!onFoot(p)) return
  const d = Math.max(Math.abs(p.x - plate.x), Math.abs(p.z - plate.z))
  if (d > plateEdge + .32 || !local && !(p.y > plate.y - .25 && p.y < plate.y + 2)) return
  const airborne = local ? p.jump > 0 : p.jumping
  const up = local ? p.jump > .09 : p.y > plate.y + .09
  const duck = p.crouch >= .55
  if (d > plateEdge) {
    if (previous?.duck && duck && !airborne) return { release: true }
    return
  }
  if (airborne) return previous?.down && up ? { release: true } : previous
  return { down: true, duck }
}

export function tareTarget(s, eye, offBy) {
  if (!s.tare || s.tare.lift < .92 || !story() || !s.watch || s.tare.day !== s.watch.day || !s.weighbill || !s.neural ||
      s.mode !== 'walk' || !onFoot(s) || s.target || s.seatMotion || s.wave || s.jump || s.hold ||
      s.cast || s.binoculars || s.offer || s.fling < Infinity || s.tied) return
  const dz = s.z - latch.z
  const d = Math.hypot(s.x - latch.x, eye() - latch.y, dz)
  if (dz < .26 || !(d < 2.65)) return
  const off = Math.min(offBy(latch), offBy(freightDial))
  if (off < .047 + Math.atan2(.154, d)) {
    return { kind: 'tare', what: s.tare.free ? 'ride' : 'pull', at: latch, off }
  }
}
