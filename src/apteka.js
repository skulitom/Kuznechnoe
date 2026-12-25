import * as T from 'three'
import { along, apteka, chemist, counter, entry, opening, pane, room, sill } from './aptekaPlan.js'
import { aptekaFloor, aptekaPrint, aptekaSigns, outUv } from './aptekaPrint.js'
import { fitOut } from './aptekaStock.js'
import { prepareClassics } from './classicPrint.js'
import { pharmacyPrint } from './pharmacyPrint.js'
import { doorBlocks, lamplight, leafGroup, litSign, shopGlass, shopInside } from './shopKit.js'
import { stockKit } from './stockKit.js'

const white = 0xf0f2ef, green = 0x36594c, plaster = 0xdfe3dc, stone = 0xb9b4a8
const dusk = new T.Color(0x5d6764), lamp = new T.Color(0xe6e6d2)

// The doorway, the window beside the porch and the sign over it. The porch
// belongs to pharmacySteps in terraceHomes.js.
function front({ local, box, Batch }, root, map, sign) {
  const put = (x, y, w, wide, tall, deep, color) => box(along + x, y, w, wide, tall, deep, color)
  const { left, right } = opening, mid = (left + right) / 2, wide = right - left, top = sill + opening.top, deep = room.front
  for (const s of [-1, 1]) {
    put(mid + s * (wide / 2 + 0.03), sill + 1.06, 0.087, 0.06, 2.16, 0.2, green)
    put(mid + s * (wide / 2 - 0.006), (sill + top) / 2, -deep / 2, 0.012, opening.top, deep, plaster)
  }
  put(mid, top + 0.02, 0.087, wide + 0.12, 0.08, 0.2, green)
  put(mid, top - 0.006, -deep / 2, wide, 0.012, deep, plaster)
  put(mid, sill - 0.04, -deep / 2 + 0.01, wide, 0.08, deep + 0.02, stone)

  // The window: a white frame of two sashes, one of them with a small pane.
  const x = (pane.left + pane.right) / 2, w = pane.right - pane.left, low = sill + pane.low, high = sill + pane.high, y = (low + high) / 2, h = high - low
  for (const s of [-1, 1]) {
    put(x + s * (w / 2 - 0.006), y, -deep / 2, 0.012, h, deep, plaster)
    put(x + s * (w / 2 - 0.03), y, 0.01, 0.06, h, 0.09, white)
  }
  put(x, y, 0.01, 0.07, h, 0.09, white)
  for (const v of [low + 0.03, high - 0.03]) put(x, v, 0.01, w, 0.06, 0.09, white)
  put(x + w / 4, high - 0.44, 0.01, w / 2, 0.05, 0.08, white)
  put(x, high - 0.006, -deep / 2, w, 0.012, deep, plaster)
  put(x, low + 0.004, -deep / 2, w, 0.02, deep, white)
  put(x, low - 0.03, 0.11, w + 0.16, 0.05, 0.25, 0xa9a69e)

  put(mid, 2.995, 1.703, 2.914, 0.552, 0.132, 0x424c43)
  const board = new Batch(), faces = new Batch()
  const face = (to, id, u, v, z, a, b) => to.face([[u - a / 2, v - b / 2, z], [u + a / 2, v - b / 2, z], [u + a / 2, v + b / 2, z], [u - a / 2, v + b / 2, z]], 0xffffff, outUv(id))
  face(board, 'sign', mid, 2.997 - sill, 1.782, 2.86, 0.507)
  board.finish(root, map, {}, false).material = sign
  // Opening hours on the wall, by the step that people wait on.
  face(faces, 'hours', left - 0.36, 1.46, 0.05, 0.36, 0.49)
  put(left - 0.36, sill + 1.46, 0.024, 0.39, 0.52, 0.04, 0x2f6d4a)
  faces.finish(root, map, {}, true).material.userData.streetObjects = true
}

// One white leaf, glazed above and below the middle rail and hung on its right
// side. s = -1 gives the leaf that meets it.
function leaf(root, Batch, s, glass, map) {
  const hinge = leafGroup(root, { x: s > 0 ? opening.right - 0.01 : opening.left + 0.01, w: entry.w }), { parts, block } = doorBlocks(Batch)
  const wide = entry.width + 0.014, tall = entry.height, x = u => -s * u, panes = [[0.2, 0.86], [0.98, tall - 0.11]]
  for (const u of [0.055, wide - 0.05]) block(x(u), 0.012 + tall / 2, 0, 0.1, tall, 0.056, white)
  for (const [lo, hi] of [[0.012, 0.2], [0.86, 0.98], [tall - 0.11, tall]]) block(x(wide / 2), (lo + hi) / 2, 0, wide - 0.19, hi - lo, 0.056, white)
  for (const k of [-1, 1]) {
    // A long upright handle on either side, near the meeting edge.
    for (const y of [0.84, 1.24]) block(x(wide - 0.055), y, k * 0.05, 0.022, 0.022, 0.05, 0xbfc4c3)
    block(x(wide - 0.055), 1.04, k * 0.08, 0.026, 0.46, 0.024, 0xd6d3cb)
  }
  for (const y of [0.3, 1.75]) block(x(-0.004), y, 0.03, 0.024, 0.12, 0.024, 0xc9ccca)
  if (s > 0) block(x(wide + 0.004), 0.012 + tall / 2, 0.031, 0.034, tall, 0.01, white)
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  for (const [lo, hi] of panes) {
    const sheet = new T.Mesh(new T.PlaneGeometry(wide - 0.2, hi - lo), glass)
    sheet.position.set(x(wide / 2), (lo + hi) / 2, 0)
    hinge.add(sheet)
  }
  // The yellow discs that show people with poor sight where the glass is, and
  // a sheet of paper on the right-hand leaf.
  const faces = new Batch(), stick = (id, u, y, w, h) => faces.face([[x(u) - w / 2, y - h / 2, 0.006], [x(u) + w / 2, y - h / 2, 0.006], [x(u) + w / 2, y + h / 2, 0.006], [x(u) - w / 2, y + h / 2, 0.006]], 0xffffff, outUv(id))
  stick('spot', wide / 2, 1.52, 0.16, 0.16)
  stick(s > 0 ? 'notice' : 'push', wide / 2, s > 0 ? 1.2 : 1.12, s > 0 ? 0.24 : 0.13, s > 0 ? 0.18 : 0.055)
  faces.finish(hinge, map, { alphaTest: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 }, true).material.userData.streetObjects = true
  return hinge
}

export function aptekaShop(ctx) {
  const { surface, Batch } = ctx, glass = shopGlass(), map = aptekaSigns(surface), sign = litSign(map)
  const holes = [[opening.left, opening.right, 0, opening.top], [pane.left, pane.right, pane.low, pane.high]].map(([l, r, lo, hi]) => [(l + r) / 2, (lo + hi) / 2, -0.24, r - l, hi - lo, 0])
  const { root, shade, update, furnish: rest } = shopInside(ctx, apteka, dusk, group => furnish(group, surface, glass), holes)
  front(ctx, root, map, sign)
  const sheet = new T.Mesh(new T.PlaneGeometry(pane.right - pane.left, pane.high - pane.low), glass)
  sheet.position.set((pane.left + pane.right) / 2, (pane.low + pane.high) / 2, 0.01)
  root.add(sheet)
  const leaves = [1, -1].map(s => [s, leaf(root, Batch, s, glass, map)])
  let expected
  return Object.assign((eye, state) => {
    for (const [s, hinge] of leaves) hinge.rotation.y = s * apteka.door.rotation(state)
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
  // People walk from the door to the counter, and along it.
  const at = (x, d) => [x - room.left, d - room.front], middle = (opening.left + opening.right) / 2, near = counter.front - 0.45
  const floor = aptekaFloor(surface, { wide: room.right - room.left, deep: room.back - room.front, paths: [[at(middle, 0.4), at(chemist[0], near)], [at(0.95, near), at(5.1, near)], [at(middle, 1.2), at(3.6, 1.5), at(4.6, 1.4)]] })
  yield
  yield* stockKit(group, surface, glass, aptekaPrint, 3, 'Аптека 7', kit => fitOut(kit, floor, { ...kit, print: pharmacyPrint(surface, kit) }))
}
