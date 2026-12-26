import { FrontSide } from 'three'
import { along, entry, fixed, landing, opening, pharmacy, rails, room, sill, treads } from './pharmacyPlan.js'
import { crops, pharmacyFloor, pharmacyPrint, size } from './pharmacyPrint.js'
import { fitOut } from './pharmacyStock.js'
import { batch } from './shopBatch.js'
import { barRail, doorBlocks, leafGroup, shopGlass, shopInside } from './shopKit.js'

const dark = 0x555b61, pale = 0x7d878b, frame = 0x474d52, timber = 0x7a4a34, post = 0xb98f62

// Six open plank treads on short timber props, up to a concrete landing.
function porch({ box, local, rod, steps, angle, base }) {
  const mid = (landing.left + landing.right) / 2, wide = landing.right - landing.left
  const put = (x, y, w, a, h, l, color) => box(along + x, y, w, a, h, l, color)
  put(mid, landing.top - 0.06, landing.far / 2, wide, 0.12, landing.far, 0xa8a499)
  put(mid, landing.top - 0.62, landing.far / 2 - 0.04, wide - 0.1, 1, landing.far - 0.12, 0x8f8a80)
  for (const [i, { left, right, near, far, top }] of treads.entries()) {
    const x = (left + right) / 2, w = (near + far) / 2
    put(x, top - 0.026, w + 0.012, right - left, 0.052, far - near + 0.02, i % 2 ? timber : 0x81503a)
    put(x, top - 0.054, far + 0.006, right - left, 0.03, 0.03, 0x5d3828)
    for (const p of [left + 0.12, x, right - 0.12]) put(p, top - 0.125, far - 0.05, 0.12, 0.15, 0.09, post)
  }
  // The stringers that carry the props down to the ground.
  const last = treads.at(-1)
  for (const x of [last.left + 0.12, mid, last.right - 0.12]) rod(local(along + x, landing.top - 0.3, landing.far), local(along + x, last.top - 0.17, last.far - 0.04), 0.045, 0x6b5138)
  for (const { left, right, near, far, top } of [landing, ...treads])
    steps.add(local(along + (left + right) / 2, 0, (near + far) / 2), angle, right - left, far - near, base + top)
}

// Corrugated sheets on a light steel frame, with the ridge running out.
function canopy({ scene, Batch, local, rod, porchLight }) {
  const mid = (opening.left + opening.right) / 2 - 0.02, half = 1.32, low = sill + 2.26, high = sill + 2.74, out = 1.42
  const at = (x, y, w) => local(along + x, y, w)
  const sheets = new Batch(), waves = 15
  for (const s of [-1, 1]) for (let i = 0; i < waves; i++) {
    // Ripples run down the slope, so they are cut across it.
    const w = k => -0.02 + (out + 0.1) * k / waves, lift = k => (k % 2 ? 0.014 : -0.014)
    const edge = (k, t) => at(mid + s * (half + 0.06) * t, high + (low - 0.02 - high) * t + lift(k) + 0.02, w(k))
    const quad = [edge(i, 1), edge(i, 0), edge(i + 1, 0), edge(i + 1, 1)]
    sheets.face(s > 0 ? quad : [...quad].reverse(), i % 2 ? 0x8f9a96 : 0x7d8884)
    sheets.face(s > 0 ? [...quad].reverse() : quad, i % 2 ? 0x5e6664 : 0x545b5a)
  }
  sheets.finish(scene, null, { side: FrontSide }, true).material.userData.streetObjects = true
  const bar = (a, b, r = 0.017, color = 0xd9dcda) => rod(at(...a), at(...b), r, color)
  bar([mid - half, low, out], [mid + half, low, out], 0.022)
  for (const s of [-1, 1]) {
    bar([mid + s * half, low, out], [mid, high, out], 0.02)
    bar([mid + s * 0.26, high - 0.1, out], [mid, low, out], 0.013)
    bar([mid + s * half, low, 0.02], [mid + s * half, low, out], 0.018, dark)
    // Dark struts lean back to the wall.
    bar([mid + s * half, low, out], [mid + s * half, sill + 1.28, 0.05], 0.019, dark)
    bar([mid + s * half, low, 0.04], [mid + s * half, sill + 1.28, 0.04], 0.019, dark)
  }
  bar([mid, low, out], [mid, high, out], 0.013)
  bar([mid, high, 0], [mid, high, out], 0.018, dark)
  bar([mid - half, low, 0.03], [mid + half, low, 0.03], 0.018, dark)
  porchLight(along + mid, low + 0.05)
}
// The barred window of the work room.
function bars({ rod, local, box }) {
  const u = 48.7, low = 1.42, high = 2.97, half = 0.79, w = 0.17
  for (let k = 0; k < 9; k++) rod(local(u - half + 0.04 + k * (2 * half - 0.08) / 8, low, w), local(u - half + 0.04 + k * (2 * half - 0.08) / 8, high, w), 0.009, 0xdfe1dd)
  for (const y of [low + 0.04, low + 0.6, low + 1.02, high - 0.04]) rod(local(u - half, y, w), local(u + half, y, w), 0.009, 0xdfe1dd)
  box(u, low - 0.05, 0.13, 2 * half + 0.2, 0.05, 0.26, 0xeceeea)
}

export function pharmacyShop(ctx) {
  const { scene, surface, Batch, local, box } = ctx
  porch(ctx)
  for (const rail of rails) barRail({ rod: ctx.rod, local: (u, y, w) => local(along + u, y, w) }, rail)
  canopy(ctx)
  bars(ctx)
  const part = (x, y, w, wide, tall, deep, color) => box(along + x, y, w, wide, tall, deep, color)
  const top = sill + opening.top, mid = (opening.left + opening.right) / 2, deep = room.front
  for (const x of [opening.left, opening.right]) {
    part(x, (sill + top) / 2, 0.02, 0.07, opening.top, 0.09, frame)
    part(x, (sill + top) / 2, -deep / 2, 0.03, opening.top, deep, 0xd9d8d2)
  }
  part(mid, top + 0.02, 0.02, opening.right - opening.left + 0.07, 0.07, 0.09, frame)
  part(mid, top + 0.005, -deep / 2, opening.right - opening.left, 0.03, deep, 0xd9d8d2)
  part(mid, sill - 0.04, -deep / 2 + 0.01, opening.right - opening.left, 0.08, deep + 0.02, 0x8b8f90)

  const glass = shopGlass()
  const { root, update, furnish: rest } = shopInside(ctx, pharmacy, 0x676a68, group => furnish(group, surface, glass))
  const print = pharmacyPrint(surface), faces = new Batch()
  const face = (id, x, y, z, w, h) => {
    const [a, b, c, d] = crops[id]
    return [[[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], 0xffffff,
      [(a + 1) / size, 1 - (b + d - 1) / size, (a + c - 1) / size, 1 - (b + d - 1) / size, (a + c - 1) / size, 1 - (b + 1) / size, (a + 1) / size, 1 - (b + 1) / size]]
  }
  // The green sign on the brick, left of the doors, and what hangs on the bolted leaf.
  faces.face(...face('sign', opening.left - 0.32, 1.5, 0.045, 0.49, 0.72))
  const narrow = fixed.right - fixed.left, x = (fixed.left + fixed.right) / 2
  faces.face(...face('smoke', x + 0.02, 1.68, fixed.w + 0.034, 0.21, 0.26))
  faces.face(...face('notice', x - 0.01, 1.2, fixed.w + 0.034, 0.19, 0.3))
  faces.finish(root, print, {}, true).material.userData.streetObjects = true
  const still = doorBlocks(Batch)
  still.block(opening.left - 0.32, 1.5, 0.022, 0.51, 0.74, 0.036, 0x11663a)
  still.block(x, entry.height / 2 + 0.01, fixed.w, narrow - 0.012, entry.height, 0.055, dark)
  still.block(fixed.left + 0.03, 1.55, fixed.w + 0.03, 0.02, 0.14, 0.02, 0x22262a)
  still.parts.finish(root, null, {}, true).material.userData.streetObjects = true
  const door = leafGroup(root, { x: entry.x + entry.width / 2, w: entry.w })
  const { parts, block } = doorBlocks(Batch), wide = entry.width - 0.012
  block(-wide / 2, entry.height / 2 + 0.01, 0, wide, entry.height, 0.055, pale)
  for (const s of [-1, 1]) {
    // A pressed panel, and a long bow handle.
    block(-wide / 2, 1.05, s * 0.029, wide - 0.16, 1.8, 0.006, 0x859095)
    for (const y of [0.92, 1.24]) block(-wide + 0.09, y, s * 0.052, 0.022, 0.022, 0.05, 0xc9cccb)
    block(-wide + 0.09, 1.08, s * 0.08, 0.024, 0.36, 0.022, 0xd4d7d5)
  }
  for (const y of [0.3, 1.75]) block(-0.008, y, 0.035, 0.026, 0.13, 0.026, 0x33383c)
  parts.finish(door, null, {}, true).material.userData.streetObjects = true
  return Object.assign((eye, state) => {
    door.rotation.y = pharmacy.door.rotation(state)
    update(eye)
  }, { furnish: rest })
}

let tiles
function* furnish(group, surface, glass) {
  // Office ceiling: speckled squares in a white grid, two to a side.
  tiles ??= surface(256, 256, (g, w, h) => {
    g.fillStyle = '#e4e5e2'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = i % 2 ? '#c9cbc7' : '#f4f5f2'
      g.fillRect((i * 97.3) % w, (i * 61.7) % h, 1.6, 1.6)
    }
    for (const k of [0, 126, 252]) {
      g.fillStyle = '#f7f8f6'
      g.fillRect(k, 0, 5, h)
      g.fillRect(0, k, w, 5)
      g.fillStyle = '#a9aba8'
      g.fillRect(k + 5, 0, 1, h)
      g.fillRect(0, k + 5, w, 1)
    }
  })
  yield
  const parts = batch(group, { sides: 12, ball: [10, 7] }), kit = { ...parts, glass, print: pharmacyPrint(surface, parts) }, floor = pharmacyFloor(surface, room)
  yield
  yield* fitOut(kit, floor, tiles)
  yield* parts.steps()
}
