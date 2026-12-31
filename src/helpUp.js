import { clasp } from './gripPlan.js'
import { heldItem } from './pocket.js'

// Whoever stands at the top of something steep can kneel down and hold a hand out to a friend
// below. The friend takes it and is pulled up beside them, however tired their own arms are.
const { sin, cos, atan2, hypot, abs, min, max } = Math
export const handTime = 14, shallow = .9, deep = 2.4, aside = 1.7
// A hand that is still out when they are up again stays there for a moment.
const letting = .5

// One of them is above the other, and near enough. A slope to walk up needs no help.
export function inReach(low, high, slack = 0) {
  const up = high.y - low.y, far = hypot(high.x - low.x, high.z - low.z)
  return up > shallow - slack && up < deep + slack && far < min(aside, 1.1 * up + .35) + slack
}
export function helpUp({ s, player, friends, slot = () => 0, sign, sound = () => {}, moved = () => {} }) {
  let left = 0, from = null, pushed = 0, lift = 0, held = 0
  s.help = s.handTo = null
  const chosen = p => p.slot === s.handTo && p.visit === from?.visit
  const here = () => ({ x: s.x, y: s.climb ? s.climb.y : player.surface(s.x, s.z) + s.jump, z: s.z })
  const awake = () => s.mode === 'walk' && !s.seat && !s.swimming && !s.onShoulders && !s.hang && !s.hold && !s.binoculars
  const steady = () => awake() && !s.jump && !player.climbing && !(s.fling < Infinity)
  const turned = p => abs(atan2(sin(atan2(s.x - p.x, s.z - p.z) - s.yaw), cos(atan2(s.x - p.x, s.z - p.z) - s.yaw)))
  const willing = p => !p.swimming && !p.onShoulders && !p.hang && !p.hold && p.seatYaw == null

  // The friend below who is nearest to the middle of the view.
  function below(slack = 0, wide = .8) {
    const me = here()
    let best, least = wide
    for (const p of friends()) {
      // Follow the named friend, even if another steps closer.
      if (s.offer === 'hand' && !chosen(p)) continue
      if (!willing(p) || !inReach(p, me, slack) || turned(p) >= least) continue
      if (!slack && !player.roomBeside(p, me)) continue
      least = turned(p)
      best = p
    }
    return best
  }
  function above() {
    if (!awake() || player.climbing && !s.climb) return
    const me = here()
    return friends().find(p => p.up === 'hand' && (p.upTo == null || p.upTo === slot()) &&
      inReach(me, p, .2) && (s.climb || turned(p) < 1.3) && player.roomBeside(me, p))
  }
  function target() {
    // Both hands stay on a rope that somebody holds.
    if (s.offer === 'belay') return
    const friend = above()
    if (friend) return { friend, act: 'take' }
    if (s.offer === 'hand') return { act: 'rest' }
    const low = steady() && s.pitch > -.35 && below()
    return low ? { friend: low, act: 'give' } : undefined
  }
  function use(to = target()) {
    if (!to) return
    if (to.act === 'rest') cancel()
    else if (to.act === 'give') {
      s.offer = 'hand'
      s.handTo = to.friend.slot
      left = handTime
      from = { x: s.x, z: s.z, visit: to.friend.visit }
    } else {
      if (!player.takeHand(to.friend)) return
      cancel()
      sign('hand', to.friend.slot)
      sound('clap', s)
    }
    moved()
    return to.act
  }
  // Their hand is in yours.
  function met(friend) {
    if (s.offer !== 'hand' || held || !chosen(friend)) return
    held = left = max(letting, .4 + .3 * max(0, here().y - friend.y))
    sound('clap', friend)
  }
  function cancel() {
    if (s.offer === 'hand') s.offer = null
    s.handTo = from = null
    held = 0
  }
  // `ahead` is how hard they push on: whoever climbs on towards a hand takes it without a key.
  function step(dt, ahead = 0, walks = false) {
    const friend = s.climb && ahead > .3 && s.climb.age > .4 ? above() : null
    pushed = friend ? pushed + dt : 0
    if (pushed > .25) {
      pushed = 0
      use({ friend, act: 'take' })
    }
    let lively = false
    if (s.offer === 'hand') {
      left -= dt
      held = max(0, held - dt)
      const low = below(held ? 2 : .35, held ? 4 : 1.5)
      // Finish the pull as the friend comes over the edge, unless they left.
      const gone = !low && (!held || !friends().some(chosen))
      if (left <= 0 || walks || !steady() || gone || hypot(s.x - from.x, s.z - from.z) > .5) cancel()
      else if (low) {
        const at = clasp(low, here())
        s.use = { ...at, left: .3 }
        s.help = { ...at, to: { x: low.x, y: low.y + 1.4, z: low.z }, side: heldItem(s) || s.flashlight ? -1 : 1, held: held > 0, lift }
      }
      lively = true
    }
    const out = s.offer === 'hand' ? 1 : 0
    if (abs(out - lift) > .004) {
      lift += (out - lift) * (1 - Math.exp(-dt * 9))
      lively = true
    } else lift = out
    if (s.help) s.help.lift = lift
    if (!lift) s.help = null
    return lively
  }
  return { target, use, met, step, cancel }
}
