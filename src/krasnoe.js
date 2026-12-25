import * as T from 'three'
import { prepareClassics } from './classicPrint.js'
import { along, entry, fixed, krasnoe, opening, pane, room, sill, step, till } from './krasnoePlan.js'
import { krasnoeFloor, krasnoePrint, krasnoeSigns, outUv } from './krasnoePrint.js'
import { fitOut } from './krasnoeStock.js'
import { doorBlocks, lamplight, leafGroup, litSign, shopGlass, shopInside } from './shopKit.js'
import { stockKit } from './stockKit.js'

const grey = 0x8f9294, pale = 0xc2c1bd, black = 0x272a2c, reveal = 0xb9ae9c
const dusk = new T.Color(0x6a6058), lamp = new T.Color(0xffe7bd)

// The stone-clad corner: a low red plinth, one step, the framed doorway and
// window, and the letters under the eaves.
function front({ local, box, Batch, steps, angle, base, terrace }, root, map, sign) {
  const put = (x, y, w, wide, tall, deep, color) => box(along + x, y, w, wide, tall, deep, color)
  const { left, right } = opening, mid = (left + right) / 2, wide = right - left, deep = room.front, head = sill + opening.top
  for (const [l, r] of [[0.687, mid - 0.81], [mid + 0.81, 6.427]]) put((l + r) / 2, 0.086, 0.116, r - l, 0.89, 0.033, 0x935447)
  const x = (step.left + step.right) / 2, w = (step.near + step.far) / 2, long = step.right - step.left, run = step.far - step.near
  put(x, sill / 2 - 0.3, w, long, sill + 0.52, run, 0x908a81)
  put(x, sill - 0.04, step.far - 0.104, long + 0.055, 0.082, 0.275, 0xb7afa0)
  steps.add(local(along + x, 0, w), angle, long, run + 0.001, base + sill)
  terrace(along + x, 1.65, long + 0.31, 1.24)

  // The doorway: pale posts, a black box over the door and a lined wall.
  for (const s of [-1, 1]) {
    put(mid + s * (wide / 2 + 0.048), sill + 1.19, 0.208, 0.088, 2.39, 0.139, pale)
    put(mid + s * (wide / 2 + 0.03), sill + 1.09, 0.1, 0.06, 2.2, 0.12, grey)
    put(mid + s * (wide / 2 - 0.006), (sill + head) / 2, -deep / 2 + 0.05, 0.012, opening.top, deep + 0.1, reveal)
  }
  put(mid, sill + 2.31, 0.17, 1.519, 0.3, 0.134, black)
  put(mid, head - 0.006, -deep / 2 + 0.05, wide, 0.012, deep + 0.1, reveal)
  put(mid, sill - 0.036, -deep / 2 + 0.05, wide, 0.08, deep + 0.1, 0x8d867b)

  const c = (pane.left + pane.right) / 2, broad = pane.right - pane.left, low = sill + pane.low, high = sill + pane.high, y = (low + high) / 2, tall = high - low
  for (const s of [-1, 1]) {
    put(c + s * (broad / 2 - 0.006), y, -deep / 2 + 0.05, 0.012, tall, deep + 0.1, reveal)
    put(c + s * (broad / 2 + 0.024), y, 0.12, 0.069, tall + 0.1, 0.081, 0x9a9691)
    put(c + s * (broad / 2 - 0.035), y, 0.02, 0.07, tall, 0.08, grey)
  }
  for (const s of [-1, 1]) put(c + s * broad / 6, y, 0.02, 0.045, tall, 0.07, grey)
  for (const v of [low + 0.035, high - 0.035]) put(c, v, 0.02, broad, 0.07, 0.08, grey)
  put(c, high + 0.02, 0.12, broad + 0.12, 0.069, 0.081, 0x9a9691)
  put(c, high - 0.006, -deep / 2 + 0.05, broad, 0.012, deep + 0.1, reveal)
  put(c, low + 0.004, -deep / 2 + 0.05, broad, 0.02, deep + 0.1, pale)
  put(c, low - 0.04, 0.2, broad + 0.18, 0.092, 0.23, 0xa9a69e)

  // Letters on a dark rail.
  put(mid - 1.04, 2.847, 0.245, 3.73, 0.047, 0.055, 0x4a4341)
  const letters = new Batch(), at = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  letters.face(at.map(([i, j]) => [mid - 1.04 + i * 1.865, 2.885 - sill + j * 0.271, 0.304]), 0xffffff, outUv('sign'))
  letters.finish(root, map, {}, false).material = sign
}

// A narrow light that stays shut, with one glazed leaf hung beside it.
function door(root, Batch, glass, map) {
  const papers = { alphaTest: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 }
  const stick = (faces, id, x, y, w, h, z = 0.008) => faces.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2, y + j * h / 2, z]), 0xffffff, outUv(id))
  const pieces = (group, block, parts, l, r, tall, post, foot) => {
    for (const x of [l + post / 2, r - post / 2]) block(x, tall / 2 + 0.006, 0, post, tall - 0.012, 0.056, grey)
    for (const [lo, hi] of [[0.006, foot], [tall - 0.08, tall - 0.006]]) block((l + r) / 2, (lo + hi) / 2, 0, r - l - 2 * post, hi - lo, 0.056, grey)
    parts.finish(group, null, {}, true).material.userData.streetObjects = true
    const sheet = new T.Mesh(new T.PlaneGeometry(r - l - 2 * post, tall - 0.08 - foot), glass)
    sheet.position.set((l + r) / 2, (tall - 0.08 + foot) / 2, 0)
    group.add(sheet)
  }
  const still = leafGroup(root, { x: 0, w: fixed.w }), first = doorBlocks(Batch)
  for (const x of [opening.left + 0.02, opening.right - 0.02]) first.block(x, opening.top / 2, 0, 0.04, opening.top, 0.08, grey)
  first.block((opening.left + opening.right) / 2, opening.top - 0.028, 0, opening.right - opening.left, 0.056, 0.08, grey)
  pieces(still, first.block, first.parts, fixed.left, fixed.right, entry.height, 0.03, 0.09)
  const paper = new Batch()
  stick(paper, 'hours', (fixed.left + fixed.right) / 2, 1.56, 0.19, 0.274)
  paper.finish(still, map, papers, true).material.userData.streetObjects = true

  const hinge = leafGroup(root, { x: fixed.right, w: entry.w }), { parts, block } = doorBlocks(Batch), wide = entry.width - 0.008
  for (const k of [-1, 1]) {
    block(wide - 0.05, 1.03, k * 0.085, 0.034, 0.52, 0.03, 0xc2bbaa)
    for (const y of [0.84, 1.22]) block(wide - 0.05, y, k * 0.05, 0.026, 0.03, 0.05, grey)
  }
  pieces(hinge, block, parts, 0, wide, entry.height, 0.085, 0.12)
  const decals = new Batch()
  stick(decals, 'round', 0.38, 1.44, 0.38, 0.38)
  stick(decals, 'round', 0.4, 0.62, 0.6, 0.6)
  stick(decals, 'notice', 0.74, 1.42, 0.3, 0.225)
  stick(decals, 'pull', 0.78, 1.18, 0.14, 0.058)
  decals.finish(hinge, map, papers, true).material.userData.streetObjects = true
  return hinge
}

export function krasnoeShop(ctx) {
  const { surface, Batch } = ctx, glass = shopGlass(), map = krasnoeSigns(surface), sign = litSign(map)
  const holes = [[opening.left, opening.right, 0, opening.top], [pane.left, pane.right, pane.low, pane.high]].map(([l, r, lo, hi]) => [(l + r) / 2, (lo + hi) / 2, -0.24, r - l, hi - lo, 0])
  const { root, shade, update, furnish: rest } = shopInside(ctx, krasnoe, dusk, group => furnish(group, surface, glass), holes)
  front(ctx, root, map, sign)
  const sheet = new T.Mesh(new T.PlaneGeometry(pane.right - pane.left, pane.high - pane.low), glass)
  sheet.position.set((pane.left + pane.right) / 2, (pane.low + pane.high) / 2, 0.02)
  root.add(sheet)
  // The round sticker on the right-hand half of the window.
  const sticker = new Batch(), x = (pane.left + pane.right) / 2 + 0.28
  sticker.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * 0.27, 1.706 + j * 0.27, 0.062]), 0xffffff, outUv('round'))
  sticker.finish(root, map, {}, false).material = sign
  const hinge = door(root, Batch, glass, map)
  let expected
  return Object.assign((eye, state) => {
    hinge.rotation.y = krasnoe.door.rotation(state)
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
  // People come in, go round the island and queue along the till.
  const at = (x, d) => [x - room.left, d - room.front], way = till.right + 0.6
  const floor = krasnoeFloor(surface, { wide: room.right - room.left, deep: room.back - room.front, paths: [[at(3.7, 0.5), at(3.5, 2.2), at(4.3, 4.2), at(4.3, 6.8), at(1.4, 6.9), at(1.4, 4.4), at(way, 4.1), at(way, 1.4)], [at(3.5, 2.2), at(way, 2.5)]] })
  yield
  yield* stockKit(group, surface, glass, krasnoePrint, 3, 'Красное и Белое', kit => fitOut(kit, floor))
}
