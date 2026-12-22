import { shopFloor } from './shopFloor.js'
import { corner, clothesId, frontAngle } from './clothesPlan.js'

// The pharmacy at the south end of Yubileynaya 3, on the same side as the
// clothes shop. x runs to the right along the front and d in from it, metres.
export const ground = 15.806
export const along = 47.35
export const sill = 0.5
export const height = 2.68
// Two steel leaves. The narrow left one stays bolted.
export const opening = { left: 3.4, right: 4.86, top: 2.12 }
export const entry = { x: 4.34, w: -0.1, width: 0.98, height: 2.07, outwardAngle: 104 * Math.PI / 180 }
export const fixed = { left: 3.43, right: entry.x - entry.width / 2, w: entry.w }

export const room = { left: 0, right: 6.02, front: 0.3, back: 5.7 }
// The white wall behind the cabinets hides the work room.
export const partition = { left: 1.83, right: 4.84, front: 4, back: 4.08 }

const rise = 0.16, tread = 0.29
export const landing = { left: 3.26, right: 5, near: 0, far: 1.22, top: sill }
export const treads = [0, 1, 2, 3, 4, 5].map(i => ({
  left: 3.34, right: 4.92, near: landing.far + i * tread, far: landing.far + (i + 1) * tread, top: sill - rise * (i + 1),
}))
const foot = landing.far + treads.length * tread + 0.02
export const rails = [landing.left + 0.03, landing.right - 0.03].flatMap(x => [
  { from: [x, 0.06], to: [x, landing.far], foot: [sill, sill] },
  { from: [x, landing.far], to: [x, foot], foot: [sill, sill - rise * treads.length - 0.02] },
])

export const wing = { left: 1.83, right: 2.25, front: 0.3, back: 4 }
export const row = { left: 2.25, right: 4.84, front: 3.58, back: 4 }
export const counter = { left: 4.84, right: room.right, front: 3.36, back: 3.98 }
export const chairs = { left: 5.56, right: room.right, front: 1.5, back: 2.62 }
export const racks = { left: 0, right: 4.6, front: 5.3, back: room.back }
export const fridge = { left: 4.72, right: 5.36, front: 5.08, back: room.back }
export const desk = { left: 0, right: 0.62, front: 1.1, back: 2.5 }
export const fittings = [wing, row, counter, chairs, racks, fridge, desk]
export const seller = [5.42, 4.5]
export const scales = [5.8, 0.72]

export const pharmacy = shopFloor({
  id: clothesId, title: ['Аптечный пункт', 'Pharmacy'],
  corner, angle: frontAngle, along, ground, sill, height, room, rails,
  porch: [landing, ...treads], doors: [{ name: 'pharmacy', entry, opening }],
  partitions: [partition], fittings, posts: [[...seller, 0.42], [...scales, 0.42]],
})
