import * as T from 'three'
import { prepareClassics } from './classicPrint.js'
import { terrazzo } from './gastronomPrint.js'
import { glazing, shopWindows } from './retailPlan.js'
import { doorBlocks, lamplight, leafGroup, litSign, sheets, shopGlass, shopInside } from './shopKit.js'
import { stockKit } from './stockKit.js'
import { along, entry, glass as panesAt, opening, panes, room, sill, sweetShop } from './sweetShopPlan.js'
import { outUv, sweetShopPrint, sweetShopSigns } from './sweetShopPrint.js'
import { fitOut } from './sweetShopStock.js'

const brown = 0x6a3527, raised = 0x7d4432, edge = 0x532a20, reveal = 0xcfc8b8, stone = 0x9a948a, brass = 0xc9b98a
const dusk = new T.Color(0x6a6054), lamp = new T.Color(0xffe7bd)
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
// Two runs of glass, one on each side of the door.
const runs = [panes.filter(p => p.left < opening.left), panes.filter(p => p.left > opening.right)]
  .map(list => ({ left: list[0].left, right: list.at(-1).right, low: panesAt.low, high: panesAt.high }))

// The frames, the name board and the outside steps belong to retailCourt.js.
// This adds the lined openings, the letters and the banner over the door.
function front({ local, box, rod, Batch }, root, map, sign) {
  const put = (x, y, w, wide, tall, deep, color) => box(along + x, y, w, wide, tall, deep, color)
  const mid = (opening.left + opening.right) / 2, wide = opening.right - opening.left, head = sill + opening.top
  const lined = (l, r, lo, hi, near, far, floor) => {
    const w = (near + far) / 2, deep = far - near
    for (const [x, s] of [[l, 1], [r, -1]]) put(x + s * 0.006, (lo + hi) / 2, w, 0.012, hi - lo, deep, reveal)
    put((l + r) / 2, hi - 0.006, w, r - l, 0.012, deep, reveal)
    put((l + r) / 2, lo - 0.01, w, r - l, 0.024, deep, floor)
  }
  lined(opening.left, opening.right, sill, head, -room.front, 0.4, stone)
  for (const { left, right, low, high } of runs) lined(left, right, sill + low, sill + high, -room.front, 0.35, 0xe6e1d4)
  // The frame that the two leaves close against.
  for (const s of [-1, 1]) put(mid + s * (wide / 2 - 0.02), (sill + head) / 2, entry.w, 0.04, opening.top, 0.09, edge)
  put(mid, head - 0.012, entry.w, wide, 0.024, 0.09, edge)
  put(mid, 3.11, 0.31, wide, 0.42, 0.18, 0x8f9a4a)

  const flat = new Batch(), lit = new Batch()
  const stick = (faces, id, x, y, w, wide, tall, share) => faces.face(corners.map(([i, j]) => [x + i * wide / 2, y - sill + j * tall / 2, w]), 0xffffff, outUv(id, share))
  // Pressed panels run under all the windows as far as the second door. A
  // narrow one has half as many roundels.
  for (const { left, right } of shopWindows) if (right < 42.2) stick(flat, 'lattice', (left + right) / 2 - along, (glazing.ledge + glazing.low) / 2 + 0.01, 0.345, right - left - 0.07, glazing.low - glazing.ledge - 0.07, right - left < 1.3 ? 0.5 : 1)
  stick(flat, 'cheese', 2.4, 1.57, 0.448, 0.62, 0.214)
  stick(flat, 'poster', 0.72, 2.62, 0.35, 0.52, 0.7)
  stick(lit, 'banner', mid, 3.11, 0.408, 1.84, 0.41)
  stick(lit, 'flowers', mid, 3.555, 0.412, 1.6, 0.375)
  stick(lit, 'meat', 1.3, 3.585, 0.47, 3.1, 0.36)
  for (const y of [3.43, 3.73]) put(1.3, y, 0.452, 3.14, 0.02, 0.02, 0x4a3a34)
  for (const x of [-0.1, 1.3, 2.7]) put(x, 3.58, 0.43, 0.025, 0.34, 0.05, 0x4a3a34)
  // Two pots of cloth flowers hang on the right-hand rail.
  for (const w of [1.86, 2.62]) {
    const x = mid + 2.722, y = 1.652 - (w - 1.46) * 0.354
    rod(local(along + x, y, w), local(along + x - 0.12, y - 0.1, w), 0.006, 0x3b322c)
    for (const a of [-0.13, 0.13]) flat.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x - 0.13 + i * 0.15 * Math.sin(a * 6 + 0.8), y - 0.12 - sill + j * 0.185, w + i * 0.15 * Math.cos(a * 6 + 0.8)]), 0xffffff, outUv('pot'))
  }
  // The panels and prints lie on boxes, which have a bias of 3 units.
  flat.finish(root, map, { alphaTest: 0.4, side: T.DoubleSide, polygonOffset: true, polygonOffsetUnits: -4 }, false)
  lit.finish(root, map, {}, false).material = sign
}

// One red-brown leaf with two raised panels, hung on its right side. s = -1
// gives the leaf that meets it.
function leaf(root, Batch, s, map) {
  const hinge = leafGroup(root, { x: s > 0 ? opening.right - 0.012 : opening.left + 0.012, w: entry.w }), { parts, block } = doorBlocks(Batch)
  const wide = entry.width - 0.012, tall = entry.height - 0.014, x = u => -s * u
  block(x(wide / 2), 0.01 + tall / 2, 0, wide, tall, 0.046, brown)
  for (const k of [-1, 1]) {
    for (const [y, h] of [[0.52, 0.74], [1.47, 0.9]]) {
      block(x(wide / 2), y, k * 0.026, wide - 0.2, h, 0.014, raised)
      block(x(wide / 2), y, k * 0.034, wide - 0.34, h - 0.14, 0.01, brown)
    }
    block(x(wide - 0.065), 1.0, k * 0.036, 0.05, 0.24, 0.02, brass)
    for (const y of [0.88, 1.2]) block(x(wide - 0.065), y, k * 0.062, 0.022, 0.022, 0.04, brass)
    block(x(wide - 0.065), 1.04, k * 0.084, 0.024, 0.36, 0.02, brass)
  }
  for (const y of [0.3, 1.78]) block(x(-0.002), y, 0.028, 0.026, 0.12, 0.026, 0x8d8a84)
  // A strip covers the gap where the leaves meet.
  if (s > 0) block(x(wide + 0.013), 0.01 + tall / 2, 0.03, 0.06, tall, 0.016, edge)
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  const papers = new Batch()
  for (const [id, y] of s > 0 ? [['paper', 1.5]] : [['hours', 1.46]])
    papers.face(corners.map(([i, j]) => [x(wide / 2) + i * 0.115, y + j * 0.163, 0.042]), 0xffffff, outUv(id))
  papers.finish(hinge, map, { alphaTest: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 }, true).material.userData.streetObjects = true
  return hinge
}

export function sweetShopFront(ctx) {
  const { surface, Batch } = ctx, glass = shopGlass(), map = sweetShopSigns(surface), sign = litSign(map)
  const holes = [{ ...opening, low: 0, high: opening.top }, ...runs].map(({ left, right, low, high }) => [(left + right) / 2, (low + high) / 2, -0.4, right - left, high - low, 0])
  const { root, shade, update, furnish: rest } = shopInside(ctx, sweetShop, dusk, group => furnish(group, surface, glass), holes)
  front(ctx, root, map, sign)
  root.add(sheets(runs.map(({ left, right, low, high }) => [(left + right) / 2, (low + high) / 2, 0.36, right - left, high - low]), glass))
  const leaves = [1, -1].map(s => [s, leaf(root, Batch, s, map)])
  let expected
  return Object.assign((eye, state) => {
    for (const [s, hinge] of leaves) hinge.rotation.y = s * sweetShop.door.rotation(state)
    const glow = lamplight(state)
    sign.emissiveIntensity = glow
    shade.color.lerpColors(dusk, lamp, glow)
    if (!expected && state.mode === 'walk' && eye.distanceToSquared(root.position) < 90 ** 2) {
      expected = true
      prepareClassics(surface)
    }
    update(eye)
  }, { furnish: rest })
}

function* furnish(group, surface, glass) {
  const floor = terrazzo(surface, { wide: room.right - room.left, deep: room.back - room.front, fine: 0.55 })
  yield
  yield* stockKit(group, surface, glass, sweetShopPrint, 3.5, 'Юбилейная', kit => fitOut(kit, floor))
}
