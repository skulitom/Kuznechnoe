import assert from 'node:assert/strict'
import test from 'node:test'
import { treadOf } from '../src/tread.js'
import { eyeHeight, walker } from '../src/walk.js'

const pond = [5, [[0, -80], [80, -80], [80, 80], [0, 80]], []]
const floor = () => 5
function visit(kind, { shoes = 'street', season = 1, reduced = false, water, rock, explore } = {}) {
  const s = { mode: 'walk', x: water ?? 0, z: 0, pitch: 0, yaw: 0, season, weather: 'clear', shoes: explore ? undefined : shoes }
  const hits = []
  const tread = treadOf({ s, underfoot: () => kind, stand: () => p.stand() })
  function impact(speed, material, sink) {
    assert.ok(!s.seat)
    hits.push({ speed, material, sink })
  }
  const p = walker({ buildings: [], lakes: water ? [pond] : [] }, s, reduced, floor, floor, [], undefined, { tread, impact, rock })
  function step(t, move = false, run = false, crouch = false) {
    return p.step(t, 0, move ? -1 : 0, run, undefined, crouch)
  }
  function drop(d) {
    s.jump = d
    step(Math.sqrt(2 * d / 18.5) + .4)
  }
  return { s, p, hits, step, drop }
}

test('running or standing in a bog catches the legs, and walking steadily frees them', () => {
  for (const run of [false, true]) {
    const { s, p, step } = visit('bog')
    step(run ? 1.3 : 3, run, run)
    assert.equal(s.stuck, 'bog')
    assert.ok(s.sink > .36 && s.struggle > .9 && s.struggle <= 1)
    p.jump()
    assert.equal(p.velocity().up, 0)
    const z = s.z
    step(1, true)
    assert.ok(s.z < z && s.z > z - 1 && s.struggle < .6)
    step(1.3, true)
    assert.equal(s.stuck, null)
    assert.equal(s.struggle, 0)
    step(2, true, true)
    assert.equal(s.stuck, null)
    step(4, true, true)
    assert.equal(s.stuck, 'bog')
    step(5, true, true)
    assert.equal(s.stuck, null, 'even holding run lets you get out')
  }
  const walk = visit('bog')
  walk.step(8, true)
  assert.ok(!walk.s.stuck && walk.s.z < -16)
})

test('crouching in place frees the legs and rubber boots keep them out of the mud', () => {
  const { s, step } = visit('bog')
  step(4)
  assert.equal(s.stuck, 'bog')
  step(1.5, false, false, true)
  assert.ok(!s.stuck && !s.z)
  step(8)
  assert.equal(s.stuck, 'bog')
  s.shoes = 'rubber'
  step(.02)
  assert.equal(s.stuck, null)
  step(2)
  assert.equal(s.sink, 0)
  step(6, true, true)
  assert.ok(!s.stuck && !s.sink)
})

test('landing in deep snow catches street shoes but an ordinary jump and thin snow do not', () => {
  for (const reduced of [false, true]) {
    const { s, p, drop, step } = visit('grass', { reduced, season: 3 })
    p.jump()
    step(1)
    assert.ok(!s.stuck && !s.jump)
    drop(3)
    assert.equal(s.stuck, 'snow')
    assert.equal(s.struggle, 1)
    assert.ok(reduced ? s.sink > .2 && s.sink < .32 : s.sink > .58)
    assert.ok(eyeHeight(s) > .8)
    s.shoes = 'felt'
    step(1)
    assert.ok(!s.stuck && !s.sink)
    drop(3)
    assert.ok(!s.stuck && !s.sink)
  }
  const forest = visit('litter', { season: 3 })
  forest.drop(4)
  assert.ok(!forest.s.stuck)
})

test('changing ground or moving the walker clears a buried stance', () => {
  const { s, p, step } = visit('bog')
  step(4)
  assert.ok(s.stuck)
  s.season = 3
  step(.1)
  assert.equal(s.stuck, null)
  s.season = 1
  step(4)
  assert.ok(s.stuck)
  p.reset()
  assert.ok(!s.stuck && !s.struggle && !s.sink)
})

test('a fall reports its speed and natural cushioning once, before a sprawl', () => {
  for (const [kind, shoes, season, water, material, sink] of [
    ['stone', 'studs', 1, 0, 'stone', 0], ['ballast', 'street', 1, 0, 'ballast', .02],
    ['bog', 'rubber', 1, 0, 'bog', .11], ['sand', 'felt', 1, 0, 'sand', .07],
    ['grass', 'felt', 3, 0, 'snow', .11], ['stone', 'studs', 3, 10, 'ice', 0],
  ]) {
    const { hits, drop, step } = visit(kind, { season, shoes, water })
    drop(5)
    step(1)
    assert.equal(hits.length, 1)
    assert.ok(Math.abs(hits[0].speed - Math.sqrt(2 * 18.5 * 5)) < .17)
    assert.deepEqual([hits[0].material, hits[0].sink], [material, sink])
  }
  const hard = visit('stone', { rock: { near: () => false } })
  hard.drop(10)
  assert.equal(hard.hits.length, 1)
  assert.ok(hard.s.seat?.fallen)
})

test('a sore leg slows steps and exhaustion permits drift and swimming', () => {
  const { s, p, step } = visit('asphalt')
  s.hurtPace = .5
  step(1, true, true)
  assert.ok(Math.abs(p.velocity().z + 4) < .01)
  s.hurtRest = true
  p.jump()
  step(1, true)
  assert.ok(!s.jump && !p.velocity().z)
  const ice = visit('grass', { season: 3, water: 10 })
  ice.step(3, true, true)
  ice.s.hurtRest = true
  ice.step(.2, true)
  assert.ok(ice.p.sliding && ice.p.velocity().z < -5)
  const deep = visit('stone', { water: 10 })
  deep.drop(6)
  deep.s.hurtPace = .45
  deep.s.hurtRest = true
  deep.step(2, true, true)
  assert.ok(deep.s.swimming && Math.abs(deep.p.velocity().z + 2.95) < .01)
  assert.equal(deep.hits.length, 0)
})

test('Explore keeps its ordinary bog, snow, pace and landings', () => {
  const { s, step, drop, hits } = visit('bog', { explore: true })
  step(5)
  assert.ok(s.sink > .19 && s.sink < .21 && !s.stuck)
  s.season = 3
  drop(5)
  assert.ok(!s.stuck && !hits.length)
  s.hurtPace = .45
  s.hurtRest = true
  step(2, true, true)
  assert.ok(s.z < -9)
})

test('a snow basket pushes free once without launching the walker or bypassing a rest', () => {
  for (const kind of ['bog', 'snow']) {
    const { p, s, drop, step } = kind === 'bog' ? visit('bog') : visit('grass', { season: 3 })
    if (kind === 'bog') step(4)
    else drop(3)
    s.poleGrade = 1
    p.jump()
    assert.equal(s.stuck, kind)
    s.poleGrade = 2
    s.hurtRest = true
    p.jump()
    assert.equal(s.stuck, kind)
    s.hurtRest = false
    p.jump()
    assert.equal(s.stuck, null)
    assert.equal(s.struggle, 0)
    assert.equal(p.velocity().up, 0)
    step(2, true, true)
    assert.ok(s.z < -4 && !s.stuck && !s.jump)
  }
})
