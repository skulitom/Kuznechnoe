import assert from 'node:assert/strict'
import test from 'node:test'
import { readUse, writeUse } from '../src/busyPlan.js'
import { carbonObstacle } from '../src/carbonLight.js'
import { drawTiming } from '../src/drawTiming.js'
import { freshExposure, sip } from '../src/exposure.js'
import { fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { useFlask } from '../src/flask.js'
import { play } from '../src/gameMode.js'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { teaLanding, teaLiftPlay } from '../src/teaLift.js'
import { teaLandings, teaLower, teaUpper } from '../src/teaLiftPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const player = {
  start: (x, z) => ({ x, z }), surface: () => teaUpper.y - 1.2, velocity: () => ({ up: 0 }),
}
const place = at => ({ x: at.x, z: at.z + 1.55 })
const friend = (spot, data = {}) => ({ slot: 1, ...place(spot), y: spot.y - 1.2, ...data })

function setup(spot = teaLower, save = {}) {
  let stored = JSON.stringify({ neural: true, ...save })
  const load = () => pocket(undefined, () => ({
    getItem: () => stored, setItem: (_, data) => { stored = data },
  }), null)
  const bag = load(), sounds = [], rides = []
  const s = { mode: 'walk', ...place(spot), watch: { day: 1 }, thermal: freshExposure(),
    neural: bag.neural, arms: .65, limp: 8, flashlight: true, fov: 74 }
  const lift = teaLiftPlay({
    s, bag, eye: () => (s.z < -1400 ? teaLower : teaUpper).y + .57, offBy: () => 0,
    sound: (id, at) => sounds.push([id, at]), travel(at) {
      rides.push(at)
      Object.assign(s, at, { arms: 1, limp: 0 })
    },
  })
  const tick = (dt = .02, peers = [], dawn = false) => lift.step(dt, peers, dawn)
  const use = (peers = []) => lift.use(lift.target(), player, peers, 0)
  tick()
  return { s, bag, load, sounds, rides, tick, use, lift }
}

test('a cold spoon rings the one across the quarry once per gesture and never moves anyone', () => {
  const bottom = setup(), top = setup(teaUpper)
  assert.ok(top.use())
  assert.ok(!top.use())
  const p = friend(teaUpper)
  p.use = readUse(writeUse(top.s.use), p)
  for (let i = 0; i < 60; i++) bottom.tick(.02, [p])
  assert.deepEqual(bottom.sounds, [['clink', teaLower], ['clink', teaLower]])
  bottom.tick()
  bottom.tick(.02, [p])
  assert.equal(bottom.sounds.length, 3)
  assert.equal(bottom.lift.target().act, 'tap')
  assert.ok(!top.rides.length && !bottom.rides.length && !bottom.bag.knows('tea-lift'))
})

test('one hot flask serving gives a solo ascent, leaving health, gear and quarry work untouched', () => {
  const { s, bag, load, tick, rides, lift, use } = setup(teaLower, { crafts: { flask: 2 } })
  const progress = () => [bag.weighbill, bag.railway, bag.noticedRepeat, bag.claim, bag.stampCount]
  const before = progress()
  assert.ok(bag.topUpHotWater())
  assert.ok(!s.teaLiftWarm)
  const old = lift.target()
  assert.ok(useFlask(s, bag, 'drink'))
  tick()
  const warm = lift.target()
  assert.equal(warm.act, 'ride')
  const mark = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 16, height: 16 }) }
  assert.equal(tappedOffer(warm, mark, { clientX: 9, clientY: 9 }), warm)
  assert.ok(!sameOffer(old, warm) && !lift.use(old, player, [], 0))
  assert.ok(!bag.knows('tea-lift'))
  assert.equal(use(), true)
  assert.deepEqual(rides, [{ ...teaLandings[0], stairStep: 0, flashlight: true, fov: 74, autoLens: undefined }])
  assert.equal(s.arms, .65)
  assert.equal(s.limp, 8)
  assert.equal(s.teaLiftArrival, 3)
  assert.equal(lift.target().act, 'tap')
  assert.ok(use() && rides.length === 1)
  assert.equal(load().flask.left, 1)
  assert.deepEqual(progress(), before)
  bag.nextDay()
  s.watch.day++
  s.thermal = freshExposure()
  tick()
  assert.ok(!s.teaLiftWarm && !s.teaLiftArrival && !s.teaLiftKnock)
  const notes = fieldNotes(s, load(), 'token').filter(n => n.id === 'tea-lift')
  assert.deepEqual(notes, savedDiscoveries(['tea-lift'])[0].notes)
})

test('heat crosses the quarry, a drink, a discovery and a passenger stay personal', () => {
  const { s, bag, lift, tick, use } = setup()
  const helper = friend(teaUpper, { warm: true, x: teaUpper.x + 1.3 })
  for (const other of [{ busy: 'away' }, { hid: true }, { y: 2 }, { z: teaUpper.z - 1 },
    { x: teaUpper.x + 4 }, { warm: false }, { warm: 1 }, { swimming: true }]) {
    tick(.1, [{ ...helper, told: { ...helper, ...other } }])
    assert.ok(!s.teaLiftWarm)
  }
  tick(.1, [helper])
  assert.ok(s.teaLiftWarm && !s.thermal.drink && !bag.knows('tea-lift'))
  const offer = lift.target()
  tick(5.9)
  assert.ok(s.teaLiftWarm)
  tick(.11)
  assert.ok(!s.teaLiftWarm && !lift.use(offer, player, [], 0))
  tick(.1, [helper])
  assert.equal(use([helper]), true)
  assert.equal(s.teaLiftSite, 'upper')
  assert.equal(s.thermal.drink, null)
  assert.ok(helper.warm && bag.knows('tea-lift'))
})

test('a full thermos can stay in hand. An empty thermos and a cold drink give no lift', () => {
  for (const [food, left] of [['thermos', 2], ['flask-tea', 1], ['home-tea', 2], ['uha', 1], ['travyanoy', 1]]) {
    const { s, tick, use } = setup()
    Object.assign(s, { food, foodLeft: left, mealAge: Infinity })
    tick()
    assert.ok(s.teaLiftWarm && carbonObstacle(s, player))
    assert.equal(use(), true)
    assert.equal(s.foodLeft, left)
    assert.equal(s.food, food)
  }
  const { s, tick } = setup()
  for (const [food, left] of [['thermos', 1], ['flask-tea', 0], ['borjomi', 3]]) {
    Object.assign(s, { food, foodLeft: left })
    tick(1, [friend(teaLower, { food, left })])
    assert.ok(!s.teaLiftWarm)
  }
  tick(.05, [friend(teaLower, { food: 'thermos', left: 3 })])
  assert.ok(s.teaLiftWarm)
})

test('unlinked walkers can warm the glass. Only a linked, unencumbered walker can ride', () => {
  const { s, tick, lift, use, bag, rides } = setup(teaLower, { neural: false })
  sip(s.thermal, 'thermos')
  tick()
  assert.ok(s.teaLiftWarm)
  assert.equal(lift.target().act, 'tap')
  assert.ok(use())
  tick(1)
  s.neural = true
  for (const key of ['rocket', 'tied', 'splintered', 'stuck', 'press']) {
    s[key] = true
    assert.equal(typeof use(), 'string')
    delete s[key]
  }
  const warm = lift.target()
  tick(.1, [], true)
  assert.ok(!s.teaLiftWarm && !lift.use(warm, player, [], 0))
  assert.ok(!rides.length && !bag.knows('tea-lift'))
  play('explore')
  tick()
  assert.ok(!lift.target() && !s.teaLiftWarm)
})

test('three riders can share the lift when a friend stands between all four primary places', () => {
  const here = { x: teaUpper.x, z: teaUpper.z + 1.24, slot: 3 }
  const early = { ...friend(teaLower), z: teaLower.z + 3.1 }
  const riders = [0, 1, 2].map(slot => teaLanding(player, [here, { ...early, slot: (slot + 1) % 3 }], slot))
  assert.ok(riders.every(p => teaLandings.indexOf(p) >= 4))
  assert.equal(new Set(riders).size, 3)
  assert.equal(teaLanding(player, [here, { slot: 0, ...riders[0] }], 2), riders[2])
})

test('a companion stepping off the rim still leaves the last free place for the rider', () => {
  const here = { x: teaUpper.x, z: teaUpper.z + 1.24 }
  const leaving = { x: here.x - 1.56, z: here.z, slot: 1, told: { x: here.x - 2.6, z: here.z } }
  const others = [{ slot: 0, ...here }, leaving, { slot: 2, ...teaLandings[6] }]
  assert.equal(teaLanding(player, others, 3), teaLandings[7])
})

test('reserve places for simultaneous riders and avoid occupied, shifted or unsafe destinations', () => {
  const riders = [0, 1, 2].map(slot => friend(teaLower, { slot }))
  const blocked = { slot: 3, ...teaLandings[0], told: teaLandings[1] }
  const points = riders.map(p => teaLanding(player, [blocked, ...riders.filter(q => p !== q)], p.slot))
  assert.ok(points.every(p => teaLandings.indexOf(p) >= 2))
  assert.equal(new Set(points).size, 3)
  for (const unsafe of [{ start: () => ({ error: 'blocked' }) }, { start: (x, z) => ({ x, z: z + 1 }) },
    { surface: () => 30 }]) assert.equal(teaLanding({ ...player, ...unsafe }, [], 1), undefined)
})

test('the software renderer animates a warm lift while waiting on the same spot', () => {
  const { s, tick } = setup()
  const world = { tv: {}, software: true, movingWindows: false }
  const timer = drawTiming(s, world, false)
  assert.equal(timer.animationDue(105), false)
  sip(s.thermal, 'home-tea')
  tick()
  assert.equal(timer.animationDue(105), true)
  assert.equal(drawTiming(s, world, true).animationDue(105), false)
  Object.assign(s, { x: 0, z: 0 })
  tick()
  assert.equal(timer.animationDue(105), false)
})

test('a flashlight reveals the intermediate dial, without warming the walker or issuing a ride', () => {
  const { s, tick, lift, bag } = setup()
  s.pitch = Math.atan2(.57, 1.55)
  s.yaw = 0
  tick()
  assert.ok(s.teaLiftLit && !s.teaLiftWarm)
  assert.equal(lift.target().act, 'tap')
  s.flashlight = false
  tick(1)
  assert.ok(s.teaLiftLit)
  assert.ok(tick(.6))
  assert.ok(!s.teaLiftLit)
  assert.ok(tick(.4), 'the cage finishes lowering even on an idle camera')
  assert.ok(!tick(.4))
  const peer = friend(teaLower, { torch: true, yaw: 0, pitch: s.pitch, crouch: 0 })
  tick(.1, [{ ...peer, told: { ...peer, yaw: 2 } }])
  assert.ok(!s.teaLiftLit)
  tick(.1, [peer])
  assert.ok(s.teaLiftLit && !s.thermal.drink && !bag.knows('tea-lift'))
  tick(.1, [], true)
  assert.ok(!s.teaLiftLit)
})
