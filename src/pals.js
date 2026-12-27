import { food, isRest, keeps, single } from './foodPlan.js'
import { heldItem } from './pocket.js'
import { inTub } from './waterPlan.js'

const { sin, cos, hypot, abs, max, min } = Math
export const offerTime = 7, strikeTime = .42, palReach = 3, foundReach = 5
// Signs between friends. A high five and a clink need both, the others happen
// at once, and a whistle is for everybody. A leaf is one of plantain, laid where
// it hurts.
// Whoever has been found while hiding is no longer hidden. A hand down from the top of a rock is
// taken by the friend below, which is in helpUp.js. `held` is the jerk when a fall ends on the rope
// that a friend holds, see belay.js. `tear` is a strip off the poster in front of them.
export const signs = ['whistle', 'five', 'clink', 'bur', 'found', 'leaf', 'hand', 'held', 'tear']
const asks = ['five', 'clink']

const drinks = id => !!id && !isRest(id) && food(id).way === 'drink'
const emptyHanded = p => !(p.lens || p.rocket || p.snowball || p.sparkler || p.can || p.cracker || p.finds || p.food || p.pot && p.swimming)

// What E does with the friend you are looking at. Nothing has to be learnt:
// what is in the two hands decides it.
export function palPlay({ s, player, bag, friends, slot = () => 0, tosses, sign, give, sound = () => {}, pick = () => {}, spend = () => {} }) {
  let left = 0, strike = 0
  s.offer = null
  s.raised = s.strike = 0
  const free = () => s.mode === 'walk' && !s.swimming && !player.climbing && !s.binoculars && !s.onShoulders && !(s.fling < Infinity)
  const level = () => player.surface(s.x, s.z) + s.jump

  // Close enough to a hidden friend to see that it is them.
  const spotted = () => s.mode === 'walk' && !s.hid && friends().find(p => {
    const dx = p.x - s.x, dz = p.z - s.z, far = hypot(dx, dz)
    return p.hid && far < foundReach && abs(p.y - level()) < 3 && (-dx * sin(s.yaw) - dz * cos(s.yaw)) > .9 * far
  })
  function facing() {
    if (!free()) return
    let best, least = .3
    for (const p of friends()) {
      const dx = p.x - s.x, dz = p.z - s.z, far = hypot(dx, dz)
      if (far > palReach || far < .2 || abs(p.y - level()) > 1.1 || p.swimming || p.climbing || p.onShoulders) continue
      // Anywhere from the knees up to the hat.
      const off = abs(Math.atan2(sin(Math.atan2(-dx, -dz) - s.yaw), cos(Math.atan2(-dx, -dz) - s.yaw))) - .18 / far
      if (off > least || s.pitch > .95 || s.pitch < -.5) continue
      least = off
      best = p
    }
    return best
  }
  function target() {
    const hiding = spotted()
    if (hiding) return { friend: hiding, act: 'found' }
    const friend = facing()
    if (!friend) return
    const mine = !heldItem(s)
    const toast = drinks(s.food) && s.foodLeft > keeps(s.food) && drinks(friend.food) && friend.left > keeps(friend.food)
    if (toast && friend.up === 'clink') return { friend, act: 'clink', back: true }
    // What is in the hand is put away for it.
    if (friend.up === 'five') return { friend, act: 'five', back: true }
    // Next to somebody on a bench you sit down first, whatever you carry. From
    // there you can still clink, hand things over and pick off burs.
    if (friend.seatYaw != null && !friend.lying && player.seatAction(friends())) return
    if (toast) return { friend, act: 'clink', back: false }
    if (friend.sore && friend.sore < 3 && s.finds === 'leaves' && s.leaves) return { friend, act: 'leaf' }
    if (friend.burs && (mine || s.finds === 'burs')) return { friend, act: 'bur' }
    if (s.food === 'thermos' && s.foodLeft > 1) return { friend, act: 'pour' }
    // On a sled they need both hands, and nobody needs a second sled or whistle.
    if (friend.ride != null) return
    if (!mine) {
      const thing = tosses().inHand()
      return thing && !thing.lit && !s.sparkTime && !s.handoff && !s.seat?.lying && !(single(thing.k) && friend.food === thing.k) ? { friend, act: 'give', k: thing.k } : undefined
    }
    // Not through the shower curtain.
    if (emptyHanded(friend) && !s.seat && !friend.lying && !inTub(friend)) return { friend, act: 'five' }
  }
  // One step up to them, so that the hands can meet. Never through a wall or a fence.
  function approach({ x, z }) {
    const dx = s.x - x, dz = s.z - z, far = hypot(dx, dz), y = level()
    if (far < 1.6 || s.seat || s.jump) return
    for (let d = far, to; d > 1.35;) {
      d = max(1.35, d - .2)
      to = { x: x + d * dx / far, z: z + d * dz / far }
      const up = player.surface(to.x, to.z)
      if (abs(up - y) > .5 || player.blockedAt(to.x, to.z, up + .5)) return
      if (d === 1.35) player.stepTo(to)
    }
  }
  function use(to = target()) {
    if (!to) return
    const { friend, act } = to
    if (act !== 'found' && act !== 'give') approach(friend)
    if (asks.includes(act)) {
      s.offer = act
      left = offerTime
    } else if (act === 'found') {
      sign('found', friend.slot)
      bag.unlock('seek')
      friend.hid = false
      sound('clap', friend)
    } else if (act === 'bur') {
      sign('bur', friend.slot)
      sound('rip', friend)
      pick()
    } else if (act === 'leaf') {
      sign('leaf', friend.slot)
      sound('soothe', friend)
      spend()
    } else if (act === 'pour') {
      if (!tosses().give(friend, { k: 'flask-tea', r: food('flask-tea').portions })) return
      bag.eatFood('thermos')
      s.foodLeft--
      sound('pour', s)
    } else give(friend.slot, to.k)
    return act
  }
  // Both hands have met.
  function met(act, with_) {
    strike = strikeTime
    s.offer ??= act
    left = min(left || strikeTime, strikeTime)
    sound(act === 'five' ? 'clap' : 'cheers', with_)
    bag.unlock(act)
  }
  function step(dt) {
    let moving = false
    if (asks.includes(s.offer)) {
      left -= dt
      const near = friends().find(p => p.up === s.offer && hypot(p.x - s.x, p.z - s.z) < 2.4)
      const still = free() && (s.offer === 'five' ? !heldItem(s) : drinks(s.food))
      // One of the two says that it happened, so that it happens once.
      if (near && still && !strike && left > strikeTime && near.slot > slot()) {
        sign(s.offer, near.slot)
        met(s.offer, near)
      }
      if (left <= 0 || !still) s.offer = null
      moving = true
    }
    strike = max(0, strike - dt)
    s.strike = strike ? sin(Math.PI * (1 - strike / strikeTime)) : 0
    const up = asks.includes(s.offer) ? 1 : 0
    if (abs(up - s.raised) > .002) {
      s.raised += (up - s.raised) * (1 - Math.exp(-dt * 11))
      moving = true
    } else s.raised = up
    // An open palm in your own view, too.
    if (s.offer === 'five' || (s.wave?.five && s.raised > .02)) s.wave = { five: true, lift: s.raised, swing: 0, slot: slot(), push: s.strike }
    else if (s.wave?.five) s.wave = null
    return moving || strike > 0
  }
  return { target, use, met, step, approach, cancel() { s.offer = null } }
}
