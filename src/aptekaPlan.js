import { shopFloor } from './shopFloor.js'

// The pharmacy on the ground floor of Yubileynaya 7. Its porch, green sign and
// white doors follow the street panorama. No photograph of the inside has been
// found, so the room is imagined as an ordinary one of the 2010s. x runs to
// the right along the front as seen from outside and d in from it, in metres.
export const homeId = 23984021
export const corner = [1194.6, -124]
export const angle = Math.atan2(-19.2, -50.5)
// The house stands on this level, and both of its shops measure from it.
export const ground = 17.0058
export const along = 35.9
export const sill = 0.78
export const height = 2.6
export const shell = { left: 0, right: 6.1, front: 0, back: 5.7 }
export const room = { left: 0.1, right: 6, front: 0.4, back: 5.6 }

// Two white glazed leaves that open together, under the right-hand balcony.
const middle = 1.855
export const opening = { left: middle - 0.87, right: middle + 0.87, top: 2.1 }
export const entry = { x: middle + 0.42, w: -0.14, width: 0.84, height: 2.05, outwardAngle: 95 * Math.PI / 180, pair: true }
// The window to the right of the porch, from the floor of the room.
export const pane = { left: 3.845, right: 5.425, low: 0.62, high: 2.21 }

// Three steps come up from the left, along the wall. See pharmacySteps.
const tread = 0.315, rise = 0.16
export const landing = { left: middle - 1.07, right: middle + 1.07, near: 0, far: 1.63, top: sill }
export const treads = [1, 2, 3].map(i => ({ left: landing.left - i * tread, right: landing.left - (i - 1) * tread, near: 0, far: landing.far, top: sill - rise * i }))
export const rails = [
  { from: [treads.at(-1).left, landing.far], to: [landing.right, landing.far] },
  { from: [landing.right - 0.08, 0.05], to: [landing.right - 0.08, landing.far] },
]

// The counter runs right across, with the drawers and cabinets behind it.
export const counter = { left: room.left, right: room.right, front: 3.12, back: 3.7 }
export const service = { ...counter, back: room.back }
export const chemist = [2.55, 4.12]
export const herbs = { left: room.left, right: 0.5, front: 1.36, back: 3.12 }
export const care = { left: 5.6, right: room.right, front: 1.3, back: 3.12 }
export const table = { left: 3.95, right: 5.3, front: room.front, back: 0.9 }
export const spectacles = { left: 3.06, right: 3.42, front: 0.46, back: 0.82 }
export const chair = { left: 5.46, right: 5.94, front: 0.5, back: 0.98 }
export const fittings = [service, herbs, care, table, spectacles, chair]

export const apteka = shopFloor({
  id: homeId, title: ['Аптека на Юбилейной, 7', 'Pharmacy at 7 Yubileynaya'],
  corner, angle, along, ground, sill, height, room, shell, rails, fittings, porch: [landing, ...treads],
  doors: [{ name: 'apteka', entry, opening }],
})
