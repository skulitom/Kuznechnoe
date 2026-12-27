import { shopFloor } from './shopFloor.js'
import { everest as house, everestDoor, everestWindows } from './tsentralnayaPlan.js'

// «Эверест» at Tsentralnaya 3, a village shop with everything behind the
// counter. The plan follows a hand-drawn sketch: the seller's side runs down
// both walls and along the back, and the ice cream freezer stands by the left
// wall near the door. The sketch has no sizes, so
// the room keeps its proportions and fits them to the mapped house.
// x runs to the right along the front as seen from outside and d in from it,
// in metres.
const [left, right, step, head] = everestDoor
export const sill = step
export const height = 2.8
export const room = { left: 1.5, right: 10.2, front: 0.25, back: 12.05 }
export const shell = { left: 0, right: house.length, front: 0, back: house.depth }
export const opening = { left, right, top: head - step }
// Two brown leaves that open together.
export const entry = { x: (left + 3 * right) / 4, w: -0.12, width: (right - left) / 2, height: 2.09, outwardAngle: 100 * Math.PI / 180, pair: true }
export const windows = everestWindows.map(([l, r, lo, hi]) => ({ left: l, right: r, sill: lo - step, top: hi - step }))
export const rails = [4.36, 7.34].map(x => ({ from: [x, 0.1], to: [x, 1.45] }))

// Shelves on the wall, room for the seller, then the counter.
export const shelf = 0.42, aisle = 0.8, counter = 0.58
const strip = shelf + aisle + counter
export const reach = 5.55
export const wings = {
  left: { left: room.left, right: room.left + strip, front: reach, back: room.back },
  back: { left: room.left + strip, right: room.right - strip, front: room.back - strip, back: room.back },
  right: { left: room.right - strip, right: room.right, front: reach, back: room.back },
}
export const freezer = { left: room.left, right: room.left + 0.92, front: 0.42, back: 3.86 }
// Measured from the freezer along the wall and out into the shop.
export const rodBin = { along: 1.32, out: 0.26, rim: 0.166 }
export const windowBoard = { extension: 0.1, depth: 0.2, offset: 0.05 }
export const table = { left: 9.58, right: room.right, front: 1.9, back: 3.5 }
export const radiator = { left: 8.4, right: 9.8, front: room.front, back: 0.43 }
const boards = windows.map(({ left, right }) => ({
  left: left - windowBoard.extension, right: right + windowBoard.extension,
  front: room.front, back: room.front + windowBoard.offset + windowBoard.depth / 2,
}))
export const fittings = [wings.left, wings.back, wings.right, freezer, table, radiator, ...boards]
export const seller = [6.5, 11.24]
// The way to the store rooms, at the end of the right-hand aisle.
export const staffDoor = { left: 9.02, right: 9.74, top: 2.02 }

export const everestShop = shopFloor({
  id: house.id, title: ['Эверест', 'Everest shop'],
  corner: [house.x, house.z], angle: house.a, ground: house.base, sill, height, room, shell, rails, fittings,
  posts: [[room.left + rodBin.out, freezer.back + rodBin.along, rodBin.rim + 0.27]],
  doors: [{ name: 'everest', entry, opening }], freestanding: true,
})
