import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { binSpots, shopPoint } from '../src/shopPlan.js'
import { foragePlay } from '../src/forage.js'
import { food, foodIds } from '../src/foodPlan.js'
import { foodModel } from '../src/foodModel.js'
import { foodItem } from '../src/items.js'
import { junkBox, litterObstacles, oldSet } from '../src/litterPlan.js'
import { fits, kinds } from '../src/lostPlan.js'
import { partField, partSpots } from '../src/partField.js'
import { junkBoxParts, oldSetParts, partGeometry, partShape } from '../src/partModel.js'
import { isPart, partIds } from '../src/partPlan.js'
import { pocket } from '../src/pocket.js'
import sizes from '../src/thingSizes.js'
import { thingModel } from '../src/thingView.js'
import { isThing, readThing, writeThing } from '../src/tossPlan.js'

const { hypot } = Math, town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
const row = shopPoint((binSpots[0] + binSpots.at(-1)) / 2, 48.5), door = [1206.3, 87.4]
const memory = (value = null) => ({ getItem: () => value, setItem: (_, v) => { value = v } })

test('every kind of part can be found by the bins near the flat, whatever the day', () => {
  assert.ok(hypot(row[0] - door[0], row[1] - door[1]) < 40, 'the row is across the square')
  for (let day = 20400; day < 20420; day++) {
    const spots = partSpots(day), near = spots.filter(p => hypot(p.x - row[0], p.z - row[1]) < 7)
    assert.deepEqual([...new Set(near.map(p => p.food))].sort(), [...partIds].sort())
    assert.ok(spots.length >= 28 && spots.every(p => isPart(p.food) && p.kind === 'part'))
    assert.deepEqual(partSpots(day), spots, 'the same for everybody')
  }
  assert.notEqual(partSpots(20400)[0].food, partSpots(20401)[0].food)
})

test('they lie apart from one another, and never inside something', () => {
  const spots = partSpots(20400), solid = litterObstacles(town)
  const within = ([x, z], ring) => ring.reduce((odd, [a, b], i) => { const [c, d] = ring.at(i - 1); return b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a ? !odd : odd }, false)
  spots.forEach((p, i) => {
    for (const q of spots.slice(0, i)) assert.ok(hypot(p.x - q.x, p.z - q.z) > .25, `${p.food} ${q.food}`)
    if (!p.foot) assert.ok(!solid.some(({ ring }) => within([p.x, p.z], ring)), `${i} ${p.food} is inside`)
    for (const u of binSpots) if (!p.foot) assert.ok(hypot(p.x - shopPoint(u, 49.533)[0], p.z - shopPoint(u, 49.533)[1]) > .6)
  })
  assert.ok(solid.some(o => o.ring === oldSet.ring) && solid.some(o => o.ring === junkBox.ring), 'nobody walks through the television')
})

test('a part is picked up with a look and a press, and later there is another', () => {
  const field = partField(() => 28), earned = [], bag = pocket(id => earned.push(id), () => memory(), null), heard = []
  const p = field(...row, 9).find(p => !p.foot), s = { mode: 'walk', x: p.x, z: p.z + 1.2, y: 0, yaw: 0, pitch: 0, jump: 0, crouch: 0, immersion: 0, bob: 0, season: 3, eating: 9, burThrow: 9 }
  s.pitch = Math.atan2(1.77 - (p.y - 28), 1.2)
  const player = { surface: () => 28, climbing: false, velocity: () => ({ x: 0, z: 0 }) }
  let full = true
  const play = foragePlay({ s, player, plants: [], more: field, basket: id => !full && (bag.buyFood(id), true), sound: kind => heard.push(kind), tasted: bag.taste })
  assert.equal(play.target(), p)
  assert.equal(play.pick(), 'full')
  full = false
  assert.equal(play.pick(), p.food)
  assert.deepEqual([bag.portions(p.food), heard, play.target()], [1, ['clink'], undefined])
  play.step(1000)
  assert.equal(play.target(), undefined, 'not while somebody stands there')
  s.z += 30
  play.step(1)
  s.z -= 30
  assert.equal(play.target(), p)
  // In every season.
  for (const season of [0, 1, 2]) { s.season = season; play.step(.1); assert.equal(play.target(), p) }
})

test('six different ones earn a badge, and none of them is a snack', () => {
  const earned = [], bag = pocket(id => earned.push(id), () => memory(), null)
  partIds.slice(0, 5).forEach(bag.taste)
  bag.taste(partIds[0])
  assert.deepEqual([bag.progress('radio'), bag.progress('snacks'), earned.includes('radio')], [[5, 6], [0, 10], false])
  bag.taste(partIds[5])
  assert.ok(earned.includes('radio'))
})

test('they take one place in the bag, and friends can throw them to each other', () => {
  const bag = pocket(() => {}, () => memory(), null), s = {}
  for (const id of partIds) bag.buyFood(id)
  assert.equal(kinds(s, bag).filter(i => isPart(i.id)).length, 1)
  assert.ok(fits(s, bag, 'plata'))
  for (const id of partIds) {
    assert.ok(isThing(id) && food(id).ask.every(Boolean) && foodItem(id, bag).use.length > 10, id)
    assert.equal(readThing(writeThing({ x: 1186, y: 28, z: 113, k: id, r: 1, a: 1, s: 5 }))?.k, id)
  }
  const first = foodIds.indexOf(partIds[0])
  assert.ok(foodIds.slice(first, first + partIds.length).every(isPart) && first > foodIds.indexOf('sanki'), 'after everything that older saves know')
})

test('the shapes lie flat, fit the hand and stay cheap', () => {
  for (const id of partIds) {
    const g = partGeometry(id), { min, max } = g.boundingBox
    assert.ok(Math.abs(min.y) < 1e-6 && max.y < .08 && Math.max(max.x - min.x, max.z - min.z) < .2, id)
    assert.ok(g.attributes.position.count < 7000, id)
    const held = foodModel(id).group.children
    assert.equal(held.length, 1, id)
    assert.equal(held[0].geometry, partShape(id), id)
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite), id)
  }
  assert.ok(oldSetParts().attributes.position.count + junkBoxParts().attributes.position.count < 36000)
})

test('discarded radio parts still match their solid dimensions to the millimetre', () => {
  for (const k of partIds) {
    const { half, long, aside } = thingModel({ k, r: 1 }).userData
    const measured = [half, long, aside].map(v => Math.round(2000 * v))
    const row = sizes.trim().split('\n').find(line => line.split(' ').includes(k))
    assert.deepEqual(measured, row.split(' ').slice(0, 3).map(Number), k)
  }
})
