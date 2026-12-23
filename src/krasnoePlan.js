import { angle, corner, ground, homeId } from './aptekaPlan.js'
import { shopFloor } from './shopFloor.js'

// «Красное & Белое» on the corner of Yubileynaya 7. The door, the window and
// the sign follow the street panorama. The room follows what the chain's shops
// have in common: brown racks, stone-look tiles, one long till by the door with
// shelves behind it, and glass-fronted fridges. x runs to the right along the
// front as seen from outside and d in from it, in metres.
export { ground }
export const along = 47.6
export const sill = 0.254
export const height = 2.95
// The right wall is the end of the house.
export const shell = { left: 0, right: 6.427, front: 0, back: 7.95 }
export const room = { left: 0.1, right: 6.05, front: 0.45, back: 7.8 }

// A dark glazed door with a narrow light beside it that never opens.
export const opening = { left: 2.96, right: 4.32, top: 2.16 }
export const entry = { x: 3.77, w: -0.13, width: 1.02, height: 2.1, outwardAngle: 95 * Math.PI / 180, hinge: 'left' }
export const fixed = { left: 3, right: entry.x - entry.width / 2, w: entry.w }
export const pane = { left: 0.62, right: 2.36, low: 0.986, high: 2.316 }
export const step = { left: opening.left - 0.4, right: opening.right + 0.4, near: 0, far: 1.12, top: sill }

// The till stands along the left wall, under the window.
export const till = { left: 1.52, right: 2.12, front: 0.95, back: 3.9 }
export const service = { left: room.left, right: till.right, front: room.front, back: till.back }
export const seller = [1.04, 2.5]
export const wines = { left: room.left, right: 0.55, front: 4, back: room.back }
export const rack = { left: 0.55, right: 4.55, front: 7.36, back: room.back }
export const island = { left: 2.2, right: 3.2, front: 4.55, back: 6.35 }
export const lockers = { left: 5.62, right: room.right, front: 0.5, back: 1.32 }
export const fridges = { left: 5.4, right: room.right, front: 1.42, back: 4.38 }
export const chest = { left: 5.32, right: room.right, front: 4.62, back: 6.32 }
export const crates = { left: 4.62, right: 5.24, front: 0.5, back: 0.94 }
export const fittings = [service, wines, rack, island, lockers, fridges, chest, crates]
// The way to the store room behind the back wall.
export const staffDoor = { left: 4.74, right: 5.54, top: 2.04 }

export const krasnoe = shopFloor({
  id: homeId, title: ['Красное & Белое', 'Krasnoe & Beloe shop'],
  corner, angle, along, ground, sill, height, room, shell, fittings, porch: [step],
  doors: [{ name: 'krasnoe', entry, opening }],
})
