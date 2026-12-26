import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { courtyardGame } from '../src/courtyardGame.js'
import { ballRadius, courtyard, courtyardPass, playtime } from '../src/courtyardPass.js'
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
