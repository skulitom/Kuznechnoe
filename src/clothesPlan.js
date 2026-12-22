import { shopFloor } from './shopFloor.js'

// «Одежда +» on the ground floor of Yubileynaya 3, seen from the yard.
// x runs to the right along the front and d runs in from it, in metres.
export const clothesId = 23984017
export const frontAngle = Math.atan2(-98.8 + 48.7, 1259.7 - 1240.3)
export const corner = [1240.3, -48.7]
const ground = 15.806
// Where the room begins along the front, and the height of its floor.
export const along = 8.6
export const sill = 1
export const clothesLevel = ground + sill
export const height = 2.48
export const entry = { x: 2.99, w: -0.14, width: 1.04, height: 2.06, outwardAngle: 96 * Math.PI / 180 }
export const opening = { left: entry.x - 0.57, right: entry.x + 0.57, top: 2.12 }

// The inner faces of the walls. A partition divides the clothes from the shoes.
export const room = { left: 0, right: 6.3, front: 0.3, back: 8.2 }
export const partition = { left: 1.45, right: 6.3, front: 4.4, back: 4.5 }

// A flight of tiled steps with a landing that widens to the right.
const flight = { left: entry.x - 0.62, right: entry.x + 0.64 }
export const landing = { left: flight.left, right: entry.x + 2.15, near: 0, far: 1.72, top: sill }
export const pad = { left: flight.left - 0.1, right: entry.x + 2.75, near: 0, far: 2.84, top: 0.11 }
export const treads = [0, 1, 2, 3, 4, 5].map(i => ({
  left: flight.left, right: flight.right + Math.max(0, i - 3) * 0.17,
  near: i ? 0.7 + i * 0.27 : 0.7, far: 0.97 + i * 0.27 + Math.max(0, i - 4) * 0.03, top: sill - 0.13 * (i + 1),
}))
// The landing is an L: a strip by the door and a platform beside the steps.
export const porch = [
  { ...landing, far: 0.7 }, { ...landing, left: flight.right, near: 0.7 }, ...treads, pad,
]
// Wrought-iron rails, by their ends and the height of the foot at each end.
export const rails = [
  { from: [flight.left + 0.03, 0.12], to: [flight.left + 0.03, 2.27], foot: [sill, sill - 0.78] },
  { from: [flight.right + 0.04, landing.far - 0.05], to: [landing.right - 0.05, landing.far - 0.05], foot: [sill, sill] },
  { from: [landing.right - 0.05, landing.far - 0.05], to: [landing.right - 0.05, 0.08], foot: [sill, sill] },
]
// The brown steel door stands open against the rail during the day.
const swung = 118 * Math.PI / 180
export const outer = { x: opening.right, w: 0.05, width: 1.1, height: 2.1, angle: swung }
const leaf = { from: [outer.x, outer.w], to: [outer.x - outer.width * Math.cos(swung), outer.w + outer.width * Math.sin(swung)] }

export const sweaters = { left: 1.55, right: 5.55, front: 3.92, back: 4.4 }
export const jeans = { left: 5.85, right: 6.3, front: 2.9, back: 4 }
export const leather = { left: 5.88, right: 6.3, front: 1.68, back: 2.85 }
export const gowns = { left: 5.85, right: 6.3, front: 0.68, back: 1.62 }
export const socks = { left: 3.84, right: 5.02, front: 0.3, back: 0.62 }
export const linen = { left: 5.04, right: 6.02, front: 0.3, back: 0.66 }
export const blouses = { left: 0.1, right: 2.1, front: 0.3, back: 0.78 }
export const dresses = { left: 0, right: 0.52, front: 0.95, back: 3.62 }
export const stand = { left: 1.36, right: 2.56, front: 2, back: 2.52 }
export const chairs = { left: 3.62, right: 4.6, front: 2.08, back: 2.74 }
export const boxes = { left: 1.58, right: 2.5, front: 4.5, back: 4.86 }
export const caps = { left: 3.2, right: 4.6, front: 4.5, back: 4.76 }
export const cubicle = { left: 5.2, right: 6.3, front: 4.5, back: 5.56 }
export const bags = { left: 0, right: 0.4, front: 5.25, back: 6.66 }
export const trainers = { left: 0, right: 0.4, front: 6.7, back: 8.2 }
export const boots = { left: 0.42, right: 2.75, front: 7.8, back: 8.2 }
export const slippers = { left: 3.2, right: 4.9, front: 7.8, back: 8.2 }
export const jackets = { left: 5.8, right: 6.3, front: 5.76, back: 8.1 }
export const desk = { left: 2.3, right: 2.9, front: 5.3, back: 6.4 }
export const pouffe = { left: 3.2, right: 4.5, front: 6.4, back: 7 }
export const fittings = [
  sweaters, jeans, leather, gowns, socks, linen, blouses, dresses, stand, chairs, boxes, caps, cubicle,
  bags, trainers, boots, slippers, jackets, desk, pouffe,
]
export const officeChair = [1.95, 5.85]
export const seller = [5.22, 3.3]

export const clothes = shopFloor({
  id: clothesId, title: ['Одежда +', 'Odezhda + clothes shop'],
  corner, angle: frontAngle, along, ground, sill, height, room, porch, rails, leaves: [leaf],
  doors: [{ name: 'clothes', entry, opening }],
  partitions: [partition], fittings, posts: [[...officeChair, 0.52], [...seller, 0.5]],
})
export const {
  point: clothesPoint, coords: clothesCoords, inside: inClothes, floor: clothesFloor, over: overClothes,
  ceiling: clothesCeiling, door: clothesDoor, beside: byClothes, blocked: clothesBlocked,
} = clothes
