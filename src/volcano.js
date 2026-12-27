import * as T from 'three'
import { prepareClassics } from './classicPrint.js'
import { doorBlocks, leafGroup, shopGlass, shopInside } from './shopKit.js'
import { stockKit } from './stockKit.js'
import { arch, blocks, counter, entry, opening, outer, pad, room, sill, volcano, wall } from './volcanoPlan.js'
import { frontPrint, volcanoFloor, volcanoPrint } from './volcanoPrint.js'
import { fitOut } from './volcanoStock.js'
import { whiteNight } from './summerNight.js'
import { vulkanCanopy } from './westLayout.js'

const { PI } = Math
const brown = 0x5b2f20, rust = 0x4a3029, concrete = 0xaba69b, pale = 0xb4c1cd, steel = 0x9da3a5, ink = 0x26262a

// What stands and hangs on the front. The wall itself, the canopy and its
// posts belong to westHomes.js. Heights are from the foot of the wall.
function front({ Batch, box, rod, local, steps, base, angle, porchLight, roof }, root, print) {
  const faces = new Batch()
  const face = (id, l, r, lo, hi, w) => {
    const [a, b, c, d] = print.uv(id)
    faces.face([[l, lo - sill, w], [r, lo - sill, w], [r, hi - sill, w], [l, hi - sill, w]], 0xffffff, [a, b, c, b, c, d, a, d])
  }
  const frame = (l, r, lo, hi, w, wide, color) => {
    for (const u of [l, r]) box(u, (lo + hi) / 2, w, wide, hi - lo + wide, wide, color)
    for (const y of [lo, hi]) box((l + r) / 2, y, w, r - l, wide, wide, color)
  }
  const { left, right, far, top } = pad, mid = (left + right) / 2, wide = right - left
  box(mid, top - 0.32, far / 2, wide, 0.6, far - 0.04, 0x8e8a80)
  box(mid, top - 0.035, far / 2, wide + 0.05, 0.07, far, concrete)
  steps.add(local(mid, 0, far / 2), angle, wide, far, base + top)

  face('sign', 5.21, 8, 2.44, 3.81, 0.105)
  box(6.605, 3.125, 0.05, 2.86, 1.44, 0.08, 0x2f2b30)
  face('banner', 0.8, 2.6, 0.9, 3.27, 0.05)
  frame(0.75, 2.65, 0.85, 3.32, 0.045, 0.1, rust)
  // The left door is never opened.
  box(5.67, 1.13, 0.035, 1.02, 2.18, 0.04, 0x55514a)
  face('steel', 5.21, 6.13, 0.06, 2.17, 0.067)
  // The post box, and a bucket for litter.
  box(4.4, 1.5, 0.19, 0.78, 0.52, 0.34, 0x24479a)
  box(4.4, 1.775, 0.2, 0.82, 0.03, 0.38, 0x1b3679)
  face('post', 4.03, 4.77, 1.28, 1.72, 0.37)
  for (const [y, color] of [[0.02, ink], [0.12, 0xe3c02f], [0.2, ink], [0.28, 0xe3c02f], [0.34, ink]]) rod(local(5.02, y, 0.42), local(5.02, y + 0.1, 0.42), 0.15 + y * 0.06, color)

  // The doorway: a steel frame, plastered sides and one step up.
  const { left: l, right: r } = opening, head = sill + opening.top, deep = room.front
  for (const u of [l - 0.03, r + 0.03]) box(u, (0.03 + head) / 2, 0.01, 0.08, head + 0.02, 0.1, rust)
  box((l + r) / 2, head + 0.03, 0.01, r - l + 0.14, 0.08, 0.1, rust)
  for (const u of [l + 0.004, r - 0.004]) box(u, (sill + head) / 2, -deep / 2, 0.012, opening.top, deep, 0xd8cda8)
  box((l + r) / 2, head - 0.004, -deep / 2, r - l, 0.012, deep, 0xd8cda8)
  box((l + r) / 2, sill / 2, -deep / 2 + 0.04, r - l + 0.06, sill, deep + 0.08, concrete)
  for (const u of [l + 0.018, r - 0.018]) box(u, (sill + head) / 2, entry.w, 0.03, opening.top, 0.08, 0xe3e6e6)
  porchLight(6.6, 3.72)
  // Snow settles on the canopy.
  roof.awning(local, 5.97, 4, 1.24, 6.42, 2.61)
  // A bent pipe drains the canopy down the right-hand post.
  const { u, depth, radius } = vulkanCanopy.drain
  const bend = [[8.3, 4.12, 2.5], [8.38, 4, 2.52], [8.46, 3.88, 2.52], [8.54, 3.76, 2.5], [8.62, 3.64, 2.44], [u, 3.5, depth]]
  for (let i = 1; i < bend.length; i++) rod(local(...bend[i - 1]), local(...bend[i]), 0.052, i % 2 ? 0xe9e9e4 : ink)
  rod(local(u, 3.5, depth), local(u, 0.1, depth), radius, 0x3f2f2a)
  faces.finish(root, print.map, {}, true).material.userData.streetObjects = true
}

// The brown steel leaf, seen from its inner side now that it is folded back.
function steelDoor(root, Batch, print) {
  const hinge = leafGroup(root, outer), { parts, block } = doorBlocks(Batch), wide = outer.width, tall = 2.1, mid = -wide / 2
  block(mid, tall / 2 - 0.02, 0, wide, tall, 0.05, brown)
  for (const u of [-0.03, -wide + 0.03]) block(u, tall / 2 - 0.02, -0.03, 0.05, tall, 0.014, 0x43231a)
  for (const y of [0.02, tall - 0.06]) block(mid, y, -0.03, wide, 0.05, 0.014, 0x43231a)
  block(-wide + 0.1, 1.0, -0.05, 0.05, 0.2, 0.04, steel)
  block(-wide + 0.16, 1.04, -0.08, 0.14, 0.022, 0.022, steel)
  for (const y of [0.76, 1.24]) block(-wide + 0.02, y, -0.045, 0.06, 0.12, 0.034, 0x74797b)
  for (const y of [0.3, 1.02, 1.74]) block(0.01, y, 0, 0.05, 0.13, 0.06, ink)
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  const card = new Batch(), [a, b, c, d] = print.uv('poster')
  card.face([[-0.3, 1.16, -0.03], [-0.7, 1.16, -0.03], [-0.7, 1.75, -0.03], [-0.3, 1.75, -0.03]], 0xffffff, [a, b, c, b, c, d, a, d])
  card.finish(hinge, print.map, {}, true).material.userData.streetObjects = true
  hinge.rotation.y = outer.angle
}

// The inner door: a pale panel below, barred glass above.
function innerDoor(root, Batch, glass, print) {
  const hinge = leafGroup(root, { x: entry.x + entry.width / 2, w: entry.w }), { parts, block } = doorBlocks(Batch)
  const wide = entry.width - 0.012, tall = entry.height, mid = -wide / 2, low = 1.1, high = 1.84
  for (const u of [-0.07, -wide + 0.07]) block(u, 0.012 + tall / 2, 0, 0.14, tall, 0.05, pale)
  block(mid, 0.012 + low / 2, 0, wide - 0.27, low, 0.05, pale)
  block(mid, (high + tall) / 2 + 0.006, 0, wide - 0.27, tall - high + 0.01, 0.05, pale)
  for (const s of [-1, 1]) {
    block(mid, 0.55, s * 0.028, wide - 0.32, 0.8, 0.01, 0xa5b3c0)
    for (let k = 0; k < 4; k++) block(mid + (k - 1.5) * 0.135, (low + high) / 2, s * 0.012, 0.014, high - low, 0.012, ink)
    for (const y of [0.97, 1.13]) block(-wide + 0.075, y, s * 0.042, 0.024, 0.024, 0.036, steel)
    block(-wide + 0.075, 1.05, s * 0.066, 0.026, 0.26, 0.02, steel)
  }
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  const pane = new T.Mesh(new T.PlaneGeometry(wide - 0.27, high - low), glass)
  pane.position.set(mid, (low + high) / 2, 0)
  const hours = new Batch(), [a, b, c, d] = print.uv('hours')
  hours.face([[mid - 0.14, 0.5, 0.035], [mid + 0.14, 0.5, 0.035], [mid + 0.14, 0.87, 0.035], [mid - 0.14, 0.87, 0.035]], 0xffffff, [a, b, c, b, c, d, a, d])
  hours.finish(hinge, print.map, {}, true).material.userData.streetObjects = true
  hinge.add(pane)
  return hinge
}

// Daylight in the glass blocks, by the time of day.
const daylight = { night: 0.13, evening: 0.55, morning: 0.86 }

export function volcanoShop(ctx) {
  const { surface, Batch } = ctx, glass = shopGlass(), print = frontPrint(surface), lit = new T.MeshBasicMaterial()
  const { root, update, furnish: rest } = shopInside(ctx, volcano, 0x4d4a45, group => furnish(group, surface, glass, lit))
  front(ctx, root, print)
  steelDoor(root, Batch, print)
  const door = innerDoor(root, Batch, glass, print)
  let expected
  return Object.assign((eye, state) => {
    door.rotation.y = volcano.door.rotation(state)
    lit.color.setScalar(whiteNight(state) ? 0.36 : daylight[state.timeOfDay] ?? 1.1)
    if (!expected && state.mode === 'walk' && eye.distanceToSquared(root.position) < 90 ** 2) {
      expected = true
      prepareClassics(surface)
    }
    update(eye)
  }, { furnish: rest })
}

function* furnish(group, surface, glass, lit) {
  const at = (x, d) => [x - room.left, d - room.front], middle = (opening.left + opening.right) / 2, gate = (arch.front + arch.back) / 2, near = counter.front - 0.45
  const floor = volcanoFloor(surface, {
    wide: room.right - room.left, deep: room.back - room.front,
    paths: [
      [at(middle, 0), at(middle, near)], [at(middle, 1.4), at(6.4, near), at(5.3, near)], [at(middle, 2.4), at(8.6, 3.7), at(9.4, near), at(10.8, near)], [at(10.9, near), at(11, 2), at(9.6, 1.6), at(middle, 1.5)],
      [at(middle - 0.3, 1.6), at(wall.right, gate), at(3.5, gate), at(3.5, 5.4), at(1.45, 5.5), at(1.4, 1.8), at(3.4, 1.8), at(3.6, gate)],
    ],
  })
  const { map, uv: [x, y, w, h] } = volcanoPrint(surface).crop('blocks')
  lit.map = map
  for (const { front, back, low, high } of blocks) {
    const pane = new T.Mesh(new T.PlaneGeometry(back - front, high - low), lit), { uv } = pane.geometry.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, x + w * uv.getX(i), 1 - y - h * (1 - uv.getY(i)))
    pane.geometry.rotateY(-PI / 2).translate(room.right - 0.012, (low + high) / 2, -(front + back) / 2)
    group.add(pane)
  }
  yield
  yield* stockKit(group, surface, glass, volcanoPrint, 3, 'Вулкан', kit => fitOut(kit, floor))
}
