import { shopFloor } from './shopFloor.js'
import { grocery as house, groceryDoor, groceryWindows } from './tsentralnayaPlan.js'

// The grocery at Tsentralnaya 3А. Nobody has a picture of the inside, so the
// room is imagined from the building: a brick shop with a stone foot and wide
// windows, now bricked up, as was usual for a self-service «Гастроном». The
// steel door in the end wall leads to store rooms behind the sales floor.
// x runs to the right along the front as seen from outside and d in from it,
// in metres.
const [left, right, step, head] = groceryDoor
export const sill = step
export const height = 2.9
export const room = { left: 0.3, right: 11.9, front: 0.3, back: 7 }
export const shell = { left: 0, right: house.length, front: 0, back: house.depth }
export const opening = { left, right, top: head - step }
// Two glazed leaves that open together under a fixed pane.
export const entry = { x: (left + 3 * right) / 4, w: -0.12, width: (right - left) / 2, height: 2.03, outwardAngle: 100 * Math.PI / 180, pair: true }
export const windows = groceryWindows.map(([l, r, lo, hi]) => ({ left: l, right: r, sill: lo - step, top: hi - step }))

// Vegetables under the left window, bread down the left wall and milk in the
// corner. Two low racks of groceries stand in the middle.
export const greens = { left: room.left, right: 4.2, front: room.front, back: 1.2 }
export const baskets = { left: 4.52, right: 5.02, front: room.front, back: 0.74 }
export const bread = { left: room.left, right: 0.78, front: 1.7, back: 6.05 }
export const dairy = { left: room.left, right: 3.4, front: 6.25, back: room.back }
export const crates = { left: 3.4, right: 4.1, front: 6.3, back: room.back }
export const racks = [{ left: 2.2, right: 4.7, front: 3.3, back: 4.18 }, { left: 7.5, right: 10, front: 3.3, back: 4.18 }]
export const pyramid = { left: 4.7, right: 5.22, front: 3.42, back: 4.06 }
// The butcher and the fish tank, with a seller behind them.
export const counter = { left: 4.1, right: 9.4, front: 5.5, back: 6.1 }
export const service = { left: counter.left, right: counter.right, front: counter.front, back: room.back }
export const butcher = [7, 6.54]
// Everyone pays by the door on the way out.
export const till = { left: 7.6, right: 8.95, front: room.front, back: 2.35 }
export const cashier = [8.56, 1.34]
// Soda water in the corner by the right window, and a table to drink it at.
export const soda = { left: 11.27, right: room.right, front: 0.55, back: 1.99 }
export const drain = { offset: 0.045, depth: 0.125 }
const radius = 0.297
export const table = { left: 10.12 - radius, right: 10.12 + radius, front: 1.32 - radius, back: 1.32 + radius, round: radius }
export const radiator = { left: 9.12, right: 10.52, front: room.front, back: 0.48 }
export const drinks = { left: 11.42, right: room.right, front: 2.5, back: 6.85 }
export const ficus = { left: 9.44, right: 9.9, front: 6.54, back: room.back }
const machines = { ...soda, left: soda.left - drain.offset - drain.depth / 2 }
export const fittings = [greens, baskets, bread, dairy, crates, ...racks, pyramid, service, till, machines, table, radiator, drinks, ficus]
export const staffDoor = { left: 10.2, right: 10.95, top: 2.02 }

export const gastronom = shopFloor({
  id: house.id, title: ['Продукты на Центральной', 'Tsentralnaya grocery'],
  corner: [house.x, house.z], angle: house.a, ground: house.base, sill, height, room, shell, fittings,
  doors: [{ name: 'gastronom', entry, opening }], freestanding: true,
})
