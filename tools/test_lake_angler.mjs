import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { lakeAngler } from '../src/lakeAngler.js'
import { skipStill } from '../src/stillScene.js'
import { routePlants } from '../src/okunovka.js'
import { bank, park, fishingDay, onRidePath, ridePath } from '../src/anglerPath.js'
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
    assert.ok(onRidePath(x, z))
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
  return { scene, prepared, tick, bike: step.bike }
}

test('the only bike available to take is the one in the scene, moving or parked', () => {
  const { scene, tick, bike } = watch()
  assert.ok(!bike() && !onRidePath(bank.x, bank.z) && !onRidePath(NaN, park.z))
  tick(0)
  const roadster = scene.getObjectByName('Roadster')
  assert.ok(bike().moving && bike().speed > 3)
  assert.equal(bike().yaw, roadster.rotation.y)
  assert.equal(bike().x, roadster.position.x)
  tick(19)
  assert.ok(!bike().moving && !bike().speed)
  assert.equal(bike().x, park.x)
  assert.equal(bike().z, park.z)
  tick(.1, {}, [], { paused: true })
  assert.ok(!bike())
  tick(.1)
  assert.ok(bike())
  tick(.1, { x: 0 })
  assert.ok(!bike())
  tick(.1, { weather: 'rain' })
  assert.ok(!bike())
})

test('intercepted on the causeway or while fishing, Kolya steps aside, protests and goes home on foot', () => {
  for (const at of [1, 12.9, 22, 59]) {
    const { scene, tick, bike } = watch()
    tick(at)
    const rider = scene.getObjectByName('Kolya'), roadster = scene.getObjectByName('Roadster')
    const start = rider.position.clone(), last = start.clone(), arm = rider.getObjectByName('Left hand')
    const lost = { bikeTaken: true }
    for (let i = 1; i <= 9 * 30; i++) {
      tick(1 / 30, {}, [], lost)
      assert.ok(!bike() && !roadster.visible && scene.children[0].visible)
      assert.ok(last.distanceTo(rider.position) < .16, 'the angler stays in view without jumping')
      last.copy(rider.position)
      if (i === 30) {
        assert.ok(arm.position.y > 1.5, 'he raises his free hand')
        assert.ok(!scene.getObjectByName('Float').visible)
      }
      if (i > 20) assert.ok(abs(rider.position.y - floor(rider.position.x, rider.position.z)) < .05)
    }
    assert.ok(last.distanceTo(start) > 4)
    tick(1, { mode: 'map' }, [], { paused: true })
    assert.ok(!bike() && !scene.children[0].visible)
    tick(.04, {}, [], lost)
    assert.ok(!bike() && !roadster.visible && last.distanceTo(rider.position) < .16)
  }
})

test('a late arrival or reduced motion never brings back an already claimed roadster', () => {
  for (const reduced of [false, true]) {
    const { scene, tick, bike } = watch(reduced)
    const taken = { bikeTaken: true }
    tick(0, {}, [], taken)
    assert.ok(!bike())
    tick(22, {}, [], taken)
    const roadster = scene.getObjectByName('Roadster')
    assert.ok(!bike() && !roadster.visible)
    assert.equal(scene.getObjectByName('Kolya').position.z, bank.z)
    assert.ok(tick(.01))
    assert.ok(bike() && roadster.visible)
    assert.ok(tick(.02, {}, [], taken))
    assert.ok(!bike() && !roadster.visible)
    if (reduced) assert.equal(tick(1, {}, [], taken), false)
  }
})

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
  assert.ok(tick(0, {}, [], { notice: () => assert.fail('no startle in reduced motion') }))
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

test('late arrivals see the current cast or an empty bank without restarting the trip', () => {
  const { scene, prepared, tick } = watch()
  assert.equal(tick(0, {}, [], { elapsed: 90 }), false)
  assert.equal(prepared.length, 0)
  tick(0, {}, [], { outside: false })
  assert.equal(tick(1, { x: 0 }, [], { elapsed: 3 }), false)
  assert.ok(tick(0, {}, [], { elapsed: 35 }))
  const float = scene.getObjectByName('Float')
  assert.equal(scene.getObjectByName('Kolya').position.z, bank.z)
  assert.ok(float.visible && abs(float.position.y - bank.level) < .02)
  tick(.1)
  assert.ok(float.visible && abs(float.position.y - bank.level) < .02)
})

function signal(tick, kind, side = 1) {
  let where
  tick(0, {}, [], { notice({ x, y, z }) {
    where = { x, y, z }
    return { kind, x: x + 2 * side, y, z: z + 1, radius: 6 }
  } })
  return where
}

test('at the bank he nods to a wave, looks up at a whistle and down at paper, with time to settle', () => {
  const { scene, tick } = watch()
  tick(22)
  const rider = scene.getObjectByName('Kolya'), head = rider.getObjectByName('Head')
  const feet = signal(tick, 'wave')
  assert.equal(feet.z, bank.z)
  assert.equal(feet.y, rider.position.y)
  tick(.38)
  const raised = head.rotation.x
  assert.ok(head.rotation.y > .75)
  tick(.22)
  assert.ok(head.rotation.x < raised - .25)
  tick(1.6)
  signal(tick, 'wave', -1)
  tick(.6)
  assert.ok(abs(head.rotation.y) < .06, 'no repeated nod during cooldown')
  tick(.3)
  signal(tick, 'whistle', -1)
  tick(.6)
  assert.ok(head.rotation.y < -.9 && head.rotation.x > .18)
  tick(2.5)
  signal(tick, 'paper')
  tick(.6)
  assert.ok(head.rotation.y > .9 && head.rotation.x < -.1)
  tick(1)
  assert.ok(abs(head.rotation.y) < .06)
})

test('a fright interrupts the greeting and cast without releasing either the rod or reel', () => {
  const { scene, tick } = watch()
  tick(22)
  const man = scene.getObjectByName('Kolya'), head = man.getObjectByName('Head'), rod = man.getObjectByName('Rod')
  const left = man.getObjectByName('Left hand'), right = man.getObjectByName('Right hand')
  signal(tick, 'wave')
  tick(.59)
  const turn = head.rotation.y, angle = rod.rotation.x
  signal(tick, 'blast', -1)
  assert.equal(head.rotation.y, turn)
  tick(.12)
  assert.ok(rod.rotation.x > angle + .15)
  for (let i = 0; i < 12 * 30; i++) {
    tick(1 / 30)
    assert.ok(rod.position.distanceTo(right.position) < .001)
    const hub = new Vector3(-.034, .138, -.064).applyQuaternion(rod.quaternion).add(rod.position)
    assert.ok(abs(hub.distanceTo(left.position) - .031) < .001)
    if (i === 13) assert.ok(head.rotation.y < -.9)
    if (i === 80) assert.ok(abs(head.rotation.y) < .06)
  }
})

test('an impact checks the pedals, then he regains speed with both hands on the bars', () => {
  const { scene, tick } = watch()
  tick(1)
  const bike = scene.getObjectByName('Roadster'), man = scene.getObjectByName('Kolya')
  const start = bike.position.clone(), steering = bike.getObjectByName('Fork')
  const feet = signal(tick, 'impact')
  assert.equal(feet.x, bike.position.x)
  assert.equal(feet.z, bike.position.z)
  for (let i = 0; i < 30; i++) {
    tick(1 / 60)
    for (const side of [-1, 1]) {
      const grip = new Vector3(side * .264, .692, .195).applyQuaternion(steering.quaternion).add(steering.position)
      const hand = man.getObjectByName(side < 0 ? 'Left hand' : 'Right hand')
      assert.ok(grip.distanceTo(hand.position) < .001)
    }
  }
  assert.ok(start.distanceTo(bike.position) < 1.8)
  tick(2)
  start.copy(bike.position)
  tick(.5)
  assert.ok(start.distanceTo(bike.position) > 2.3)
})
