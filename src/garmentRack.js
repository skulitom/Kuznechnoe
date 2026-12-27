import { clothesCoords, clothesLevel, clothesPoint, inClothes, partition, room, stand, sweaters } from './clothesPlan.js'
import { bottomIds, garments } from './garments.js'
import { canChangeShoes } from './shoes.js'

// Every second hanger is nearer the aisle. Hang the tagged tops on those hooks.
export const upperRail = [
  'teal', 'ombre', 'hoodieOrange', 'hoodieRed', 'puffer', 'navySweat', 'stripeKnit', 'burgundy', 'navyHoodie', 'purpleHoodie',
].map((id, i, row) => ({
  id, x: sweaters.left + .24 + (i + .5) * (sweaters.right - sweaters.left - .24) / row.length,
  d: partition.front - .4 + (i % 2) * .045,
}))

// The centre of each price card sits just in front of the folds.
function tag(id, x, d, y) {
  const [wx, z] = clothesPoint(x, d)
  return { id, x, d, y, at: { x: wx, y: clothesLevel + y, z } }
}

export const garmentRack = [
  ...upperRail.filter(({ id }) => garments[id]).map(({ id, x, d }) => tag(id, x, d - .06, 1.53)),
  ...bottomIds.map((id, i) => tag(id, stand.left + .37 + i * .46, stand.front - .08, 1.21)),
]

export function garmentOffer(s, eye, offBy) {
  if (!canChangeShoes(s) || !inClothes(s.x, s.z)) return
  const [x, d] = clothesCoords(s.x, s.z)
  if (d < room.front || d >= sweaters.front || s.seat) return
  const height = eye()
  let best
  for (const item of garmentRack) {
    const dx = item.x - x, depth = item.d - d
    // The two displays face the door. Never select through the partition,
    // the back of the trouser rail, or its row of hanging stock.
    if (depth <= 0 || Math.abs(dx) > 2 * depth) continue
    if (d < stand.back && item.d > stand.back) {
      const cross = x + dx * (stand.back - d) / depth
      if (cross > stand.left && cross < stand.right) continue
    }
    const distance = Math.hypot(dx, depth, height - item.at.y)
    if (distance > 1.95) continue
    const off = offBy(item.at)
    if (off > .08 + Math.atan2(.16, distance) || best && off >= best.off) continue
    best = { kind: 'garment', what: item, at: item.at, off }
  }
  return best
}
