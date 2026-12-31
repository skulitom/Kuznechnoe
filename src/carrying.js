import { shoulderHeight } from './dive.js'
import { forgetDeparted, walkerId } from './partyPlayers.js'

// Whoever stands on a friend’s shoulders is told of a little later than the friend, who has walked
// on by then. So they are drawn on the shoulders themselves, and not in the air behind them.
const { hypot, min, max } = Math
const near = 1.4, lost = 3
const far = (a, b) => hypot(a.x - b.x, a.z - b.z)
// Earlier walks tell us only that somebody is up there. For those riders
// use the distance between the two, as before.
export const onShouldersOf = (rider, base, radius = .5) => rider !== base && rider.onShoulders &&
  (rider.carrier == null ? far(rider, base) < radius : rider.carrier === base.slot && far(rider, base) < lost)
const holds = p => !p.onShoulders && !p.climbing && p.seatYaw == null
// How far a rider is from standing on these shoulders. Of two people close together it is the one
// who crouches.
const beside = (p, q) => hypot(q.x - p.x, q.z - p.z, q.depth > .03 ? 0 : q.y + shoulderHeight(q) - p.y)

export function carrying() {
  // Remember whose shoulders each rider is on, and how far that is from where they were told to be.
  const riders = new Map()
  // `me` is how I stand in the walk, if I do. `even` says whose place is told anew every time.
  return (others, me, dt, even = () => true) => {
    forgetDeparted(riders, others)
    for (const p of others) {
      p.onMe = false
      const id = walkerId(p)
      let r = riders.get(id)
      if (!r && !p.onShoulders || !even(p)) {
        if (r) riders.delete(id)
        continue
      }
      if (!r) riders.set(id, r = { on: null, x: 0, y: 0, z: 0, share: 0 })
      const people = p.onShoulders ? [me, ...others].filter(q => q && holds(q) && onShouldersOf(p, q, lost)) : []
      const same = people.find(q => walkerId(q) === r.on && far(p, q) < lost)
      // Until they have found their feet up there, it may turn out to be somebody else.
      const base = same && r.share === 1 ? same : people.filter(q => q === same || !q.jumping && far(p, q) < near).sort((a, b) => beside(p, a) - beside(p, b))[0]
      if (base) {
        const dry = !(base.depth > .03)
        Object.assign(r, { on: walkerId(base), x: base.x - p.x, y: dry ? base.y + shoulderHeight(base) - p.y : 0, z: base.z - p.z })
        p.onMe = base === me
      } else r.on = null
      // Nobody jumps from one place to the other.
      r.share = base ? min(1, r.share + 7 * dt) : max(0, r.share - 4 * dt)
      p.x += r.x * r.share
      p.y += r.y * r.share
      p.z += r.z * r.share
      if (!r.share && !p.onShoulders) riders.delete(id)
    }
  }
}
