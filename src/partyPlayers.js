import { allGarments, baseColors, baseLayers } from './garments.js'

// Slots are assigned by the host. They stay stable when a different player leaves.
const jackets = [0x278db0, 0xeba331, 0xc166ad, 0x459b70]
const skinTones = [0xdb9f78, 0xe3ad88, 0xc98a62, 0xe6b38f]
export const skinColor = slot => skinTones[slot] ?? skinTones[0]
export const partySize = jackets.length
export const canvasColor = 0xb5975a
export const jacketColor = (slot, state) => {
  if (state?.canvas) return canvasColor
  if (state?.top === baseLayers.top) return baseColors.top
  const item = allGarments[state?.top]
  return item?.slot === 'top' && item.color != null ? item.color : jackets[Number(slot)] ?? jackets[0]
}
export const markerColor = slot => ['#68d5ff', '#ffbd50', '#ffa1e4', '#70e5ac'][slot]

// Solo motion and interactions with a single partner use the same helpers.
export const walkers = other => Array.isArray(other) ? other : other ? [other] : []
export const seatTaken = (others, x, z) =>
  walkers(others).some(p => p.seatYaw != null && Math.hypot(x - p.x, z - p.z) <= 0.42)
