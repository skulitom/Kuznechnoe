import * as T from 'three'
import { yardShop } from './everest.js'
import { entry, gastronom, opening, room } from './gastronomPlan.js'
import { gastronomPrint, terrazzo, wallTiles } from './gastronomPrint.js'
import { fitOut } from './gastronomStock.js'
import { doorBlocks, leafGroup } from './shopKit.js'
import { stockKit } from './stockKit.js'
import { grocery as house, groceryDoor, groceryWindows } from './tsentralnayaPlan.js'

const white = 0xe9ebe8, kick = 0xd3d6d2, grip = 0x565b5c

// One white leaf, glazed above a solid panel and hung on its right side.
// s = -1 gives the leaf that meets it, which carries the notice.
function leaf(root, Batch, s, glass) {
  const hinge = leafGroup(root, { x: s > 0 ? opening.right : opening.left, w: entry.w }), { parts, block } = doorBlocks(Batch)
  const wide = entry.width - 0.006, tall = entry.height, x = u => -s * u, rail = 0.8
  for (const [u, w] of [[0.05, 0.1], [wide - 0.05, 0.1]]) block(x(u), 0.012 + tall / 2, 0, w, tall, 0.046, white)
  for (const [y, h] of [[0.08, 0.14], [rail, 0.12], [tall - 0.045, 0.114]]) block(x(wide / 2), y, 0, wide - 0.19, h, 0.044, white)
  block(x(wide / 2), rail / 2 + 0.04, 0, wide - 0.19, rail - 0.2, 0.024, kick)
  for (const side of [-1, 1]) {
    for (const y of [0.96, 1.2]) block(x(wide - 0.055), y, side * 0.036, 0.022, 0.022, 0.03, grip)
    block(x(wide - 0.055), 1.08, side * 0.056, 0.026, 0.32, 0.02, grip)
  }
  if (s > 0) block(x(wide - 0.002), 0.012 + tall / 2, 0.028, 0.034, tall, 0.012, white)
  else {
    block(x(wide / 2 - 0.03), 1.62, 0.008, 0.26, 0.19, 0.003, 0xdfe2dc)
    for (let k = 0; k < 4; k++) block(x(wide / 2 - 0.03) - 0.01 * (k % 2), 1.68 - k * 0.037, 0.0105, 0.19 - 0.03 * (k % 2), 0.011, 0.002, 0x4a4d4f)
  }
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  const pane = new T.Mesh(new T.PlaneGeometry(wide - 0.19, tall - 0.95), glass)
  pane.position.set(x(wide / 2), rail + 0.06 + (tall - 0.95) / 2, 0)
  hinge.add(pane)
  return hinge
}

const [left, right, step, head] = groceryDoor
// The grocery at Tsentralnaya 3А.
export const gastronomRoom = ctx => yardShop(ctx, {
  house, shop: gastronom, openings: groceryWindows, panes: [[left, right, step + entry.height + 0.07, head]], dusk: 0x4b504e, leaf,
  * furnish(group, surface, glass) {
    const floor = terrazzo(surface, { wide: room.right - room.left, deep: room.back - room.front, fine: 1 }), tiles = wallTiles(surface)
    yield
    yield* stockKit(group, surface, glass, gastronomPrint, 2.5, 'Гастроном', kit => fitOut(kit, { floor, tiles }))
  },
})
