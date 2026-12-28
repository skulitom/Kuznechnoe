import { story } from './gameMode.js'
import { oldSet } from './litterPlan.js'

// The other end of the television lid holds a loose circuit board.
export const readerMount = { x: .187, y: oldSet.height + .098, z: .09 }
const [x, z] = oldSet.point(readerMount.x, readerMount.z)
export const shiftAt = ground => ({ x, z, y: ground(oldSet.x, oldSet.z) + .072 + readerMount.y })
export const replayTV = s => !s.neural && !s.hasToken && (s.claimStage === 'pending' || s.claimStage === 'return')

// On the lane side there is no back on the case, just valves and wires.
// Only walkers on the glass side can also aim at the tube or the knobs.
const glass = oldSet.point(-.075, -.204), knobs = oldSet.point(.232, -.2)
const inFront = s => (s.x - oldSet.x) * Math.sin(oldSet.a) - (s.z - oldSet.z) * Math.cos(oldSet.a) > .204

export function shiftTarget(s, ground, offBy) {
  if (!story() || s.mode !== 'walk' || s.seat || s.ride || s.jump || s.swimming || s.onShoulders ||
    s.hold || s.cast || s.binoculars || s.climb || Math.hypot(s.x - oldSet.x, s.z - oldSet.z) > 2.31) return
  const tune = replayTV(s) || !s.neural && !s.hasToken && (s.claimStage === 'copy' || s.claimStage === 'tuned')
  if (!tune && (!s.neural || s.overnight?.gear)) return
  let best
  function aim(at, radius) {
    const distance = Math.hypot(s.x - at.x, s.z - at.z)
    if (distance > 2) return
    const off = offBy(at)
    if (off < .09 + Math.atan2(radius, Math.max(1, distance)) && (!best || off < best.off))
      best = { kind: tune ? 'tune' : 'shift', what: true, at, off }
  }
  const plate = shiftAt(ground)
  aim(plate, .11)
  if (tune && inFront(s)) {
    const base = plate.y - readerMount.y
    aim({ x: glass[0], z: glass[1], y: base + .275 }, .16)
    aim({ x: knobs[0], z: knobs[1], y: base + .325 }, .06)
  }
  return best
}
