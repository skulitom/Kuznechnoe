import { smooth } from './throwPose.js'

// The open hand arrives just after the offered item. Both views change
// ownership on the same beat, with a short pause while the fingers close.
export const handoffTime = 1.15, handoffAt = .56

export function handoffPose(action, reduced) {
  if (!action || action.age < 0 || action.age >= handoffTime) return
  const { age, giving } = action, holding = giving === (age < handoffAt)
  if (reduced) return { holding, lift: 1, reach: .65, open: 0, turn: 0 }
  const lift = smooth(age, .06, .33) * (1 - smooth(age, .79, 1.07))
  const reach = smooth(age, giving ? .14 : .21, giving ? .46 : .51) *
    (1 - smooth(age, giving ? .6 : .68, giving ? .88 : .96))
  const open = giving
    ? smooth(age, .49, .67) * (1 - smooth(age, .78, 1.05))
    : smooth(age, .08, .33) * (1 - smooth(age, .46, .63))
  const turn = smooth(age, 0, .45) * (1 - smooth(age, .69, handoffTime))
  return { holding, lift, reach, open, turn }
}
