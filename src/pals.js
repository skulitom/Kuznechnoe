import { food, isRest, keeps, mealTime, single } from './foodPlan.js'
import { handsFull } from './busyPlan.js'
import { heldItem } from './pocket.js'
import { inTub } from './waterPlan.js'
import { bodySpan, eyeHeight } from './walk.js'

const { sin, cos, hypot, abs, max } = Math
export const offerTime = 7, strikeTime = .42, palReach = 3, foundReach = 5
// Signs between friends. A high five and a clink need both, the others happen
// at once, and a whistle is for everybody. A leaf is one of plantain, laid where
// it hurts.
// Whoever has been found while hiding is no longer hidden. A hand down from the top of a rock is
// taken by the friend below, which is in helpUp.js. `held` is the jerk when a fall ends on the rope
// that a friend holds, see belay.js. `tear` is a strip off the poster in front of them.
export const signs = ['whistle', 'five', 'clink', 'bur', 'found', 'leaf', 'hand', 'held', 'tear']
export const greetings = ['five', 'clink']

const drinks = id => !!id && !isRest(id) && food(id).way === 'drink'
const emptyHanded = p => !heldItem(p) && !(p.pot && p.swimming)

// Shared by offers of an item and the moment hands or bottles touch.
function inReach(s, player, friend, reach = palReach) {
  if (!friend || s.mode !== 'walk' || s.hid || s.swimming || s.jump || s.onShoulders || player.climbing ||
      s.ride || s.seat?.lying || s.seat?.cycle || s.hang || s.sparkTime || s.crackerLit > 0 ||
      friend.hid || friend.swimming || friend.jumping || friend.onShoulders || friend.climbing ||
      friend.ride != null || friend.lying || friend.cycle || friend.busy === 'away' || friend.busy === 'map') return false
  const { x, y, z } = friend.told ?? friend
  return hypot(x - s.x, z - s.z) <= reach && abs(y - player.surface(s.x, s.z)) <= 1.1
}

function clearLine(s, player, to, start, end) {
  const dx = to.x - s.x, dz = to.z - s.z, dy = end - start
  // snowBlocked checks three centimetres to either side of a wall. Keep
  // those checks touching so even a thin door cannot fall between them.
  const steps = Math.ceil(hypot(dx, dy, dz) / .06)
  if (!Number.isFinite(steps)) return false
  for (let i = 1; i < steps; i++) {
    const u = i / steps
    if (player.snowBlocked(s.x + dx * u, start + dy * u, s.z + dz * u)) return false
  }
  return true
}

export function withinHands(s, player, friend, reach) {
  if (!inReach(s, player, friend, reach)) return false
  const to = friend.told ?? friend
  return clearLine(s, player, to, player.surface(s.x, s.z) + 1, to.y + 1)
}

// What E does with the friend you are looking at. Nothing has to be learnt:
// what is in the two hands decides it.
export function palPlay({ s, player, bag, friends, slot = () => 0, visit = slot => slot, tosses, sign, give, pour, canPour, sound = () => {}, pick = () => {}, spend = () => {} }) {
  let left = 0, invited, drink, completed
  s.offer = s.offerTo = null
  s.strikeAge = Infinity
  s.raised = s.strike = 0
  const free = () => s.mode === 'walk' && !s.swimming && !player.climbing && !s.binoculars && !s.onShoulders && !(s.fling < Infinity)
  const level = () => player.surface(s.x, s.z) + s.jump

  // Replacing a pose is routine. Replacing the player in its slot is not.
  const partner = p => p.slot === s.offerTo && visit(p.slot) === invited
  // An old page sent just the raised hand. Only a pair is unambiguous.
  const forMe = p => p.upTo == null ? friends().length === 1 : p.upTo === slot()
  const available = p => !p.handoff && !p.hold && p.busy !== 'away' && !handsFull(p.busy)
  const toast = p => drinks(s.food) && s.foodLeft > keeps(s.food) && !(s.mealAge < mealTime.drink) &&
    drinks(p.food) && p.left > keeps(p.food) && !p.eating

  // Close enough to a hidden friend to see that it is them.
  const spotted = () => s.mode === 'walk' && !s.hid && friends().find(p => {
    if (!p.hid) return false
    const dx = p.x - s.x, dz = p.z - s.z, far = hypot(dx, dz)
    const ahead = -dx * sin(s.yaw) - dz * cos(s.yaw)
    if (far >= foundReach || abs(p.y - level()) >= 3 || ahead <= .9 * far) return false
    // A head above a fence or a body below an awning is enough. A solid
    // wall between both friends must not give the hiding place away.
    const eye = level() + eyeHeight(s), [low, high] = bodySpan(p), half = (s.fov ?? 73) * Math.PI / 360
    const seen = y => abs(Math.atan2(eye - y, ahead) - s.pitch) <= half && clearLine(s, player, p, eye, y)
    const aim = eye - ahead * Math.tan(s.pitch)
    return seen(p.y + high - .1) || seen(p.y + (low + high) / 2) ||
      seen(Math.min(p.y + high - .1, max(p.y + low + .1, aim)))
  })
  function facing() {
    if (!free()) return
    let best, least = .3
    for (const p of friends()) {
      const dx = p.x - s.x, dz = p.z - s.z, far = hypot(dx, dz)
      if (p.hid || far > palReach || far < .2 || abs(p.y - level()) > 1.1 || p.swimming || p.climbing || p.onShoulders) continue
      // Anywhere from the knees up to the hat.
      const off = abs(Math.atan2(sin(Math.atan2(-dx, -dz) - s.yaw), cos(Math.atan2(-dx, -dz) - s.yaw))) - .18 / far
      if (off > least || s.pitch > .95 || s.pitch < -.5) continue
      least = off
      best = p
    }
    return best
  }
  const target = () => options()[0]
  function options(pockets) {
    const hiding = spotted()
    if (hiding) return [{ friend: hiding, act: 'found' }]
    const friend = facing()
    if (!friend || s.handoff || s.strikeAge < strikeTime) return []
    if (partner(friend) && greetings.includes(s.offer)) return [{ friend, act: s.offer, cancel: true, back: true }]
    if (completed?.slot === friend.slot && completed.visit === visit(friend.slot) && completed.act === friend.up) return []
    if (greetings.includes(friend.up) && !forMe(friend)) return []
    const mine = !heldItem(s)
    const ready = available(s) && available(friend) && inReach(s, player, friend)
    const clink = ready && toast(friend)
    if (clink && friend.up === 'clink') return [{ friend, act: 'clink', back: true }]
    // What is in the hand is put away for it.
    if (ready && friend.up === 'five') return [{ friend, act: 'five', back: true }]
    // Next to somebody on a bench you sit down first, whatever you carry. From
    // there you can still clink, hand things over and pick off burs.
    if (friend.seatYaw != null && !friend.lying && player.seatAction(friends())) return []
    const first = usual(friend, mine, ready, clink)
    const list = first ? [first] : []
    // An invitation still takes one tap to answer. Keep a deliberate
    // handoff first, too, and never reach through the wall behind it.
    if (!ready || friend.up || !pockets?.() || !withinHands(s, player, friend)) return list
    if (friend.sore && friend.sore < 3 && s.leaves && first?.act !== 'leaf') {
      list.splice(!first || first.act === 'five' ? 0 : 1, 0, { friend, act: 'leaf', pocket: true })
    }
    if (canPour?.(true)) list.push({ friend, act: 'pour', pocket: true })
    return list
  }
  function usual(friend, mine, ready, clink) {
    if (clink) return { friend, act: 'clink', back: false }
    if (friend.sore && friend.sore < 3 && s.finds === 'leaves' && s.leaves) return withinHands(s, player, friend) ? { friend, act: 'leaf' } : undefined
    if (friend.burs && (mine || s.finds === 'burs')) return withinHands(s, player, friend) ? { friend, act: 'bur' } : undefined
    if (s.food === 'thermos' && s.foodLeft > 1 && friend.ride == null && !s.seat?.lying) return { friend, act: 'pour' }
    // On a sled they need both hands, and nobody needs a second sled or whistle.
    if (friend.ride != null) return
    if (!mine) {
      const thing = tosses().inHand()
      return thing && !thing.lit && !s.sparkTime && !s.seat?.lying && !(single(thing.k) && friend.food === thing.k) ? { friend, act: 'give', k: thing.k } : undefined
    }
    // Not through the shower curtain.
    if (ready && emptyHanded(friend) && !s.seat && !inTub(friend)) return { friend, act: 'five' }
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
    if (!to || s.strikeAge < strikeTime) return
    const { friend, act } = to
    if (to.cancel) {
      if (act === s.offer && partner(friend)) cancel()
      return act
    }
    if (act !== 'found' && act !== 'give' && act !== 'pour') approach(friend)
    if (greetings.includes(act)) {
      s.offer = act
      s.offerTo = friend.slot
      invited = visit(friend.slot)
      drink = s.food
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
    } else if (act === 'pour') pour(friend.slot, to.pocket)
    else give(friend.slot, to.k)
    return act
  }
  function cancel() {
    if (greetings.includes(s.offer)) s.offer = null
    s.offerTo = null
    s.strikeAge = Infinity
    s.strike = 0
    invited = drink = null
    left = 0
  }
  function waiting(p) {
    if (!p || !partner(p) || !free() || !available(s) || !available(p) || !inReach(s, player, p)) return false
    if (p.up && (p.up !== s.offer || !forMe(p))) return false
    return s.offer === 'five' ? !heldItem(s) : s.food === drink && toast(p)
  }
  // The reliable sign may overtake the raised-hand pose. It must still
  // match our own live invitation and the person we're reaching towards.
  function met(act, friend) {
    if (s.offer !== act || !greetings.includes(act) || s.strikeAge < strikeTime || !waiting(friend)) return false
    if (!withinHands(s, player, friend, 1.6)) return false
    s.strikeAge = 0
    return true
  }
  function step(dt) {
    let moving = false
    // Don't offer to answer a second time while their last hand is
    // still up on a slower connection.
    if (completed && !friends().some(p => p.slot === completed.slot && p.up === completed.act && visit(p.slot) === completed.visit))
      completed = null
    if (greetings.includes(s.offer)) {
      const near = friends().find(partner)
      if (s.strikeAge === Infinity) {
        left -= dt
        if (left <= 0 || !waiting(near)) cancel()
        // Only the lower slot signals contact. Complete the gesture even
        // if the partner lowers their hand a frame earlier.
        else if (near.up === s.offer && near.slot > slot() && met(s.offer, near)) sign(s.offer, near.slot)
      }
      if (s.strikeAge < strikeTime) {
        const before = s.strikeAge
        s.strikeAge += dt
        if (before < strikeTime / 2 && s.strikeAge >= strikeTime / 2 && near) {
          sound(s.offer === 'five' ? 'clap' : 'cheers', near)
          bag.unlock(s.offer)
        }
        if (s.strikeAge >= strikeTime) {
          if (near?.up === s.offer) completed = { slot: near.slot, visit: invited, act: s.offer }
          cancel()
        } else s.strike = sin(Math.PI * s.strikeAge / strikeTime)
      }
      moving = true
    } else if (s.offerTo != null) cancel()
    const up = greetings.includes(s.offer) ? 1 : 0
    if (abs(up - s.raised) > .002) {
      s.raised += (up - s.raised) * (1 - Math.exp(-dt * 11))
      moving = true
    } else s.raised = up
    // An open palm in your own view, too.
    if (s.offer === 'five' || (s.wave?.five && s.raised > .02)) s.wave = { five: true, lift: s.raised, swing: 0, slot: slot(), push: s.strike, strikeAge: s.strikeAge }
    else if (s.wave?.five) s.wave = null
    return moving
  }
  return { target, options, use, met, step, approach, cancel }
}
