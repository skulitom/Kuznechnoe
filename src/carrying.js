import { shoulderHeight } from './dive.js'

// Whoever stands on a friend’s shoulders is told of a little later than the friend, who has walked
// on by then. So they are drawn on the shoulders themselves, and not in the air behind them.
const { hypot, min, max } = Math
const near = 1.4, lost = 3
const far = (a, b) => hypot(a.x - b.x, a.z - b.z)
const holds = p => !p.onShoulders && !p.climbing && p.seatYaw == null

export function carrying() {
  // By the number of the rider: whose shoulders they are on, and how far that is from where they
  // were told to be.
  const riders = new Map()
  // `me` is how I stand in the walk, if I do. `even` says whose place is told anew every time.
  return (others, me, dt, even = () => true) => {
    for (const p of others) {
      p.onMe = false
      let r = riders.get(p.slot)
      if (!r && !p.onShoulders || !even(p)) {
        if (r) riders.delete(p.slot)
        continue
      }
      if (!r) riders.set(p.slot, r = { on: null, x: 0, y: 0, z: 0, share: 0 })
      const people = p.onShoulders ? [me, ...others].filter(q => q && q !== p && holds(q)) : []
      const base = people.find(q => q.slot === r.on && far(p, q) < lost) ?? people.filter(q => !q.jumping && far(p, q) < near).sort((a, b) => far(p, a) - far(p, b))[0]
      if (base) {
        const dry = !(base.depth > .03)
        Object.assign(r, { on: base.slot, x: base.x - p.x, y: dry ? base.y + shoulderHeight(base) - p.y : 0, z: base.z - p.z })
        p.onMe = base === me
      } else r.on = null
      // Nobody jumps from one place to the other.
      r.share = base ? min(1, r.share + 7 * dt) : max(0, r.share - 4 * dt)
      p.x += r.x * r.share
      p.y += r.y * r.share
      p.z += r.z * r.share
      if (!r.share && !p.onShoulders) riders.delete(p.slot)
    }
  }
}
