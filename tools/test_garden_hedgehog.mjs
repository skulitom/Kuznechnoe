import assert from 'node:assert/strict'
import test from 'node:test'
import { house, land, town, trees, visitor } from './land.mjs'
import { gardenRound } from '../src/animalPlan.js'
import { wildlife } from '../src/animals.js'
import { fieldPlan } from '../src/fieldPlan.js'
import { habitats } from '../src/habitats.js'
import { yardFences, novBuildings } from '../src/novYards.js'
import { dice } from '../src/snakePlan.js'
import { readWalkLink } from '../src/walkLink.js'

const view = readWalkLink('#walk=61.12072593,29.88340137,161,18,60')
const { player } = visitor(view.x, view.z, view.yaw)
const open = (x, z) => !player.start(x, z, 0).error
const obstacles = [...yardFences(town), ...novBuildings]
const fieldGround = fieldPlan({ kind: land, house, taken: () => false, woods: trees })
const { animalGround } = habitats({
  nearHouse: house, landKind: land, fieldGround, lakeAt: player.waterAt, everyTree: trees,
  roofed: (x, z) => obstacles.some(o => o.contains(x, z)), streams: { inside: () => false },
  railLines: { blocked: () => false },
}, town.buildings)
function visit() {
  const s = { ...view, mode: 'walk', season: 1, timeOfDay: 'evening', weather: 'clear' }
  const wild = wildlife({ ground: player.surface, trees, random: dice(5),
    where: (x, z, kind) => kind === 'hedgehog' && animalGround(x, z, kind) })
  wild.explore({ open, level: player.surface })
  function run(seconds, watch) {
    for (let i = 0; i < 30 * seconds; i++) {
      wild.step(s, 1 / 30, [], 1000)
      if (watch?.(i)) break
    }
  }
  const find = () => wild.list.find(c => c.kind === 'hedgehog')
  return { s, wild, run, find }
}

test('the hedgehog by the garden sheds keeps its dusk hours in spring, summer and autumn', () => {
  const { s, run, find } = visit()
  assert.ok(open(s.x, s.z))
  for (const season of [0, 1, 2, 3]) {
    s.season = season
    for (const timeOfDay of ['morning', 'daytime', 'evening', 'night']) {
      s.timeOfDay = timeOfDay
      run(.1)
      assert.equal(!!find(), season < 3 && ['evening', 'night'].includes(timeOfDay))
    }
  }
  for (const weather of ['snow', 'thunderstorm']) {
    Object.assign(s, { season: 1, weather, timeOfDay: 'evening' })
    run(.1)
    assert.ok(!find())
  }
})

test('it comes out from the wire, crosses the lane, sniffs and returns without cutting a fence', () => {
  const { wild, run, find } = visit()
  let noseDown = false, snuffles = 0, previous, next = 1
  const stops = [...gardenRound, gardenRound[0]]
  run(170, i => {
    const c = find()
    if (previous) assert.ok(Math.hypot(c.x - previous.x, c.z - previous.z) < .009)
    previous = { x: c.x, z: c.z }
    if (i % 10 === 0) {
      assert.ok(open(c.x, c.z) && !obstacles.some(o => o.contains(c.x, c.z, .4)))
      assert.ok(Math.abs(c.y - player.surface(c.x, c.z)) < .01)
    }
    if (c.speed < .01 && c.pose.tip < -.23) noseDown = true
    if (c.speed < .01 && wild.sounds.some(e => e.name === 'snuffle')) snuffles++
    if (Math.hypot(c.x - stops[next].x, c.z - stops[next].z) < .15) next++
    return next === stops.length
  })
  assert.equal(next, stops.length)
  assert.ok(noseDown && snuffles > 3)
})

test('an impact and a hand with sausage interrupt the round, then it resumes', () => {
  const { s, wild, run, find } = visit()
  run(5)
  const c = find(), { x, y, z } = c
  wild.disturb({ kind: 'impact', x, y, z, radius: 2 })
  run(.5)
  assert.equal(c.mode, 'ball')
  s.food = 'sosiski'
  assert.equal(wild.action(s), null)
  run(30, () => wild.action(s) === c)
  assert.equal(wild.feed(s), c)
  assert.equal(c.mode, 'eat')
  s.food = null
  run(60)
  assert.equal(find(), c)
  assert.ok(c.z > 257 && c.mode !== 'eat')
})

test('an offer from behind the wire does not pull it through the fence', () => {
  const { s, run, find } = visit()
  run(.1)
  Object.assign(s, { x: 1269, z: 259, yaw: Math.PI / 2, food: 'sosiski' })
  assert.ok(open(s.x, s.z))
  run(18, i => {
    const c = find()
    if (i % 10 === 0) assert.ok(open(c.x, c.z) && c.x < 1266.5)
  })
  s.food = null
  run(30)
  assert.ok(find().x < 1263)
})
