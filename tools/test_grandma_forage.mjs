import assert from 'node:assert/strict'
import test from 'node:test'
import { doorWatch } from '../src/doorAudio.js'
import { flatStep } from '../src/flatPlan.js'
import { foragePlay } from '../src/forage.js'
import { play } from '../src/gameMode.js'
import { grandmaPick, grandmaTrail } from '../src/grandmaOutdoors.js'
import { grandmaStops } from '../src/grandmaPaths.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { apartmentDoor, stairDoor } from '../src/stairPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function day(overrides = {}) {
  const visitor = { mode: 'walk', x: 1201, y: 26, z: 102, stairStep: 0 }
  const s = { ...visitor, season: 1, weather: 'clear', timeOfDay: 'morning', ...overrides }
  const cap = { ...grandmaPick, crop: 1 }
  const wild = foragePlay({ s, plants: [], more: () => [cap], basket() { assert.fail('used the walker’s basket') } })
  const terrain = (x, z) => 26 + (x - 1200) * .02 - (z - 100) * .01
  const sounds = [], meals = []
  const grandma = grandmaPlay({ s, sound: id => sounds.push(id), terrain,
    gather: wild.gather, leave: () => meals.push({ ...s.grandma }) })
  const g = s.grandma
  function run(seconds, until = () => false) {
    for (let n = 0; n < seconds * 20; n++) {
      stairDoor.advance(s, .05, false)
      apartmentDoor.advance(s, .05, false)
      const { x, y, z } = g
      grandma.step(.05)
      assert.ok(Math.hypot(g.x - x, g.z - z) < .06 && Math.abs(g.y - y) < .15, g.stop)
      if (until()) return true
    }
    return false
  }
  return { grandma, g, cap, wild, meals, s, sounds, terrain, visitor, run }
}

test('leave only after the flat is quiet, take the stairs and put one mushroom on the table', () => {
  const { s, g, visitor, run, terrain, sounds, wild, cap, meals } = day()
  Object.assign(s, grandmaStops.bedroom, { stairStep: flatStep })
  assert.ok(!run(100, () => g.basket))
  Object.assign(s, visitor)
  run(24)
  assert.ok(!g.basket)
  assert.ok(run(45, () => s.apartmentOpen))
  assert.ok(g.basket && !g.picked && !g.cup)
  assert.ok(run(40, () => s.stairOpen))
  assert.equal(s.apartmentSwing, 0)
  assert.ok(run(85, () => g.act === 'gather' && g.progress > .3))
  assert.equal(s.stairSwing, 0)
  assert.equal(g.y, terrain(g.x, g.z))
  assert.deepEqual([g.x, g.z], [grandmaTrail.at(-1).x, grandmaTrail.at(-1).z])
  assert.equal(wild.taken(cap), 0)
  assert.ok(run(3, () => g.picked))
  assert.equal(wild.taken(cap), 1)
  assert.equal(wild.pick(cap), undefined)
  assert.equal(meals.length, 0)
  assert.ok(run(125, () => !g.basket))
  assert.equal(meals.length, 1)
  assert.equal(meals[0].x, grandmaStops.table.x)
  assert.equal(g.stop, 'table')
  assert.equal(sounds.filter(x => x === 'pluck').length, 1)
  assert.ok(!run(300, () => g.basket))
  assert.ok(run(100, () => g.basket))
})

test('stay in during winter, spring, storms and dark hours, or while playing Explore', () => {
  for (const change of [{ season: 0 }, { season: 3 }, { weather: 'snow' }, { weather: 'thunderstorm' },
    { timeOfDay: 'evening' }, { timeOfDay: 'night' }]) {
    const { run, g } = day(change)
    assert.ok(!run(120, () => g.basket))
  }
  play('explore')
  const { run, g } = day()
  assert.ok(!run(120, () => g.basket))
})

test('turn back from a storm mid-path, and leave doors that were open alone', () => {
  const { g, run, s, meals } = day({ season: 2, weather: 'rain', timeOfDay: 'daytime',
    apartmentOpen: true, stairOpen: true, apartmentSwing: 1, stairSwing: 1 })
  assert.ok(run(110, () => g.z > 95 && g.y < 27 && g.basket))
  s.weather = 'thunderstorm'
  assert.ok(run(70, () => !g.basket))
  assert.equal(g.stop, 'hall')
  assert.equal(s.apartmentSwing, 1)
  assert.equal(s.stairSwing, 1)
  assert.equal(meals.length, 0)
})

test('wait for a walker on the trail and return empty-handed if someone got there first', () => {
  const { s, visitor, g, run, wild, cap, meals } = day()
  Object.assign(s, grandmaTrail[8])
  assert.ok(run(100, () => Math.hypot(g.x - s.x, g.z - s.z) < .62))
  run(1)
  const { x, z } = g
  run(3)
  assert.deepEqual([g.x, g.z], [x, z])
  Object.assign(s, visitor)
  assert.ok(run(75, () => g.act === 'gather'))
  assert.ok(wild.gather(cap))
  assert.ok(run(120, () => !g.basket))
  assert.equal(g.stop, 'hall')
  assert.equal(meals.length, 0)
})

test('save the return destination and finish without a second harvest after a season change', () => {
  const { g, run, grandma } = day()
  assert.ok(run(145, () => g.picked && g.act !== 'gather'))
  const back = day({ season: 3 })
  assert.ok(back.grandma.match(grandma.row()))
  assert.ok(back.run(130, () => back.g.stop === 'table'))
  assert.equal(back.meals.length, 1)
  assert.equal(back.sounds.length, 0)
  back.grandma.fresh()
  assert.equal(back.g.stop, 'bedroom')
  assert.ok(!back.g.picked && !back.g.basket)
})

test('an unexplored flat stays occupied until somebody is in the neighbourhood', () => {
  const { s, g, visitor, run } = day({ x: 435, z: -108 })
  assert.ok(!run(125, () => g.basket))
  Object.assign(s, visitor)
  const listen = doorWatch()
  listen(s)
  assert.ok(run(45, () => s.apartmentOpen))
  const [{ from }] = listen(s)
  assert.ok(Math.hypot(from.x - g.x, from.z - g.z) < 2)
  assert.ok(run(45, () => s.stairOpen))
  const entrance = listen(s).find(sound => sound.kind === 'steel')
  assert.ok(Math.hypot(entrance.from.x - g.x, entrance.from.z - g.z) < 2)
})
