import * as T from 'three'
import { shelfBake } from './bakeryModel.js'

// The length, height and depth of a loaf on the shelf.
export const loafSize = { nareznoy: [0.34, 0.15, 0.15], bublik: [0.16, 0.17, 0.17], borodinsky: [0.25, 0.15, 0.14], darnitsky: [0.25, 0.15, 0.14], kirpich: [0.25, 0.15, 0.14] }

const trays = new Map()
function crust(id) {
  if (!trays.has(id)) trays.set(id, shelfBake(id))
  return trays.get(id)
}

// Centre the footprint on the offer, right down on the tray. On the
// sloping racks y is the height of the slats at the centre of the loaf.
export function bakedDisplay(kit, id, x, y, d, { angle = 0, tilt = 0, scale = 1, baked = 1 } = {}) {
  const g = crust(id), lift = g.boundingBox.max.y * scale / Math.cos(tilt)
  kit.shape(g, x, y + lift, d, scale, scale, scale, new T.Color().setScalar(baked), angle, tilt)
}

// At Solnyshko the loaves stand on end, crust facing out. Find the lowest
// point of the tilted heel so that it rests on the floor of the bin.
export function standingLoaf(kit, id, x, shelf, seed) {
  const g = crust(id), p = g.attributes.position
  const roll = Math.PI / 2 - (.45 + .11 * Math.sin(seed * 7)), c = Math.cos(roll), s = Math.sin(roll)
  const d = 8.081 + .016 * Math.cos(seed * 5), scale = id === 'darnitsky' ? 1.26 : 1.14
  let lift = 0
  for (let i = 0; i < p.count; i++) lift = Math.max(lift, -p.getX(i) * s - p.getY(i) * c)
  const color = new T.Color().setScalar(.9 + .09 * (seed % 3))
  kit.shape(g, x, shelf + lift * scale, d, scale, scale, scale, color, Math.PI / 2, 0, roll)
}
