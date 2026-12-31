import { stay } from './evenPace.js'
import { partySize, roundPose } from './partyPlayers.js'

const valid = i => Number.isInteger(i) && i >= 0 && i < partySize

export function clearArrival(others, x, z) {
  const near = p => Math.hypot(p.x - x, p.z - z) < 1
  return !others.some(p => near(p) || p.told && near(p.told))
}

// A friend can already be reading while their last step is still
// playing here. Only the reported position is the same on both screens.
function reader(p) {
  const at = p.told
  if (!at || !valid(p.slot) || at.slot !== p.slot || p.busy !== at.busy) return p
  if (at.busy !== 'map' && at.busy !== 'phone' && at.busy !== 'bag') return p
  if (at.seatYaw != null || at.jumping || at.onShoulders || at.climbing ||
      at.ride != null || at.swimming || at.sliding) return p
  return at
}

// Finish just the step through the new camera. Planning a trip, a failed
// payment and walking past somebody normally must never move their feet.
export function finishArrival(here, others, pace) {
  const near = p => Math.hypot(here.x - p.x, here.z - p.z) < 1
  for (const p of others) {
    const at = reader(p)
    if (p === at || !near(p) || near(at)) continue
    pace(p).clear()
    stay(at, p)
  }
}

// A walker at a map pin can choose it again just as a passenger steps
// off. Both routes must reserve arrivals in the same jacket order.
// Include our starting point as the other walkers see it.
export function reserveArrival(others = [], slot, from, find, attempts = 1) {
  if (!valid(slot)) return find(others, 0, from, 0)
  const party = others.map(reader)
  if (from) party.push({ x: roundPose(from.x), z: roundPose(from.z), slot, seatYaw: from.seat?.yaw ?? from.seatYaw })
  // When there are alternate layouts, even the first rider needs to
  // check the last place. Switch only if the entire party fits.
  const last = attempts === 1 ? slot : Math.max(slot, ...others.map(p => p.slot).filter(valid))
  let original
  for (let pass = 0; pass < attempts; pass++) {
    const busy = party.slice()
    let mine, fits = true
    for (let i = 0; i <= last; i++) {
      const walker = party.find(p => p.slot === i)
      const at = find(busy.filter(p => p.slot !== i), i, walker?.told ?? walker, pass)
      if (i === slot) mine = at
      if (at) busy.push(at)
      else if (at !== null) { // null means this walker is already here
        fits = false
        if (pass || i >= slot) break
      }
    }
    if (fits) return mine
    if (!pass) original = mine
  }
  return original
}
