import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { floor, roads, terrain, town, visitor } from './land.mjs'
import { residents } from '../src/residents.js'
import { betweenHouses } from '../src/flowerHeads.js'
import { neighbourhoodCats } from '../src/cats.js'
import { shopPoint } from '../src/shopPlan.js'
import { doorX } from '../src/sunPlan.js'
import { catPlaces } from '../src/catPlaces.js'
import { roofField } from '../src/roofWalk.js'

const dt = 1 / 24
function walk(reduced = false) {
  const { s, player } = visitor(...shopPoint(29, 10.81), 1.42, { timeOfDay: 'morning' })
  const scene = new Scene(), added = [], cats = neighbourhoodCats(scene, terrain, roads, () => .5)
  cats.explore({ places: catPlaces({ ground: terrain, roof: roofField(terrain), sunny: () => false }),
    level: player.surface, open: (x, z) => !player.start(x, z, 0).error })
  const bag = { greeted: () => false, greet() {} }, sound = { chat() {}, nearby() {}, forage() {} }
  const update = residents(scene, floor, reduced, root => added.push(root), betweenHouses(town.buildings), () => undefined, cats)
  return { s, player, scene, added, cats, step() {
    cats.step(s, dt)
    return update(s, dt, player, { others: [] }, bag, sound)
  } }
}

test('a real morning visit takes a bite from Vera’s hand to Ryzhik’s muzzle', () => {
  const { scene, cats, step, s, player } = walk()
  assert.ok(!player.start(s.x, s.z, 0).error)
  let first, landed, dip, fed
  const hand = new Vector3()
  for (let i = 0; i < 25 / dt; i++) {
    step()
    const morsel = scene.getObjectByName('Ryzhik’s breakfast'), cat = cats.roaming[0]
    if (!morsel) continue
    if (!first) {
      scene.getObjectByName('vera').getObjectByName('handR').getWorldPosition(hand)
      first = morsel.position.clone()
      assert.ok(hand.distanceTo(first) < .01)
    }
    if (cat.dip > .53) {
      dip = true
      assert.ok(Math.hypot(morsel.position.x - cat.x, morsel.position.z - cat.z) < .4)
      if (!morsel.visible) fed = true
    }
    if (morsel.visible && Math.abs(morsel.position.y - first.y) > .32) landed = true
  }
  assert.deepEqual([!!first, !!landed, !!dip, !!fed], [true, true, true, true])
})

test('residents build only on approach and leave the scene when we go to the map', () => {
  const { s, added, step } = walk()
  s.x = -1000
  step()
  assert.equal(added.length, 0)
  const locations = [[1192, 74, 'tamara'], [1027.1, -405.4, 'Schoolyard catch'], [565, -117.4, 'Lake angler']]
  for (const [x, z, name] of locations) {
    Object.assign(s, { x, z, timeOfDay: 'daytime', mode: 'walk' })
    for (let i = 0; i < 5; i++) step()
    assert.ok(added.some(root => root.name === name && root.visible), name)
    s.mode = 'map'
    step()
    assert.ok(added.every(root => !root.visible))
  }
  assert.equal(added.length, 4)
})

test('a quiet walk keeps the neighbours at rest without operating doors', () => {
  const { s, step, scene } = walk(true)
  step()
  const root = scene.getObjectByName('vera'), start = root.position.clone()
  for (let i = 0; i < 100; i++) assert.ok(!step())
  assert.ok(root.visible && root.position.equals(start))
  assert.ok(!s.sunPassing)
  s.timeOfDay = 'night'
  step()
  assert.ok(!root.visible)
})

test('a distant round redraws only when somebody comes into view, already in place', () => {
  const { s, added, step } = walk()
  s.timeOfDay = 'daytime'
  ;[s.x, s.z] = shopPoint(doorX, 82)
  for (let i = 0; i < 6; i++) assert.ok(!step())
  assert.equal(added.length, 0)
  ;[s.x, s.z] = shopPoint(doorX, 55)
  assert.ok(step())
  assert.equal(added.length, 2)
  for (const root of added) assert.ok(root.visible && Math.hypot(root.position.x - s.x, root.position.z - s.z) < 68)
  ;[s.x, s.z] = shopPoint(doorX, 82)
  assert.ok(step())
  assert.ok(!step())
  assert.ok(added.every(root => !root.visible))
})

test('changing the clock on the spot retires the old shoppers and their props', () => {
  const { s, scene, step } = walk()
  for (let i = 0; i < 12 / dt; i++) step()
  const vera = scene.getObjectByName('vera'), bite = scene.getObjectByName('Ryzhik’s breakfast')
  assert.ok(vera.visible && bite.visible)
  s.timeOfDay = 'daytime'
  assert.ok(step())
  assert.ok(!vera.visible && !bite.visible)
  assert.ok(scene.getObjectByName('tamara').visible && scene.getObjectByName('pavel').visible)
  s.timeOfDay = 'night'
  assert.ok(step())
  assert.ok(!scene.getObjectByName('tamara').visible && !scene.getObjectByName('pavel').visible)
})
