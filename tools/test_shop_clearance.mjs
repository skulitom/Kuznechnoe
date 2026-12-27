import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { readTown, readHeights } from './townData.mjs'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { everestShop } from '../src/everestPlan.js'
import { fitOut } from '../src/everestStock.js'
import { everestPrint } from '../src/everestPrint.js'
import { stockKit } from '../src/stockKit.js'
import { gastronom } from '../src/gastronomPlan.js'
import { milka } from '../src/milkaPlan.js'
import { sweetShop } from '../src/sweetShopPlan.js'
import { grocerBlocked, grocerPoint, openAllDay } from '../src/grocerPlan.js'
import { shopBlocked, shopPosition, tillRows, shelfX } from '../src/marketPlan.js'

const town = readTown(), H = sampler(readHeights())
const solid = (shop, x, d) => shop.blocked(...shop.point(x, d), {})
function walk(shop, u, d, heading, seconds) {
  const [x, z] = shop.point(u, d)
  const s = { x, z, mode: 'walk', yaw: -shop.angle + heading, season: 1 }
  const p = walker(town, s, true, H, H)
  p.reset()
  for (let t = 0; t < seconds; t += .02) p.step(.02, 0, -1, false)
  return shop.coords(s.x, s.z)
}

test('the rod bin in Everest stops a walker at its metal rim, leaving room beside it', () => {
  const room = new T.Group(), surface = () => new T.Texture()
  const kit = stockKit(room, surface, new T.MeshBasicMaterial(), everestPrint, 3.3, 'Эверест', parts => fitOut(parts, surface()))
  for (const _ of kit) {} // Furnish the actual shop.
  room.updateMatrixWorld(true)
  const ray = new T.Raycaster(new T.Vector3(2.6, .38, -5.18), new T.Vector3(-1, 0, 0))
  const [rim] = ray.intersectObject(room)
  assert.ok(rim && Math.abs(rim.point.x - 1.926) < .01)
  assert.ok(solid(everestShop, 1.83, 5.04))
  const [x] = walk(everestShop, 2.6, 5.18, Math.PI / 2, .6)
  assert.ok(x - rim.point.x > .26 && x - rim.point.x < .31, 'clearance at the rim ' + (x - rim.point.x))
  assert.ok(!solid(everestShop, 2.24, 5.18))
  assert.ok(solid(everestShop, 3.4, .59), 'projecting windowsill')
})

test('the passage between the round table and the two soda machines is continuous', () => {
  assert.ok(!solid(gastronom, 10.58, 1.72), 'around the curved tabletop')
  assert.ok(solid(gastronom, 10.64, 1.32), 'along the chrome rim')
  for (const d of [.91, 1.63]) assert.ok(solid(gastronom, 10.95, d), 'projecting glass drain')
  const [x, d] = walk(gastronom, 10.8, .85, 0, .9)
  assert.ok(Math.abs(x - 10.8) < .02 && d > 2.1, [x, d].join())
})

test('the café hostess, grocer ledge and sacks have clearance on the customer side', () => {
  for (const x of [1.36, 1.88]) {
    assert.ok(solid(milka, x, 7.29), 'outstretched arm')
    assert.ok(!solid(milka, x, 6.72), 'pass in front')
  }
  const blocked = (x, d) => grocerBlocked(...grocerPoint(x, d), openAllDay)
  assert.ok(blocked(5.42, .56) && !blocked(5.42, .72), 'flower ledge')
  assert.ok(blocked(10.9, 2.99) && !blocked(10.84, 2.99), 'sugar sack')
  assert.ok(!blocked(10.86, 2.62), 'around the round end')
})

test('aisles open up around till trays, shelf ends and basket stacks', () => {
  const blocked = (x, d) => shopBlocked(...shopPosition(x, d), { doorSlide: 1 })
  for (const d of tillRows) {
    assert.ok(!blocked(4.9, d - .65))
    assert.ok(blocked(4.81, d - .57))
  }
  for (let i = 0; i < 7; i++) {
    assert.ok(!blocked(shelfX(i) + .75, 5.6))
    assert.ok(blocked(shelfX(i), 5.64), 'end bay stock')
    assert.ok(!blocked(shelfX(i), 5.49))
  }
  assert.ok(!blocked(.54, 2.26) && blocked(.54, 2.18))
  assert.ok(!solid(sweetShop, 3.23, 2.53) && solid(sweetShop, 3.3, 2.6), 'sweet stand corner')
})
