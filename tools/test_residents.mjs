import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { floor, roads, terrain, town, visitor } from './land.mjs'
import { residents } from '../src/residents.js'
import { play } from '../src/gameMode.js'
import { betweenHouses } from '../src/flowerHeads.js'
import { neighbourhoodCats } from '../src/cats.js'
import { shopPoint } from '../src/shopPlan.js'
import { doorX, swingSunDoors } from '../src/sunPlan.js'
import { catPlaces } from '../src/catPlaces.js'
import { roofField } from '../src/roofWalk.js'

const dt = 1 / 24

test('story residents follow Tuesday even when the player starts on a weekend', t => {
  t.mock.method(Date.prototype, 'getDay', () => 6)
  t.after(() => play('explore'))
  for (const [mode, expected] of [['tuesday', 2], ['explore', 6]]) {
    play(mode)
    let weekday
    const yard = (s, dt, context) => { weekday = context.day }
    const step = residents(new Scene(), floor, false, () => {}, () => true, () => {}, null, yard)
    const s = { mode: 'walk', timeOfDay: 'night', x: 1192, z: 74, season: 1, weather: 'clear' }
    step(s, dt, { surface: floor }, { others: [] }, {}, {})
    assert.equal(weekday, expected)
  }
})

function walk(reduced = false) {
  const { s, player } = visitor(...shopPoint(29, 10.81), 1.42, { timeOfDay: 'morning' })
  const scene = new Scene(), added = [], cats = neighbourhoodCats(scene, terrain, roads, () => .5)
  cats.explore({ places: catPlaces({ ground: terrain, roof: roofField(terrain), sunny: () => false }),
    level: player.surface, open: (x, z) => !player.start(x, z, 0).error })
  const bag = { greeted: () => false, greet() {} }, sound = { chat() {}, nearby() {}, forage() {} }
  const update = residents(scene, floor, reduced, root => added.push(root), betweenHouses(town.buildings), () => undefined, cats)
  return { s, player, scene, added, cats, sound, activities: update.activities, step() {
    swingSunDoors(s, dt, false)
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

test('the bite for Ryzhik rests on fresh snow and follows it down to the gravel', () => {
  const { scene, step, s, player, cats } = walk()
  s.season = 3
  let cover = .39
  player.snowDepth = () => cover
  player.snowDepth.surface = (x, z) => player.surface(x, z) + cover
  cats.explore({ snowDepth: player.snowDepth })
  for (let i = 0; i < 25 / dt; i++) {
    step()
    const bite = scene.getObjectByName('Ryzhik’s breakfast')
    if (!bite?.visible) continue
    const { x, y, z } = bite.position
    const base = player.surface(x, z)
    if (Math.abs(y - base - cover - .034) > .0001) continue
    cover = 0
    step()
    assert.ok(Math.abs(bite.position.y - base - .06 - .034) < .0001)
    return
  }
  assert.fail('No food reached the snow')
})

test('residents build only on approach and leave the scene when we go to the map', () => {
  const far = walk()
  far.s.x = -1000
  far.step()
  assert.equal(far.added.length, 0)
  const locations = [[1192, 74, 'tamara'], [1027.1, -405.4, 'Schoolyard catch'], [565, -117.4, 'Lake angler']]
  for (const [x, z, name] of locations) {
    const { s, added, step } = walk()
    Object.assign(s, { x, z, timeOfDay: 'daytime', mode: 'walk' })
    for (let i = 0; i < 5; i++) step()
    assert.ok(added.some(root => root.name === name && root.visible), name)
    s.mode = 'map'
    step()
    assert.ok(added.every(root => !root.visible))
    assert.equal(step(), false)
    s.mode = 'walk'
    step()
    assert.ok(added.some(root => root.name === name && root.visible), name)
    assert.equal(added.length, name === 'tamara' ? 2 : 1)
  }
})

test('the map pauses breakfast without bringing Vera back to the start of her route', () => {
  const { s, scene, step } = walk()
  for (let i = 0; i < 12 / dt; i++) step()
  const vera = scene.getObjectByName('vera'), bite = scene.getObjectByName('Ryzhik’s breakfast')
  const start = vera.position.clone()
  assert.ok(bite.visible)
  s.mode = 'map'
  for (let i = 0; i < 10; i++) step()
  assert.ok(!vera.visible && !bite.visible && !s.sunPassing)
  s.mode = 'walk'
  step()
  assert.ok(vera.visible && bite.visible && vera.position.distanceTo(start) < .05)
})

test('each shopper goes indoors once and stops drawing or making footsteps', () => {
  const { s, added, step, sound, activities } = walk()
  const doors = []
  sound.household = cue => { if (cue.kind === 'door') doors.push(cue.site) }
  s.timeOfDay = 'daytime'
  ;[s.x, s.z] = shopPoint(-3, 16)
  for (let i = 0; i < 85 / dt; i++) step()
  assert.deepEqual(doors, [[1171.8, 72.6], [1157.2, 66.9]])
  assert.equal(activities.tamara, 'washing hands')
  assert.equal(activities.pavel, 'reading')
  assert.equal(added.length, 2)
  assert.ok(added.every(root => !root.visible))
  sound.nearby = () => assert.fail('footsteps after getting home')
  for (let i = 0; i < 15 / dt; i++) assert.equal(step(), false)
  assert.equal(activities.tamara, 'unpacking')
  assert.equal(added.length, 2)
})

test('an entire storm and night require no residents, poses, paths or terrain samples', () => {
  const scene = new Scene()
  const unused = () => assert.fail('work for an indoor resident')
  const step = residents(scene, unused, false, unused, unused, unused)
  const s = { mode: 'walk', timeOfDay: 'daytime', x: 1192, z: 74, season: 1, weather: 'thunderstorm' }
  const player = { surface: unused }, friends = { others: [] }
  for (const time of ['daytime', 'night']) {
    s.timeOfDay = time
    if (time === 'night') s.weather = 'clear'
    for (let i = 0; i < 360 / dt; i++) assert.equal(step(s, dt, player, friends, {}, {}), false)
    assert.equal(scene.children.length, 0)
  }
  assert.ok(Object.values(step.activities).every(task => task === 'asleep'))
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
