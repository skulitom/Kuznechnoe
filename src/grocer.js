import * as T from 'three'
import { stepwise } from './frameBudget.js'
import { lamplit } from './roomLamps.js'
import { chest, counter, doorstep, entry, grocerAngle, grocerDoor, shell, sill } from './grocerPlan.js'
import { batch } from './shopBatch.js'
import { prepareClassics } from './classicPrint.js'
import { classicStock } from './classicShelves.js'
import { stall } from './wares.js'
import { grocerFloorPrint, grocerPrint } from './grocerPrint.js'
import { backShelves, bread, freezer, deli, farEnd, fridges, redChest, room, serving, streetSide, sweets } from './grocerStock.js'

const green = 0x1f5649, rib = 0x193e34, timber = 0x493423, steel = 0xa69476

function openingHours(surface) {
  return surface(256, 368, (g, w, h) => {
    g.fillStyle = '#e9e5d8'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#884132'
    g.fillRect(18, 20, w - 36, 62)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const [words, y, font, color] of [
      ['ПРОДУКТЫ', 53, 'bold 34px Arial', '#fff4dc'], ['с 9 до 21', 140, 'bold 48px Georgia', '#33393d'],
      ['без перерыва', 200, 'italic 32px Georgia', '#33393d'], ['и выходных', 240, 'italic 32px Georgia', '#33393d'],
      ['ОТКРЫТО', 314, 'bold 41px Arial', '#884132'],
    ]) {
      g.font = font
      g.fillStyle = color
      g.fillText(words, w / 2, y, w - 30)
    }
  })
}

// The plank door, lit like the walls outside. Both sides carry the notice,
// because the inner one shows while the door is propped open.
function plankDoor(root, surface, Batch) {
  const hinge = new T.Group()
  hinge.position.set(entry.x + entry.width / 2, 0, entry.w)
  root.add(hinge)
  const parts = new Batch(), wide = entry.width
  function block(x, y, z, w, h, l, color) {
    const p = (i, j, k) => [x + i * w / 2, y + j * h / 2, z + k * l / 2]
    for (const s of [-1, 1]) {
      parts.face([p(-1, -1, s), p(1, -1, s), p(1, 1, s), p(-1, 1, s)], color, null, s > 0 ? undefined : [0, 2, 1, 0, 3, 2])
      parts.face([p(s, -1, 1), p(s, -1, -1), p(s, 1, -1), p(s, 1, 1)], color, null, s > 0 ? undefined : [0, 2, 1, 0, 3, 2])
      parts.face([p(-1, s, 1), p(1, s, 1), p(1, s, -1), p(-1, s, -1)], color, null, s > 0 ? undefined : [0, 2, 1, 0, 3, 2])
    }
  }
  const tall = entry.height - 0.03
  block(-wide / 2, 0.02 + tall / 2, 0, wide, tall, 0.052, green)
  for (const s of [-1, 1]) {
    for (let i = 1; i < 10; i++) block(-i * wide / 10, 0.02 + tall / 2, s * 0.028, 0.017, tall - 0.02, 0.008, rib)
    block(-wide + 0.1, 1.02, s * 0.075, 0.033, 0.32, 0.03, steel)
    for (const y of [0.88, 1.16]) block(-wide + 0.1, y, s * 0.048, 0.03, 0.03, 0.05, steel)
    block(-wide * 0.52, 1.47, s * 0.034, 0.35, 0.5, 0.012, 0xcfc9b8)
  }
  for (const y of [0.32, 1.86]) block(-0.17, y, 0.034, 0.34, 0.05, 0.014, 0x393b3a)
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  const print = new T.MeshLambertMaterial({ map: openingHours(surface) })
  print.userData.streetObjects = true
  for (const s of [-1, 1]) {
    const notice = new T.Mesh(new T.PlaneGeometry(0.33, 0.475), print)
    notice.position.set(-wide * 0.52, 1.47, s * 0.042)
    if (s < 0) notice.rotation.y = Math.PI
    hinge.add(notice)
  }
  return hinge
}

// The street door of the station grocery and the shop behind it. The aisle,
// the fridges, freezers, deli case and counter follow a customer's photo; the
// shelves behind the seller and the far end are guesses.
export function grocer({ shop, scene, surface, Batch }) {
  const root = new T.Group()
  root.position.copy(shop.local(shell.width / 2, sill, -shell.depth / 2))
  root.rotation.y = -grocerAngle
  scene.add(root)
  const post = (x, y, d, w, h, l, color) => shop.box(shell.width / 2 - x, y, d - shell.depth / 2, w, h, l, color)
  const top = sill + entry.height
  for (const s of [-1, 1]) post(entry.x + s * (entry.width / 2 + 0.05), (top + 0.1) / 2, 0.03, 0.1, top + 0.1, 0.35, timber)
  post(entry.x, top + 0.045, 0.03, entry.width, 0.11, 0.35, timber)
  post(entry.x, sill / 2 - 0.04, 0.03, entry.width, sill + 0.08, 0.35, 0x6d655a)
  // The concrete tread is slightly off centre. Its thin projecting top
  // meets the higher threshold under the green door.
  const { left, right, out, top: rise } = doorstep
  const center = (left + right) / 2
  post(center, rise - 0.15, -out / 2, right - left - 0.044, 0.2, out - 0.04, 0x786e60)
  post(center, rise - 0.025, -out / 2, right - left, 0.05, out, 0x989085)
  post(entry.x, (sill + rise) / 2, -0.2325, entry.width, sill - rise, 0.175, 0x928271)
  for (const y of [0.32, 1.86])
    post(entry.x + entry.width / 2, sill + y, -entry.w, 0.044, 0.148, 0.069, 0x393b3a)
  const door = plankDoor(root, surface, Batch)
  // From far off only a dim doorway shows.
  const dusk = new T.Mesh(new T.PlaneGeometry(entry.width, entry.height), new T.MeshBasicMaterial({ color: 0x3a2b20 }))
  dusk.position.set(entry.x, entry.height / 2, -shell.wall)
  root.add(dusk)
  let interior, expected
  const fitOut = stepwise(function* () {
    const inside = lamplit(new T.Group())
    yield* furnish(inside, surface)
    root.add(interior = inside)
    return interior
  }, root)
  function update(eye, state) {
    const distance = eye.distanceToSquared(root.position)
    door.rotation.y = grocerDoor.rotation(state)
    if (!expected && distance < 90 ** 2 && state.mode === 'walk') {
      expected = true
      prepareClassics(surface)
    }
    if (distance < 44 ** 2) fitOut()
    if (interior) interior.visible = distance < 56 ** 2
    dusk.visible = !interior?.visible
  }
  return Object.assign(update, { furnish: fitOut })
}

function* furnish(group, surface) {
  const parts = batch(group, { sides: 16 }), print = grocerPrint(surface, parts)
  const shop = stall(group, 3.6), classics = classicStock(group, surface, parts, 'У станции')
  const glass = new T.MeshBasicMaterial({
    color: 0xc4e2e2, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false,
  })
  const { wall } = shell
  const floor = grocerFloorPrint(surface, { left: wall, front: wall, width: shell.width - 2 * wall, depth: shell.depth - 2 * wall },
    { door: entry.x, joint: chest.right - 0.04, aisle: counter.front })
  const kit = { ...parts, print, classics, glass, shop }
  yield
  room(kit, floor)
  for (const fit of [backShelves, bread, fridges, deli, redChest, freezer, serving, sweets, streetSide, farEnd]) {
    fit(kit)
    yield
  }
  yield* classics.steps()
  yield* parts.steps()
}
