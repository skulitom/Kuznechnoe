import { flatStep, furniture } from './flatPlan.js'
import { story } from './gameMode.js'
import { flatRoom } from './stairPlan.js'
import { spot } from './teaPlan.js'

// The two coats hang above the shoes, beside the apartment door.
const at = spot([1.42, furniture.coatRack[3]], 1.36)

export function hallClothesTarget(s, bag, eye, offBy) {
  if (s.stairStep !== flatStep || s.mode !== 'walk' || !story() || !bag.hallKit ||
      s.seat || s.seatMotion || s.target || s.binoculars || s.pc || s.jump || s.climb ||
      s.onShoulders || s.wave || s.hold || s.ride || flatRoom(s.x, s.z) !== 'hall') return
  const distance = Math.hypot(s.x - at.x, eye() - at.y, s.z - at.z)
  if (distance > 1.7) return
  const off = offBy(at)
  if (off < .04 + Math.atan2(.31, distance)) return { kind: 'hallClothes', what: bag.hallKit, at, off }
}
