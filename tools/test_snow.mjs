import assert from 'node:assert/strict'
import { test } from 'node:test'
import { walker } from '../src/walk.js'
import { snowPlay, printLife, sparkLife, markLife, maxMarks } from '../src/snowPlay.js'
import { heldItem, pocket } from '../src/pocket.js'

function winterWalk() {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: 0 }
  const snowDepth = Object.assign(() => .1, { surface: () => 10.1 })
  const player = walker({ buildings: [], lakes: [] }, s, true, () => 10, undefined, [], undefined, { snowDepth })
  const snow = snowPlay(s, player)
  snow.step(0)
  return { s, snow, player }
}

test('a snowball can be set aside until thrown or winter ends and binoculars never throw it', () => {
  const { s, snow } = winterWalk()
  s.pitch = .93
  assert.equal(snow.use(), 'scoop')
  snow.takeInHand('lens')
  assert.ok(s.hasSnowball && !s.snowball)
  assert.equal(heldItem(s), 'lens')
  assert.equal(snow.use(), undefined)
  snow.takeInHand(null)
  assert.ok(!heldItem(s) && s.hasSnowball)
  snow.takeInHand('snowball')
  assert.equal(heldItem(s), 'snowball')
  assert.equal(snow.use(), 'throw')
  assert.ok(!s.hasSnowball && !heldItem(s))
  assert.equal(snow.use(), 'scoop')
  snow.takeInHand('rocket')
  s.season = 1
  snow.step(.1)
  assert.equal(heldItem(s), 'rockets')
  assert.equal(s.hasSnowball, false)
})

test('every pickup replaces the held item and replays the lift, including outside winter', () => {
  const { s, snow } = winterWalk()
  s.pitch = .93
  assert.equal(snow.use(), 'scoop')
  assert.ok(s.snowball)
  snow.takeInHand('rocket')
  assert.ok(s.rocket && !s.snowball && !s.sparkler)
  assert.equal(snow.action(), undefined)
  s.season = 1
  assert.ok(snow.step(.2))
  assert.equal(snow.lift, .2)
  snow.takeInHand('rocket')
  assert.equal(snow.lift, 0)
  assert.ok(s.rocket)
  snow.step(.4)
  assert.equal(snow.step(.05), false)
  snow.takeInHand('sparkler')
  assert.ok(s.sparkler && !s.rocket && !s.snowball)
  assert.ok(snow.lightSparkler({ useSparkler: () => true }))
  snow.takeInHand('rocket')
  assert.ok(s.rocket && !s.sparkler && !s.sparkTime && !s.reaching)
  assert.ok(snow.lift === 0 && snow.release > .23)
})

test('a sparkler spends one on ignition, interpolates separate strokes and burns out', () => {
  const { s, snow, player } = winterWalk()
  const bag = pocket(undefined, () => null)
  Object.assign(s, { sparkler: true, pitch: .93 })
  assert.equal(snow.lightSparkler(bag), false)
  bag.takeSparklers(2)
  assert.equal(snow.use(), undefined)
  assert.ok(snow.lightSparkler(bag))
  snow.step(.2)
  assert.equal(snow.marks.length, 1)
  assert.ok(s.sparkReach > .85)
  s.yaw += .4
  snow.step(.1)
  const first = snow.marks.length
  assert.ok(first > 10)
  snow.releaseSparkler()
  s.yaw += .4
  snow.step(.1)
  assert.equal(snow.marks.length, first)
  snow.lightSparkler(bag)
  snow.step(.1)
  assert.equal(snow.marks.length, first + 1)
  assert.equal(bag.sparklers, 1)
  player.snowBlocked = () => true
  s.yaw += .1
  snow.step(.2)
  assert.equal(snow.marks.length, first + 1)
  player.snowBlocked = () => false
  snow.step(sparkLife)
  assert.ok(!s.reaching && !s.sparkler && !s.sparkTime)
  assert.equal(snow.action(), 'scoop')
  snow.step(markLife)
  assert.equal(snow.marks.length, 0)
})

test('friends draw bounded trails, clear on thaw and can still light sparklers in summer', () => {
  const { s, snow } = winterWalk()
  const friend = { slot: 2, x: 1, z: 0, y: 10, crouch: 0, pitch: 1, yaw: 0, sparkTime: 20, reaching: true, stroke: 2 }
  snow.step(.1, [friend])
  assert.equal(snow.marks.length, 1)
  for (let i = 0; i < 210; i++) {
    friend.yaw = i % 2 ? .6 : 0
    snow.step(.05, [friend])
  }
  assert.equal(snow.marks.length, maxMarks)
  s.season = 1
  s.sparkler = true
  assert.ok(snow.lightSparkler({ useSparkler: () => true }))
  snow.step(.5, [friend])
  assert.equal(snow.marks.length, 0)
  assert.equal(s.sparkTime, sparkLife - .5)
  snow.stowSparkler()
  assert.ok(!s.sparkler && !s.reaching)
})

test('winter trails alternate, skip airborne travel and teleports, and fade for both walkers', () => {
  const { s, snow } = winterWalk()
  const friend = { x: 6, z: 0, yaw: 0, crouch: 0 }
  snow.step(0.1, friend)
  for (let i = 0; i < 17; i++) {
    s.z -= 0.1
    snow.step(0.03, friend)
  }
  assert.equal(snow.prints.length, 2)
  assert.ok(snow.prints[0].x < 0 && snow.prints[1].x > 0)
  s.jump = 1
  s.z -= 1.3
  snow.step(0.2, friend)
  assert.equal(snow.prints.length, 2)
  s.jump = 0
  snow.step(0.15, { ...friend, z: -1 })
  assert.equal(snow.prints.length, 5)
  s.x += 50
  snow.step(0.01)
  assert.equal(snow.prints.length, 5)
  snow.step(printLife)
  assert.equal(snow.prints.length, 0)
})

test('scooping requires accessible snow and clicking again throws a gravity-driven ball', () => {
  const { s, snow, player } = winterWalk()
  assert.equal(snow.use(), undefined)
  s.pitch = 0.93
  s.jump = 0.7
  assert.equal(snow.use(), undefined)
  s.jump = 0
  player.snowBlocked = (x, y, z) => z < -0.5
  assert.equal(snow.use(), undefined)
  player.snowBlocked = () => false
  assert.equal(snow.use(), 'scoop')
  s.pitch = 0
  assert.equal(snow.use(), 'throw')
  assert.equal(s.snowball, false)
  snow.step(0.3)
  assert.equal(snow.balls.length, 1)
  assert.ok(snow.balls[0].y < 11.3 && snow.balls[0].z < -5)
  snow.step(0.4)
  assert.equal(snow.balls.length, 0)
  assert.equal(snow.bursts.length, 1)
  assert.ok(snow.bursts[0].mine)
  snow.step(0.5)
  assert.equal(snow.bursts.length, 0)
  s.pitch = 1
  assert.equal(snow.use(), 'scoop')
  s.season = 1
  snow.step(0.1)
  assert.ok(!s.snowball && !snow.use())
})

test('snowball sounds follow the throwing hand and distinguish powder, walls and coats', () => {
  for (const target of ['powder', 'wall', 'coat', 'snowman']) {
    const { s, player } = winterWalk()
    const events = [], snow = snowPlay(s, player, (kind, p) => events.push({ kind, p }))
    s.pitch = .94
    snow.use()
    s.pitch = 0
    snow.use()
    if (target === 'wall') player.snowBlocked = (x, y, z) => z <= -2
    if (target === 'snowman') snow.men = { struck: ball => ball.z < -2, hit() {} }
    const friends = target === 'coat' ? [{ slot: 2, x: 0, y: 10, z: -3, crouch: 0 }] : []
    snow.step(.7, friends)
    assert.deepEqual(events.map(e => e.kind), ['scoop', 'throw', target === 'snowman' ? 'powder' : target])
    assert.ok(events[2].p.z < -1.5)
    assert.equal(events[2].p.z, snow.bursts[0].z)
    snow.step(.1, friends)
    assert.equal(events.length, 3)
  }
})

test('only the struck walker gets a brief camera kick, leaving aim and movement untouched', () => {
  for (const reduced of [false, true]) {
    const { s, player } = winterWalk()
    const sounds = []
    const snow = snowPlay(s, player, kind => sounds.push(kind), reduced)
    const friend = { slot: 0, x: 0, y: 10, z: -4, yaw: Math.PI, pitch: 0, crouch: 0 }
    const before = { ...s }
    snow.receive(friend, 0)
    snow.step(.17, [friend])
    assert.equal(snow.balls.length, 1)
    assert.equal(snow.kick(), null)
    snow.step(.08, [friend])
    assert.equal(snow.balls.length, 0)
    assert.equal(snow.bursts[0].target, 'local')
    assert.ok(snow.status().hitYou)
    snow.step(.04, [friend])
    if (reduced) assert.equal(snow.kick(), null)
    else {
      const { pitch, roll } = snow.kick()
      assert.ok(pitch > .005 && pitch < .02 && Math.abs(roll) < .012)
    }
    snow.step(.32, [friend])
    assert.equal(snow.kick(), null)
    snow.step(.12)
    assert.equal(snow.status().hitYou, false)
    assert.deepEqual(sounds, ['throw', 'coat'])
    assert.deepEqual(s, before)
  }
})

test('the first walker shields those behind, including in a relayed throw with a host in slot zero', () => {
  const { snow } = winterWalk()
  const first = { slot: 1, x: 0, y: 10, z: -4, crouch: 0 }
  const behind = { ...first, z: -2, slot: 3 }
  const thrower = { ...first, slot: 0, z: -6, yaw: Math.PI, pitch: 0 }
  snow.receive(thrower, 0)
  snow.step(.5, [behind, thrower, first])
  assert.equal(snow.bursts.length, 1)
  assert.equal(snow.bursts[0].target, 1)
  assert.ok(snow.bursts[0].hit && !snow.bursts[0].mine)
  assert.ok(snow.bursts[0].z < -4)
  assert.equal(snow.kick(), null)
  assert.ok(!snow.status().hitYou)
})

test('snowballs catch walkers crossing the flight path, but ignore teleports and ducked heads', () => {
  for (const [offset, crouch, hit] of [[.55, 0, true], [6, 0, false], [.55, .67, false]]) {
    const { snow } = winterWalk()
    snow.takeInHand('snowball')
    assert.equal(snow.use(), 'throw')
    const friend = { slot: 2, y: 10, z: -2.55, crouch }
    snow.step(.1, [{ ...friend, x: -offset }])
    snow.step(.1, [{ ...friend, x: offset }])
    assert.equal(snow.status().hit, hit)
    assert.equal(snow.balls.length, hit ? 0 : 1)
    assert.ok(!snow.status().hitYou && !snow.kick())
  }
})

test('near misses and walls do not shake the camera and leaving winter cancels a hit', () => {
  const { s, snow, player } = winterWalk()
  const from = { x: .62, y: 10, z: -3, yaw: Math.PI, pitch: 0, crouch: 0 }
  snow.receive(from, 1)
  snow.step(.25)
  assert.ok(!snow.status().hitYou && snow.balls.length === 1)
  player.snowBlocked = (x, y, z) => z > -1
  snow.receive({ ...from, x: 0 }, 1)
  snow.step(.25)
  assert.ok(!snow.status().hit && !snow.kick())
  player.snowBlocked = () => false
  snow.receive({ ...from, x: 0 }, 1)
  snow.step(.25)
  assert.ok(snow.status().hitYou)
  s.season = 1
  snow.step(.01)
  assert.ok(!snow.status().hitYou && !snow.kick())
})

test('snowballs burst on walls and friends without changing their position', () => {
  const { s, snow, player } = winterWalk()
  const friend = { x: 0, y: 10, z: -3, yaw: Math.PI, pitch: 0, crouch: 0 }
  const before = { ...s }
  snow.receive(friend)
  snow.step(0.25)
  assert.ok(snow.status().hit)
  assert.deepEqual(s, before)
  player.snowBlocked = (x, y, z) => z >= -1.5
  snow.receive(friend)
  snow.step(0.2)
  assert.equal(snow.balls.length, 0)
  assert.ok(snow.bursts.at(-1).z < -1.3 && !snow.bursts.at(-1).hit)
})

test('only the start of pulling a snack from the pocket can wait for a picture', () => {
  const { s, snow, player } = winterWalk()
  s.mealAge = Infinity
  snow.takeInHand('stakan')
  assert.ok(snow.liftingSnack)
  snow.step(.1)
  assert.ok(snow.liftingSnack)
  snow.step(.02)
  assert.equal(snow.liftingSnack, false)
  snow.takeInHand('lakomka', 'reach')
  assert.equal(snow.liftingSnack, false)
  snow.takeInHand('lakomka')
  assert.ok(snow.liftingSnack)
  for (const age of [-.1, 0, .5]) {
    s.mealAge = age
    assert.equal(snow.liftingSnack, false)
  }
  s.mealAge = Infinity
  snow.takeInHand('lens')
  assert.equal(snow.liftingSnack, false)
  const reduced = snowPlay(s, player, undefined, true)
  reduced.takeInHand('stakan')
  assert.equal(reduced.liftingSnack, false)
})
