import { partySize, roundPose } from './partyPlayers.js'

export function clearArrival(others, x, z) {
  const near = p => Math.hypot(p.x - x, p.z - z) < 1
  return !others.some(p => near(p) || p.told && near(p.told))
}

// A walker at a map pin can choose it again just as a passenger steps
// off. Both routes must reserve arrivals in the same jacket order.
// Include our starting point as the other walkers see it.
export function reserveArrival(others = [], slot, from, find) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= partySize) return find(others, 0, from)
  const busy = others.slice()
  if (from) busy.push({ x: roundPose(from.x), z: roundPose(from.z), slot, seatYaw: from.seat?.yaw ?? from.seatYaw })
  for (let i = 0; i <= slot; i++) {
    const walker = busy.find(p => p.slot === i)
    const at = find(busy.filter(p => p.slot !== i), i, walker?.told ?? walker)
    if (i === slot) return at
    if (at) busy.push(at)
  }
}
