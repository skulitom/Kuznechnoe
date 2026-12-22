import * as T from 'three'
import { prepareClassics } from './classicPrint.js'
import { entry, everestShop, freezer, opening, room, wings } from './everestPlan.js'
import { everestFloor, everestPrint } from './everestPrint.js'
import { fitOut } from './everestStock.js'
import { doorBlocks, leafGroup, shopGlass, shopInside } from './shopKit.js'
import { stockKit } from './stockKit.js'
import { everest as house, everestWindows } from './tsentralnayaPlan.js'

const brown = 0x6d4a34, panelled = 0x8a5f42, inset = 0x7b5239, white = 0xe9ebe8

// White frames with one post in the middle, set into the wall.
export function windowPanes(f, [l, r, lo, hi]) {
  const mid = (l + r) / 2, m = (lo + hi) / 2
  for (const y of [lo + 0.035, hi - 0.035]) f.box(mid, y, -0.1, r - l, 0.07, 0.06, white)
  for (const [u, w] of [[l + 0.035, 0.07], [mid, 0.09], [r - 0.035, 0.07]]) f.box(u, m, -0.1, w, hi - lo - 0.02, 0.055, white)
  f.box(mid, lo - 0.025, 0.04, r - l + 0.12, 0.05, 0.15, 0xdfe1dd)
}

// One brown leaf with two raised panels, hung on its right side. s = -1
// gives the leaf that meets it.
function leaf(root, Batch, s) {
  const hinge = leafGroup(root, { x: s > 0 ? opening.right : opening.left, w: entry.w }), { parts, block } = doorBlocks(Batch)
  const wide = entry.width - 0.006, tall = entry.height, x = u => -s * u
  block(x(wide / 2), 0.012 + tall / 2, 0, wide, tall, 0.046, brown)
  for (const side of [-1, 1]) {
    for (const [y, h] of [[0.5, 0.74], [1.5, 0.94]]) {
      block(x(wide / 2), y, side * 0.026, wide - 0.17, h, 0.014, panelled)
      block(x(wide / 2), y, side * 0.035, wide - 0.31, h - 0.15, 0.01, inset)
    }
    block(x(wide - 0.07), 1.03, side * 0.045, 0.03, 0.26, 0.012, 0xc9c0a2)
    for (const y of [0.94, 1.12]) block(x(wide - 0.07), y, side * 0.058, 0.02, 0.02, 0.03, 0xc9c0a2)
    block(x(wide - 0.07), 1.03, side * 0.077, 0.022, 0.22, 0.018, 0xc9c0a2)
  }
  // A strip covers the gap where the leaves meet.
  if (s > 0) block(x(wide - 0.005), 0.012 + tall / 2, 0.028, 0.04, tall, 0.012, brown)
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  return hinge
}

// The double door, the windows and the room of a shop on the yard. The walls
// and the roof belong to tsentralnaya.js. `leaf` hangs one half of the door,
// and `panes` are other openings that are always glazed.
export function yardShop({ scene, frame, surface, Batch }, { house, shop, openings, panes = [], dusk, leaf, furnish }) {
  const { sill, room } = shop, [door] = shop.doors, { opening } = door
  const { local } = frame(house.x, house.base, house.z, house.a), glass = shopGlass()
  const middle = ([l, r, lo, hi]) => [(l + r) / 2, (lo + hi) / 2 - sill, r - l, hi - lo], holes = openings.map(middle)
  const { root, update, furnish: rest } = shopInside({ scene, local, angle: house.a }, { along: 0, sill, room, doors: shop.doors }, dusk, group => furnish(group, surface, glass),
    [[(opening.left + opening.right) / 2, opening.top / 2, opening.right - opening.left, opening.top], ...holes].map(([x, y, w, h]) => [x, y, -0.2, w, h, 0]))
  for (const [x, y, w, h] of [...holes, ...panes.map(middle)]) {
    const pane = new T.Mesh(new T.PlaneGeometry(w, h), glass)
    pane.position.set(x, y, -0.1)
    root.add(pane)
  }
  const leaves = [1, -1].map(s => [s, leaf(root, Batch, s, glass)])
  let expected
  return Object.assign((eye, state) => {
    for (const [s, hinge] of leaves) hinge.rotation.y = s * door.rotation(state)
    if (!expected && state.mode === 'walk' && eye.distanceToSquared(root.position) < 90 ** 2) {
      expected = true
      prepareClassics(surface)
    }
    update(eye, state)
  }, { furnish: rest })
}

export const everestRoom = ctx => yardShop(ctx, { house, shop: everestShop, openings: everestWindows, dusk: 0x3f4442, leaf, furnish })

function furnish(group, surface, glass) {
  // The trodden path runs from the door past the freezer and the counters.
  const at = (x, d) => [x - room.left, d - room.front], middle = (opening.left + opening.right) / 2, near = wings.back.front - 0.45
  const floor = everestFloor(surface, {
    wide: room.right - room.left, deep: room.back - room.front,
    paths: [
      [at(middle, 0), at(middle, near)], [at(middle, 1.2), at(freezer.right + 0.55, 1.6), at(freezer.right + 0.55, 3.6), at(wings.left.right + 0.45, 5.4), at(wings.left.right + 0.45, near), at(wings.right.left - 0.45, near), at(wings.right.left - 0.45, 5.2), at(middle + 0.5, 1.4)],
    ],
  })
  stockKit(group, surface, glass, everestPrint, 3.3, 'Эверест', kit => fitOut(kit, floor))
}
