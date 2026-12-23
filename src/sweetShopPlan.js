import { arcade, doorsAt, paneEdges } from './retailPlan.js'
import { shopFloor } from './shopFloor.js'

// The shop behind the «Мясо» and «Цветы» signs at Yubileynaya 1. The doorway,
// the windows and the steps follow the street panoramas of 2019 and 2025. The
// hall borrows from a visitor's photograph of the old grocer's in the same
// house: a painted frieze of food, a counter faced with stone, high windows
// and wooden cases. The family remembers a long counter of sweets, so that is
// given the whole back wall. x runs to the right along the front as seen from
// outside and d in from it, in metres.
export const homeId = 23984016
export const ground = 16.2313
// The top step is at the same height in retailPlan.js.
export const sill = 0.7927
export const height = 3.2
export const along = 19.75
export const shell = { left: 0, right: 13.2, front: 0, back: 8.3 }
export const room = { left: 0.1, right: 13.1, front: 0.45, back: 8.2 }

// Two brown leaves under a green board.
const middle = doorsAt[0] - along
export const opening = { left: middle - 0.93, right: middle + 0.93, top: 2.1 }
export const entry = { x: middle + 0.4525, w: -0.12, width: 0.905, height: 2.08, outwardAngle: 88 * Math.PI / 180, pair: true }

// The panes that belong to this hall, two to the left of the door and four to
// the right. White boards stand behind the last two, up to the high part.
export const glass = { low: 1.18, high: 2.95, transom: 2.57 }
export const panes = paneEdges.flatMap(edges => edges.slice(1).map((right, i) => [edges[i] - along, right - along]))
  .filter(([l, r]) => l > 0 && r < shell.right).map(([l, r]) => ({ left: l + 0.03, right: r - 0.03, low: glass.low, high: glass.high }))
export const boards = { left: 9.0, right: room.right, top: 1.98 }

// The butcher's corner on the left, behind its own counter.
export const butcher = { left: room.left, right: 2, front: 1.35, back: 5.1 }
export const meatCase = { left: 1.38, right: butcher.right, front: 1.4, back: butcher.back }
export const packing = { left: 0.32, right: 2.7, front: room.front, back: 0.92 }
export const breadRack = { left: room.left, right: 0.58, front: 5.75, back: 7.35 }
// The sweets: a long counter with shelves behind it, and loose ones on a stand
// in the middle of the floor.
export const sweetCounter = { left: 3.15, right: 10.95, front: 5.5, back: 6.14 }
export const sweetWall = { left: 3.05, right: 10.85, front: 7.76, back: room.back }
export const sweetSide = { left: sweetCounter.left, right: room.right, front: sweetCounter.front, back: room.back }
export const stand = { left: 3.45, right: 6.25, front: 2.75, back: 3.95 }
export const freezers = { left: 7.3, right: 9.8, front: 2.6, back: 3.28 }
// The stone-fronted counter runs along the right wall to meet the sweets.
export const stone = { left: 11, right: 11.64, front: 2.7, back: sweetCounter.front }
export const grocerSide = { left: stone.left, right: room.right, front: stone.front, back: stone.back }
export const drinkWall = { left: 12.66, right: room.right, front: 2.76, back: 6.1 }
// Flowers stand in the light, and bottles under the high windows.
export const flowers = { left: 5.85, right: 8.75, front: room.front, back: 1.12 }
export const windowShelf = { left: 9.05, right: 13.05, front: room.front, back: 0.95 }
// A rubber plant fills the bare end of the right wall.
export const plant = { left: 12.52, right: room.right, front: 1.5, back: 2.08 }
export const sellers = { meat: [0.98, 3.3], sweets: [7.4, 6.74], grocer: [12.12, 3.75] }
export const fittings = [butcher, packing, breadRack, sweetSide, stand, freezers, grocerSide, flowers, windowShelf, plant]
// The way to the store room behind the back wall.
export const staffDoor = { left: 1.15, right: 1.97, top: 2.04 }

export const sweetShop = shopFloor({
  id: homeId, title: ['Магазин на Юбилейной', 'the shop on Yubileynaya'],
  corner: [arcade.x, arcade.z], angle: arcade.a, along, ground, sill, height, room, shell, fittings,
  doors: [{ name: 'sweetShop', entry, opening }],
})
