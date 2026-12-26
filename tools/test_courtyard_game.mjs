import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { courtyardGame } from '../src/courtyardGame.js'
import { ballRadius, courtyard, courtyardPass, playtime } from '../src/courtyardPass.js'
import { doorway, lamps, outside } from '../src/schoolFrontPlan.js'
import { floor, visitor } from './land.mjs'

const observer = { mode: 'walk', x: 1026.8, z: -406.5, season: 1, timeOfDay: 'daytime', weather: 'clear' }

test('the school yard is busy after classes, on weekends and in summer holidays', () => {
  for (const season of [0, 1, 2, 3]) {
    const state = { ...observer, season }
    for (let day = 0; day < 7; day++) {
      assert.equal(playtime(state, day), season === 1 || day === 0 || day === 6)
      assert.ok(playtime({ ...state, timeOfDay: 'evening' }, day))
      for (const timeOfDay of ['morning', 'night']) assert.ok(!playtime({ ...state, timeOfDay }, day))
    }
    for (const weather of ['rain', 'thunderstorm']) assert.ok(!playtime({ ...state, weather }, 6))
    assert.ok(!playtime({ ...state, mode: 'map' }, 6))
  }
})

test('passes and sidesteps clear the school walls and follow the sloping asphalt', () => {
  const { player } = visitor(observer.x, observer.z)
  for (const winter of [false, true]) {
    const game = courtyardPass(floor, winter)
    let bounces = 0, snow = 0
    const context = { ambience: {
      forage(what, { x, y, z }) {
        assert.equal(what, 'bounce')
        assert.equal(y, game.ground(x, z) + game.radius)
        bounces++
      },
      snowEffect(what) { assert.equal(what, 'throw'); snow++ },
    } }
    const previous = game.ball.clone()
    for (let frame = 0; frame < 990; frame++) {
      game.step(1 / 60, observer, context)
      const { x, y, z } = game.ball
      assert.ok(y >= game.ground(x, z) + game.radius - .001)
      assert.ok(previous.distanceTo(game.ball) < .18)
      previous.copy(game.ball)
      assert.ok(!player.wallAt(x, y, z))
      for (const k of game.kids) {
        assert.ok(!player.wallAt(k.x, k.y + .6, k.z))
        assert.ok(!player.waterAt(k.x, k.z))
      }
    }
    assert.ok(game.passes >= 6)
    assert.equal(snow > 0, winter)
    assert.equal(bounces > 0, !winter)
  }
})

test('a walker or friend blocking a pass gets a wave and a chance to move aside', () => {
  for (const friend of [true, false]) {
    const game = courtyardPass(floor, false)
    for (let i = 0; i < 16; i++) game.step(.2, friend ? observer : courtyard, { others: friend ? [courtyard] : [] })
    assert.equal(game.passes, 0)
    assert.ok(!game.flight && game.kids[1].wave > .9)
    for (const k of game.kids) assert.equal(k.look, courtyard)
    for (let i = 0; i < 12; i++) game.step(.2, observer, {})
    assert.equal(game.passes, 1)
    assert.ok(game.kids.every(k => k.wave < .01))
  }
})

test('entering mid-throw deflects the ball back to the sender', () => {
  const game = courtyardPass(floor, false)
  for (let i = 0; i < 5; i++) game.step(.2, observer, {})
  assert.ok(game.flight)
  const blocker = { x: game.ball.x, z: game.ball.z }
  game.step(.03, blocker, {})
  assert.ok(game.flight.returning)
  for (let i = 0; i < 20; i++) game.step(.2, blocker, {})
  assert.ok(!game.flight)
  assert.equal(game.passes, 0)
  assert.equal(game.owner, 0)
  for (let i = 0; i < 12; i++) game.step(.2, observer, {})
  assert.equal(game.owner, 1)
})

// Check the actual skinned vertices at both sides of the ball. A glove
// should touch the surface, without disappearing too far inside the prop.
function checkGrip(child, ball, winter) {
  const at = child.worldToLocal(ball.position.clone()), vertex = new T.Vector3()
  const nearest = [Infinity, Infinity]
  for (let i = 0; i < child.geometry.attributes.position.count; i++) {
    child.getVertexPosition(i, vertex)
    const side = vertex.x > at.x ? 1 : 0
    nearest[side] = Math.min(nearest[side], vertex.distanceTo(at) * child.scale.x)
  }
  for (const d of nearest) assert.ok(Math.abs(d - ballRadius(winter)) < .022)
}

test('the seasonal figures are prepared once, only on approach and in sight', () => {
  const scene = new T.Scene(), ready = []
  const step = courtyardGame(scene, floor, false, group => {
    assert.equal(group.parent, null)
    ready.push(group)
  })
  const context = { day: 6, clear: () => true }
  assert.equal(step({ ...observer, x: 0 }, .1, context), false)
  assert.equal(step(observer, .1, { ...context, clear: () => false }), false)
  assert.equal(ready.length, 0)
  assert.equal(step(observer, .1, context), true)
  assert.ok(ready[0].getObjectByName('Rubber ball'))
  const children = ready[0].children.filter(o => o.isSkinnedMesh)
  assert.equal(children.length, 2)
  assert.notEqual(children[0].scale.x, children[1].scale.x)
  const ball = ready[0].getObjectByName('Rubber ball')
  checkGrip(children[0], ball, false)
  const original = ball.position.clone()
  let farthest = 0
  for (let frame = 0; frame < 80; frame++) {
    step(observer, .05, context)
    farthest = Math.max(farthest, ball.position.distanceTo(original))
    for (const child of children) {
      child.computeBoundingBox()
      const { min, max } = child.boundingBox
      assert.ok(Math.abs(min.y) < .055)
      assert.ok(max.y * child.scale.y > 1.22 && max.y * child.scale.y < 1.56)
    }
  }
  assert.ok(farthest > 5)
  assert.ok(step({ ...observer, season: 3, weather: 'snow' }, .01, context))
  assert.ok(!ready[0].visible && ready[1].visible)
  checkGrip(ready[1].children.find(o => o.isSkinnedMesh), ready[1].getObjectByName('Snowball'), true)
  assert.ok(step({ ...observer, mode: 'map' }, .01, context))
  assert.ok(ready.every(o => !o.visible))
  assert.ok(step(observer, .04, context))
  assert.ok(ready[0].visible && !ready[1].visible)
  assert.equal(scene.children.length, 2)
  assert.equal(ready.length, 2)
})

test('reduced motion keeps the pair in a quiet holding pose without redrawing', () => {
  const scene = new T.Scene()
  const step = courtyardGame(scene, floor, true, () => {})
  assert.ok(step(observer, .1, { day: 1 }))
  const ball = scene.getObjectByName('Rubber ball'), held = ball.position.clone()
  for (let i = 0; i < 30; i++) assert.ok(!step(observer, .1, { day: 1 }))
  assert.ok(ball.position.equals(held))
})

test('an early or late deflection never snaps the hands out of a throw or catch', () => {
  for (const frames of [46, 95]) {
    const game = courtyardPass(floor, false)
    for (let i = 0; i < frames; i++) game.step(1 / 60, observer, {})
    const blocker = { x: game.ball.x, z: game.ball.z }
    const arms = () => game.kids.flatMap(({ ready, reach, wave }) => [ready, reach, wave])
    for (let i = 0; i < 80; i++) {
      const was = arms()
      game.step(1 / 60, blocker, {})
      if (!i) assert.ok(game.flight.returning)
      assert.ok(arms().every((v, j) => Math.abs(v - was[j]) < .115))
    }
  }
})

test('the walker can enter through the gap beside the wicket and interrupt play', () => {
  const { s, player } = visitor(1041, -399.6)
  const game = courtyardPass(floor, false)
  function walkTo({ x, z }) {
    const distance = () => Math.hypot(x - s.x, z - s.z)
    for (let i = 0; i < 360 && distance() > .13; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      player.step(1 / 60, 0, -1, false)
      game.step(1 / 60, s, {})
    }
    assert.ok(distance() <= .13)
  }
  walkTo({ x: 1034, z: -401.9 })
  walkTo(observer)
  assert.ok(game.passes > 0)
  walkTo(courtyard)
  for (let i = 0; i < 150; i++) {
    player.step(1 / 60, 0, 0, false)
    game.step(1 / 60, s, {})
  }
  assert.ok(!game.flight && game.kids.some(k => k.wave > .9))
})

test('the last throw, a run past the lamp and the two steps under the portico', () => {
  const { player } = visitor(observer.x, observer.z)
  for (const winter of [false, true]) {
    const game = courtyardPass(floor, winter), active = winter ? 56 : 64
    const previous = game.ball.clone(), last = game.kids.map(k => ({ ...k }))
    let final, sawFade = false
    for (let frame = 0; frame <= active * 60; frame++) {
      const remaining = active - frame / 60
      game.step(1 / 60, observer, { remaining })
      assert.ok(previous.distanceTo(game.ball) < .18)
      previous.copy(game.ball)
      if (remaining > 8.25) continue
      final ??= game.passes
      assert.equal(game.passes, final)
      assert.ok(!game.flight)
      for (const [i, k] of game.kids.entries()) {
        if (remaining < 8.25) {
          const old = last[i]
          assert.ok(Math.hypot(k.x - old.x, k.y - old.y, k.z - old.z) < .05)
          assert.ok(Math.cos(k.yaw - old.yaw) > .98)
        }
        Object.assign(last[i], k)
        for (const [x, z] of lamps) assert.ok(Math.hypot(x - k.x, z - k.z) > .85)
        assert.ok(!player.wallAt(k.x, k.y + .63, k.z))
        if (k.present < 1) {
          const [x, z] = outside(doorway, 0)
          assert.ok(Math.hypot(k.x - x, k.z - z) < 1.36)
          if (k.present > 0) sawFade = true
        }
      }
    }
    assert.ok(sawFade && game.kids.every(k => !k.present))
  }
})

test('indoors skips construction and releases any pass before the next visit', () => {
  for (const reduced of [true, false]) {
    const scene = new T.Scene(), step = courtyardGame(scene, floor, reduced, () => {})
    const indoor = { day: 6, outside: false }, outside = { day: 6, outside: true, remaining: 64 }
    assert.equal(step(observer, .1, indoor), false)
    assert.equal(scene.children.length, 0)
    step(observer, .1, outside)
    const [group] = scene.children, ball = scene.getObjectByName('Rubber ball')
    const first = ball.position.clone()
    for (let n = 0; n < 10; n++) step(observer, .1, outside)
    if (!reduced) assert.ok(ball.position.distanceTo(first) > .7)
    assert.equal(step(observer, .1, indoor), true)
    assert.equal(group.visible, false)
    assert.equal(step(observer, .1, indoor), false)
    assert.equal(step(observer, .1, outside), true)
    assert.ok(group.visible && ball.position.equals(first))
    assert.equal(scene.children.length, 1)
    step(observer, .1, { ...outside, remaining: 0 })
    assert.equal(group.visible, false)
  }
})

const eventAtSide = kind => ({ kind, x: observer.x, y: floor(observer.x, observer.z), z: observer.z, radius: 12 })

test('the pair can spot a wave from the sidelines without a blocked throw', () => {
  for (const who of [0, 1]) {
    const game = courtyardPass(floor, false), wave = eventAtSide('wave')
    game.step(.04, observer, { notice: k => k === game.kids[who] && wave })
    for (let i = 0; i < 25; i++) game.step(.04, observer, {})
    const child = game.kids[who]
    assert.ok(child.wave > .9 && child.look.x === wave.x && child.look.z === wave.z)
    assert.ok(!game.kids[1 - who].wave && !game.flight)
    assert.equal(game.owner, 0)
    // Repeated gestures during the reply do not restart it.
    for (let i = 0; i < 65; i++) game.step(.05, observer, { notice: k => k === child && wave })
    assert.ok(game.passes > 0 && !child.wave && !child.attention)
  }
})

test('a blast interrupts a wave without jerking the ball or the raised hand', () => {
  const game = courtyardPass(floor, false)
  game.step(.1, observer, { notice: () => eventAtSide('wave') })
  for (let i = 0; i < 9; i++) game.step(.1, observer, {})
  const child = game.kids[0], previous = game.ball.clone()
  assert.equal(child.wave, 1)
  const blast = { ...eventAtSide('blast'), z: -414 }
  let duck = 0
  for (let i = 0; i < 80; i++) {
    const was = child.wave
    game.step(1 / 60, observer, { notice: () => blast })
    assert.ok(Math.abs(was - child.wave) < .11)
    assert.ok(previous.distanceTo(game.ball) < .06)
    previous.copy(game.ball)
    duck = Math.max(duck, child.duck)
  }
  assert.ok(duck > .8 && !child.duck && !child.wave)
})

test('a whistle draws a glance, paper a flinch, a nearby explosion a deeper crouch', () => {
  const dips = []
  for (const kind of ['whistle', 'paper', 'impact', 'blast']) {
    const event = eventAtSide(kind), game = courtyardPass(floor, false)
    game.step(1 / 60, observer, { notice: () => event })
    let dip = 0, drop = 0
    const initial = game.ball.y
    for (let i = 0; i < 85; i++) {
      game.step(1 / 60, observer, {})
      assert.ok(!game.flight)
      assert.ok(game.kids.every(k => k.wave === 0))
      dip = Math.max(dip, game.kids[0].duck)
      drop = Math.max(drop, initial - game.ball.y)
      if (i === 34) assert.ok(game.kids.every(k => k.look.x === event.x && k.look.z === event.z))
    }
    if (kind === 'blast') assert.ok(drop > .135 && dip > .75)
    dips.push(dip)
    for (let i = 0; i < 30; i++) game.step(.2, observer, {})
    assert.ok(game.kids.every(k => !k.duck && k.look === game.ball))
    assert.ok(game.passes >= 2)
  }
  assert.equal(dips[0], 0)
  for (let i = 1; i < dips.length; i++) assert.ok(dips[i] > dips[i - 1])
})

test('they finish an airborne pass or its deflection, then react and resume', () => {
  for (const deflect of [false, true]) {
    const game = courtyardPass(floor, true)
    for (let i = 0; i < 6; i++) game.step(.2, observer, {})
    assert.ok(game.flight)
    const before = game.ball.clone()
    game.step(.02, deflect ? before : observer, { notice: () => eventAtSide('blast') })
    assert.equal(!!game.flight.returning, deflect)
    let startled = false
    for (let i = 0; i < 170; i++) {
      assert.ok(before.distanceTo(game.ball) < .18)
      before.copy(game.ball)
      if (game.flight) assert.ok(game.kids.every(k => !k.duck && k.look === game.ball))
      if (game.kids[0].duck > .6) startled = true
      game.step(1 / 60, observer, {})
    }
    assert.ok(startled)
    assert.equal(game.owner, deflect ? 0 : 1)
    for (let i = 0; i < 28; i++) game.step(.2, observer, {})
    assert.ok(game.passes >= 2)
  }
})

test('a brief event between distant draws still reaches the court, never indoors or in reduced motion', () => {
  const distant = { ...observer, x: courtyard.x + 31 }, scene = new T.Scene()
  const step = courtyardGame(scene, floor, false, () => {})
  const context = { day: 6, notice: () => eventAtSide('blast') }
  step(distant, .01, context)
  const child = scene.children[0].children.find(o => o.isSkinnedMesh)
  child.computeBoundingBox()
  const before = child.boundingBox.max.y
  for (let i = 0; i < 5; i++) step(distant, .05, { day: 6 })
  child.computeBoundingBox()
  assert.ok(child.boundingBox.max.y < before - .12)
  const ball = scene.getObjectByName('Rubber ball')
  checkGrip(child, ball, false)
  const forbidden = { day: 6, notice: () => assert.fail('no active outdoor reaction') }
  step(observer, .1, { ...forbidden, outside: false })
  step(observer, .1, { ...forbidden, remaining: 5 })
  const still = courtyardGame(new T.Scene(), floor, true, () => {})
  still(observer, .1, forbidden)
  assert.ok(!still(observer, .1, forbidden))
})
