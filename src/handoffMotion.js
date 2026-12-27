import { smooth } from './throwPose.js'

// The open hand arrives just after the offered item. Both views change
// ownership on the same beat, with a short pause while the fingers close.
export const handoffTime = 1.15, handoffAt = .56

// Distance from the middle of a flat item to the edge held in the glove.
export const handoffEdge = (gift, grip) => gift.k === 'roubles' ? .086 : grip.userData.kind === 'edge' ? .042 : 0

export function handoffPose(action, reduced) {
  if (!action || action.age < 0 || action.age >= handoffTime) return
  const { age, giving } = action, holding = giving === (age < handoffAt)
  if (reduced) return { holding, lift: 1, reach: .65, open: 0, turn: 0 }
  const lift = smooth(age, .06, .33) * (1 - smooth(age, .79, 1.07))
  const depth = Math.max(.24, (action.distance ?? 1.3) / 2)
  const rise = (action.dy ?? 0) / 2
  // A step or a ledge can leave a little daylight between outstretched hands.
  // In that case reach a beat earlier and let the item travel the last part.
  const far = smooth(Math.hypot(depth, rise), .74, 1.18)
  const reach = smooth(age, giving ? .14 : .21, giving ? .46 - .08 * far : .51) *
    (1 - smooth(age, giving ? .6 : .68 + .06 * far, giving ? .88 : .96))
  const open = giving
    ? smooth(age, .49 - .14 * far, .67 - .14 * far) * (1 - smooth(age, .78, 1.05))
    : smooth(age, .08, .33) * (1 - smooth(age, .46 + .14 * far, .63 + .14 * far))
  const turn = smooth(age, 0, .45) * (1 - smooth(age, .69, handoffTime))
  const across = Math.max(0, 1 - Math.abs(age - handoffAt) / (.07 + .1 * far))
  const arc = .14 * far * across * (2 - across)
  const lean = Math.min(.58, .05 + 1.6 * Math.max(0, depth - .51) + .55 * Math.max(0, -rise))
  return { holding, lift, reach, open, turn, depth, rise, lean, across, arc }
}
