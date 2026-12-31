import { allGarments, baseColors, baseLayers, jackets } from './garments.js'

// Slots are assigned by the host. They stay stable when a different player leaves.
const skinTones = [0xdb9f78, 0xe3ad88, 0xc98a62, 0xe6b38f]
export const skinColor = slot => skinTones[slot] ?? skinTones[0]
export const partySize = jackets.length
export const roundPose = n => Math.round(n * 1000) / 1000
export const canvasColor = 0xb5975a
export const jacketColor = (slot, state) => {
  if (state?.canvas) return canvasColor
  if (state?.top === baseLayers.top) return baseColors.top
  const item = allGarments[state?.top]
  return item?.slot === 'top' && item.color != null ? item.color : (jackets[Number(slot)] ?? jackets[0]).color
}
export const markerColor = slot => ['#68d5ff', '#ffbd50', '#ffa1e4', '#70e5ac'][slot]

// Solo motion and interactions with a single partner use the same helpers.
export const walkers = other => Array.isArray(other) ? other : other ? [other] : []
// A remote walker's poses change, and a slot can pass to somebody else between frames.
// Local and standalone poses have only a slot.
export const walkerId = p => p.visit ?? p.slot
export function forgetDeparted(history, others) {
  for (const id of history.keys()) if (!others.some(p => walkerId(p) === id)) history.delete(id)
}
const occupies = (p, x, z) => p.seatYaw != null && Math.hypot(x - p.x, z - p.z) <= .42
export const seatTaken = (others, x, z) =>
  walkers(others).some(p => occupies(p.told ?? p, x, z))

// The window and aisle places on the train are only half a metre apart.
// Compare the actual seat, on the same floor, never a passing rider.
export function lostSeat(seat, others, slot) {
  return walkers(others).some(friend => {
    const p = friend.told ?? friend
    return friend.slot < slot && p.ride == null && !p.cycle && !p.play && !p.low &&
      Math.abs(p.y - seat.y) < .32 && occupies(p, seat.x, seat.z)
  })
}
