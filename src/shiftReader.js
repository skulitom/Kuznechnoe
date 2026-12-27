import { story } from './gameMode.js'
import { oldSet } from './litterPlan.js'

// The other end of the television lid holds a loose circuit board.
const [x, z] = oldSet.point(.187, .09)
export const shiftAt = ground => ({ x, z, y: ground(oldSet.x, oldSet.z) + .072 + oldSet.height + .098 })

export function shiftTarget(s, ground, offBy) {
  const tune = !s.neural && s.claimStage === 'copy'
  if (!story() || !tune && (!s.neural || s.overnight?.gear) || s.mode !== 'walk' || s.seat || s.ride || s.jump ||
    s.swimming || s.onShoulders || s.hold || s.cast || s.binoculars || s.climb) return
  const distance = Math.hypot(s.x - x, s.z - z)
  if (distance > 2) return
  const at = shiftAt(ground), off = offBy(at)
  if (off < .09 + Math.atan2(.11, Math.max(1, distance))) return { kind: tune ? 'tune' : 'shift', what: true, at, off }
}
