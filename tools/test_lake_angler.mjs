import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { lakeAngler } from '../src/lakeAngler.js'
import { skipStill } from '../src/stillScene.js'
import { routePlants } from '../src/okunovka.js'
import { bank, park, fishingDay, ridePath } from '../src/anglerPath.js'
import { floor, trees, water, visitor, town, terrain, roads } from './land.mjs'

const { sin, cos, abs, hypot } = Math
const { player } = visitor(575, -117)
const fair = { mode: 'walk', x: 575, z: -117, yaw: 1.75, season: 1, timeOfDay: 'daytime', weather: 'clear' }

test('Kolya goes fishing before and after work, and at midday on summer days or weekends', () => {
  for (let day = 0; day <= 6; day++) {
    assert.ok(fishingDay(fair, day))
    assert.equal(fishingDay({ ...fair, season: 2 }, day), day === 0 || day === 6)
    for (const timeOfDay of ['morning', 'evening']) assert.ok(fishingDay({ ...fair, timeOfDay, season: 0 }, day))
    for (const more of [{ season: 3 }, { timeOfDay: 'night' }, { weather: 'rain' }, { weather: 'thunderstorm' }, { weather: 'snow' }])
      assert.ok(!fishingDay({ ...fair, ...more }, day))
  }
})

test('both tyres, the handlebars and the walk to the bank stay on clear dry ground', () => {
  const path = ridePath()
  const free = (x, z) => {
    const at = player.start(x, z, 0)
    assert.ok(!at.error && hypot(x - at.x, z - at.z) < .02 && !water(x, z) && trees.trunk(x, z, 2) > .55, [x, z].join())
  }
  let last = path.sample(0, floor)
  for (let i = 1; i <= 1500; i++) {
    const p = path.sample(i / 1500 * path.duration, floor)
    const { x, y, z, yaw, pitch } = p
    for (const side of [0, -.45, .45]) free(x + side * cos(yaw), z - side * sin(yaw))
    for (const end of [-.52, .52]) {
      const a = x - end * sin(yaw), b = z - end * cos(yaw)
      free(a, b)
      assert.ok(abs(y + end * sin(pitch) - floor(a, b)) < .11)
    }
    assert.ok(hypot(x - last.x, z - last.z) < .17 && abs(sin(yaw - last.yaw)) < .12)
    last = p
  }
  assert.ok(hypot(last.x - park.x, last.z - park.z) < .001 && last.speed < .1)
  for (let z = park.z; z < bank.z + .24; z += .07) free(bank.x, z)
  assert.equal(water(bank.x, bank.z + 7.5).level, bank.level)
})

function watch(reduced = false) {
  const scene = new Scene(), prepared = []
  const step = lakeAngler(scene, floor, reduced, object => {
    assert.equal(object.parent, null)
    prepared.push(object)
  })
  const tick = (dt, overrides, others, context) => step({ ...fair, ...overrides }, dt, { day: 2, surface: player.surface, others, ...context })
  return { scene, prepared, tick }
}

test('Kolya pedals in, parks, casts twice, retrieves the line and rides off', () => {
  const { scene, prepared, tick } = watch()
  scene.matrixAutoUpdate = false
  skipStill(scene)
  assert.equal(tick(1, { x: 0 }), false)
  assert.equal(tick(1, { mode: 'map' }), false)
  assert.equal(tick(1, { weather: 'rain' }), false)
  assert.equal(prepared.length, 0)
  assert.ok(tick(0))
  const rider = scene.getObjectByName('Kolya'), bike = scene.getObjectByName('Roadster')
  const body = rider.getObjectByName('body')
  const float = scene.getObjectByName('Float')
  const start = rider.position.clone()
  assert.ok(start.x > 600)
  let casts = 0, afloat = false
  for (let i = 1; i <= 65 * 30; i++) {
    tick(1 / 30)
    scene.updateMatrixWorld()
    assert.ok(body.matrixWorld.equals(rider.matrixWorld), 'the coat follows Kolya down the bank at frame ' + i)
    assert.ok(rider.position.distanceTo(start) < .2)
    start.copy(rider.position)
    const fishing = float.visible && float.position.z > bank.z + 7.49 && abs(float.position.y - bank.level) < .15
    if (fishing && !afloat) {
      casts++
      assert.ok(abs(rider.position.z - bank.z) < .01 && abs(bike.position.z - park.z) < .01)
      assert.equal(water(float.position.x, float.position.z).level, bank.level)
    }
    afloat = fishing
  }
  assert.equal(casts, 2)
  assert.ok(!float.visible && bike.position.x > park.x + 1 && rider.position.equals(bike.position))
  assert.equal(prepared.length, 1)
  assert.equal(tick(1, { mode: 'map' }), true)
  assert.equal(prepared[0].visible, false)
  tick(0)
  assert.equal(prepared.length, 1)
})

test('short shoots leave the walk from the gravel to the fishing spot visible', () => {
  const { shrubs } = routePlants(town, terrain, roads)
  let shoots = 0
  for (let i = 0; i < shrubs.length; i += 8) {
    const x = shrubs[i], z = shrubs[i + 2]
    if (x > 565 && x < bank.x + .8 && Math.abs(z - bank.z) < .6) {
      assert.ok(shrubs[i + 3] <= .25)
      shoots++
    }
  }
  assert.ok(shoots > 0)
})

test('reduced motion holds a single fishing pose until the weather changes', () => {
  const { scene, tick } = watch(true)
  assert.ok(tick(0))
  const float = scene.getObjectByName('Float'), start = float.position.clone()
  assert.ok(float.visible && abs(start.y - bank.level) < .02)
  assert.equal(tick(40), false)
  assert.ok(float.position.equals(start))
  assert.ok(tick(1, { x: 675 }))
  assert.ok(!scene.children[0].visible)
  assert.ok(tick(1))
  assert.ok(float.position.equals(start))
  assert.ok(tick(1, { weather: 'thunderstorm' }))
  assert.ok(!scene.children[0].visible)
})

test('Kolya brakes for either walker in his lane and pushes off again when it clears', () => {
  const { scene, tick } = watch(), path = ridePath()
  const { x, z } = path.sample(path.duration - 8, floor)
  for (let i = 0; i < 360; i++) tick(1 / 30, { x, z })
  const bike = scene.getObjectByName('Roadster'), stopped = bike.position.clone()
  const gap = hypot(x - stopped.x, z - stopped.z)
  assert.ok(gap > 1.15 && gap < 2.5, String(gap))
  for (let i = 0; i < 60; i++) tick(1 / 30, {}, [{ x, z }])
  assert.ok(stopped.distanceTo(bike.position) < .01)
  for (let i = 0; i < 60; i++) tick(1 / 30)
  assert.ok(stopped.distanceTo(bike.position) > 4)
})

test('a single outing ends at the far bend and resumes only with another outdoor window', () => {
  const { scene, prepared, tick } = watch()
  const indoors = () => tick(1, {}, [], { outside: false, surface: () => assert.fail('no route while indoors') })
  assert.equal(indoors(), false)
  assert.equal(prepared.length, 0)
  assert.ok(tick(80))
  const bike = scene.getObjectByName('Roadster')
  assert.ok(bike.position.x > 642)
  assert.ok(tick(1))
  assert.ok(!prepared[0].visible)
  assert.equal(tick(20, { x: 0 }), false)
  assert.equal(tick(20, {}, [], { surface: () => assert.fail('the trip has ended') }), false)
  assert.equal(indoors(), false)
  assert.ok(tick(0))
  assert.ok(bike.position.x > 600 && bike.position.x < 620)
  assert.ok(indoors())
  assert.ok(!prepared[0].visible)
  assert.equal(prepared.length, 1)
})
