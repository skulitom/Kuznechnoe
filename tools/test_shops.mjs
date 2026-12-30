import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { readHeights, readTown } from './townData.mjs'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { friendsWalk, readWalkLink, shareWalk } from '../src/walkLink.js'
import { indoors } from '../src/ambience.js'
import { footing } from '../src/footing.js'
import { footpaths } from '../src/footpaths.js'
import { doorWatch } from '../src/doorAudio.js'
import { swingDoor } from '../src/swingDoor.js'
import { wallPoint, walls } from '../src/shopFloor.js'
import { openShops, shopAt, shopDoors, standingOpen } from '../src/openShops.js'
import { shopFronts } from '../src/shopFronts.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { roomLamps } from '../src/roomLamps.js'
import * as pharmacyPlan from '../src/pharmacyPlan.js'
import * as umkaPlan from '../src/umkaPlan.js'
import * as milkaPlan from '../src/milkaPlan.js'
import { powerHouse } from '../src/powerHousePlan.js'
import * as everestPlan from '../src/everestPlan.js'
import * as gastronomPlan from '../src/gastronomPlan.js'
import * as volcanoPlan from '../src/volcanoPlan.js'
import * as aptekaPlan from '../src/aptekaPlan.js'
import * as krasnoePlan from '../src/krasnoePlan.js'
import * as sweetPlan from '../src/sweetShopPlan.js'
import { doorsAt, glazing, retailFloor, shopWindows } from '../src/retailPlan.js'
import { elevations } from '../src/frontage.js'
import { cornerFloor, gradeTsentralnaya } from '../src/tsentralnayaPlan.js'
import * as pharmacyPrints from '../src/pharmacyPrint.js'
import * as umkaPrints from '../src/umkaPrint.js'
import * as milkaPrints from '../src/milkaPrint.js'
import * as everestPrints from '../src/everestPrint.js'
import * as gastronomPrints from '../src/gastronomPrint.js'
import * as volcanoPrints from '../src/volcanoPrint.js'
import * as aptekaPrints from '../src/aptekaPrint.js'
import * as krasnoePrints from '../src/krasnoePrint.js'
import * as sweetPrints from '../src/sweetShopPrint.js'
import { gastronomRoom } from '../src/gastronom.js'
import { everestRoom } from '../src/everest.js'
import { milkaFarm } from '../src/milka.js'
import { places } from '../src/places.js'

const { pharmacy } = pharmacyPlan, { umka } = umkaPlan, { milka, gradeMilka, milkaObstacles, onMilka } = milkaPlan, { everestShop: everest } = everestPlan, { gastronom } = gastronomPlan, { volcano, gradeVolcano } = volcanoPlan, { apteka } = aptekaPlan, { krasnoe } = krasnoePlan, { sweetShop } = sweetPlan
const town = readTown()
const raw = readHeights()
gradeTsentralnaya(raw)
const natural = sampler(raw.slice())
gradeVolcano(raw)
const survey = sampler(raw.slice())
gradeMilka(raw)
const H = sampler(raw)
const steps = (x, z) => Math.max(retailFloor(x, z, cornerFloor(x, z, H(x, z))), ...openShops.map(shop => shop.floor(x, z) ?? -Infinity))
const shut = () => Object.fromEntries(openShops.flatMap(shop => shop.doors).flatMap(({ name }) => [[name + 'Open', false], [name + 'Swing', 0], [name + 'Out', false]]))
const opened = () => Object.fromEntries(openShops.flatMap(shop => shop.doors).flatMap(({ name }) => [[name + 'Open', true], [name + 'Swing', 1], [name + 'Out', name === 'milkaVeranda']]))
const facing = (shop, [x, d], [a, b]) => {
  const [X, Z] = shop.point(x, d), [A, B] = shop.point(a, b)
  return Math.atan2(X - A, Z - B)
}
function visitor(shop, at, more = {}) {
  const [x, z] = shop.point(...at)
  const s = { x, z, mode: 'walk', yaw: 0, pitch: 0, season: 1, ...shut(), ...more }
  const p = walker(town, s, true, steps, H, [])
  p.reset()
  const here = () => shop.coords(s.x, s.z) ?? [Infinity, Infinity]
  // Head for a spot until close to it, or give up.
  const go = (to, seconds = 9, near = 0.13) => {
    for (let t = 0; t < seconds; t += 0.05) {
      if (Math.hypot(here()[0] - to[0], here()[1] - to[1]) < near) return true
      s.yaw = facing(shop, here(), to)
      p.step(0.05, 0, -1, false)
    }
    return false
  }
  return { s, p, here, go, free: (a, b) => !p.start(...shop.point(a, b), 0).error }
}

test('aiming at a shelf clears the walking margin but still respects partitions, walls and floor levels', () => {
  const point = (shop, u, d) => {
    const [x, z] = shop.point(u, d)
    return { x, z }
  }
  const { p, free } = visitor(umka, [3.3, 1.55])
  const shelf = point(umka, 3.3, 2.23), eye = umka.level + 1.77, hand = umka.level + 1
  assert.ok(free(3.3, 1.55))
  assert.ok(!free(3.3, 2.23))
  assert.ok(p.wallAt(shelf.x, hand, shelf.z))
  assert.ok(p.shelfReach(shelf, eye, hand))
  assert.ok(!p.shelfReach(point(umka, 3.3, -.1), eye, hand))
  assert.ok(!p.shelfReach(shelf, eye, hand + 4))
  const aisle = visitor(pharmacy, [3, 3]).p
  const reach = d => aisle.shelfReach(point(pharmacy, 3, d), pharmacy.level + 1.77, pharmacy.level + .4)
  assert.ok(reach(3.85))
  assert.ok(!reach(4.65))
})

// Where a customer walks in each shop, starting out on the street.
const visits = [
  { shop: pharmacy, name: 'pharmacy', start: [4.34, -6], stop: [4.34, 0], path: [[4.34, 1.2], [3, 2], [2.8, 3], [5, 2.9], [4.2, 2.1]] },
  { shop: umka, name: 'umka', start: [1.6, -6], stop: [1.6, 0], path: [[1.6, 1.6], [1.7, 3], [1.85, 4.6], [0.9, 5.4], [1.6, 5.9], [2.4, 4.1], [4.8, 4], [4.8, 1.5], [2, 1.5]] },
  { shop: milka, name: 'milkaYard', start: [10.5, 5], stop: [6.9, 5], path: [[5.6, 5], [4.9, 1.5], [3.4, 1.4], [3.85, 3.4], [4.2, 6.5], [1.7, 6.55], [4.6, 7.9], [4.95, 8.6], [4.95, 10], [2, 9.95]] },
  { shop: everest, name: 'everest', start: [5.85, -6], stop: [5.85, 0], path: [[5.85, 1.2], [3.1, 2.2], [3.8, 5], [3.8, 9.7], [7.9, 9.7], [7.9, 5], [8.9, 2.9], [5.85, 1.5]] },
  { shop: gastronom, name: 'gastronom', start: [6.1, -6], stop: [6.1, 0], path: [[6.1, 1.2], [6.2, 2.7], [3.4, 2.4], [1.5, 2.4], [1.5, 4.8], [3.8, 4.8], [6.4, 4.8], [10.7, 4.9], [10.7, 2.9], [10.85, 1.3], [10.6, 2.8], [6.9, 2.8], [6.1, 1.2]] },
  { shop: volcano, name: 'volcano', start: [7.32, -6], stop: [7.32, 0], path: [[7.32, 1.2], [7.4, 2.7], [5.3, 4.2], [8.6, 4.1], [10.9, 4.1], [10.95, 1.9], [8.4, 1.75], [7.3, 2.7], [3.5, 2.7], [3.5, 3.9], [3.4, 5.5], [1.45, 5.6], [1.4, 1.75], [3.4, 1.75], [5.4, 2.7]] },
  // The steps at the pharmacy come up along the wall, not towards the door.
  { shop: apteka, name: 'apteka', start: [-1.5, -0.8], way: [[1.86, -0.8]], stop: [1.86, 0], path: [[1.86, 1.2], [1.4, 2.4], [2.6, 2.7], [4.6, 2.6], [4.9, 1.5], [2.3, 1.6], [1.86, 1.1]] },
  { shop: krasnoe, name: 'krasnoe', start: [3.77, -6], stop: [3.77, 0], path: [[3.77, 1.4], [2.8, 2.5], [4.6, 2.9], [4.3, 5.4], [4.4, 6.8], [2.7, 6.85], [1.4, 6.6], [1.35, 4.7], [2.9, 4.1], [4.6, 1.6]] },
  // Past the meat to the bread, along the sweets, round the ice cream and back by the flowers.
  { shop: sweetShop, name: 'sweetShop', start: [4.53, -6], stop: [4.53, 0], path: [[4.53, 1.4], [2.8, 1.9], [2.75, 4.6], [1.6, 6.7], [2.5, 5.2], [4.8, 4.7], [8.2, 4.6], [10.35, 4.7], [10.4, 2.8], [11.7, 1.8], [8.6, 1.85], [6.78, 2], [6.75, 4.5], [6.78, 1.9], [4.53, 1.4]] },
]

test('each new shop stands behind the doors of its own building', () => {
  for (const { shop } of visits) {
    const [, ring] = town.buildings.find(([id]) => id === shop.id)
    const inside = (x, z) => ring.reduce((hit, [a, b], i) => {
      const [c, d] = ring[(i + 1) % ring.length]
      return (b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a ? !hit : hit
    }, false)
    const { left, right, front, back } = shop.room
    for (const x of [left + 0.02, (left + right) / 2, right - 0.02]) for (const d of [front + 0.02, (front + back) / 2, back - 0.02])
      assert.ok(inside(...shop.point(x, d)), `${shop.title[1]} ${x} ${d}`)
    assert.ok(shop.title.every(Boolean))
  }
  for (const a of openShops) for (const b of openShops) if (a !== b) {
    const { left, right, front, back } = a.room
    for (const x of [left, right]) for (const d of [front, back]) assert.ok(!b.inside(...a.point(x, d)))
  }
})

test('steps rise evenly and meet the ground', () => {
  for (const [shop, plan] of [[pharmacy, pharmacyPlan], [umka, umkaPlan]]) {
    const heights = [...plan.treads.map(t => t.top).reverse(), plan.landing.top], base = shop.level - shop.sill
    for (let i = 1; i < heights.length; i++) assert.ok(heights[i] - heights[i - 1] > 0.05 && heights[i] - heights[i - 1] < 0.18, heights.join())
    const { left, right, far } = plan.treads.at(-1)
    for (const x of [left + 0.1, (left + right) / 2, right - 0.1]) {
      const step = base + heights[0] - H(...shop.point(x, -far - 0.12))
      assert.ok(step > -0.06 && step < 0.27, `${shop.title[1]} ${x} ${step}`)
    }
  }
  // The yard comes up to one low step on every side of the farmhouse.
  for (const { wall, left, right, far, top } of milkaPlan.steps) for (const t of [0.2, 0.5, 0.8]) {
    const u = left + (right - left) * t
    const at = wall === 'right' ? [milkaPlan.wide + far + 0.1, u] : [u > -1 ? 0.15 : 7.4, milkaPlan.long + 1.6]
    if (wall === 'right' && top > 0) continue
    const step = milkaPlan.ground + top - H(...milka.point(...at))
    assert.ok(step > 0.03 && step < 0.3, `${wall} ${at} ${step}`)
  }
})

for (const { shop, name, start, way = [], stop, path } of visits) test(`a visitor finds the door of ${shop.title[1]} shut, opens it and walks right round`, () => {
  const { s, p, here, go } = visitor(shop, start)
  assert.ok(!shopAt(s.x, s.z))
  for (const to of way) assert.ok(go(to), `stuck at ${here()} on the way to the door`)
  go(path[0], 5)
  assert.ok(Math.hypot(here()[0] - stop[0], here()[1] - stop[1]) < 1.1, here().join())
  assert.ok(!shop.inside(s.x, s.z))
  assert.ok(s.y > shop.level - 0.4 || p.surface(s.x, s.z) > shop.level - 0.4, `${here()} ${p.surface(s.x, s.z)} ${H(s.x, s.z)}`)
  s.yaw = facing(shop, here(), path[0])
  assert.equal(shopDoors.action(s), 'open')
  assert.ok(shopDoors.use(s) && s[name + 'Open'])
  shopDoors.advance(s, 1, false)
  if (shop === milka) Object.assign(s, standingOpen)
  s[name + 'Swing'] = 1
  for (const to of path) {
    assert.ok(go(to), `stuck at ${here().map(v => v.toFixed(2))} on the way to ${to}`)
    assert.equal(p.surface(s.x, s.z), to[1] > milkaPlan.long && shop === milka ? milkaPlan.ground + milkaPlan.veranda.top : shop.level)
  }
})

for (const [shop, plan, name] of [[everest, everestPlan, 'everest'], [gastronom, gastronomPlan, 'gastronom'], [apteka, aptekaPlan, 'apteka'], [sweetShop, sweetPlan, 'sweetShop']]) test(`both leaves of the door at ${shop.title[1]} open together and leave a clear way`, () => {
  const { entry, opening, room } = plan, middle = (opening.left + opening.right) / 2, bare = visitor(shop, [middle, 3]).free
  for (const out of [false, true]) {
    const { free } = visitor(shop, [middle, 3], { ...opened(), [name + 'Out']: out })
    for (let d = -1; d < 1.6; d += 0.1) assert.ok(free(middle, d), `${out} ${d.toFixed(1)}`)
    // The leaves stand to either side of the way, both alike. Spots that
    // something else takes up say nothing about them.
    for (let x = 0; x < 1.4; x += 0.1) for (const d of [-0.9, -0.6, 0.6, 0.9]) if (bare(middle - x, d) && bare(middle + x, d)) assert.equal(free(middle - x, d), free(middle + x, d), `${out} ${x.toFixed(1)} ${d}`)
  }
  const { free } = visitor(shop, [middle, 3])
  for (let x = opening.left; x <= opening.right; x += 0.1) assert.ok(!free(x, -entry.w), x)
  assert.ok(free(middle, room.front + 0.6))
})

test('the plan of «Эверест» keeps to the sketch', () => {
  const { room, wings, freezer, opening } = everestPlan, wide = room.right - room.left, long = room.back - room.front
  assert.ok(long > wide)
  // The counters take the back and two thirds of both sides at most, and
  // most of the width is open floor.
  for (const wing of [wings.left, wings.right]) assert.ok(wing.back === room.back && (wing.back - wing.front) / long > 0.45 && (wing.back - wing.front) / long < 0.66)
  assert.ok(wings.right.left - wings.left.right > wide / 2)
  assert.ok(freezer.left === room.left && freezer.right < opening.left && freezer.back < wings.left.front)
  assert.ok(freezer.back - freezer.front > 2 * (freezer.right - freezer.left), 'its long side is on the wall')
})

test('indoors is indoors, and the floors sound as they should', () => {
  for (const [shop, at] of [[pharmacy, [4, 2.4]], [umka, [1.6, 1.6]], [milka, [4.2, 6.5]], [everest, [5.85, 7]], [gastronom, [6.1, 2.7]], [volcano, [7.4, 2.7]], [apteka, [2.6, 2.4]], [krasnoe, [3.8, 2.8]], [sweetShop, [6.8, 4.6]]]) {
    const [x, z] = shop.point(...at)
    assert.ok(shopAt(x, z) === shop && indoors(x, z))
    assert.equal(footing(town)({ x, z, season: 1 }), shop.underfoot)
    assert.equal(shop.floor(x, z), shop.level)
    assert.ok(shop.ceiling(x, z) > shop.level + 2.3)
  }
  for (const at of [[2, 5.4], [4.58, 2.7], [10.9, 4]]) assert.ok(indoors(...volcano.point(...at)))
  assert.ok(!indoors(...volcano.point(5, -1)), 'the canopy is outdoors')
  assert.ok(!indoors(...milka.point(3, 10.4)), 'the veranda is outdoors')
})

test('doors shut from inside, never close on anyone, and are heard', () => {
  const watch = doorWatch()
  watch(shut())
  for (const { shop, name, path } of visits) {
    const door = shop.doors.find(d => d.name === name), { s, here, free } = visitor(shop, path[0], opened())
    // Step back far enough for the leaf to pass.
    Object.assign(s, { yaw: facing(shop, here(), name === 'milkaYard' ? [7, 5] : [door.entry.x, 0]) })
    const [cx, cz] = shop.point(...(name === 'milkaYard' ? [5.2, 5] : [door.entry.x, 1.7]))
    Object.assign(s, { x: cx, z: cz })
    assert.equal(door.action(s), 'close', name)
    assert.ok(door.use(s))
    door.advance(s, 1, true)
    assert.equal(s[name + 'Swing'], 0)
    assert.ok(!free(...(name === 'milkaYard' ? [6.85, 5] : [door.entry.x, 0.05])))
    const t = { ...shut(), [name + 'Open']: true }
    assert.ok(watch(t).some(({ move }) => move === 'open'), name)
    watch(shut())
  }
  // The veranda door is found open, and swings out over the deck.
  assert.ok(standingOpen.milkaVerandaOpen && standingOpen.milkaVerandaOut && standingOpen.milkaVerandaSwing === 1)
  assert.equal(standingOpen.milkaYardOpen, undefined)
})

test('a door that is being closed stops at whoever steps into its way', () => {
  const door = swingDoor({ x: 0, w: 0, width: 1 }, (x, z) => [x, z], 0, 'test'), s = { x: .45, z: -.65, testSwing: .3 }
  for (let i = 0; i < 90; i++) {
    door.advance(s, 1 / 60, false)
    assert.ok(!door.blocked(s.x, s.z, s))
  }
  assert.ok(s.testOpen && s.testSwing > .3 && s.testSwing < 1, 'it opened as far as it could')
  s.z = -3
  door.advance(s, 1, false)
  assert.equal(s.testSwing, 1)
})

test('there is room to stand at every fitting, and nothing can be walked through', () => {
  for (const [shop, plan] of [[pharmacy, pharmacyPlan], [umka, umkaPlan], [milka, milkaPlan], [everest, everestPlan], [gastronom, gastronomPlan], [volcano, volcanoPlan], [apteka, aptekaPlan], [krasnoe, krasnoePlan], [sweetShop, sweetPlan]]) {
    const { free } = visitor(shop, visits.find(v => v.shop === shop).path[0], opened()), { room } = shop
    const behind = new Set(shop === pharmacy ? [pharmacyPlan.racks, pharmacyPlan.fridge] : [])
    for (const r of plan.fittings) {
      const what = `${shop.title[1]} ${JSON.stringify(r)}`
      assert.ok(!free((r.left + r.right) / 2, (r.front + r.back) / 2), what)
      assert.ok(r.left >= room.left && r.right <= room.right && r.front >= room.front && r.back <= room.back, what)
      let near = 0
      for (let x = r.left - 0.7; x <= r.right + 0.7; x += 0.1) for (let d = r.front - 0.7; d <= r.back + 0.7; d += 0.1) near += free(x, d)
      assert.ok(near > (behind.has(r) ? 0 : 3), `no way to ${what}`)
    }
  }
  const cafe = visitor(milka, [4.2, 6.5], opened())
  for (const at of [milkaPlan.hostess, milkaPlan.pillar, ...milkaPlan.figures, [0.1, 3], [6.8, 3.6], [3.5, 0.1], [2, 9.1], [2, 11.6], [2.7, 11.1], [-1, 3], [-5, 4]]) assert.ok(!cafe.free(...at), at.join())
  // The seller's side, the store rooms and the walls of «Эверест».
  const village = visitor(everest, [5.85, 7], opened())
  for (const at of [everestPlan.seller, [2.3, 8], [9.4, 8], [9.4, 5.8], [5.85, 12.3], [5.85, 15], [0.6, 5], [11, 5], [3, 0.1], [11.6, 12]]) assert.ok(!village.free(...at), at.join())
  // The same for the grocery at 3А, with both sellers and the fish tank.
  const hall = visitor(gastronom, [6.1, 2.7], opened())
  for (const at of [gastronomPlan.butcher, gastronomPlan.cashier, [5, 6.4], [8.2, 5.8], [6, 8.5], [2.6, 0.1], [9.6, 0.1], [0.1, 3], [12.1, 5], [10.6, 7.2]]) assert.ok(!hall.free(...at), at.join())
  // «Вулкан»: both sellers, the wall beside the arch and the room's own walls.
  const lava = visitor(volcano, [7.4, 2.7], opened())
  for (const at of [...volcanoPlan.sellers, [5.4, 6.2], [11.6, 6.2], [4.58, 1.2], [4.58, 4.4], [4.58, 6.4], [0.2, 3], [12.3, 4], [6, 0.2], [9, 0.2], [2.4, 7.1]]) assert.ok(!lava.free(...at), at.join())
  // House 7: the sellers' sides, the walls, the windows and the rail of the porch.
  const chemist = visitor(apteka, [2.6, 2.4], opened())
  for (const at of [aptekaPlan.chemist, [0.4, 5], [5.6, 4.4], [4.6, 0.2], [0, 1], [6.1, 1], [1.86, -1.63], [2.85, -0.9]]) assert.ok(!chemist.free(...at), at.join())
  const wine = visitor(krasnoe, [3.8, 2.8], opened())
  for (const at of [krasnoePlan.seller, [0.4, 1], [1.5, 0.2], [5, 0.2], [0, 5], [6.2, 5], [5.1, 7.9], [3.1, -0.13]]) assert.ok(!wine.free(...at), at.join())
  // The three sellers at Yubileynaya 1, the deep windows and the neighbours' walls.
  const hoard = visitor(sweetShop, [6.8, 4.6], opened())
  for (const at of [...Object.values(sweetPlan.sellers), [3.6, 7], [10, 7], [12.3, 6.5], [1.5, 0.2], [8, 0.2], [12, -0.1], [0, 5], [13.3, 2], [6, 8.4]]) assert.ok(!hoard.free(...at), at.join())
})

test('no wall lets anyone out except by the doors', () => {
  for (const { shop, path } of visits) {
    const { s, p } = visitor(shop, path[0])
    for (let i = 0; i < 24; i++) {
      const [x, z] = shop.point(...path[i % 2 ? 0 : 1])
      Object.assign(s, { x, z, yaw: i * Math.PI / 12 }, shut())
      for (let k = 0; k < 60; k++) p.step(0.05, 0, -1, true)
      p.stop()
      assert.ok(shop.inside(s.x, s.z), `left ${shop.title[1]} at ${i}`)
    }
  }
})

test('friends arrive in the same shop, and a jump stays under the ceiling', () => {
  for (const [shop, at] of [[pharmacy, [4, 2.2]], [umka, [1.7, 3]], [milka, [4.4, 6.5]], [everest, [5.85, 6.5]], [gastronom, [6.1, 2.7]], [volcano, [7.4, 2.7]], [volcano, [3.4, 3]], [apteka, [2.6, 2.3]], [krasnoe, [3.8, 2.8]], [sweetShop, [6.8, 4.6]], [sweetShop, [1.7, 6.7]]]) {
    const { s, p } = visitor(shop, at)
    for (let slot = 0; slot < 6; slot++) {
      const [x, z] = shop.point(...at), guest = p.beside({ x, z, yaw: slot }, [], slot)
      assert.ok(shop.inside(guest.x, guest.z) && !p.start(guest.x, guest.z, 0).error, `${shop.title[1]} ${slot}`)
    }
    p.jump()
    let high = 0
    for (let i = 0; i < 40; i++) {
      p.step(0.03, 0, 0, false)
      high = Math.max(high, s.jump)
    }
    const [x, z] = shop.point(...at), head = shop.ceiling(x, z) - shop.level - 1.77
    assert.ok(high > 0.3 && high < head && !p.onRoof, `${shop.title[1]} ${high} ${head}`)
  }
})

test('the farm is cut into the hill: no soil in the café, and every deck is above ground', () => {
  for (let x = 0; x <= milkaPlan.wide; x += 0.3) for (let d = 0; d <= milkaPlan.long + 2.4; d += 0.3)
    assert.ok(H(...milka.point(x, d)) < milkaPlan.ground, `${x} ${d} ${H(...milka.point(x, d))}`)
  const { dome, hut, tents, yard, barn } = milkaPlan
  for (const [{ x, z, level }, r] of [[dome, 2.6], [hut, 1.9]]) for (let a = 0; a < 6.3; a += 0.5)
    assert.ok(H(x + r * Math.cos(a), z + r * Math.sin(a)) < level + 0.06, `${level} ${H(x + r * Math.cos(a), z + r * Math.sin(a))}`)
  for (const [x, z] of milkaObstacles().find(o => o.top).ring) assert.ok(H(x, z) < tents.level + 0.05 && H(x, z) > tents.level - 2.6, `${H(x, z)}`)
  // Nothing changes beyond the farm.
  let changed = 0
  for (let x = -600; x < 1600; x += 9) for (let z = -900; z < 1400; z += 9) if (Math.abs(H(x, z) - survey(x, z)) > 1e-6) {
    changed++
    assert.ok(x > 200 && x < 270 && z > 765 && z < 845, `${x} ${z}`)
  }
  assert.ok(changed > 10)
  assert.ok(yard.every(([x, z]) => onMilka(x, z, 0.1)) && !onMilka(300, 800))
  assert.ok(town.buildings.some(([id]) => id === barn))
  // The road past the farm stays clear.
  const { free } = visitor(milka, [10, 5])
  for (const [x, z] of [[263.9, 794], [265.5, 804], [256, 778.7]]) assert.ok(free(...[0, 1].map(i => (([a, b]) => [a, b])(milka.coords(x, z) ?? [NaN, NaN])[i])) || !milka.coords(x, z), `${x} ${z}`)
})

test('the yard of «Вулкан» is level with its foot, and nothing else moves', () => {
  const { ground, sill, pad, room } = volcanoPlan, [, ring] = town.buildings.find(([id]) => id === volcano.id)
  // The rest of the building stands exactly where it did.
  const info = town.architecture[volcano.id], foot = h => info.entrances.map(([j]) => h(...ring[j])).sort((a, b) => a - b)[1]
  assert.ok(Math.abs(foot(H) - foot(natural)) < 1e-9 && Math.abs(foot(H) - ground) < 0.011, `${foot(natural)} ${foot(H)}`)
  const front = elevations(ring, info.entrances).find(side => Math.abs(side.x - volcano.point(0, 0)[0]) < 0.02 && side.doors.length)
  assert.ok(Math.abs(front.angle - volcano.angle) < 1e-6 && Math.abs(front.length - volcanoPlan.shell.right) < 0.01)
  for (let x = room.left; x <= room.right; x += 0.25) for (let d = 0; d <= room.back; d += 0.25)
    assert.ok(H(...volcano.point(x, d)) < ground + sill - 0.04, `soil in the shop at ${x} ${d}`)
  for (let x = pad.left; x <= pad.right; x += 0.25) {
    for (let w = 0; w <= pad.far; w += 0.25) assert.ok(H(...volcano.point(x, -w)) < ground + pad.top - 0.03, `${x} ${w}`)
    const step = ground + pad.top - H(...volcano.point(x, -pad.far - 0.1))
    assert.ok(step > 0.05 && step < 0.5, `${x} ${step}`)
  }
  for (let x = -600; x < 400; x += 4) for (let z = -700; z < 300; z += 4) if (Math.abs(survey(x, z) - natural(x, z)) > 1e-6)
    assert.ok(x > -181 && x < -155 && z > -225 && z < -207, `${x} ${z}`)
})

test('the shop at Yubileynaya 1 stands behind its own windows, at the head of the street stairs', () => {
  const [, ring] = town.buildings.find(([id]) => id === sweetShop.id), { entrances } = town.architecture[sweetShop.id]
  const front = elevations(ring, entrances).find(side => Math.abs(side.angle - sweetShop.angle) < 1e-3)
  assert.ok(front.length > 70 && Math.hypot(front.x - sweetShop.corner[0], front.z - sweetShop.corner[1]) < 1e-6)
  const { opening, panes, room, ground, along, glass } = sweetPlan
  // The landing outside is the same floor, with no step at the door.
  for (const d of [-1, -0.5, -0.1, 0.2, 0.6]) for (const x of [opening.left + 0.1, opening.right - 0.1])
    assert.ok(Math.abs(steps(...sweetShop.point(x, d)) - sweetShop.level) < 1e-9, `${x} ${d}`)
  assert.ok(Math.abs((opening.left + opening.right) / 2 + along - doorsAt[0]) < 1e-9)
  // Each pane sits inside one of the drawn windows, under its transom.
  for (const { left, right } of panes) assert.ok(shopWindows.some(w => w.left <= along + left && w.right >= along + right), left)
  assert.ok(panes.length === 6 && Math.abs(glass.transom + sweetShop.sill - glazing.transom) < 0.02 && glass.high + sweetShop.sill <= glazing.top)
  // The room uses the height of the house for its floor, as residences.js does.
  const heights = entrances.map(([j]) => H(...ring[j])).sort((a, b) => a - b), median = heights[Math.floor(heights.length / 2)]
  assert.ok(Math.abs(median - ground) < 0.02, `${median} ${ground}`)
  for (let a = room.left; a <= room.right; a += 0.3) for (let d = room.front; d <= room.back; d += 0.3) assert.ok(H(...sweetShop.point(a, d)) < sweetShop.level - 0.04)
})

test('sharing a view against a shop wall keeps the visitor on the same side of it', () => {
  const s = { mode: 'walk', yaw: 0, pitch: 0, fov: 60, season: 1, timeOfDay: 'daytime', weather: 'clear', ...standingOpen }
  const player = walker(town, s, true, steps, H)
  for (const [shop, u, d] of [[milka, .705, .556], [apteka, 1.993, .464]]) {
    ;[s.x, s.z] = shop.point(u, d)
    assert.ok(shop.inside(s.x, s.z) && !player.start(s.x, s.z, 0).error)
    const link = shareWalk('https://example.test/', s, player)
    for (const hash of [new URL(link.text).hash, friendsWalk(s, player)]) {
      const { x, z } = readWalkLink(hash)
      const at = player.start(x, z, 25, false, true)
      assert.ok(shop.inside(at.x, at.z), hash)
      assert.ok(Math.hypot(at.x - s.x, at.z - s.z) < .002, hash)
    }
  }
})

test('an old six-decimal walk link just inside a wall lands a few centimetres away in the shop', () => {
  const player = walker(town, { ...standingOpen }, true, steps, H)
  const { x, z } = readWalkLink('#walk=61.115840,29.864753,0,0.00,60.00')
  assert.ok(player.start(x, z, 0).error)
  const at = player.start(x, z, 25, false, true)
  assert.ok(milka.inside(at.x, at.z))
  assert.ok(at.offset < .1)
  assert.ok(!player.start(at.x, at.z, 0).error)
})

test('both shops in house 7 stand on its own level, clear of the soil', () => {
  const [, ring] = town.buildings.find(([id]) => id === apteka.id), { entrances } = town.architecture[apteka.id]
  assert.equal(apteka.id, krasnoe.id)
  const front = elevations(ring, entrances).find(side => side.doors.length && Math.abs(side.angle - apteka.angle) < 1e-3)
  for (const [shop, { shell }] of [[apteka, aptekaPlan], [krasnoe, krasnoePlan]]) {
    const [x, z] = shop.point(-shop.along, 0)
    assert.ok(Math.hypot(x - front.x, z - front.z) < 0.02, `${x} ${z}`)
    assert.ok(shop.along >= 0 && shop.along + shell.right <= front.length + 0.01)
    const { left, right, front: near, back } = shop.room
    for (let a = left; a <= right; a += 0.25) for (let d = near; d <= back; d += 0.25)
      assert.ok(H(...shop.point(a, d)) < shop.level - 0.04, `soil in ${shop.title[1]} at ${a} ${d}`)
  }
  assert.ok(apteka.along + aptekaPlan.shell.right < krasnoe.along, 'the staircase is between them')
  // The bottom steps meet the yard.
  const first = aptekaPlan.treads.at(-1), foot = aptekaPlan.ground + first.top - H(...apteka.point(first.left - 0.1, -0.8))
  assert.ok(foot > 0 && foot < 0.45, foot)
  const kerb = krasnoe.level - H(...krasnoe.point(3.77, -krasnoePlan.step.far - 0.1))
  assert.ok(kerb > 0.05 && kerb < 0.45, kerb)
})

test('a point outside any wall comes back to the same place on the shop floor', () => {
  const shell = { left: -7, right: 9, front: 2, back: 12 }
  for (const [wall, x, d] of [['front', 4, 1], ['right', 10, 4], ['back', 4, 13], ['left', -8, 4]]) {
    const p = walls[wall].to(shell, x, d)
    assert.equal(p[1], 1)
    assert.deepEqual(wallPoint(shell, wall, ...p), [x, d], wall)
  }
})

test('nothing grows on a doorstep, and the grass beside it stays', () => {
  const walks = footpaths()
  for (const shop of openShops) for (const [line, width] of shop.doorsteps) walks.keepClear(line, width)
  const grows = (x, z) => {
    const rows = [x, 0, z, 0.3]
    walks.trim(rows)
    return rows.length > 0
  }
  for (const d of [0.1, 0.5, 1]) {
    for (const { shop, stop: [x, z] } of visits) {
      const spot = shop === milka ? shop.point(x + d, z) : shop.point(x, z - d)
      assert.ok(!grows(...spot), `${shop.title[1]} ${d}`)
    }
    assert.ok(!grows(...milka.point(4.95, milka.shell.back + d)), 'veranda')
    assert.ok(!grows(...powerHouse.point(powerHouse.shell.right + d, 2.75)), 'main porch')
  }
  assert.ok(grows(...milka.point(4.95, 0.55 - milka.shell.back)), 'in front of the farm')
  assert.ok(grows(...powerHouse.point(0.55, 2.75 - powerHouse.shell.right)), 'across the yard')
  for (const u of [krasnoePlan.step.left, 3.1, 4.4, krasnoePlan.step.right]) assert.ok(!grows(...krasnoe.point(u, -0.6)), String(u))
  assert.ok(grows(...krasnoe.point(1, -0.6)) && grows(...krasnoe.point(3.7, -2.5)) && grows(...apteka.point(5, -0.6)))
})

test('the paths up the hill can be walked from the yard', () => {
  const [x0, z0] = [242.4, 803], s = { x: x0, z: z0, mode: 'walk', yaw: 0, pitch: 0, season: 1, ...shut() }
  const p = walker(town, s, true, steps, H, [])
  p.reset()
  for (const [x, z] of [[240.4, 805.4], [234.4, 805], [229.2, 807.6], [227.6, 814], [226.4, 818.6], [227.6, 814], [229.2, 807.6], [234.4, 805], [240.2, 803], [239.4, 795.6], [235.4, 795.8]]) {
    let left = 260
    for (; left && Math.hypot(x - s.x, z - s.z) > 0.25; left--) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      p.step(0.05, 0, -1, false)
    }
    assert.ok(left, `stuck at ${s.x.toFixed(1)} ${s.z.toFixed(1)} on the way to ${x} ${z}`)
  }
})

test('both farm viewpoints on the card stand clear and look at the farm', () => {
  const place = places.find(p => p.id === 'milka'), s = { ...shut() }
  const player = walker(town, s, true, steps, H, [])
  for (const { walk, heading } of [place, place.otherWalk]) {
    assert.deepEqual(player.start(...walk, 0), { x: walk[0], z: walk[1] })
    const a = heading * Math.PI / 180
    const seen = Array.from({ length: 60 }, (_, i) => [walk[0] + i / 2 * Math.sin(a), walk[1] - i / 2 * Math.cos(a)])
    assert.ok(seen.some(([x, z]) => onMilka(x, z)), String(walk))
  }
})

class Batch {
  p = []
  vertices = []
  uv = []
  colours = []
  index = []
  face(points, colour, uv, order = [0, 1, 2, 0, 2, 3]) {
    if (uv) assert.ok(uv.every(Number.isFinite))
    for (const i of order) {
      const q = points[i]
      this.p.push(...(q.isVector3 ? q.toArray() : q))
    }
  }
  finish(parent) {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial())
    assert.ok(this.p.every(Number.isFinite))
    parent.add(mesh)
    return mesh
  }
}
const surface = (width, height) => new THREE.Texture({ width, height })
function frame(x, y, z, a) {
  const c = Math.cos(a), s = Math.sin(a), local = (u, v, w) => new THREE.Vector3(x + c * u - s * w, y + v, z + s * u + c * w)
  const on = (u, v, w) => { const p = local(u, 0, w); return p.setY(H(p.x, p.z) + v) }
  return { local, on, box() {}, laid() {}, lamp() {}, flood() {} }
}
function drawn({ id }) {
  const scene = new THREE.Scene(), shop = openShops.find(s => s.id === id)
  if (shop === milka) {
    const plants = { trees: [], shrubs: [], meadow: [], grass: [] }, rocks = []
    const update = milkaFarm({
      data: town, frame, H, scene, rod() {}, cable() {}, solid: new Batch(), tops: new Batch(), plants, cover() {},
      boulder: (...r) => rocks.push(r), surface, season: { value: new THREE.Vector3() }, Batch,
    })
    assert.ok(rocks.flat().every(Number.isFinite) && plants.meadow.every(Number.isFinite))
    return { scene, update, plants, rocks }
  }
}

test('both planks of each café veranda step meet the walk surface along their full run', () => {
  const { scene } = drawn(milka)
  const outside = scene.children.filter(object => object.isMesh)
  for (const mesh of outside) mesh.material.side = THREE.DoubleSide
  for (const { wall, left, right, near, far, top } of milkaPlan.steps) {
    if (wall !== 'back') continue
    for (const f of [0.25, 0.75]) for (const t of [0.02, 0.5, 0.98]) {
      const [x, z] = milka.point(-(left + (right - left) * f), milkaPlan.long + near + (far - near) * t)
      const y = milkaPlan.ground + top
      const ray = new THREE.Raycaster(new THREE.Vector3(x, y + 0.1, z), new THREE.Vector3(0, -1, 0))
      assert.ok(Math.abs(ray.intersectObjects(outside)[0]?.point.y - y) < 0.001)
    }
  }
})

function measure(shop, scene, update) {
  const root = scene.children.find(o => o.isGroup), state = { mode: 'walk', ...opened() }
  // The street can already have linked every exterior program when
  // the shelving and counters arrive. Watch for shared materials.
  const output = sceneOutput({}), lamps = roomLamps({}, output.prepare)
  output.attach(scene, lamps.added)
  const exterior = new Map()
  root.traverse(({ material }) => {
    if (material) for (const m of [material].flat()) exterior.set(m, m.customProgramCacheKey())
  })
  const [x, z] = shop.point(0, 0)
  assert.ok(Math.hypot(root.position.x - x, root.position.z - z) < 1e-6 && Math.abs(root.position.y - shop.level) < 1e-6)
  const far = root.position.clone().add(new THREE.Vector3(80, 0, 0))
  update(far, state)
  const before = root.children.length
  const street = root.position.clone().add(new THREE.Vector3(32, 0, 0))
  update(street, state)
  assert.equal(root.children.length, before, 'a passing walker does not build the shop in one frame')
  const look = (u, d) => {
    const [x, z] = shop.point(u, d)
    update(new THREE.Vector3(x, shop.level + 1.77, z), state)
  }
  const rear = () => look((shop.room.left + shop.room.right) / 2, shop.room.back + 5)
  rear()
  assert.equal(root.children.length, before, 'the road behind the shop leaves fitting to the queue')
  if (shop === milka) look(4.95, milkaPlan.long + 1.5) // veranda door in the back wall
  else look(shop.doors[0].middle, -1.5)
  assert.equal(root.children.length, before + 1, 'fitted on the approach')
  for (const [material, key] of exterior)
    assert.equal(material.customProgramCacheKey(), key, shop.title[1] + ' changes an exterior program on approach')
  const interior = root.children.at(-1)
  assert.ok(interior.visible)
  if (shop === umka) {
    const slats = interior.children.find(({ material }) =>
      material?.map?.image?.width === 64 && material.map.image.height === 256)
    assert.equal(slats?.geometry.attributes.position.count, 8, 'both clothing rails have a printed slat panel')
  }
  rear()
  assert.equal(interior.visible, shop === milka, 'only the café has rear glazing')
  look((shop.room.left + shop.room.right) / 2, shop.room.back - 0.25)
  assert.ok(interior.visible)
  update(far, state)
  assert.ok(!interior.visible)
  let meshes = 0, triangles = 0
  const matrix = new THREE.Matrix4(), { room } = shop
  interior.traverse(mesh => {
    if (!mesh.isMesh) return
    meshes++
    const { index, attributes: { position } } = mesh.geometry
    triangles += (index ?? position).count / 3 * (mesh.isInstancedMesh ? mesh.count : 1)
    const whole = new THREE.Box3().setFromBufferAttribute(position)
    for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
      if (mesh.isInstancedMesh) mesh.getMatrixAt(i, matrix)
      else matrix.identity()
      const { min, max } = whole.clone().applyMatrix4(matrix), pad = 0.32
      assert.ok(min.x > room.left - pad && max.x < room.right + pad && -max.z > room.front - 0.32 && -min.z < room.back + pad && min.y > -0.2 && max.y < Math.max(2.95, shop.ceiling(x, z) - shop.level + 0.1),
        `${shop.title[1]} ${i} ${min.toArray().map(v => v.toFixed(2))} ${max.toArray().map(v => v.toFixed(2))}`)
    }
  })
  return { meshes, triangles }
}

test('the shops are fitted on the approach, inside their walls, and light enough for a phone', () => {
  for (const { plan, draw } of shopFronts.slice(1)) {
    const scene = new THREE.Scene(), [ox, oz] = plan.point(-plan.along, 0), ground = plan.level - plan.sill
    const { local } = frame(ox, ground, oz, plan.angle), tops = []
    const update = draw({
      scene, surface, Batch, local, box() {}, rod() {}, porchLight() {}, terrace() {}, roof: { awning() {}, sheet() {}, face() {} }, angle: plan.angle, base: ground, ground,
      steps: { add: (p, angle, width, depth, top) => tops.push(top) },
    })
    // Two of them stand at the head of steps drawn with the house.
    assert.ok((tops.length || plan === apteka || plan === sweetShop) && tops.every(top => top > ground - 0.6 && top <= plan.level + 1e-9))
    const { meshes, triangles } = measure(plan, scene, update)
    assert.ok(meshes < ([volcano, apteka, krasnoe, sweetShop].includes(plan) ? 40 : 20) && triangles < 9e5, `${plan.title[1]}: ${meshes} meshes, ${triangles} triangles`)
  }
  const { scene, update, plants, rocks } = drawn(milka), { meshes, triangles } = measure(milka, scene, update)
  assert.ok(meshes < 20 && triangles < 9e5, `café: ${meshes} meshes, ${triangles} triangles`)
  for (const [shop, open] of [[everest, everestRoom], [gastronom, gastronomRoom]]) {
    const scene = new THREE.Scene(), { meshes, triangles } = measure(shop, scene, open({ scene, frame, surface, Batch }))
    // Each shape of pack is one mesh, and these shops stock nearly all of them.
    assert.ok(meshes < 32 && triangles < 9e5, `${shop.title[1]}: ${meshes} meshes, ${triangles} triangles`)
  }
  assert.ok(rocks.length > 120 && rocks.length < 260, rocks.length)
  assert.ok(plants.meadow.length / 4 < 4500, plants.meadow.length / 4)
})

test('prints never run off their sheet or over one another', () => {
  for (const { crops, size } of [pharmacyPrints, umkaPrints, { crops: umkaPrints.outCrops, size: umkaPrints.outSize }, milkaPrints, everestPrints, gastronomPrints, volcanoPrints, { crops: volcanoPrints.outCrops, size: volcanoPrints.outSize },
    aptekaPrints, { crops: aptekaPrints.outCrops, size: aptekaPrints.outSize }, krasnoePrints, { crops: krasnoePrints.outCrops, size: krasnoePrints.outSize }, sweetPrints, { crops: sweetPrints.outCrops, size: sweetPrints.outSize }]) {
    const boxes = Object.entries(crops)
    for (const [id, [x, y, w, h]] of boxes) {
      assert.ok(x >= 0 && y >= 0 && x + w <= size && y + h <= size, id)
      for (const [other, [a, b, c, d]] of boxes) if (other !== id)
        assert.ok(x >= a + c || a >= x + w || y >= b + d || b >= y + h, `${id} over ${other}`)
    }
  }
})
