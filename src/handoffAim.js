import { handoffAt, handoffTime } from './handoffMotion.js'

// Height of a relaxed pass relative to the walker's origin. Seated avatars
// have a different origin, even on the same patch of level ground.
export const handHeight = p => p.seatYaw != null ? .51 : 1.31 - .5 * (p.crouch ?? 0)

// One clock and one target for the two gloves. Keep the gestures on the
// visitors, not on the position snapshots that arrive during the reach.
export function handoffPair(giver, receiver, item) {
  const give = giver.handoff = { ...item, giving: true, age: 0 }
  const take = receiver.handoff = { ...item, giving: false, age: 0 }
  return function step(dt, a, b) {
    const giving = giver.handoff === give, receiving = receiver.handoff === take
    if (!giving && !receiving) return false
    take.age = give.age += dt
    if (give.age >= handoffTime) {
      if (giving) giver.handoff = null
      if (receiving) receiver.handoff = null
      return false
    }
    // A new visitor can take the old slot. Finish lowering the other hand
    // without swinging around to follow the stranger or a departing friend.
    if (!giving || !receiving || !a || !b || give.age > handoffAt + .08) return true
    const dx = a.x - b.x, dz = a.z - b.z, distance = Math.hypot(dx, dz)
    const dy = b.y + handHeight(b) - a.y - handHeight(a)
    if (distance > 3.5 || Math.abs(dy) > 1.9) return true
    const yaw = distance < .12 ? give.yaw ?? a.yaw : Math.atan2(dx, dz)
    // The poses are already interpolated. Ease out small heading changes
    // early, then use their exact midpoint as the fingers meet.
    const blend = give.yaw == null || give.age > handoffAt - .16 ? 1 : 1 - Math.exp(-32 * dt)
    const turn = yaw - (give.yaw ?? yaw)
    give.yaw = (give.yaw ?? yaw) + Math.atan2(Math.sin(turn), Math.cos(turn)) * blend
    take.yaw = give.yaw + Math.PI
    take.distance = give.distance = distance
    give.dy = dy
    take.dy = -dy
    return true
  }
}
