import * as T from 'three'
import {
  along, clothes, clothesDoor, entry, height, opening, outer, pad, porch, rails, room, sill, treads,
} from './clothesPlan.js'
import { batch } from './shopBatch.js'
import { doorBlocks, leafGroup, scrollRail, shopGlass, shopInside, tiled } from './shopKit.js'
import { clothesFloorPrint, clothesPrint, porchPrint } from './clothesPrint.js'
import { backRoom, frontRoom, walls } from './clothesStock.js'
import { story } from './gameMode.js'

const steel = 0x3a2722, white = 0xf4f4f0

// The steps, landing and paving, each a block with a print on every face seen.
function stonework({ Batch, scene, surface, local, base, angle, steps }) {
  const { map, uv } = porchPrint(surface)
  const faces = new Batch(), put = tiled(faces, uv)
  const at = (x, y, w) => local(along + x, y, w)
  function block({ left, right, near, far, top }, low, upper, sides) {
    const wide = right - left, deep = far - near
    put(upper, (i, j) => at(left + i, top, far - j), wide, deep)
    put(sides, (i, j) => at(left + i, low + j, far), wide, top - low)
    put(sides, (i, j) => at(left, low + j, near + i), deep, top - low, 0xe4e2de)
    put(sides, (i, j) => at(right, low + j, far - i), deep, top - low, 0xe4e2de)
  }
  const [strip, platform] = porch
  block(pad, -0.25, 'paving', 'kerb')
  block(strip, pad.top, 'tile', 'tile')
  block(platform, pad.top, 'tile', 'stone')
  for (const [i, tread] of treads.entries()) {
    block(tread, pad.top, 'tile', 'tile')
    // Rubber mats on the upper steps and on the kerb below.
    if (i < 4) put('mat', (a, b) => at(tread.left + 0.13 + a, tread.top + 0.008, tread.far - 0.015 - b), 1, 0.23)
  }
  put('mat', (a, b) => at(entry.x - 0.55 + a, sill + 0.008, 0.62 - b), 1.1, 0.5)
  put('mat', (a, b) => at(entry.x - 0.45 + a, pad.top + 0.01, pad.far - 0.06 - b), 1.2, 0.36)
  put('mat', (a, b) => at(entry.x - 0.3 + a, 0.05, pad.far + 0.92 - b), 1.2, 0.8)
  faces.finish(scene, map, {}, true).material.userData.streetObjects = true
  for (const { left, right, near, far, top } of porch) {
    const w = (near + far) / 2
    steps.add(at((left + right) / 2, 0, w), angle, right - left, far - near, base + top)
  }
}

// The white glazed door, and the brown steel one that stands open beside it.
function leaves(root, Batch, surface, glass) {
  const door = leafGroup(root, { x: entry.x + entry.width / 2, w: entry.w })
  const { parts, block } = doorBlocks(Batch), wide = entry.width - 0.02, tall = entry.height - 0.02
  for (const x of [0.07, wide - 0.07]) block(-x, 0.012 + tall / 2, 0, 0.14, tall, 0.062, white)
  for (const [y, h] of [[0.09, 0.15], [0.84, 0.12], [tall - 0.06, 0.14]]) block(-wide / 2, y, 0, wide - 0.28, h, 0.062, white)
  block(-wide / 2, 0.47, 0, wide - 0.26, 0.64, 0.03, 0xe9e9e4)
  for (const s of [-1, 1]) {
    block(-wide + 0.07, 1.05, s * 0.044, 0.034, 0.2, 0.02, 0xc6c8c6)
    block(-wide + 0.12, 1.09, s * 0.07, 0.13, 0.024, 0.022, 0xd9dbd8)
  }
  parts.finish(door, null, {}, true).material.userData.streetObjects = true
  const pane = new T.Mesh(new T.PlaneGeometry(wide - 0.26, 1.04), glass)
  pane.position.set(-wide / 2, 1.41, 0)
  door.add(pane)

  const heavy = leafGroup(root, { x: outer.x, w: outer.w })
  heavy.rotation.y = outer.angle
  const { parts: plate, block: slab } = doorBlocks(Batch)
  slab(-outer.width / 2, outer.height / 2, 0, outer.width, outer.height, 0.055, steel)
  for (const y of [0.35, 1.05, 1.75]) slab(-0.012, y, 0.04, 0.03, 0.13, 0.03, 0x241815)
  slab(-outer.width + 0.09, 1.02, -0.042, 0.05, 0.22, 0.03, 0xa79f8f)
  slab(-outer.width + 0.05, 1.3, -0.036, 0.11, 0.05, 0.02, 0xc7b98f)
  plate.finish(heavy, null, {}, true).material.userData.streetObjects = true
  const { map, uv } = porchPrint(surface), notice = new Batch()
  if (story()) {
    const paper = new Batch(), { size: [w, h] } = uv('fox')
    tiled(paper, uv)('fox', (u, v) => [u - (wide + w) / 2, .47 + v - h / 2, .018], w, h)
    paper.finish(door, map).material.userData.streetObjects = true
  }
  const { box: [u, v, w, h] } = uv('hours')
  const x = -outer.width * 0.48, y = 1.52
  // The inner side shows while the door is folded back.
  notice.face([[x + 0.18, y - 0.29, -0.031], [x - 0.18, y - 0.29, -0.031], [x - 0.18, y + 0.29, -0.031], [x + 0.18, y + 0.29, -0.031]],
    0xffffff, [u, v, u + w, v, u + w, v + h, u, v + h])
  notice.finish(heavy, map).material.userData.streetObjects = true
  return door
}

// The shop at Yubileynaya 3: its porch, both doors and the rooms behind them.
export function clothesShop(ctx) {
  const { surface, Batch, local, box, rod, roof, porchLight } = ctx
  stonework(ctx)
  for (const rail of rails) scrollRail({ rod, local: (u, y, w) => local(along + u, y, w) }, rail)
  const part = (x, y, w, wide, tall, deep, color) => box(along + x, y, w, wide, tall, deep, color)
  // Boarded canopy under the balcony, with a flaking painted fascia.
  const left = entry.x - 1.02, right = entry.x + 2.2, mid = (left + right) / 2, wide = right - left
  part(mid, 3.26, 0.68, wide, 0.05, 1.34, 0x7d5638)
  for (let i = 0; i < 8; i++) part(mid, 3.232, 0.1 + i * 0.168, wide - 0.03, 0.012, 0.012, 0x4c3323)
  part(mid, 3.31, 1.36, wide + 0.05, 0.23, 0.05, 0xb3a6a0)
  for (const x of [left - 0.01, right + 0.01]) part(x, 3.31, 0.68, 0.04, 0.23, 1.36, 0xa99c96)
  part(mid, 3.405, 0.68, wide + 0.08, 0.03, 1.42, 0x6a625c)
  roof.awning(local, along + mid, 3.42, 0.68, wide + 0.06, 1.42)
  porchLight(along + entry.x - 0.42, 3.2)
  // Steel frame in the brick, white reveals and a tiled threshold.
  const top = sill + opening.top, deep = room.front
  for (const s of [-1, 1]) {
    part(entry.x + s * 0.61, (sill + top) / 2, 0.03, 0.08, opening.top, 0.1, steel)
    part(entry.x + s * 0.59, (sill + top) / 2, -deep / 2 - 0.01, 0.04, opening.top, deep, white)
    part(entry.x + s * 0.543, (sill + top) / 2, entry.w, 0.054, opening.top, 0.08, white)
  }
  part(entry.x, top + 0.04, 0.03, 1.3, 0.08, 0.1, steel)
  part(entry.x, top + 0.02, -deep / 2 - 0.01, 1.2, 0.04, deep, white)
  part(entry.x, top - 0.035, entry.w, 1.14, 0.07, 0.08, white)
  part(entry.x, sill - 0.05, -deep / 2 + 0.01, 1.14, 0.1, deep + 0.02, 0xcfc8b6)
  // Wall cable in a white conduit, from the meter to the flats above.
  const wire = [[opening.right + 0.42, 3.06], [opening.right + 0.7, 2.95], [6.25, 2.86]]
  for (let i = 1; i < wire.length; i++) rod(local(along + wire[i - 1][0], wire[i - 1][1], 0.04), local(along + wire[i][0], wire[i][1], 0.04), 0.018, 0xe4e4df)

  const glass = shopGlass()
  const { root, update, furnish: fitOut } = shopInside(ctx, clothes, 0x5b5648, group => furnish(group, surface, glass))
  const door = leaves(root, Batch, surface, glass)
  return Object.assign((eye, state) => {
    door.rotation.y = clothesDoor.rotation(state)
    update(eye)
  }, { furnish: fitOut })
}

function* furnish(group, surface, glass) {
  const parts = batch(group, { sides: 14, ball: [12, 9] })
  const kit = { ...parts, glass, print: clothesPrint(surface, parts) }
  yield
  walls(kit, clothesFloorPrint(surface, room), height)
  yield
  yield* frontRoom(kit, surface)
  yield
  yield* backRoom(kit, surface)
  yield* parts.steps()
}
