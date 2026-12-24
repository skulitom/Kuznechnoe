// Throwing sunflower seeds to the pigeons: one press, one handful out of the packet in the hand.
import { handful, seedId, strewAt, strewTime } from './feedPlan.js'

const likes = new Set([seedId])

// `inside` tells a room, `carried` a train or a sled. `strew` lets the seeds fall here and
// `send` tells friends about them.
export function seedPlay({ s, player, meals, inside = () => false, carried = () => false, strew = () => {}, send = () => {}, sound = () => {}, thrown = () => {}, open, random = Math.random }) {
  let pending = false, next, handfuls = 0
  s.strewing = strewTime
  const throwing = () => s.strewing < strewTime
  // Nor while a hand or a rope is held out to a friend.
  const outside = () => !inside(s.x, s.z) && !player.onRoof && !carried(s.x, s.z) && !s.ride && !s.hang && !s.offer && !s.press && !s.onShoulders && !s.seat?.lying
  const target = () => !throwing() && !!meals.treat(likes) && outside()

  function use() {
    if (!target()) return
    s.strewing = 0
    pending = true
    next = undefined
    return true
  }
  // The seeds leave the hand on its way out.
  function release() {
    pending = false
    if (!meals.treat(likes) || !outside()) return
    next = meals.spend(likes)
    handfuls++
    const shot = handful(s, open, random)
    strew(shot)
    send(shot)
    sound('strew', s)
    thrown(shot)
  }
  function step(dt) {
    if (!throwing()) return false
    s.strewing += dt
    if (pending && s.strewing >= strewAt) release()
    // The empty packet is seen once the hand is back.
    if (!throwing() && next && s.food === seedId && !s.foodLeft) meals.next(next)
    return true
  }
  return { target, use, step, get handfuls() { return handfuls }, status: () => ({ handfuls, throwing: throwing(), ready: target() }) }
}
