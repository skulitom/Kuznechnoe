import { shopFloor } from './shopFloor.js'
import { keeperPosts } from './shopClearance.js'

// «Умка-2», the children's shop on the corner of Yubileynaya 5. x runs to the
// right along the long front from near the corner, d in from it, in metres.
export const umkaId = 23984018
export const angle = Math.atan2(50.5, -19.8)
export const ground = 16.512
export const along = 0.35
export const sill = 0.73
export const height = 2.62
// A white glazed pair. The wide left leaf is the one in use.
export const opening = { left: 1.1, right: 2.5, top: 2.1 }
export const entry = { x: 1.6, w: -0.1, width: 0.94, height: 2.04, outwardAngle: 100 * Math.PI / 180, hinge: 'left' }
export const fixed = { left: entry.x + entry.width / 2, right: 2.47, w: entry.w }
// The window beside the porch stays behind its roller shutter.
export const windows = [5.1 - along]

export const room = { left: 0, right: 6.05, front: 0.3, back: 6.9 }
const rise = 0.134, tread = 0.3
export const landing = { left: 0.78, right: 3.3, near: 0, far: 1.05, top: sill }
export const treads = [0, 1, 2, 3, 4, 5].map(i => ({
  left: 0.92 + i * 0.012, right: 2.62 + i * 0.025, near: landing.far + i * tread, far: landing.far + (i + 1) * tread, top: sill - rise * (i + 1),
}))
const end = landing.far + treads.length * tread, low = sill - rise * treads.length
export const rails = [
  { from: [landing.left + 0.05, 0.06], to: [landing.left + 0.05, 1], foot: [sill, sill] },
  { from: [landing.left + 0.05, 1], to: [0.9, end - 0.06], foot: [sill, low] },
  { from: [2.66, 1], to: [2.8, end - 0.06], foot: [sill, low] },
  { from: [2.66, 1], to: [landing.right - 0.05, 1], foot: [sill, sill] },
  { from: [landing.right - 0.05, 1], to: [landing.right - 0.05, 0.06], foot: [sill, sill] },
]
export const bench = { left: 4.15, right: 5.65, near: 0.16, far: 0.5 }

export const ice = { left: 0, right: 0.62, front: 0.3, back: 1.36 }
export const toys = { left: 0, right: 0.42, front: 1.5, back: 4.5 }
export const yarn = { left: 0, right: 2.5, front: 6.48, back: room.back }
export const threads = { left: 0, right: 0.36, front: 4.66, back: 6.4 }
export const outfits = { left: 2.95, right: room.right, front: 0.3, back: 0.82 }
export const coats = { left: 5.53, right: room.right, front: 0.95, back: 4.5 }
export const shoes = { left: 2.35, right: 4.25, front: 2.1, back: 2.96 }
export const horse = { left: 1.02, right: 1.38, front: 3.35, back: 4.25 }
export const till = { left: 2.9, right: room.right, front: 4.75, back: 5.35 }
export const side = { left: 2.9, right: 3.4, front: 5.35, back: room.back }
export const cloth = { left: 3.4, right: room.right, front: 6.42, back: room.back }
export const fittings = [ice, toys, yarn, threads, outfits, coats, shoes, horse, till, side, cloth]
export const seller = [4.6, 5.85]

export const umka = shopFloor({
  id: umkaId, title: ['Умка-2', 'Umka-2 children’s shop'],
  corner: [1212.4, -117.4], angle, along, ground, sill, height, room, rails, porch: [landing, ...treads],
  doors: [{ name: 'umka', entry, opening }], underfoot: 'wood',
  leaves: [{ from: [bench.left, 0.33], to: [bench.right, 0.33] }],
  fittings, posts: keeperPosts(seller),
})
