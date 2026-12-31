// Throwing sunflower seeds to the pigeons: one press, one handful out of the packet in the hand.
import { handful, seedId, strewAt, strewTime } from './feedPlan.js'

const likes = new Set([seedId])

// With the packet stowed, only a nearby pigeon in view suggests feeding.
// A bird passing overhead or perched on a roof should not claim the ground.
export function pigeonInView(s, birds, offBy) {
  return birds.some(b => b.kind === 'pigeon' && b.mode === 'stand' && !b.flock?.ledge &&
    Math.hypot(b.x - s.x, b.z - s.z) < 12 && offBy({ x: b.x, y: b.y + .16, z: b.z }) < .34)
}

// `inside` tells a room, `carried` a train or a sled. `strew` lets the seeds fall here and
// `send` tells friends about them.
export function seedPlay({ s, player, meals, inside = () => false, carried = () => false, strew = () => {}, send = () => {}, sound = () => {}, open, random = Math.random }) {
  let pending = false, next, borrowed, handfuls = 0
  s.strewing = strewTime
  const throwing = () => s.strewing < strewTime
  // Nor while a hand or a rope is held out to a friend.
  const outside = () => !inside(s.x, s.z) && !player.onRoof && !carried(s.x, s.z) && !s.ride && !s.hang && !s.offer && !s.press && !s.onShoulders && !s.seat?.lying
  const target = (pocket = false) => !throwing() && !!meals.treat(likes, pocket ? seedId : s.food) && outside()

  function use(fromPocket = false) {
    if (!target()) return
    borrowed = fromPocket
    s.strewing = 0
    pending = true
    next = undefined
    return true
  }
  // Stepping back outside or opening the packet again does not restart
  // an interrupted throw. Seeds already in the air are left alone.
  function leave() {
    if (!pending) return
    pending = false
    s.strewing = strewTime
  }
  function release() {
    pending = false
    const spent = meals.spend(likes)
    if (!spent) return meals.next(null)
    next = spent.next
    handfuls++
    const shot = { ...handful(s, open, random), at: Date.now() }
    strew(shot)
    send(shot)
    sound('strew', s)
  }
  function step(dt) {
    if (!throwing()) return false
    if (pending && (!meals.treat(likes) || !outside())) {
      leave()
      return true
    }
    s.strewing += dt
    if (pending && s.strewing >= strewAt) release()
    // The empty packet is seen once the hand is back.
    if (!borrowed && !throwing() && next && s.food === seedId && !s.foodLeft) meals.next(next)
    return true
  }
  return { target, use, step, leave, throwing, get handfuls() { return handfuls }, status: () => ({ handfuls, throwing: throwing(), ready: target() }) }
}
