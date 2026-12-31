import { popperId } from '../src/popperPlan.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { cards, classics } from '../src/classicRange.js'
import { carryView, foodHand } from '../src/carryHand.js'
import { programKind } from '../src/warmUp.js'
import { everestRoom } from '../src/everest.js'
import { everestShop } from '../src/everestPlan.js'
import { gastronomRoom } from '../src/gastronom.js'
import { gastronom } from '../src/gastronomPlan.js'
import { foodModel, foodPhotos } from '../src/foodModel.js'
import { isSkewer } from '../src/firePlan.js'
import { fishIds, isFish, rodId } from '../src/fishPlan.js'
import { again, count, dishIds, edible, fireIds, food, foodIds, fromFire, isDish, isFood, isRest, keeps, left, mealPose, mealTime, openTime, pinchAt, remainder, remains, roomFor, sealed, sealGrip, swallow } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { play } from '../src/gameMode.js'
import { forageSounds } from '../src/forageSound.js'
import { grocer } from '../src/grocer.js'
import { bonnet, grocerAngle, grocerBlocked, grocerLevel, grocerPoint, inGrocer, lot, openAllDay, shell } from '../src/grocerPlan.js'
import { flow } from '../src/liquid.js'
import { sloshing, vessel } from '../src/liquidPlan.js'
import { installMarket } from '../src/marketInterior.js'
import { matchingGifts, searchIndex } from '../src/mapLayout.js'
import { places } from '../src/places.js'
import { fixtures, inShop, shopBlocked } from '../src/marketPlan.js'
import { mushroomIds } from '../src/mushroomPlan.js'
import { partIds } from '../src/partPlan.js'
import { isRare, rareIds } from '../src/rarePlan.js'
import { heldItem, pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'
import { inSunShop, sunBlocked } from '../src/sunPlan.js'
import { installSunShop } from '../src/sunInterior.js'
import { trailWalker } from '../src/trailWalker.js'
import { volcanoShop } from '../src/volcano.js'
import { counter as volcanoCounter, ground as volcanoGround, volcano } from '../src/volcanoPlan.js'
import { aptekaShop } from '../src/apteka.js'
import { apteka } from '../src/aptekaPlan.js'
import { krasnoeShop } from '../src/krasnoe.js'
import { krasnoe } from '../src/krasnoePlan.js'
import { furnish as cafe } from '../src/milka.js'
import { angle as milkaAngle, corner as milkaCorner, ground as milkaGround, milka, room as milkaRoom, sill as milkaSill } from '../src/milkaPlan.js'
import { shopInside } from '../src/shopKit.js'
import { umkaShop } from '../src/umka.js'
import { umka } from '../src/umkaPlan.js'
import { surfaces } from '../src/surfaces.js'
import { drawnRooms } from '../src/rooms.js'
import { clearLine } from '../src/clearLine.js'
import { walker } from '../src/walk.js'
import { tossPlay } from '../src/toss.js'
import { readTown } from './townData.mjs'
import { sweetShopFront } from '../src/sweetShop.js'
import { sweetShop } from '../src/sweetShopPlan.js'
import { position, readPosition } from '../src/walkParty.js'
import { presents } from '../src/presents.js'
import { ropeId } from '../src/ropePlan.js'
import { discId } from '../src/sledPlan.js'
import { aimedWare, allStalls, restock, takeWare } from '../src/wares.js'
import { hookId, wireId } from '../src/strandTools.js'
import { dialId } from '../src/dialPlan.js'
import { mapperId } from '../src/mapperPlan.js'
import { deckId, tapeIds } from '../src/tapeList.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

const surface = () => new T.Texture(), all = { mode: 'walk', sunSwing: 0, sunLift: 0, everestSwing: 0, gastronomSwing: 0, volcanoSwing: 0, aptekaSwing: 0, krasnoeSwing: 0, sweetShopSwing: 0, umkaSwing: 0, milkaYardSwing: 0, milkaVerandaSwing: 0, ...openAllDay }
class Batch {
  p = []
  face(points, colour, uv, order = [0, 1, 2, 0, 2, 3]) { for (const i of order) this.p.push(...points[i]) }
  finish(parent) {
    const mesh = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(this.p, 3)), new T.MeshBasicMaterial())
    parent.add(mesh)
    return mesh
  }
}
// Build a shop and find its register among the ones that were there before.
function open(build, [x, z] = []) {
  const known = allStalls(), scene = new T.Scene(), update = build(scene)
  // Stand at eye height on this shop's floor, including the hillside shops.
  const at = x === undefined ? scene.children[0].position.clone() : new T.Vector3(x, update.furnish.at.position.y + 1.77, z)
  const show = time => {
    update(at, { x: at.x, z: at.z, ...all }, time)
    scene.updateMatrixWorld(true)
  }
  show(0)
  return { scene, show, stalls: allStalls().filter(shop => !known.includes(shop)) }
}
const middle = grocerPoint(shell.width / 2, shell.depth / 2), a = grocerAngle - Math.PI
const local = (u, y, w) => new T.Vector3(middle[0] + Math.cos(a) * u - Math.sin(a) * w, lot.level + y, middle[1] + Math.sin(a) * u + Math.cos(a) * w)
const frame = (x, y, z, turn) => ({ local: (u, v, w) => new T.Vector3(x + Math.cos(turn) * u - Math.sin(turn) * w, y + v, z + Math.sin(turn) * u + Math.cos(turn) * w) })
const [cornerX, cornerZ] = volcano.point(0, 0), volcanoCorner = [cornerX, volcanoGround, cornerZ]
// Shops in a block of flats are measured from the corner of the house.
const inHouse = (draw, plan) => {
  const [x, z] = plan.point(-plan.along, 0), ground = plan.level - plan.sill
  return { ...open(scene => draw({ scene, surface, Batch, local: frame(x, ground, z, plan.angle).local, box() {}, rod() {}, porchLight() {}, terrace() {}, roof: { awning() {} }, steps: { add() {} }, angle: plan.angle, base: ground, ground }), plan.point((plan.room.left + plan.room.right) / 2, (plan.room.front + plan.room.back) / 2)), inside: plan.inside, blocked: (x, z) => plan.blocked(x, z, all) }
}
const shops = {
  apteka: inHouse(aptekaShop, apteka),
  krasnoe: inHouse(krasnoeShop, krasnoe),
  sweetShop: inHouse(sweetShopFront, sweetShop),
  umka: inHouse(umkaShop, umka),
  milka: {
    ...open(scene => shopInside({ scene, local: frame(milkaCorner[0], milkaGround, milkaCorner[1], milkaAngle).local, angle: milkaAngle },
      { along: 0, sill: milkaSill, room: milkaRoom, doors: milka.doors }, 0xffffff, group => cafe(group, surface, new T.MeshBasicMaterial()), [[1, 1, 0, 1, 1, 0]]).update),
    inside: milka.inside, blocked: (x, z) => milka.blocked(x, z, all),
  },
  market: { ...open(scene => installMarket(scene, surface, new T.Texture(), { lemonade: new T.Texture(), korochki: new T.Texture() })), inside: inShop, blocked: (x, z) => shopBlocked(x, z, all) },
  sun: { ...open(scene => installSunShop(scene, surface)), inside: inSunShop, blocked: (x, z, shop) => sunBlocked(x, z, all, shop?.parent.position.y > 0) },
  everest: { ...open(scene => everestRoom({ scene, frame, surface, Batch })), inside: everestShop.inside, blocked: (x, z) => everestShop.blocked(x, z, all) },
  gastronom: { ...open(scene => gastronomRoom({ scene, frame, surface, Batch })), inside: gastronom.inside, blocked: (x, z) => gastronom.blocked(x, z, all) },
  volcano: { ...open(scene => volcanoShop({ scene, surface, Batch, local: frame(...volcanoCorner, volcano.angle).local, box() {}, rod() {}, porchLight() {}, roof: { awning() {} }, steps: { add() {} }, angle: volcano.angle, base: volcanoGround, ground: volcanoGround })), inside: volcano.inside, blocked: (x, z) => volcano.blocked(x, z, all) },
  grocer: { ...open(scene => grocer({ shop: { local, box() {} }, scene, surface, Batch })), inside: inGrocer, blocked: (x, z) => grocerBlocked(x, z, all) },
}
const world = (shop, g) => new T.Vector3(g.x, g.y, g.z).applyMatrix4(shop.parent.matrixWorld)

function aimAt(shop, from, to) {
  const eye = world(shop, new T.Vector3(...from)), at = world(shop, new T.Vector3(...to))
  const dx = eye.x - at.x, dz = eye.z - at.z
  return aimedWare(eye, Math.atan2(dx, dz), Math.atan2(eye.y - at.y, Math.hypot(dx, dz)))?.ware
}

for (const [name, counter, count] of [['grocer', bonnet, 5], ['volcano', volcanoCounter, 4]]) {
  test(`the ${name} counter leaves the top of each pastry stack clear`, () => {
    const { scene, stalls: [shop] } = shops[name]
    const onTop = shop.goods.filter(g => g.id && g.y > .94 && g.x > counter.left && g.x < counter.right
      && -g.z > counter.front && -g.z < counter.back && (name === 'grocer' || ['pirozhok', 'vatrushka', 'bulochka', 'sloyka'].includes(g.id)))
    const stacks = onTop.filter(g => !onTop.some(t => t.y > g.y && Math.abs(t.x - g.x) < .06 && Math.abs(t.z - g.z) < .06))
    assert.equal(stacks.length, count)
    const index = surfaces(scene)
    index.prepare(Infinity)
    const rooms = drawnRooms(index), down = new T.Vector3(0, -1, 0)
    // Sample the sides too, where a till or carton can cut into the food.
    for (const g of stacks) for (const side of [-1, 0, 1]) {
      const from = new T.Vector3(g.x + side * (g.pick ? .04 : .09), 1.55, g.z)
      const top = g.pick ? g.pick(from, down) : from.y - g.y - g.h
      const hit = rooms.touch({}, ...world(shop, from).toArray(), 0, -1, 0, 1)
      assert.ok(Math.abs(hit?.distance - top) < .0005, `${g.id} at ${from.x}: saw ${hit?.distance} before ${top}`)
    }
  })
}

test('the grocer sells the visible soda even when its label faces the other way', () => {
  const [shop] = shops.grocer.stalls
  assert.equal(aimAt(shop, [11.00843, 1.1, -2.42435], [11.1978, .48576, -.90824])?.id, 'kremsoda')
  assert.equal(aimAt(shop, [10.29034, 1.77, -2.40965], [11.28341, .49387, -.90251])?.id, 'sayany')
})

test('a shopper can take the bubble bottle visible from the other side of the Umka display', () => {
  const [shop] = shops.umka.stalls
  assert.equal(aimAt(shop, [5.21798, 1.77, -5.85427], [5.89116, 1.01601, -4.94692])?.id, 'puzyri')
})

test('aiming through gaps in the upper Solnyshko toys selects the truck color or rings in sight', () => {
  const shop = shops.sun.stalls.find(s => s.goods.some(g => g.id === 'truck-purple'))
  const buy = (from, to) => aimAt(shop, from, to)?.id
  assert.equal(buy([4.31042, 1.77, -4.20393], [3.71333, .8693, -5.18686]), 'truck-purple')
  assert.equal(buy([2.0888, 1.1, -4.5193], [1.5329, .9151, -5.4345]), 'truck-yellow')
  assert.equal(buy([2.94064, 1.77, -4.10719], [2.96807, .94183, -5.43452]), 'truck-purple')
  assert.equal(buy([2.73394, 1.1, -.63045], [4.02593, 1.01085, -1.01767]), 'pyramid')
  assert.equal(buy([3.00479, 1.77, -3.95849], [3.47219, 1.2611, -5.46725]), 'pyramid')
  // Just below the firecracker tray the cab is visible through the glass.
  const from = [3.298756, 1.77, -4.308572]
  assert.equal(buy(from, [3.5257, .897225, -5.152791]), 'truck-purple')
  assert.equal(buy(from, [3.5257, 1.18, -5.11]), undefined)
  // A direct hit on the poppers still leaves the till action in charge.
  assert.equal(buy([3.198, 1.1, -4.07], [3.198, 1.18, -5.11]), undefined)
})

test('a crouching shopper picks the nesting doll in sight at Umka', () => {
  const [shop] = shops.umka.stalls
  const doll = aimAt(shop, [1.14466, 1.1, -2.29953], [.26281, .69345, -2.73152])
  assert.equal(doll?.id, 'matryoshka')
  assert.ok(Math.abs(doll.z + 2.775) < .001)
})

test('the trucks, bears and stacking rings fit between the Solnyshko toy shelves', t => {
  const { scene, stalls } = shops.sun
  const shop = stalls.find(s => s.goods.some(g => g.id === 'teddy'))
  const toys = shop.goods.filter(g => g.x < 2.68 && g.z < -7.8 && /^(teddy|truck|pyramid)/.test(g.id))
  assert.equal(toys.length, 15)
  const index = surfaces(scene)
  index.prepare(Infinity)
  const rooms = drawnRooms(index)
  t.after(() => { for (const g of toys) g.take(false) })
  for (const g of toys) g.take(true)
  for (const g of toys) {
    const at = world(shop, g)
    const above = rooms.touch({}, ...at.toArray(), 0, 1, 0, 1)
    const below = rooms.touch({}, ...at.toArray(), 0, -1, 0, 1)
    assert.ok(above?.distance >= g.h, `${g.id} hits the shelf above`)
    assert.ok(Math.abs(below?.distance - g.h) < .002, `${g.id} needs to sit on its shelf`)
  }
})

test('the slanted rails at Solnyshko clear the tilted heels of both kinds of bread', t => {
  const { scene, stalls } = shops.sun
  const shop = stalls.find(s => s.goods.some(g => g.id === 'nareznoy'))
  const loaves = shop.goods.filter(g => g.bounds && (g.id === 'nareznoy' || g.id === 'darnitsky'))
  assert.equal(loaves.length, 48)
  const index = surfaces(scene)
  index.prepare(Infinity)
  const rooms = drawnRooms(index), back = new T.Vector3(0, 0, -1).transformDirection(shop.parent.matrixWorld)
  // Empty the bins to measure the rails behind the loaves.
  t.after(() => { for (const g of loaves) g.take(false) })
  for (const g of loaves) g.take(true)
  for (const g of loaves) {
    const from = new T.Vector3(g.x, g.y + .074, g.z + .17)
    const rail = rooms.touch({}, ...world(shop, from).toArray(), ...back.toArray(), .5)
    assert.ok(rail?.distance > from.z - g.bounds.min.z, `${g.id} at ${g.x} overlaps its rail`)
  }
})

test('a shopper behind the till cannot pick groceries through the chair or cashier', () => {
  const [shop] = shops.market.stalls
  assert.equal(aimAt(shop, [2.30146, 1.1, -7.379338], [2.747677, 1.122592, -6.520174])?.id, undefined)
  assert.equal(aimAt(shop, [2.296498, 1.77, -6.761526], [2.821436, 1.539192, -6.280641])?.id, undefined)
})

test('a scanning arm covers the tea and turning away uncovers the milk at the same till', () => {
  const { stalls: [shop], show } = shops.market
  const behind = (x, z, yaw, pitch) => aimedWare(world(shop, { x, y: 1.77, z }), yaw, pitch)?.ware.id
  const tea = () => behind(2.288123, -7.21, -1.768988, .328741)
  const milk = () => behind(2.510023, -7.131, -1.752446, .318154)
  try {
    for (const time of [0, 2.4, 4.8]) {
      show(time)
      assert.equal(tea(), time === 2.4 ? undefined : 'slon')
      assert.equal(milk(), time === 2.4 ? 'treugolnik' : undefined)
    }
  } finally {
    show(0)
  }
})

test('a shopper can reach a tomato past the curved side of an onion', () => {
  const [shop] = shops.market.stalls
  for (const shift of [-.04, 0, .04]) {
    const tomato = aimAt(shop, [4.471582 + shift, 1.77, -2.396256], [6.099749, .920246, -2.631518])
    assert.equal(tomato?.id, 'tomato')
  }
  // From a crouch the closest box covers the tomato one place along.
  const beside = aimAt(shop, [4.81047, 1.1, -2.589217], [6.271419, .945989, -2.640809])
  assert.equal(beside?.id, 'tomato')
  assert.ok(Math.abs(beside.x - 6.271419) < beside.w)
})

test('a glancing view of a supermarket carton picks its own flavor, row and cap', () => {
  const [shop] = shops.market.stalls
  const carton = aimAt(shop, [15.230276, 1.77, -6.134003], [14.619434, .842988, -6.320654])
  assert.equal(carton?.id, 'juice-village')
  const cookies = aimAt(shop, [8.442913, 1.1, -7.798573], [8.86518, .637555, -6.357122])
  assert.equal(cookies?.id, 'sweets-vanilla')
  assert.ok(Math.abs(cookies.z + 6.45678) < .001)
  const down = new T.Vector3(0, -1, 0)
  const cap = carton.pick(new T.Vector3(carton.x + .008, carton.y + .2, carton.z), down)
  assert.ok(Math.abs(cap - (.2 - carton.h - .0175)) < .0001)
})

test('the supermarket crosshair follows the edges of crisp bags, dip jars and hanging snacks', () => {
  const [shop] = shops.market.stalls
  const crisps = aimAt(shop, [10.557761, 1.1, -12.233655], [11.413231, .662821, -13.12234])
  const dip = aimAt(shop, [10.516821, 1.77, -11.887605], [11.333557, 1.60567, -11.555898])
  const garlic = aimAt(shop, [15.668623, 1.1, -11.225811], [16.221509, 2.057343, -11.363211])
  const water = aimAt(shop, [15.024366, 1.77, -9.209194], [16.229904, 1.120508, -8.52878])
  assert.deepEqual([crisps?.id, dip?.id, garlic?.id, water?.id], ['chips-classic', 'dip-ranch', 'hanging-garlic', 'borjomi'])
})

test('a slanting view of the lemonade and crouton rows selects the flavour on display', () => {
  const [shop] = shops.market.stalls
  const pear = aimAt(shop, [10.444329, 1.77, -5.27708], [9.065728, .68696, -5.894521])
  const buratino = aimAt(shop, [9.962859, 1.77, -4.957487], [9.299467, 1.847323, -5.900003])
  const curry = aimAt(shop, [10.882955, 1.1, -5.300679], [11.307301, .616435, -6.877111])
  assert.deepEqual([pear?.id, buratino?.id, curry?.id], ['dushes', 'chernoburatino', 'korochki'])
})

test('the open space above a triangular milk carton leaves the bottle behind it in reach', () => {
  const [shop] = shops.market.stalls
  const glass = aimAt(shop, [2.921354, 1.77, -15.659927], [1.97672, 1.93985, -16.45027])
  assert.equal(glass?.id, 'steklo')
  const milk = aimAt(shop, [1.389444, 1.1, -15.720839], [.423472, 1.247649, -16.478504])
  assert.equal(milk?.id, 'treugolnik')
  assert.ok(Math.abs(milk.x - .39151) < .001)
})

test('a milk bottle, a tub and a row of tins leave their neighbours visible at the edges', () => {
  const [market] = shops.market.stalls
  const triangle = aimAt(market, [1.928119, 1.77, -15.506373], [.600991, 1.19826, -16.444014])
  assert.equal(triangle?.id, 'treugolnik')
  const tub = aimAt(market, [7.971582, 1.1, -15.298785], [7.643599, 1.006, -16.613494])
  assert.equal(tub?.id, 'chudo')
  assert.ok(Math.abs(tub.z + 16.57242) < .001)

  const [sun] = shops.sun.stalls
  const kvass = aimAt(sun, [.839381, 1.1, -6.77188], [1.26692, .322551, -7.916996])
  assert.equal(kvass?.id, 'nikola')
  assert.ok(Math.abs(kvass.x - 1.28281) < .001)
  const tin = aimAt(sun, [3.043279, 1.77, -6.181813], [2.929374, 1.19982, -7.819332])
  assert.equal(tin?.id, 'sgush')
  assert.ok(Math.abs(tin.y - 1.1585) < .001)
})

test('the pharmacy glass shoulders leave the other mineral water in reach from either side', () => {
  const [shop] = shops.apteka.stalls
  const left = aimAt(shop, [1.971929, 1.77, -2.448558], [.335688, .795191, -1.704513])
  const right = aimAt(shop, [1.926681, 1.1, -.911597], [.340386, .781992, -1.757555])
  assert.deepEqual([left?.id, right?.id], ['ess4', 'narzan'])
})

test('empty corners of round tins and crimped snack packets do not cover the next product', () => {
  const [shop] = shops.krasnoe.stalls
  const corn = aimAt(shop, [1.245813, 1.1, -6.754252], [.923326, .97567, -7.465612])
  const squid = aimAt(shop, [3.492826, 1.77, -4.183912], [2.941505, 1.025653, -5.027456])
  const seeds = aimAt(shop, [3.504206, 1.1, -4.617003], [2.903147, .67213, -4.972053])
  assert.deepEqual([corn?.id, squid?.id, seeds?.id], ['kukuruza', 'kalmar', 'semechki'])
})

test('the supermarket bread rack shows every loaf and ring in front of the wood', () => {
  const { scene, stalls: [shop] } = shops.market
  const rack = fixtures.find(f => f.kind === 'bakery'), index = surfaces(scene)
  index.prepare(Infinity)
  const rooms = drawnRooms(index), along = new T.Vector3(1, 0, 0)
  const direction = along.clone().transformDirection(shop.parent.matrixWorld)
  const baked = shop.goods.filter(g => g.pick && Math.abs(g.x - rack.x) < rack.width / 2 && Math.abs(g.z + rack.d) < rack.depth / 2)
  assert.equal(baked.length, 175)
  for (const g of baked) {
    // Look straight into the bin, a little to one side of a ring's hole.
    const ring = g.id === 'bublik'
    const from = new T.Vector3(rack.x - 1.13, g.y - .017, g.z + (ring ? .054 : 0))
    const eye = world(shop, from), crust = g.pick(from, along)
    const front = rooms.touch({}, ...eye.toArray(), ...direction.toArray(), 1.5)
    assert.ok(Math.abs(front?.distance - crust) < .0005, `${g.id} at ${g.z}: saw ${front?.distance} before ${crust}`)
  }
})

test('aiming through a bread ring or a wooden shelf cannot buy a hidden loaf', () => {
  const [shop] = shops.market.stalls
  const aim = (from, to) => aimAt(shop, from, to)?.id
  // The first bin is visible when crouched. Standing, the next shelf
  // cuts across the same loaf. A slanting view clips the side divider.
  const loaf = [23.51, .549, -8.923]
  assert.equal(aim([22.38, 1.1, -8.923], loaf), 'nareznoy')
  assert.equal(aim([22.38, 1.77, -8.923], loaf), undefined)
  assert.equal(aim([22.38, 1.1, -8.64], [23.51, .523, -8.8685]), undefined)
  assert.equal(aim([22.38, 1.1, -8.643], [23.51, .523, -8.869]), 'nareznoy')
  // At this angle the hole in a ring lines up with a different bin.
  assert.notEqual(aim([22.63325, 1.1, -10.71467], [23.66073, .89667, -11.98022]), 'nareznoy')
  // Aim assistance can reach the exposed edge below when standing, but
  // the same spot on the floor gives no view of the higher bin from below.
  assert.equal(aim([23, 1.77, -9.128], [23.51, .549, -9.128]), 'kirpich')
  assert.equal(aim([23, 1.1, -9.128], [23.51, 2.081, -9.128]), undefined)
})

test('aiming between sugar roosters reaches the vitamin pack behind them', () => {
  const [shop] = shops.sweetShop.stalls
  const pack = aimAt(shop, [7.34793, 1.1, -5.05873], [6.30401, 1.14834, -5.94937])
  assert.equal(pack?.id, 'askorbinka')
})

test('the lollipop sticks at Umka select their own sweet and leave gaps to the bubbles', () => {
  const [shop] = shops.umka.stalls
  const bottle = aimAt(shop, [3.97225, 1.77, -4.37035], [5.89374, 1.00614, -4.98296])
  assert.equal(bottle?.id, 'puzyri')
  assert.ok(Math.abs(bottle.x - 5.9) < .001 && Math.abs(bottle.z + 4.997) < .001)
  const stick = aimAt(shop, [4.23706, 1.77, -4.28869], [5.69648, 1.09025, -4.98033])
  assert.equal(stick?.id, 'ledenets')
  assert.ok(Math.abs(stick.x - 5.71904) < .001)
})

test('each bottle of bubbles has a solid body and an open loop on the wand', () => {
  const [shop] = shops.umka.stalls
  const bottles = shop.goods.filter(g => g.id === 'puzyri')
  assert.equal(bottles.length, 6)
  const look = new T.Vector3(0, 0, -1)
  for (const g of bottles) {
    const hit = (dx, y) => g.pick(new T.Vector3(g.x + dx, y, g.z + .2), look)
    assert.ok(hit(0, .98) < .2)
    assert.ok(hit(0, 1.013) < .2)
    assert.ok(hit(.0132, 1.0562) < .2)
    assert.equal(hit(0, 1.0562), Infinity)
  }
})

test('a crouching shopper buys the visible handful across the sloping sweet trays', () => {
  const [shop] = shops.sweetShop.stalls
  const aim = (x, z, u, y, v) => aimAt(shop, [x, 1.1, z], [u, y, v])
  // Below the front lip, through a gap in the next pile, then across two
  // handfuls of the same gingerbread. Only the back one is under the pointer.
  assert.equal(aim(3.15527, -4.12493, 3.61813, .89665, -3.63201)?.id, 'pastila')
  assert.equal(aim(3.07805, -3.9576, 3.94492, 1.00221, -3.39596)?.id, 'sushki')
  const gingerbread = aim(9.2043, -4.9566, 10.00753, .87917, -5.90743)
  assert.equal(gingerbread?.id, 'pryanik')
  assert.ok(gingerbread.x > 10)
})

test('at Umka a player can retrieve a rocket from the toy shelf, but not through the shelf or the keeper', () => {
  const index = surfaces(shops.umka.scene)
  index.prepare(Infinity)
  const rooms = drawnRooms(index)
  const s = { ...all, jump: 0, crouch: 0, bob: 0, season: 1 }
  const player = walker(readTown(), s, true, () => umka.level)
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  function target([u, d], [a, b, h]) {
    ;[s.x, s.z] = umka.point(u, d)
    const [x, z] = umka.point(a, b), y = umka.level + h
    const eye = umka.level + 1.77, dx = x - s.x, dy = y + .044 - eye, dz = z - s.z
    const distance = Math.hypot(dx, dy, dz)
    s.yaw = Math.atan2(-dx, -dz)
    s.pitch = Math.atan2(-dy, Math.hypot(dx, dz))
    const items = new Map([[1, { k: 'rockets', x, y, z, a: 0 }]])
    const toss = tossPlay({ s, bag, player, rooms, drops: () => items, hold() {} })
    toss.step(.02)
    assert.ok(toss.solid.seen(s.x, eye, s.z, dx / distance, dy / distance, dz / distance, 2.6))
    assert.ok(!clearLine(player.wallAt, s, { x, z }, eye, y))
    return toss.aimed()
  }
  const aisle = [1.095, 2.006]
  assert.equal(target(aisle, [.38, 1.726, .52]), 1)
  assert.equal(target(aisle, [.15, 1.726, .07]), undefined)
  assert.equal(target([3.89, 5.78], [5.32, 5.85, 1.12]), undefined)
})

test('a soda machine pours another glass after a short wait', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const [shop] = shops.gastronom.stalls, machines = shop.goods.filter(g => g.refill)
  assert.deepEqual(machines.map(g => g.id), ['gazirovka', 'gazirovka'])
  for (const ware of machines) {
    takeWare({ ware, shop })
    assert.ok(ware.gone)
    t.mock.timers.tick(ware.refill * 1000 - 1)
    assert.ok(ware.gone, 'it takes its time')
    t.mock.timers.tick(1)
    assert.ok(!ware.gone)
  }
  assert.ok(!shop.taken, 'nothing is missing from the shelves')
})

// A paper plane is folded from a page, and party poppers are free at the till with the fireworks.
const found = ['thermos', 'flask-tea', 'whistle', 'sanki', 'samolyotik', popperId, ...mushroomIds, ...fishIds, ...partIds, ...rareIds, deckId, mapperId, dialId, hookId, wireId, ...tapeIds]
const toys = ['blow', 'soap', 'squirt', 'pop']
test('the menu holds what can be eaten, cooked or played with', () => {
  assert.equal(new Set(foodIds).size, foodIds.length)
  for (const id of foodIds) {
    const { name, ask, way, portions, price } = food(id)
    assert.ok(name.every(Boolean) && ask.every(Boolean), id)
    assert.ok(edible(id) ? mealTime[way] > swallow[way] : ['cook', 'play', 'rest', 'look', 'fish', 'sled', 'tie', 'rocket', 'deck', 'tape', 'map', 'dial', 'strand'].includes(way), id)
    // The thermos holds six cups, and the last portion is the thermos itself.
    assert.ok(toys.includes(way) ? portions === 1 : way === 'fold' ? portions === 12 : portions >= (edible(id) ? 3 : 1) && portions - keeps(id) <= 6, `${id}: ${portions}`)
    // What is made at home has no price, nor has an empty bottle, and everything in a shop has one.
    assert.ok(isDish(id) || fromFire(id) || isRest(id) || found.includes(id) ? price === 0 : price > 5 && price < 900, `${id} for ${price}`)
  }
  for (const id of ['maslo', 'sol', 'shampan', 'hozmylo', 'lotos', 'rockets', 'lens', 'berries', 'petards', ...Object.keys(classics.wine), undefined, null]) assert.ok(!isFood(id), String(id))
  for (const id of ['borodinsky', 'nareznoy', 'bublik']) assert.equal(food(id).price, cards[id][2])
  assert.equal(food('alenka').price, Object.values(classics).find(range => range.alenka).alenka[2])
  // Bites are counted as one number, with the last of them in the open one.
  assert.deepEqual([[4, 1, 4], [5, 2, 1], [8, 2, 4], [1, 1, 1], [0, 0, 0]].map(([n]) => [n, count('alenka', n), left('alenka', n)]),
    [[4, 1, 4], [5, 2, 1], [8, 2, 4], [1, 1, 1], [0, 0, 0]])
})

test('everything on the menu is within reach of a shopper', () => {
  const sold = new Set()
  for (const [name, { stalls, inside, blocked }] of Object.entries(shops)) {
    const offered = new Map(), found = new Set()
    for (const shop of stalls) for (const g of shop.goods) if (g.id) offered.set(g.id, [...offered.get(g.id) ?? [], [shop, g]])
    for (const [id, list] of offered) {
      search: for (const [shop, g] of list) {
        const p = world(shop, g), floor = new T.Vector3().setFromMatrixPosition(shop.parent.matrixWorld).y
        for (let far = .6; far < 4; far += .2) for (let turn = 0; turn < 24; turn++) {
          const x = p.x + far * Math.sin(turn * Math.PI / 12), z = p.z + far * Math.cos(turn * Math.PI / 12), y = floor + 1.77
          if (!inside(x, z) || blocked(x, z, shop)) continue
          const aim = aimedWare({ x, y, z }, Math.atan2(x - p.x, z - p.z), Math.atan2(y - p.y, Math.hypot(x - p.x, z - p.z)))
          if (aim?.ware.id !== id) continue
          found.add(id)
          break search
        }
      }
    }
    assert.deepEqual([...offered.keys()].filter(id => !found.has(id)), [], `${name}: out of reach`)
    for (const id of found) sold.add(id)
  }
  assert.deepEqual(foodIds.filter(id => !isRest(id) && !sold.has(id)).sort(), [...dishIds, ...fireIds, ...found].sort(), 'only what is cooked at home or on a campfire, or found, is not for sale')
})

test('toys and the café table can be reached from wherever there is room to stand', () => {
  const least = { umka: 45, milka: 27, everest: 12 }, fresh = new Set([...'myach tarelka nevalyashka yula puzyri pistolet ledenets istochnik bulochka stakan kalitka uha chernichnik slivochnaya mors travyanoy'.split(' ')])
  for (const name of Object.keys(least)) {
    const { stalls, inside, blocked } = shops[name], poor = []
    let seen = 0
    for (const shop of stalls) for (const g of shop.goods) {
      if (!g.id || !fresh.has(g.id) || (name === 'everest' && !g.sin)) continue
      seen++
      const p = world(shop, g), y = new T.Vector3().setFromMatrixPosition(shop.parent.matrixWorld).y + 1.77
      const front = new T.Vector3(g.sin, 0, g.cos).transformDirection(shop.parent.matrixWorld)
      let spots = 0, good = 0
      for (let far = .6; far < (name === 'everest' ? 3.2 : 1.7); far += .15) for (let turn = 0; turn < 48; turn++) {
        const x = p.x + far * Math.sin(turn * Math.PI / 24), z = p.z + far * Math.cos(turn * Math.PI / 24)
        if (!inside(x, z) || blocked(x, z) || (!g.open && (p.x - x) * front.x + (p.z - z) * front.z > -.4 * far)) continue
        spots++
        const aim = aimedWare({ x, y, z }, Math.atan2(x - p.x, z - p.z), Math.atan2(y - p.y, Math.hypot(x - p.x, z - p.z)))
        // A neighbour of the same kind in front of it is as good.
        if (aim?.ware.id === g.id) good++
      }
      if (!spots || good < .4 * spots) poor.push(`${g.id} ${good} of ${spots}`)
    }
    assert.deepEqual(poor, [], name)
    assert.ok(seen >= least[name], `${name}: ${seen}`)
  }
})

test('no shop has as many kinds of sweets as the long counter at Yubileynaya 1', () => {
  const kinds = ([shop]) => new Set(shop.goods.map(g => g.id).filter(id => id in classics.candy || id in classics.treats || id === 'petushok'))
  const here = kinds(shops.sweetShop.stalls)
  for (const id of ['petushok', ...Object.keys(classics.treats), 'mishka', 'korovka', 'alenka', 'ptichka', 'zefir', 'halva']) assert.ok(here.has(id), id)
  assert.ok(here.size > 34, here.size)
  for (const [name, { stalls }] of Object.entries(shops)) if (name !== 'sweetShop') assert.ok(kinds(stalls).size < here.size - 14, name)
})

test('a bought pack leaves the shelf and is back after the shopper has gone', () => {
  for (const [name, { stalls }] of Object.entries(shops)) {
    const [shop] = stalls, at = new T.Vector3().setFromMatrixPosition(shop.parent.matrixWorld)
    // The hostess of the café brings more by herself.
    const ware = shop.goods.find(g => g.id && g.take && !g.refill)
    if (!ware) { assert.equal(name, 'milka'); continue }
    const drawn = () => {
      // Sales collapse individual instances or the triangles of a shaped
      // item and its print in a shared mesh.
      let visible = 0
      shop.parent.traverse(o => {
        if (o.isInstancedMesh) {
          const a = o.instanceMatrix.array
          for (let i = 0; i < a.length; i++) if (i % 16 < 12 && a[i] !== 0) visible++
        } else if (o.isMesh && o.geometry.index) {
          const a = o.geometry.index.array
          for (let i = 0; i < a.length; i += 3)
            if (a[i] !== a[i + 1] && a[i + 1] !== a[i + 2] && a[i] !== a[i + 2]) visible++
        }
      })
      return visible
    }
    const full = drawn()
    takeWare({ ware, shop })
    assert.ok(ware.gone && drawn() < full, `${name}: it is still drawn`)
    takeWare({ ware, shop })
    restock({ x: at.x + 20, z: at.z })
    assert.ok(ware.gone, 'not while they are nearby')
    restock({ x: at.x + 60, z: at.z })
    assert.ok(!ware.gone && drawn() === full, `${name}: the shelf is full again`)
  }
})

const memory = (text = null) => ({ getItem: () => text, setItem(_, value) { text = value }, get text() { return text } })
function shopper(id, saved = memory()) {
  const bag = pocket(() => {}, () => saved, null), s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, season: 1 }
  const player = { surface: () => 0, climbing: false, onRoof: false, snowGround: () => 0 }
  const snow = snowPlay(s, player, () => {}, true), heard = [], tasted = [], shelf = { goods: [], parent: new T.Group() }
  let ware = { id, price: food(id).price }
  const meals = foodPlay({
    s, player, bag, inside: () => s.x < 10, sound: kind => heard.push(kind), tasted: kind => tasted.push(kind),
    aim: () => ware && { ware, shop: shelf },
    hold(item) {
      snow.takeInHand(item)
      meals.held()
    },
  })
  const run = time => { for (let t = 0; t < time - 1e-9; t += .05) meals.step(.05) }
  return { s, bag, player, snow, meals, heard, tasted, run, saved, look: next => { ware = next && { id: next, price: food(next).price } } }
}

test('only food eaten by the bite needs a snack view, through its last portion', () => {
  const { bag, meals } = shopper('stakan')
  const { hasSnack } = meals
  assert.equal(hasSnack(), false)
  bag.buyFood('pepsi')
  assert.equal(hasSnack(), false)
  bag.buyFood('stakan', 1)
  assert.equal(hasSnack(), true)
  bag.usePortion('stakan', true)
  assert.equal(hasSnack(), false)
})

test('both names on each gift lead to precisely the shops that display it', () => {
  const find = searchIndex(places, [])
  const stands = { umka: shops.umka, sunshop: shops.sun, 'sweet-shop': shops.sweetShop }
  for (const [id, gift] of Object.entries(presents)) {
    const sellers = Object.keys(stands).filter(p =>
      stands[p].stalls.some(shop => shop.goods.some(g => g.id === id)))
    assert.ok(sellers.length, id)
    for (const name of gift.name) {
      assert.deepEqual(find(name).map(p => p.id).sort(), sellers.sort(), name)
      for (const seller of sellers) assert.deepEqual(matchingGifts(seller, name), [gift], name)
    }
  }
})

test('buy the exact toy or bunch on display, keep its colour and leave its neighbours alone', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const seen = new Set()
  for (const name of ['umka', 'sun', 'sweetShop']) for (const shop of shops[name].stalls) {
    const at = new T.Vector3().setFromMatrixPosition(shop.parent.matrixWorld)
    const items = shop.goods.filter(g => presents[g.id])
    if (name === 'sun' && shop.parent.position.y === 0) {
      assert.equal(items.length, 0)
      continue
    }
    assert.ok(items.length, name)
    for (const ware of items) {
      if (seen.has(ware.id)) continue
      const { id, price } = ware
      assert.equal(price, presents[id].price)
      const { s, bag, meals, saved } = shopper(id, memory(JSON.stringify({ currency: 2, roubles: price })))
      assert.equal(meals.buy({ shop, ware }), id)
      assert.equal(bag.roubles, 0)
      assert.equal(s.food, id)
      assert.equal(shopper(id, saved).bag.amount(id), 1)
      assert.deepEqual(items.filter(other => other.gone), [ware])
      assert.equal(meals.buy({ shop, ware }), undefined)
      restock({ x: at.x + 60, z: at.z })
      assert.equal(ware.gone, false)
      seen.add(id)
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(presents)))
})

test('both labelled sides of the Vulkan forest table sell the jar in sight', () => {
  const { stalls: [shop], inside, blocked } = shops.volcano
  const jars = id => shop.goods.filter(g => g.id === id)
  const honey = jars('honey'), jam = jars('jam')
  assert.equal(honey.length, 9)
  assert.equal(jam.length, 9)
  function check(from, g) {
    const eye = world(shop, new T.Vector3(...from))
    assert.ok(inside(eye.x, eye.z) && !blocked(eye.x, eye.z, shop))
    const hit = aimAt(shop, from, [g.x, g.y, g.z])
    assert.equal(hit?.id, g.id)
    assert.equal(hit, g)
  }
  // From behind the table the ice cream case is in the same line of sight.
  check([9.206, 1.10, -3.623], honey[6])
  check([9.54, 1.10, -3.7], jam[6])
  // From the end, look past the curve of the next jar.
  check([10.787, 1.77, -2.729], honey[2])
  check([10.564, 1.77, -1.765], honey[0])
})

test('a shopper can aim past the rounded side of one balloon to the colour in view', () => {
  const { stalls, inside, blocked } = shops.sweetShop
  const shop = stalls.find(s => s.goods.some(g => g.id === 'balloon-red'))
  const centre = id => world(shop, shop.goods.find(g => g.id === id))
  const red = centre('balloon-red'), green = centre('balloon-green')
  function from(yaw, r, height) {
    const eye = { x: red.x + r * Math.sin(yaw), y: shop.parent.matrixWorld.elements[13] + height, z: red.z + r * Math.cos(yaw) }
    assert.ok(inside(eye.x, eye.z) && !blocked(eye.x, eye.z, shop))
    return p => aimedWare(eye, Math.atan2(eye.x - p.x, eye.z - p.z),
      Math.atan2(eye.y - p.y, Math.hypot(eye.x - p.x, eye.z - p.z)))
  }
  const crouch = from(41 * Math.PI / 48, .52, 1.15)
  assert.equal(crouch(red)?.ware.id, 'balloon-red')
  assert.equal(crouch(green)?.ware.id, 'balloon-green')
  const stand = from(-35 * Math.PI / 48, 1.84, 1.62)
  const knot = stand({ ...red, y: red.y - .167 })
  assert.equal(knot?.ware.id, 'balloon-red')
  takeWare(knot)
  assert.notEqual(crouch(red)?.ware.id, 'balloon-red')
  assert.equal(crouch(green)?.ware.id, 'balloon-green')
  restock({ x: red.x + 60, z: red.z })
  assert.equal(crouch(red)?.ware.id, 'balloon-red')
})

test('aiming low on a pile of identical boxed sets takes the top copy each time', () => {
  const [shop] = shops.umka.stalls
  const piles = shop.goods.filter(g => presents[g.id]?.title && g.h > .09)
  assert.equal(piles.length, 10)
  for (const top of piles) {
    const stack = shop.goods.filter(g => g.id === top.id && g.x === top.x && g.z === top.z && Math.abs(g.y - top.y) < .1)
    assert.equal(stack.length, 3)
    const bottom = world(shop, stack[2])
    const front = new T.Vector3(top.sin, 0, top.cos).transformDirection(shop.parent.matrixWorld)
    const eye = bottom.clone().add(front)
    eye.y += .1
    const ray = () => aimedWare(eye, Math.atan2(front.x, front.z), Math.atan(.1))
    for (const g of stack) {
      const hit = ray()
      assert.equal(hit?.ware === g, true, top.id)
      takeWare(hit)
    }
    assert.notEqual(ray()?.ware.id, top.id)
    restock({ x: eye.x + 60, z: eye.z })
    assert.equal(ray()?.ware === top, true)
  }
})

test('a story shopper pays the displayed shelf price exactly once and keeps the pack on reload', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { s, bag, meals, heard, saved } = shopper('bulochka', memory('{"currency":2,"roubles":85}'))
  const found = meals.target()
  const removed = []
  found.ware.price = 85
  found.ware.take = gone => removed.push(gone)
  assert.equal(meals.buy(found), 'bulochka')
  assert.equal(meals.buy(found), undefined)
  assert.deepEqual(removed, [true])
  assert.equal(s.food, 'bulochka')
  assert.deepEqual(heard, ['coins'])
  assert.equal(meals.status().bought, 1)
  assert.equal(meals.status().spent, 85)
  assert.equal(bag.roubles, 0)
  const again = shopper('bulochka', saved).bag
  assert.equal(again.roubles, 0)
  assert.equal(again.amount('bulochka'), 1)
})

test('a declined sale leaves the pack, wallet and hand unchanged', t => {
  play('tuesday')
  t.after(() => play('explore'))
  for (const reason of ['poor', 'offline', 'full']) {
    const { bag, meals, heard, saved } = shopper('bulochka', memory(JSON.stringify({ currency: 2, roubles: reason === 'poor' ? 0 : 500 })))
    if (reason === 'full') bag.buyFood('alenka', roomFor * food('alenka').portions)
    if (reason === 'offline') saved.setItem = () => { throw Error('quota') }
    const found = meals.target(), before = bag.state(), status = meals.status()
    found.ware.take = () => assert.fail('the pack must stay on the shelf')
    assert.equal(meals.buy(found), reason)
    assert.ok(!found.ware.gone)
    assert.deepEqual(heard, [])
    assert.deepEqual(meals.status(), status)
    assert.deepEqual(bag.state(), before)
  }
})

test('a second fishing rod cannot take money when only one can be carried', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { bag, meals } = shopper(rodId, memory(JSON.stringify({ currency: 2, roubles: 2 * food(rodId).price })))
  assert.equal(meals.buy(), rodId)
  assert.equal(meals.buy(), 'owned')
  assert.equal(bag.roubles, food(rodId).price)
  assert.equal(bag.amount(rodId), 1)
})

test('a free shop in Explore leaves a second rod, rope or snow slider for someone else', () => {
  for (const id of [rodId, ropeId, discId]) {
    const { bag, meals, heard, saved } = shopper(id)
    assert.equal(meals.buy(), id)
    const before = saved.text
    const extra = { id, price: food(id).price, take: () => assert.fail('the second one stays on display') }
    assert.equal(meals.buy({ ware: extra, shop: {} }), 'owned')
    assert.equal(bag.amount(id), 1)
    assert.equal(saved.text, before)
    assert.equal(shopper(id, saved).bag.amount(id), 1)
    assert.deepEqual(heard, ['coins'])
  }
  const { bag, meals } = shopper('teddy')
  assert.equal(meals.buy(), 'teddy')
  assert.equal(meals.buy(), 'teddy')
  assert.equal(bag.amount('teddy'), 2)
})

test('items stowed away from the till stay free in the story, and Explore needs no wallet', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { bag, meals } = shopper('bulochka')
  assert.equal(meals.buy(), 'poor')
  assert.ok(meals.stow('bulochka'))
  assert.equal(bag.amount('bulochka'), 1)
  assert.equal(bag.roubles, 0)
  play('explore')
  const free = shopper('bulochka')
  assert.equal(free.meals.buy(), 'bulochka')
  assert.equal(free.bag.roubles, 0)
})

test('buy it, open it and finish it in as many goes as it has', () => {
  for (const id of ['buratino', 'alenka', 'mishka', 'semerenko', 'kruzhka']) {
    const { s, bag, meals, heard, tasted, run } = shopper(id), { way, portions } = food(id)
    assert.equal(meals.use(), undefined, 'nothing in hand yet')
    assert.equal(meals.buy(), id)
    assert.equal(s.food, id)
    assert.equal(heldItem(s), id)
    assert.equal(s.foodLeft, portions)
    for (let go = 1; go <= portions; go++) {
      assert.ok(meals.use())
      assert.ok(!meals.use(), 'one at a time')
      // A wrapped pack is opened before the first bite.
      if (go === 1 && sealed(id, portions)) {
        assert.ok(s.mealAge < 0)
        run(openTime)
      }
      run(swallow[way] - .1)
      assert.equal(bag.portions(id), portions - go + 1, 'not swallowed yet')
      if (id === 'buratino') assert.equal(bag.knowsRecipe('wraps'), false)
      run(.2)
      assert.equal(bag.portions(id), portions - go)
      assert.equal(s.foodLeft, portions - go)
      run(mealTime[way])
    }
    assert.equal(s.food, remainder(id), 'only what is left of it')
    if (id === 'buratino') assert.ok(bag.knowsRecipe('wraps'), 'the empty bottle reveals climbing wraps')
    assert.equal(!!s.food, id !== 'kruzhka')
    assert.equal(tasted.length, portions)
    assert.deepEqual([...new Set(heard)].filter(kind => !forageSounds.includes(kind)), [], 'every sound exists')
    assert.ok(heard.length > portions)
  }
})

test('the seal breaks once, before the first mouthful, and glasses arrive open', () => {
  for (const [id, cue] of [['pepsi', 'fizz'], ['steklo', 'uncap'], ['alenka', 'wrapper'], ['gazirovka', null]]) {
    const { meals, heard, run } = shopper(id)
    assert.equal(meals.buy(), id)
    assert.deepEqual(heard, ['coins'])
    assert.ok(meals.use())
    run(.25)
    assert.deepEqual(heard, ['coins'])
    run(.05)
    if (cue) assert.equal(heard.at(-1), cue)
    run(3)
    assert.ok(meals.use())
    run(3)
    assert.deepEqual(heard.filter(name => ['uncap', 'fizz', 'wrapper'].includes(name)), cue ? [cue] : [], id)
  }
})

test('changing hands after the final bite, sip or pop keeps the empty through a reload', () => {
  for (const id of ['alenka', 'buratino', popperId]) {
    const { s, bag, meals, snow, run, saved } = shopper(id)
    const rest = remainder(id)
    bag.buyFood(id, 1)
    snow.takeInHand(id)
    meals.held()
    assert.ok(meals.use())
    run(swallow[food(id).way] - s.mealAge + .05)
    assert.equal(bag.portions(id), 0)
    assert.ok(meals.eating())
    snow.takeInHand('lens')
    meals.held()
    run(3)
    assert.ok(s.lens)
    assert.equal(bag.portions(rest), 1, id)
    assert.equal(shopper(id, saved).bag.portions(rest), 1, id)
  }
})

test('a full save never removes the last portion or page without its replacement', () => {
  for (const id of ['alenka', 'buratino', popperId, 'tetrad']) {
    const { bag, meals, snow, run, saved } = shopper(id)
    const result = id === 'tetrad' ? 'samolyotik' : remainder(id)
    bag.buyFood(id, 1)
    snow.takeInHand(id)
    meals.held()
    // The smaller record with neither item fits. The wrapper or plane
    // makes the new record too large until the player frees some space.
    const limit = saved.text.length, write = saved.setItem
    saved.setItem = (key, text) => {
      if (text.length > limit) throw Error('quota')
      write(key, text)
    }
    assert.ok(meals.use())
    run(3)
    assert.equal(bag.portions(id), 0)
    assert.equal(bag.portions(result), 1)
    const back = shopper(id, saved).bag
    assert.equal(back.portions(id) + back.portions(result), 1, id)
    saved.setItem = write
    bag.buyFood('bulochka')
    assert.equal(shopper(id, saved).bag.portions(result), 1, id)
  }
})

test('a swim after the last sip leaves a real bottle in hand, never the spent drink', () => {
  const { s, bag, meals, snow, run } = shopper('buratino')
  bag.buyFood('buratino', 1)
  snow.takeInHand('buratino')
  meals.held()
  meals.use()
  run(swallow.drink + .05)
  s.swimming = true
  run(2)
  s.swimming = false
  assert.equal(s.food, 'rest-buratino')
  assert.equal(s.foodLeft, 1)
  assert.equal(bag.portions(s.food), 1)
})

test('a flexible packet rustles once per pinch, including repeated bites', () => {
  for (const id of ['chips-crab', 'mishka', 'monpanse', 'sweets-oreo']) {
    const { meals, heard, tasted } = shopper(id)
    meals.buy()
    meals.press()
    const soft = id === 'chips-crab' || id === 'mishka'
    const count = () => heard.filter(k => k === 'rustle').length
    meals.step(openTime + pinchAt - .001)
    assert.equal(count(), 0)
    meals.step(.01)
    assert.equal(count(), Number(soft))
    for (let i = 0; i < 10; i++) meals.step(.1)
    assert.equal(count(), soft ? 2 : 0)
    assert.equal(tasted.length, 2)
  }
})

test('the next one is taken out by itself, and changing hands stops a sip', () => {
  const { s, bag, meals, snow, run } = shopper('steklo')
  meals.buy()
  meals.buy()
  assert.equal(bag.amount('steklo'), 2)
  for (let i = 0; i < 4; i++) {
    meals.use()
    run(openTime + 2)
  }
  assert.equal(s.food, 'steklo')
  assert.equal(s.foodLeft, 4)
  assert.equal(bag.amount('steklo'), 1)
  meals.use()
  run(.3)
  snow.takeInHand('lens')
  meals.held()
  run(3)
  assert.equal(bag.portions('steklo'), 4, 'the milk was put away before it was drunk')
})

test('a shopping bag has a bottom, and shops only sell indoors', () => {
  const { s, bag, player, meals, look, heard } = shopper('alenka')
  for (let i = 0; i < roomFor; i++) assert.equal(meals.buy(), 'alenka')
  assert.equal(meals.buy(), 'full')
  assert.equal(heard.length, roomFor)
  assert.equal(bag.amount('alenka'), roomFor)
  look(null)
  assert.equal(meals.buy(), undefined)
  look('lemon')
  for (const change of [{ x: 50 }, { mode: 'map' }, { swimming: true }, { wave: 1 }, { seat: {} }]) {
    const before = { ...s }
    Object.assign(s, change)
    assert.equal(meals.target(), undefined, JSON.stringify(change))
    for (const key of Object.keys(change)) s[key] = before[key]
  }
  assert.ok(meals.target())
  player.onRoof = true
  assert.equal(meals.target(), undefined)
})

test('shopping is still there after a reload, and a bad save does no harm', () => {
  const { meals, look, run, saved } = shopper('prosto')
  meals.buy()
  meals.use()
  run(2)
  look('nareznoy')
  meals.buy()
  const again = pocket(() => {}, () => memory(saved.text), null)
  assert.deepEqual(again.foods().map(id => [id, again.portions(id)]).sort(), [['nareznoy', 5], ['prosto', 4]])
  assert.equal(again.buyFood('muka'), undefined)
  assert.equal(again.eatFood('alenka'), false)
  const odd = pocket(() => {}, () => memory(JSON.stringify({ food: { alenka: -2, prosto: 1.5, nareznoy: 1e9, rockets: 4, bublik: '3' } })), null)
  assert.deepEqual(odd.foods().map(id => [id, odd.amount(id)]), [['nareznoy', roomFor]])
  for (const food of [[], 'x', 7, null]) assert.deepEqual(pocket(() => {}, () => memory(JSON.stringify({ food })), null).foods(), [])
})

test('friends are told what is eaten and how much is left', () => {
  const { s, player, meals, run } = shopper('chips-crab')
  meals.buy()
  Object.assign(s, { x: 1320, z: 2, immersion: 0 })
  const send = () => readPosition(JSON.stringify(position(s, player)))
  assert.deepEqual((({ food, left, eating }) => ({ food, left, eating }))(send()), { food: 'chips-crab', left: 6, eating: undefined })
  meals.press()
  run(openTime + .5)
  assert.ok(send().eating && send().more && send().left === 5)
  meals.release()
  assert.ok(send().eating && !send().more)
  const raw = position(s, player)
  assert.ok(JSON.stringify(raw).length < 420)
  for (const bad of [{ food: -1 }, { food: foodIds.length }, { food: 1.5 }, { left: 7 }, { left: -1 }, { left: 'x' }])
    assert.equal(readPosition(JSON.stringify({ ...raw, ...bad })).food, undefined, JSON.stringify(bad))
})

test('holding on eats to the last bite and then opens the next one', () => {
  const { s, bag, meals, run } = shopper('pirozhok')
  meals.buy()
  meals.buy()
  const { portions } = food('pirozhok')
  assert.ok(meals.press())
  run(openTime + swallow.bite + (portions - 1) * (again.bite.at - again.bite.to) + .1)
  assert.equal(bag.amount('pirozhok'), 1, 'without lowering the hand between bites')
  run(8)
  assert.equal(bag.amount('pirozhok'), 0)
  assert.equal(s.food, null)
  // A single press is a single bite.
  meals.buy()
  meals.press()
  meals.release()
  run(8)
  assert.equal(s.foodLeft, portions - 1)
  // Taking something else in hand forgets the button.
  meals.press()
  meals.held()
  run(8)
  assert.equal(s.foodLeft, portions - 1)
  for (const way of Object.keys(again)) {
    const { at, to } = again[way]
    assert.ok(at > swallow[way] && to < swallow[way], 'each turn swallows once')
    for (const part of ['raise', 'carry', 'away']) assert.ok(Math.abs(mealPose(way, at, 0)[part] - mealPose(way, to, 1)[part]) < .02, `${way} ${part} joins up`)
  }
})

test('hands move to the mouth and back in one go', () => {
  for (const way of Object.keys(mealTime)) {
    for (const age of [0, mealTime[way], Infinity]) assert.ok(mealPose(way, age).raise < 1e-9, `${way} at ${age}`)
    if (!['bag', 'fold'].includes(way)) assert.equal(mealPose(way, swallow[way]).raise, 1, 'it is at the lips when it is swallowed')
  }
  assert.ok(mealPose('bag', .5).piece && !mealPose('bag', 0).piece && !mealPose('bag', 1).piece)
})

const foreArm = .3, spot = (node, x = 0, y = 0, z = 0) => node.localToWorld(new T.Vector3(x, y, z))
function friend(pose, avatar = trailWalker(true)) {
  for (let i = 0; i < 3; i++) avatar.update({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, ...pose }, .1, 1, null, true)
  // localToWorld updates the joints we measure. Skip all the meals put away earlier.
  const held = []
  avatar.root.traverseVisible(o => { if (o.userData.wrist) held.push(o) })
  assert.equal(held.length, 1)
  return { right: avatar.limbs[1].fore, held: held[0], head: avatar.head }
}

test('two people on a short bench see each other eat', () => {
  // The closest that two places on one bench can be.
  const eyes = { x: .52, y: 0, z: 0 }, meal = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, food: 'alenka', left: 2, eating: true }
  const avatar = trailWalker(true)
  avatar.update({ ...meal, seatYaw: 0 }, .1, 1, eyes)
  assert.ok(avatar.root.visible)
  avatar.update({ ...meal, seatYaw: 0 }, .1, 1, { ...eyes, x: .3 })
  assert.ok(!avatar.root.visible, 'nobody looks out from inside a friend')
  avatar.update(meal, .1, 1, eyes)
  assert.ok(!avatar.root.visible)
})

test('copies of a baked item share each cut but take bites independently', () => {
  function visible(model) {
    const shapes = []
    model.group.traverseVisible(o => { if (o.isMesh) shapes.push(o.geometry) })
    return shapes
  }
  for (const id of ['borodinsky', 'nareznoy', 'bublik', 'chernichnik', 'sloyka']) {
    const a = foodModel(id), b = foodModel(id), { portions } = food(id)
    a.show(portions, false)
    b.show(portions, false)
    const whole = visible(a)[0]
    assert.equal(visible(b)[0], whole)
    a.show(portions - 1, true)
    assert.equal(visible(b)[0], whole)
    const bitten = visible(a)
    assert.notEqual(bitten[0], whole)
    b.show(portions - 1, true)
    const second = visible(b)
    assert.equal(second.length, bitten.length)
    bitten.forEach((g, i) => assert.equal(second[i], g))
  }
})

test('lemonades share the two bottle shapes but keep their own caps, levels and tilt', t => {
  const saved = { ...flow }
  t.after(() => { foodPhotos({}); Object.assign(flow, saved) })
  flow.still = true
  function outside(model) {
    let shape
    model.group.traverseVisible(o => { if (o.isMesh && o.renderOrder === 3) shape = o.geometry })
    assert.ok(shape)
    return shape
  }
  function level(model) {
    const top = model.group.getObjectByProperty('renderOrder', 1)
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
    top.material.onBeforeCompile(shader)
    model.group.updateMatrixWorld()
    top.onBeforeRender()
    return shader.uniforms.level.value
  }
  foodPhotos({})
  const unprinted = foodModel('dushes')
  unprinted.show(5, false)
  foodPhotos({ lemonade: surface() })
  const labels = new Set([outside(unprinted)])
  for (const id of ['dushes', 'baikal', 'tarhun', 'chernoburatino']) {
    const a = foodModel(id), b = foodModel(id), full = food(id).portions
    a.show(full, false)
    b.show(full, false)
    const closed = outside(a)
    assert.ok(!labels.has(closed))
    labels.add(closed)
    assert.ok(closed === outside(b))
    a.show(1, true)
    const open = outside(a)
    assert.ok(open !== closed && outside(b) === closed)
    const low = level(a), high = level(b)
    assert.ok(low !== high && low.w < high.w)
    const still = high.clone()
    a.group.rotation.z = .4
    assert.ok(Math.abs(level(a).x) > .3)
    assert.deepEqual(high, still)
    b.show(2, true)
    assert.ok(outside(b) === open)
  }
})

test('two brands of the same ice cream cup keep their own print', () => {
  const cup = id => {
    const model = foodModel(id), labels = []
    model.show(food(id).portions, false)
    model.group.traverseVisible(o => { if (o.isMesh && o.material.map) labels.push(o) })
    assert.equal(labels.length, 1)
    return labels[0]
  }
  const a = cup('stakan'), b = cup('sovcup')
  assert.ok(a.geometry === b.geometry)
  assert.ok(a.material.map !== b.material.map)
})

test('a second drink or ice cream uses the same printed shapes and can open independently', () => {
  const visible = model => {
    const shapes = []
    model.group.traverseVisible(o => { if (o.isMesh) shapes.push(o.geometry) })
    return shapes
  }
  for (const id of ['pepsi', 'buratino', 'steklo', 'stakan', 'lakomka', 'fruktovoe']) {
    const a = foodModel(id), b = foodModel(id), full = food(id).portions
    a.show(full, false)
    b.show(full, false)
    const original = visible(a)
    assert.ok(original.length)
    function unchanged() {
      const copy = visible(b)
      assert.equal(copy.length, original.length)
      assert.ok(copy.every((shape, i) => shape === original[i]), id)
    }
    unchanged()
    a.show(full - 1, true)
    unchanged()
    a.show(0, true)
    unchanged()
  }
})

test('every food opens, shrinks and reaches the lips', () => {
  const avatar = trailWalker(true)
  for (const id of foodIds) {
    const { way, portions } = food(id), model = foodModel(id)
    const size = () => {
      const box = new T.Box3()
      model.group.updateMatrixWorld(true)
      model.group.traverseVisible(o => { if (o.isMesh) box.expandByObject(o, true) })
      return box.getSize(new T.Vector3())
    }
    model.show(portions, false)
    const whole = size()
    assert.ok(Math.max(whole.x, whole.y, whole.z) > .035 && Math.max(whole.x, whole.y, whole.z) < (id === rodId || food(id).way === 'sled' ? 1.1 : isSkewer(id) ? .6 : isFish(id) ? .65 : way === 'tie' ? .45 : isRare(id) ? .75 : .4), `${id}: ${whole.toArray()}`)
    if (!edible(id)) {
      model.show(1, true)
      assert.deepEqual(size().toArray(), whole.toArray(), `${id} stays as it was bought`)
    }
    if (way === 'bite') {
      model.show(1, true)
      const last = size(), before = model.lips.clone()
      model.show(portions, true)
      const full = size()
      // The stick stays as long as it is.
      assert.ok(isSkewer(id) || last.x * last.y * last.z < full.x * full.y * full.z * .97, `${id} gets smaller`)
      assert.ok(before.distanceTo(model.lips) > .02, `${id}: the bite moves towards the hand`)
    }
    // The sled is pulled along on its rope.
    for (const eating of id === 'sanki' ? [] : edible(id) ? [false, true] : [false]) {
      const { held, right, head } = friend({ food: id, left: Math.max(1, portions - 1), ...(eating && { eating }) }, avatar)
      // The glove stays on the end of the arm.
      assert.ok(spot(held, ...held.userData.wrist.toArray()).distanceTo(spot(right, 0, -foreArm, 0)) < .012, id)
      assert.ok(right.rotation.x > 0 && right.rotation.x < 2.75, id)
      const gap = spot(held, ...held.userData.lips.toArray()).distanceTo(spot(head, 0, .045, -.145))
      if (eating && !['bag', 'fold', 'soap', 'squirt', 'pop'].includes(way)) assert.ok(gap < .03, `${id}: ${gap} from the lips`)
      // The ring is held a little way in front of the mouth.
      else assert.ok(eating && way === 'soap' ? gap > .06 && gap < .2 : gap > .15, `${id}: ${gap}`)
    }
  }
})

for (const compact of [false, true]) test(`ice cream wrappers, crumbs and drinks reuse the ${compact ? 'phone' : 'desktop'} programs`, t => {
  foodPhotos({ lemonade: surface() })
  t.after(() => foodPhotos({}))
  const camera = new T.PerspectiveCamera(60, 16 / 9, .02, 50), view = carryView(camera, new T.Mesh())
  assert.equal(Array.from(view.prepareBites(compact)).length, compact ? 4 : 10)
  const prepared = new Set(), labels = new Set()
  function key(o) {
    const m = o.material
    return [programKind(o), m.type, m.customProgramCacheKey(), m.side, m.transparent, !!m.map,
      m.vertexColors, !!m.userData.late, !!m.userData.held].join('/')
  }
  camera.traverse(o => {
    if (o.material && (o.material.userData.held || o.material.userData.late)) {
      prepared.add(key(o))
      if (o.material.map) labels.add(o.material.map)
    }
  })
  camera.traverseVisible(o => assert.ok(!o.material, 'nothing held before the walk'))
  let crumbs = false
  for (const id of ['lasunka', 'vafli', 'sovcup', 'stakan', 'leningrad', 'lakomka', 'kopeek', 'fruktovoe']) {
    const portions = food(id).portions
    for (const mealAge of [Infinity, -.2, .2, .6, 1.25]) {
      const foodLeft = portions - Number(mealAge < Infinity && mealAge > swallow.bite)
      view({ mode: 'walk', food: id, foodLeft, mealAge, mealRound: 0 }, { lift: 1, release: 9 }, true, 1, false)
      let seen = 0
      camera.traverseVisible(o => {
        if (!o.material) return
        assert.ok(prepared.has(key(o)), `${id} at ${mealAge} needs ${key(o)}`)
        if (!compact && o.material.map) assert.ok(labels.has(o.material.map), `${id} at ${mealAge} needs a new texture`)
        crumbs ||= !!o.isInstancedMesh
        seen++
      })
      assert.ok(seen > 0)
    }
  }
  assert.ok(crumbs)
  for (const id of ['pepsi', 'baikal', 'rest-pepsi', 'rest-baikal']) {
    const foodLeft = food(id).portions
    view({ mode: 'walk', food: id, foodLeft }, { lift: 1, release: 9 }, true, 1, false)
    camera.traverseVisible(o => {
      if (o.material) assert.ok(prepared.has(key(o)), `${id} needs ${key(o)}`)
    })
  }
})

test('your own arm comes from the lower right whatever you hold', () => {
  for (const [w, h] of [[1280, 720], [390, 760]]) {
    const camera = new T.PerspectiveCamera(60, w / h, .02, 50), view = carryView(camera, new T.Mesh(new T.BufferGeometry()))
    for (const id of ['buratino', 'smetana', 'alenka', 'nareznoy', 'pirozhok', 'semerenko', 'mishka', 'limon']) for (const mealAge of [Infinity, .4]) {
      view({ mode: 'walk', food: id, foodLeft: 3, mealAge }, { lift: 1, release: 9 }, true, 1, false)
      camera.updateMatrixWorld(true)
      const group = camera.children[0], arm = group.children[0], held = group.children.filter(o => o.userData.wrist && o.visible)
      assert.equal(held.length, 1)
      const wrist = spot(held[0], ...held[0].userData.wrist.toArray())
      assert.ok(wrist.distanceTo(spot(arm)) < 1e-6)
      const elbow = spot(arm, 0, -.5, 0)
      assert.ok(elbow.x > wrist.x && elbow.y < wrist.y, `${id} ${mealAge} ${elbow.toArray()} ${wrist.toArray()}`)
      if (mealAge < 1) continue
      const seen = spot(held[0]).project(camera)
      assert.ok(Math.abs(seen.x) < .95 && Math.abs(seen.y) < .95, id)
    }
  }
})

test('a drink keeps its amount however the bottle leans, and its surface stays level', () => {
  const bottle = vessel([[.003, .034], [.18, .034], [.21, .02], [.29, .012]], .25)
  assert.ok(Math.abs(bottle.surface(1) - .25) < .002)
  let above = Infinity
  for (const share of [1, .75, .5, .25, .05]) {
    assert.ok(bottle.surface(share) < above - .01, 'each sip lowers it')
    above = bottle.surface(share)
    for (const rise of [1, .8, .3, 0, -.4, -1]) assert.ok(Math.abs(bottle.amount(bottle.surface(share, rise), rise) - share) < .01, `${share} at ${rise}`)
  }
  // Half a plain tube lying on its side is wet up to its middle.
  assert.ok(Math.abs(vessel([[0, .03], [.2, .03]], .2).surface(.5, 0)) < 1e-4)
})

test('the drink goes down gulp by gulp, and never back up', () => {
  for (const more of [false, true]) {
    let left = 4, age = 0, before = 4, last = Infinity
    while (age < mealTime.drink) {
      const was = age
      age += 1 / 60
      if (was < swallow.drink && age >= swallow.drink) left--
      if (more && left && was < again.drink.at && age >= again.drink.at) age -= again.drink.at - again.drink.to
      const now = remains(left, age)
      assert.ok(now <= before + 1e-9 && before - now < .15, `${before} to ${now} at ${age}`)
      before = now
      last = now
    }
    assert.equal(last, more ? 0 : 3)
  }
  assert.equal(remains(3, Infinity), 3)
  assert.equal(remains(4, -.4), 4)
})

test('a drink sloshes when its bottle is jerked, then comes to rest', () => {
  const slosh = sloshing()
  let time = 0, x = 0
  const run = (seconds, speed) => {
    let peak = 0, moving
    for (let i = 0; i < seconds * 60; i++) {
      time += 1 / 60
      x += speed / 60
      moving = slosh.step(time, { x, y: 1, z: 0 })
      peak = Math.max(peak, Math.abs(slosh.lean.x))
    }
    return { peak, moving }
  }
  assert.deepEqual(run(1, 0), { peak: 0, moving: false })
  assert.ok(run(.1, 1.4).peak > .05)
  assert.equal(run(3, 1.4).moving, false, 'a steady walk leaves it level')
  assert.ok(run(.2, 0).peak <= .25)
  assert.equal(run(2.5, 0).moving, false)
  // Being put somewhere else at once is not a jerk.
  x += 40
  assert.equal(run(.1, 0).peak, 0)
})

test('the cup goes back on the thermos after each drink, even the last one', () => {
  const { item, show } = foodHand('thermos').userData
  const cup = foodModel('flask-tea').group.children[0].geometry
  const covered = () => {
    let found = false
    item.traverseVisible(o => { found ||= o.geometry === cup })
    return found
  }
  assert.ok(covered())
  for (const left of [6, 1]) {
    show(left, true)
    assert.ok(!covered())
    show(left, false)
    assert.ok(covered())
  }
})

test('steam leaves with the tea cup and respects reduced motion', () => {
  const camera = new T.PerspectiveCamera(60, 16 / 9, .02, 50), view = carryView(camera, new T.Mesh())
  const steaming = (fling, reduced = false) => {
    view({ mode: 'walk', food: 'flask-tea', foodLeft: 3, mealAge: Infinity, fling, flung: .6 }, { lift: 1, release: 9 }, true, 1, reduced)
    let visible = false
    camera.traverseVisible(o => { if (o.isSprite && o.material.opacity > 0) visible = true })
    return visible
  }
  assert.ok(steaming(Infinity))
  assert.ok(!steaming(.25))
  assert.ok(!steaming(Infinity, true))
  function passing(giving, age, reduced = false) {
    const handoff = { k: 'flask-tea', r: 3, giving, age, distance: 1.3, dy: .2, yaw: .1 }
    view({ mode: 'walk', handoff, fling: Infinity }, { lift: 1, release: 9 }, true, 1, reduced)
    let wisps = 0
    camera.traverseVisible(o => { if (o.isSprite && o.material.opacity > 0) wisps++ })
    return wisps
  }
  assert.ok(passing(true, .38))
  assert.equal(passing(false, .38), 0)
  assert.equal(passing(true, .68), 0)
  assert.ok(passing(false, .68))
  assert.equal(passing(false, .68, true), 0)
})

test('open tins, packets and noodle trays show each remaining portion', () => {
  for (const id of ['limon', 'monpanse', 'chips-crab', 'sweets-oreo', 'sosiski', 'doshirak', 'kurochka', 'askorbinka']) {
    const { group, show, piece } = foodModel(id), morsel = piece().geometry
    const contents = (left, open) => {
      show(left, open)
      let visible = 0
      group.traverseVisible(o => { if (o.geometry === morsel) visible++ })
      return visible
    }
    const { portions } = food(id)
    assert.equal(contents(portions, false), 0, id)
    for (let left = portions; left >= 0; left--) assert.equal(contents(left, true), left, id)
  }
})

test('vitamin tablets have separate wells and are picked up at their centres', () => {
  const { group, show, pick } = foodModel('askorbinka')
  const at = new T.Vector3(), offset = new T.Vector3(), centre = new T.Vector3()
  let previous
  for (let i = food('askorbinka').portions - 1; i >= 0; i--) {
    show(i + 1, true)
    group.updateMatrixWorld(true)
    const tablet = pick(i, at, offset)
    assert.ok(tablet.visible)
    assert.ok(tablet.getWorldPosition(centre).distanceTo(at) < 1e-6)
    assert.equal(offset.length(), 0)
    const bounds = new T.Box3().setFromObject(tablet, true)
    if (previous) assert.ok(bounds.max.x < previous.min.x)
    previous = bounds
    show(i, true)
    assert.ok(!tablet.visible)
  }
})

test('fruit ice keeps its printed lid until opened and recedes inside the same paper cup', () => {
  const model = foodModel('fruktovoe'), { portions } = food('fruktovoe')
  function visible(left, open) {
    model.show(left, open)
    const meshes = []
    model.group.updateMatrixWorld(true)
    model.group.traverseVisible(o => { if (o.isMesh) meshes.push(o) })
    return meshes
  }
  const closed = visible(portions, false).filter(o => o.material.map)
  assert.equal(closed.length, 2)
  const prints = meshes => meshes.filter(o => o.material.map === closed[0].material.map).length
  assert.equal(prints(closed), 2)
  const empty = visible(0, true), rim = new T.Box3()
  for (const mesh of empty) rim.expandByObject(mesh, true)
  assert.equal(prints(empty), 1)
  let previous = Infinity
  for (let n = portions; n; n--) {
    const ice = new T.Box3(), opened = visible(n, true)
    assert.equal(prints(opened), 1)
    for (const mesh of opened) if (!empty.includes(mesh)) ice.expandByObject(mesh, true)
    assert.ok(!ice.isEmpty() && ice.max.y < previous && ice.min.y >= rim.min.y)
    assert.ok(ice.max.y < rim.max.y + (n === portions ? .006 : 0))
    assert.ok(model.lips.y >= rim.max.y - .001)
    previous = ice.max.y
  }
  assert.equal(prints(visible(portions, false)), 2)
})

test('the juice spout stays on the carton and the condensed milk tin empties', () => {
  const carton = foodModel('juice-apple'), tin = foodModel('sgush')
  function contents(model, left, open) {
    const visible = []
    model.show(left, open)
    model.group.traverseVisible(o => {
      if (!o.isMesh) return
      o.geometry.computeBoundingBox()
      visible.push(o)
    })
    return visible
  }
  const top = meshes => Math.max(...meshes.map(o => o.geometry.boundingBox.max.y))
  const capped = contents(carton, 5, false), opened = contents(carton, 4, true)
  assert.ok(top(capped) > top(opened))
  assert.ok(top(opened) > .26)
  assert.equal(top(contents(carton, 0, true)), top(opened))
  const empty = contents(tin, 0, true), full = contents(tin, 4, true)
  const layer = full.find(mesh => !empty.includes(mesh))
  const filledTo = layer.position.y
  assert.ok(contents(tin, 1, true).includes(layer))
  assert.ok(layer.position.y < filledTo)
  assert.ok(!contents(tin, 4, false).includes(layer))
})

test('bubbles rise in carbonated drinks and stay still with reduced motion', t => {
  const saved = { ...flow }
  t.after(() => Object.assign(flow, saved))
  for (const id of ['gazirovka', 'kruzhka', 'kremsoda', 'home-tea', 'steklo', 'polustrovo', 'istochnik']) {
    const m = foodModel(id)
    m.show(food(id).portions, false)
    let surface
    m.group.traverse(o => { if (o.isMesh && o.onBeforeRender !== T.Object3D.prototype.onBeforeRender) surface = o })
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
    surface.material.onBeforeCompile(shader)
    const sparkling = ['gazirovka', 'kruzhka', 'kremsoda'].includes(id)
    for (const still of [false, true]) {
      flow.time = 21
      flow.still = still
      surface.onBeforeRender()
      assert.equal(shader.uniforms.fizz.value, sparkling ? still ? 0 : 21 : -1, id)
    }
  }
})

test('only a fresh carbonated bottle foams at the twist and settles before the first sip', t => {
  const saved = { ...flow }
  t.after(() => Object.assign(flow, saved))
  for (const id of ['buratino', 'tarhun', 'nikola', 'istochnik', 'steklo']) {
    const camera = new T.PerspectiveCamera(60, 1.7, .1, 100)
    const draw = carryView(camera, new T.Mesh()), count = food(id).portions, shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
    const display = (age, left, still) => draw({ food: id, foodLeft: left, mealAge: age, fling: Infinity },
      { lift: 1, release: 9 }, true, 0, still)
    display(Infinity, count, false)
    let surface
    camera.children[0].traverseVisible(o => { if (o.isMesh && o.onBeforeRender !== T.Object3D.prototype.onBeforeRender) surface = o })
    surface.material.onBeforeCompile(shader)
    const sample = (age, left = count, still = false) => {
      flow.still = still
      display(age, left, still)
      surface.onBeforeRender()
      return { foam: shader.uniforms.foam.value, level: shader.uniforms.level.value.w }
    }
    const low = sample(sealGrip - openTime)
    assert.equal(low.foam, 0)
    const high = sample(-.25), sparkling = !['istochnik', 'steklo'].includes(id)
    assert.equal(high.foam > .003, sparkling, id)
    assert.equal(high.level > low.level, sparkling, id)
    assert.deepEqual(sample(0), low)
    assert.equal(sample(-.25, count - 1).foam, 0)
    assert.deepEqual(sample(-.25, count, true), low)
    assert.deepEqual(sample(Infinity), low)
  }
})

test('drinks and the water pistol show the liquid left in the vessel', () => {
  const planes = model => {
    model.group.updateMatrixWorld(true)
    const wet = []
    model.group.traverse(o => { if (o.isMesh && o.onBeforeRender !== T.Object3D.prototype.onBeforeRender) wet.push(o) })
    assert.equal(wet.length, 1)
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
    wet[0].material.onBeforeCompile(shader)
    wet[0].onBeforeRender()
    return { wet: wet[0], level: shader.uniforms.level.value }
  }
  const clear = new Set()
  for (const id of foodIds.filter(id => !isRest(id))) {
    const { portions } = food(id), model = foodModel(id)
    let found
    model.group.traverse(o => { found ||= o.isMesh && o.onBeforeRender !== T.Object3D.prototype.onBeforeRender })
    if (!found) continue
    clear.add(id)
    let before = Infinity
    for (let left = portions; left > 0; left--) {
      model.show(left, left < portions)
      const { wet, level } = planes(model)
      assert.ok(wet.visible && level.w < before - .004, `${id}: ${left} left`)
      before = level.w
    }
    model.show(0, true)
    assert.equal(planes(model).wet.visible, false, `${id} is empty`)
    // On its side the plane turns with it.
    model.show(2, true)
    model.group.rotation.z = Math.PI / 2
    const { level } = planes(model)
    assert.ok(Math.abs(level.x - 1) < 1e-6 && Math.abs(level.y) < 1e-6, `${id}: ${level.toArray()}`)
  }
  assert.ok(clear.has('flask-tea'))
  assert.ok(clear.has('pistolet'), 'the water pistol has a working reservoir')
  assert.equal(clear.size, 28 + dishIds.filter(id => food(id).way === 'drink').length)
})
