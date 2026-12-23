import { food, isRest, keeps } from './foodPlan.js'
import { heldItem } from './pocket.js'

const { sin, cos, hypot, abs, max, min } = Math
export const offerTime = 7, strikeTime = .42, palReach = 1.9
// Signs between friends. A high five and a clink need both, the others happen
// at once, and a whistle is for everybody.
export const signs = ['whistle', 'five', 'clink', 'bur']
const asks = ['five', 'clink']

const drinks = id => !!id && !isRest(id) && food(id).way === 'drink'
const emptyHanded = p => !(p.lens || p.rocket || p.snowball || p.sparkler || p.can || p.cracker || p.finds || p.food || p.pot && p.swimming)

// What E does with the friend you are looking at. Nothing has to be learnt:
// what is in the two hands decides it.
export function palPlay({ s, player, bag, friends, slot = () => 0, tosses, sign, sound = () => {}, pick = () => {} }) {
  let left = 0, strike = 0
  s.offer = null
  s.raised = s.strike = 0
  const free = () => s.mode === 'walk' && !s.swimming && !player.climbing && !s.binoculars && !s.onShoulders && !(s.fling < Infinity)
  const level = () => player.surface(s.x, s.z) + s.jump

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
    const friend = facing()
    if (!friend) return
    const mine = !heldItem(s)
    if (drinks(s.food) && s.foodLeft > keeps(s.food) && drinks(friend.food) && friend.left > keeps(friend.food)) return { friend, act: 'clink', back: friend.up === 'clink' }
    if (mine && friend.up === 'five') return { friend, act: 'five', back: true }
    if (friend.burs && (mine || s.finds === 'burs')) return { friend, act: 'bur' }
    if (s.food === 'thermos' && s.foodLeft > 1) return { friend, act: 'pour' }
    if (!mine) {
      const thing = tosses().inHand()
      return thing && !thing.lit && !s.seat?.lying ? { friend, act: 'give', k: thing.k } : undefined
    }
    if (emptyHanded(friend) && !s.seat && friend.seatYaw === undefined) return { friend, act: 'five' }
  }
  function use(to = target()) {
    if (!to) return
    const { friend, act } = to
    if (asks.includes(act)) {
      s.offer = act
      left = offerTime
    } else if (act === 'bur') {
      sign('bur', friend.slot)
      sound('rip', friend)
      pick()
    } else if (act === 'pour') {
      if (!tosses().give(friend, { k: 'flask-tea', r: food('flask-tea').portions })) return
      bag.eatFood('thermos')
      s.foodLeft--
      sound('pour', s)
    } else tosses().give(friend)
    return act
  }
  // Both hands have met.
  function met(act, with_) {
    strike = strikeTime
    s.offer ??= act
    left = min(left || strikeTime, strikeTime)
    sound(act === 'five' ? 'clap' : 'cheers', with_)
  }
  function step(dt) {
    let moving = false
    if (s.offer) {
      left -= dt
      const near = friends().find(p => p.up === s.offer && hypot(p.x - s.x, p.z - s.z) < palReach + .5)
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
    const up = s.offer ? 1 : 0
    if (abs(up - s.raised) > .002) {
      s.raised += (up - s.raised) * (1 - Math.exp(-dt * 11))
      moving = true
    } else s.raised = up
    // An open palm in your own view, too.
    if (s.offer === 'five' || (s.wave?.five && s.raised > .02)) s.wave = { five: true, lift: s.raised, swing: 0, slot: slot(), push: s.strike }
    else if (s.wave?.five) s.wave = null
    return moving || strike > 0
  }
  return { target, use, met, step, cancel() { s.offer = null } }
}
