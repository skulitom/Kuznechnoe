import assert from 'node:assert/strict'
import test from 'node:test'
import { holeAt, iceHoles } from '../src/icePlan.js'
import { oldNorth } from '../src/outskirts.js'
import { firm, tread, treadOf } from '../src/tread.js'
import { walker } from '../src/walk.js'

const pond = [5, [[0, -80], [80, -80], [80, 80], [0, 80]], []]
const flat = () => 5

function walk(kind, { shoes, season = 1, weather = 'clear', x = 0, lake, slope = 0 } = {}) {
  const s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, season, weather, shoes }
  const feel = treadOf({
    s, stand: () => p.stand(), underfoot: () => kind,
    brook: () => kind === 'brook' ? { level: 5.5, dist: 0, width: 1 } : null,
    shore: () => kind === 'stone' ? { level: 5, away: 0 } : null,
  })
  const floor = slope ? (x, z) => 5 - slope * z : flat
  const p = walker({ buildings: [], lakes: lake ? [pond] : [] }, s, true, floor, floor, [], undefined, { tread: feel, chance: () => 1 })
  const run = seconds => p.step(seconds, 0, -1, true)
  const stop = seconds => p.step(seconds, 0, 0, false)
  return { s, p, run, stop }
}

test('ordinary footwear keeps the old tread and no pair makes dry paving faster', () => {
  const road = walk('asphalt')
  road.run(1)
  for (const shoes of ['street', 'rubber', 'studs', 'felt', 'unknown']) {
    const w = walk('asphalt', { shoes })
    w.run(1)
    assert.equal(w.s.z, road.s.z)
    assert.deepEqual(w.p.velocity(), road.p.velocity())
  }
  for (const kind of ['sand', 'bog', 'earth', 'wood', 'grass', 'brook', 'stone']) {
    const options = { wet: 1, depth: .4 }
    assert.deepEqual(tread(kind, { ...options, shoes: 'unknown' }), tread(kind, options))
  }
})

test('only a total below three slows outdoor sprints, by one metre per second', () => {
  function speed(gear, run = true) {
    const { s, p } = walk('asphalt')
    Object.assign(s, gear)
    p.step(1, 0, -1, run)
    return Number((-p.velocity().z).toFixed(3))
  }
  for (const timeOfDay of ['morning', 'daytime', 'night']) {
    const winter = { season: 3, timeOfDay, hat: 'cap' }
    const summer = { season: 1, timeOfDay, hat: 'pompom' }
    assert.equal(speed(winter), 7)
    assert.equal(speed({ ...winter, gloves: true }), 8)
    assert.equal(speed({ ...winter, helmet: 1 }), 8)
    assert.equal(speed({ ...winter, hat: 'ushanka', shoes: 'felt', gloves: true }), 8)
    assert.equal(speed(summer), 7)
    assert.equal(speed({ ...summer, canvas: true }), 7)
    assert.equal(speed({ ...summer, hat: 'brim', canvas: true }), 8)
    assert.equal(speed({ ...summer, weather: 'rain' }), 7)
    assert.equal(speed({ ...summer, sheltered: true }), 8)
    assert.equal(speed({ ...summer, season: 0 }), 8)
    assert.equal(speed({ ...winter, season: 2 }), 8)
    assert.equal(speed(summer, false), speed({ ...summer, hat: null }, false))
  }
})

test('rubber boots cross a brook, rain-soaked earth and a bog at a firm pace', () => {
  for (const kind of ['brook', 'earth', 'bog']) {
    const ordinary = walk(kind, { weather: 'rain' }), boots = walk(kind, { weather: 'rain', shoes: 'rubber' })
    ordinary.run(2)
    boots.run(2)
    assert.ok(boots.p.velocity().z < -7.98)
    assert.ok(ordinary.s.z - boots.s.z > 1.5, kind)
    assert.equal(boots.s.sink, 0)
  }
})

test('a change of boots works standing still and the walker settles again', () => {
  const { s, p, stop } = walk('bog')
  stop(5)
  assert.ok(s.sink > .19)
  assert.ok(!stop(.05))
  s.shoes = 'rubber'
  stop(1)
  assert.equal(s.sink, 0)
  assert.equal(p.tread, firm)
  assert.ok(!stop(.05))
  s.shoes = 'felt'
  stop(5)
  assert.ok(s.sink > .19 && !stop(.05))
})

test('rubber eases wading but keeps swimming depth, pace and the jump limit', () => {
  const lake = { lake: true, x: 2.5 }
  const ordinary = walk('grass', lake), boots = walk('grass', { ...lake, shoes: 'rubber' })
  for (const w of [ordinary, boots]) {
    w.run(1)
    assert.ok(w.s.wading && !w.s.swimming)
  }
  assert.equal(boots.s.immersion, ordinary.s.immersion)
  assert.ok(boots.s.z < ordinary.s.z - 1.5)
  for (const w of [ordinary, boots]) {
    w.s.x = 6
    w.run(2)
    assert.ok(w.s.swimming && !w.s.wading)
    assert.ok(Math.abs(w.p.velocity().z + 2.95) < .001)
    w.p.jump()
    w.run(.2)
    assert.equal(w.s.jump, 0)
  }
})

test('studs grip the lake and wet planks, and still leave the ice underfoot', () => {
  for (const [kind, options] of [['grass', { lake: true, season: 3, x: 30 }], ['wood', { weather: 'rain' }], ['stone', {}]]) {
    const coast = shoes => {
      const { s, p, run, stop } = walk(kind, { ...options, shoes })
      run(3)
      const z = s.z
      stop(.2)
      assert.equal(p.sliding, !shoes)
      assert.equal(s.onIce, !!options.lake)
      stop(4)
      return z - s.z
    }
    assert.ok(coast() > 1.5)
    assert.ok(coast('studs') < .4)
  }
  const wet = walk('stone', { slope: .6, shoes: 'studs' })
  wet.stop(1)
  assert.equal(wet.s.z, 0)
  wet.s.shoes = undefined
  wet.stop(1)
  assert.ok(wet.p.sliding && wet.s.z > .5)
})

test('studs in mid-jump cannot brake a leap from slippery ice', () => {
  const { s, p, run, stop } = walk('grass', { x: 20, season: 3, lake: true })
  run(3)
  p.jump()
  s.shoes = 'studs'
  stop(.3)
  assert.ok(s.jump > 0 && p.velocity().z < -5)
  stop(1.5)
  assert.ok(!p.sliding && s.onIce && !s.jump && !p.velocity().z)
})

test('felt soles carry the walker across deep snow and sand, with an ordinary jump', () => {
  for (const [kind, season] of [['sand', 1], ['bog', 3], ['grass', 3], ['litter', 3]]) {
    const ordinary = walk(kind, { season }), felt = walk(kind, { season, shoes: 'felt' })
    ordinary.run(1)
    felt.run(1)
    assert.ok(ordinary.s.sink > .05 && !felt.s.sink)
    assert.ok(ordinary.s.z - felt.s.z > 1.5, kind)
    const road = walk('asphalt')
    road.run(1)
    for (const w of [ordinary, felt, road]) {
      w.p.jump()
      w.run(.3)
    }
    assert.ok(ordinary.s.jump < felt.s.jump)
    assert.equal(felt.s.jump, road.s.jump)
  }
})

test('shoes leave the town boundary and the clear space around fishing holes alone', () => {
  for (const shoes of ['street', 'rubber', 'studs', 'felt']) {
    const { s, p, run } = walk('bog', { season: 3, shoes })
    s.z = oldNorth + 2
    run(1)
    assert.ok(s.z >= oldNorth && s.z < oldNorth + .2)
    const { x, z } = iceHoles[0]
    const at = p.beside({ x, z: z + 2.65, yaw: 0, depth: 0 })
    assert.ok(Number.isFinite(at.x) && !holeAt(at.x, at.z, .5))
  }
})
