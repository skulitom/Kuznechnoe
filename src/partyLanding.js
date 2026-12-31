import { partySize, roundPose } from './partyPlayers.js'

export function clearArrival(others, x, z) {
  const near = p => Math.hypot(p.x - x, p.z - z) < 1
  return !others.some(p => near(p) || p.told && near(p.told))
}

// A walker at a map pin can choose it again just as a passenger steps
// off. Both routes must reserve arrivals in the same jacket order.
// Include our starting point as the other walkers see it.
export function reserveArrival(others = [], slot, from, find, attempts = 1) {
  const valid = i => Number.isInteger(i) && i >= 0 && i < partySize
  if (!valid(slot)) return find(others, 0, from, 0)
  const party = others.slice()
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
