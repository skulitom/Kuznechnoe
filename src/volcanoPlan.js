import { shopFloor } from './shopFloor.js'
import { vulkan } from './westLayout.js'

// «Вулкан», the shop on the ground floor of Priozerskoye Shosse 1. The front
// follows a photograph of July 2020. Nobody has a picture of the inside: the
// people who shop there write that sellers serve you, that anything can be
// ordered and that there is a wide choice of household goods, so the room is
// imagined from that. x runs to the right along the front as seen from
// outside and d in from it, in metres.
export const ground = 32.28
export const sill = 0.18
export const height = 3.5
export const shell = { left: 0, right: 12.57, front: 0, back: 7.2 }
export const room = { left: 0.45, right: 12.1, front: 0.45, back: 6.9 }
// The pale inner door is the one to open. The brown steel door in front of it
// stands folded back against the wall while the shop is open.
export const opening = { left: 6.86, right: 7.78, top: 2.08 }
export const entry = { x: 7.32, w: -0.3, width: 0.9, height: 2.05, outwardAngle: 88 * Math.PI / 180 }
export const outer = { x: 7.83, w: 0.07, width: 0.92, angle: 167 * Math.PI / 180 }
export const pad = { left: 2, right: 9, near: 0, far: 1.95, top: 0.02 }

// Glass blocks high in the long wall, from the front wall inwards.
export const blocks = [{ front: 0.59, back: 2.24 }, { front: 3.66, back: 5.3 }].map(b => ({ ...b, low: 3.02 - sill, high: 3.4 - sill + 0.12 }))
// Both shop windows are covered by banners outside.
export const covered = [{ left: 0.86, right: 2.55 }, { left: 9.95, right: 11.68 }].map(w => ({ ...w, low: 0.95 - sill, high: 3.2 - sill }))

// An arch leads from the food hall to the household goods.
export const wall = { left: 4.5, right: 4.66 }
export const arch = { front: 1.7, back: 3.7, top: 2.4 }
export const partitions = [{ ...wall, front: room.front, back: arch.front }, { ...wall, front: arch.back, back: room.back }]

// Food: one long counter with the sellers and the shelves behind it.
export const counter = { left: wall.right, right: room.right, front: 4.75, back: 5.35 }
export const service = { ...counter, back: room.back }
export const sellers = [[6.35, 5.86], [9.45, 5.86]]
export const bench = { left: 4.86, right: 6.4, front: room.front, back: 0.86 }
export const chest = { left: 8.35, right: 10.15, front: room.front, back: 1.12 }
export const crates = { left: 10.36, right: 11.4, front: room.front, back: 0.94 }
export const fridges = { left: 11.5, right: room.right, front: 1.02, back: 3.2 }
export const greens = { left: 11.36, right: room.right, front: 3.34, back: 4.75 }
export const forest = { left: 9, right: 10.5, front: 2.4, back: 3.1 }

// Household goods.
export const kitchen = { left: room.left, right: wall.left, front: 6.48, back: room.back }
export const tools = { left: room.left, right: 0.92, front: 1.36, back: 6.3 }
export const yard = { left: room.left, right: 3.95, front: room.front, back: 1.16 }
export const cloth = { left: 4.02, right: wall.left, front: 3.86, back: 6.2 }
export const table = { left: 1.95, right: 2.95, front: 2.5, back: 4.6 }
export const fittings = [service, bench, chest, crates, fridges, greens, forest, kitchen, tools, yard, cloth, table]

const { cos, sin } = Math
export const volcano = shopFloor({
  id: vulkan, title: ['Магазин «Вулкан»', 'Vulkan shop'],
  corner: [-157.7, -213], angle: Math.atan2(-5.9, -11.1), ground, sill, height, room, shell, partitions, fittings,
  doors: [{ name: 'volcano', entry, opening }], porch: [pad],
  leaves: [{ from: [outer.x, outer.w], to: [outer.x - outer.width * cos(outer.angle), outer.w + outer.width * sin(outer.angle)] }],
})

// The survey runs straight over the building, 0.3 m above its doorstep, and
// drops half a metre along the front. In the photograph the yard is level
// with the foot of the wall. Heights of the samples, from the doorstep.
const levels = [
  [-172, -220, -0.04], [-168, -220, -0.1], [-164, -220, -0.2], [-160, -220, -0.42],
  [-176, -216, 0.2], [-172, -216, 0.02], [-168, -216, -0.1], [-164, -216, -0.06], [-160, -216, -0.14],
  [-176, -212, 0.3], [-172, -212, 0], [-168, -212, -0.1], [-164, -212, -0.1], [-160, -212, -0.06],
]
export function gradeVolcano(raw) {
  const n = Math.sqrt(raw.length), grid = 5600 / (n - 1)
  for (const [x, z, h] of levels) raw[Math.round(((z + 2800) * n + x + 2800) / grid)] = Math.round(100 * (ground + h))
}
