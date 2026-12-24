import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { walker } from '../src/walk.js'
import { roofField } from '../src/roofWalk.js'
import { indoors, roomAround } from '../src/ambience.js'
import { throughWindow } from '../src/casements.js'
import { casements, flatDepth, flatStep } from '../src/flatPlan.js'
import { flatRoom, halfWidth, rise as stairRise, stairBay, stairFloor, stairPoint } from '../src/stairPlan.js'
import { grocerLevel, grocerPoint, openAllDay } from '../src/grocerPlan.js'
import { clothesLevel, clothesPoint } from '../src/clothesPlan.js'
import { pharmacy } from '../src/pharmacyPlan.js'
import { umka } from '../src/umkaPlan.js'
import { milka } from '../src/milkaPlan.js'
import { everestShop } from '../src/everestPlan.js'
import { gastronom } from '../src/gastronomPlan.js'
import { volcano } from '../src/volcanoPlan.js'
import { apteka } from '../src/aptekaPlan.js'
import { krasnoe } from '../src/krasnoePlan.js'
import { sweetShop } from '../src/sweetShopPlan.js'
import { rise, sill, sunFloor } from '../src/sunPlan.js'
import { datum, deck, express, railPoint } from '../src/stationPlan.js'
import { shopPosition } from '../src/marketPlan.js'
import { fireworks } from '../src/fireworks.js'
import { pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const raw = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
const roof = roofField(H)
function visit([x, z], more) {
  const s = { mode: 'walk', season: 1, x, z, yaw: 0, pitch: 0, crouch: 0, jump: 0, stairStep: 0, ...openAllDay, ...more }
  return { s, p: walker(town, s, true, H, H, [], roof) }
}
const flat = (x, d) => stairPoint(halfWidth + x, -flatDepth - d)
const flatFloor = stairBay.sill + flatStep * stairRise

test('the height of a thrown thing picks the floor it lands on, wherever the walker stands', () => {
  const till = [1190.558, 59.593]
  for (const place of [till, [1300, 40]]) for (const sunUpper of [false, true]) {
    const { p } = visit(place, { sunUpper })
    const above = p.room(till[0], sill + rise + 1, till[1]), below = p.room(till[0], sill + 1, till[1])
    assert.ok(above.upper && !below.upper)
    assert.equal(above.floor, sunFloor(...till, true))
    assert.equal(below.floor, sunFloor(...till, false))
    assert.ok(below.ceiling < above.floor && above.ceiling > above.floor + 2)
  }
  const { p } = visit(stairPoint(.9, -1.2))
  const [x, z] = flat(3.2, 5.2)
  assert.ok(Math.abs(p.room(x, flatFloor + 1, z).floor - flatFloor) < .01)
  assert.equal(p.room(...[stairPoint(.9, -1.2)].map(([a, b]) => [a, stairBay.sill + 1, b])[0]).floor, stairFloor(...stairPoint(.9, -1.2), 0))
})

test('every shop is a room with a floor and a ceiling, and the street is not', () => {
  const { p } = visit([1300, 40])
  for (const [name, [x, z], floor] of [
    ['grocer', grocerPoint(5.6, 1.1), grocerLevel], ['clothes', clothesPoint(3.1, 2.2), clothesLevel],
    ['pharmacy', pharmacy.point(4, 2.4), pharmacy.level], ['umka', umka.point(1.7, 3), umka.level], ['milka', milka.point(4.2, 6.5), milka.level], ['everest', everestShop.point(5.85, 7), everestShop.level], ['gastronom', gastronom.point(6.1, 2.7), gastronom.level], ['volcano', volcano.point(7.4, 2.7), volcano.level], ['volcano', volcano.point(2, 5.4), volcano.level],
    ['apteka', apteka.point(2.6, 2.4), apteka.level], ['krasnoe', krasnoe.point(3.8, 2.8), krasnoe.level], ['sweetShop', sweetShop.point(6.8, 4.6), sweetShop.level], ['market', shopPosition(8.1, 13)],
  ]) {
    const level = floor ?? p.surface(x, z), room = p.room(x, level + 1.2, z)
    assert.equal(room.name, name)
    assert.equal(roomAround(x, z), name, 'sounds use the same names')
    assert.ok(Math.abs(room.floor - level) < .02 && room.ceiling > level + 2)
    assert.equal(p.room(x, level + 9, z), undefined, name + ' has open air above it')
    // The grocery roof can be climbed, so it is solid by itself.
    if (name !== 'grocer') assert.ok(p.snowBlocked(x, room.ceiling + .1, z))
  }
  assert.equal(p.room(1300, 25, 40), undefined)
  assert.ok(!indoors(1300, 40))
})

test('things fly over a train and a shop, however full it is', () => {
  const { p } = visit([1300, 40])
  for (const [name, [x, z], floor, top] of [
    ['train', railPoint(40, express.w + 1.5), datum + deck, 2.7], ['market', shopPosition(.3, 13), p.surface(...shopPosition(.3, 13)), 5.6], ['sun', [1189.7, 57], sill, 7.3],
  ]) for (const blocked of [p.wallAt, p.snowBlocked]) {
    assert.ok(blocked(x, floor + 1, z) && blocked(x, floor + 2, z), name)
    assert.ok(!blocked(x, floor + top, z) && !blocked(x, floor + 12, z), 'above the ' + name)
    assert.ok(p.blockedAt(x, z, floor) && p.blockedAt(x, z, floor + 2), 'nobody walks through the ' + name)
  }
})

test('things fly out of an open window but not through a closed one', () => {
  const { hinge, along, into, width, low, high } = casements.kitchen
  const out = n => flat(hinge[0] + along[0] * width / 2 - into[0] * n, hinge[1] + along[1] * width / 2 - into[1] * n)
  const { s, p } = visit(flat(1.3, -4.4), { stairStep: flatStep })
  const y = flatFloor + (low + high) / 2
  assert.equal(flatRoom(...out(-.6)), 'kitchen')
  assert.ok(!throughWindow(...[out(.2)].map(([x, z]) => [x, y, z])[0], s))
  assert.ok([0, .1, .2, .3].some(n => p.snowBlocked(out(n)[0], y, out(n)[1])))
  s.windows = { kitchen: { open: true, swing: 1 } }
  for (let n = -.3; n < 1.4; n += .05) assert.ok(!p.snowBlocked(out(n)[0], y, out(n)[1]), 'open at ' + n.toFixed(2))
  assert.ok(!throughWindow(out(.2)[0], flatFloor + low - .1, out(.2)[1], s), 'the wall under the sill stays')
})

test('only the roof itself is solid, so things fly in under the eaves', () => {
  const s = { mode: 'walk', x: 0, z: 0, season: 1, yaw: 0, jump: 0 }
  const p = walker({ buildings: [], lakes: [] }, s, true, () => 5, () => 5, [], { height: () => 8 })
  assert.ok(!p.snowBlocked(0, 6.5, 0) && p.snowBlocked(0, 7.9, 0) && !p.snowBlocked(0, 8.1, 0))
})

test('a thing in the air flies right up to a wall and a trunk where a person needs room', () => {
  const s = { mode: 'walk', x: 0, z: 0, season: 1, yaw: 0, jump: 0 }, ring = [[10, -9], [10.3, -9], [10.3, 9], [10, 9]]
  const p = walker({ buildings: [['wall', ring]], lakes: [] }, s, true, () => 0, () => 0, [], { height: () => -Infinity },
    { round: (x, z, visit) => visit(-10, 0, .4, 3) })
  for (const blocked of [p.wallAt, p.snowBlocked]) {
    assert.ok(!blocked(9.9, 1, 0) && blocked(9.98, 1, 0) && blocked(10.15, 1, 0))
    // Up to the bark, and past the top of a little tree.
    assert.ok(!blocked(-9.79, 1, 0) && blocked(-9.81, 1, 0) && blocked(-10, 2.9, 0) && !blocked(-10, 3.1, 0))
    // Nobody says how high this wall is. What is drawn there does.
    assert.ok(blocked(10.1, 9, 0) && !blocked(10.1, 9, 0, true) && blocked(-10, 1, 0, true))
  }
  assert.ok(p.blockedAt(9.7, 0, 0) && p.blockedAt(-9.7, 0, 0) && !p.blockedAt(9.5, 0, 0))
  // Nobody on a roof feels the column that holds it up.
  assert.ok(!p.blockedAt(-10, 0, 3.3))
  // Whoever leans on the wall still throws against it.
  s.x = 9.57
  assert.ok(p.wallAt(10.1, 1, 0))
})

test('rockets can be planted from a bench, in the air and on a roof, and beside one that is in the way', () => {
  const { s, p } = visit([1481.42, -92.93], { yaw: -31.513 * Math.PI / 180 })
  assert.ok(p.toggleSeat())
  p.step(.6, 0, 0, false)
  assert.ok(s.seat && !s.seatMotion)
  assert.ok(p.dropPoint(), 'the ground in front of the bench')
  const bag = pocket(undefined, () => null)
  bag.takeRockets(6)
  const w = { mode: 'walk', x: 100, z: 0, pitch: 0, yaw: 0, crouch: 0, jump: .6, seat: {} }
  const turns = []
  const player = { surface: () => 7, snowBlocked: () => false, onRoof: true, climbing: false,
    dropPoint: (turn = 0) => {
      turns.push(turn)
      return { x: 100 - Math.sin(turn) * 1.2, y: 7, z: -Math.cos(turn) * 1.2 }
    } }
  const show = fireworks({ s: w, player, bag, inside: () => true, target: () => null })
  assert.equal(show.launch(), 'planted')
  assert.deepEqual(turns.slice(0, 1), [0])
  player.onRoof = false
  show.step(3)
  w.yaw = 2
  assert.equal(show.launch(), 'inside', 'never under a roof')
})

test('a snowball flies on ahead of whoever runs after it', () => {
  const thrown = run => {
    const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: .1, crouch: 0, jump: 0, snowball: true, hasSnowball: true }
    const snow = snowPlay(s, { surface: () => 0, snowGround: () => 0, snowBlocked: () => false, velocity: () => run })
    snow.step(0)
    assert.equal(snow.use(8), 'throw')
    const { vx, vy, vz } = snow.balls[0], { yaw, pitch, speed } = snow.aimed
    // Friends work it out again from what they are told.
    for (const [a, b] of [[vx, -Math.sin(yaw) * Math.cos(pitch) * speed], [vy, -Math.sin(pitch) * speed], [vz, -Math.cos(yaw) * Math.cos(pitch) * speed]]) assert.ok(Math.abs(a - b) < 1e-9)
    return snow.balls[0]
  }
  const still = thrown({ x: 0, z: 0 }), ahead = thrown({ x: 0, z: -8 }), aside = thrown({ x: 5, z: 0 })
  assert.ok(still.vz < -7.9 && Math.abs(ahead.vz - still.vz + 4.8) < 1e-9 && Math.abs(ahead.vy - still.vy) < 1e-9)
  assert.ok(Math.abs(aside.vx - 3) < 1e-9)
})

test('snowballs fly indoors and from a seat, and a refusal shakes the hand once', () => {
  const at = shopPosition(8.1, 13)
  const { s, p } = visit(at, { season: 3, snowball: true, hasSnowball: true })
  const snow = snowPlay(s, p)
  snow.step(0)
  assert.ok(indoors(s.x, s.z))
  assert.equal(snow.use(), 'throw')
  assert.equal(snow.balls.length, 1)
  Object.assign(s, { snowball: true, hasSnowball: true, seat: { x: s.x, z: s.z, y: p.surface(s.x, s.z), exit: { x: s.x, z: s.z } } })
  snow.step(1)
  assert.equal(snow.use(), 'throw')
  assert.equal(snow.refusal, 1)
  snow.refuse()
  assert.equal(snow.refusal, 0)
  assert.ok(snow.step(.1), 'keeps drawing the hand')
  assert.ok(snow.refusal > 0 && snow.refusal < 1)
  snow.step(1)
  assert.equal(snow.refusal, 1)
})
