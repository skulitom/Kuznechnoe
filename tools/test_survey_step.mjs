import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { quarryBlocks } from '../src/quarryPath.js'
import { staffView } from '../src/surveyStaff.js'
import { crosshair, staffs, surveyFocus, surveyLanding, surveyOffer, surveyStride } from '../src/surveyStep.js'
import { surveyBlocks } from '../src/surveyPlan.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, trees, visitor, water } from './land.mjs'

const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const walk = at => visitor(at.x, at.z, 0, {
  round(x, z, add) {
    trees.each(x, z, 1, (a, b, h) => add(a, b, trunkRadius(h)))
  },
  binoculars: { fov: 65 }, fov: 12, neural: true, sighted: true, lens: true,
})
const both = staffs.slice(1).flatMap((b, i) => [[staffs[i], b], [b, staffs[i]]])
const aim = (at, floor) => p => d(p, at) < .01 && Math.abs(p.y - crosshair(at, floor).y) < .05 ? 0 : 3
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('a portable, two-sided target beside each turn, only on the story walk', () => {
  const scene = new T.Scene(), show = staffView(scene, floor, () => {})
  const { s } = walk(staffs[0].foot)
  play('explore')
  show(s)
  assert.equal(scene.children.length, 0)
  play('tuesday')
  show(s)
  const targets = scene.getObjectByName('split sights')
  assert.equal(targets.count, staffs.length)
  assert.ok(targets.geometry.attributes.position.count < 6000)
  for (const [from, to] of both) {
    Object.assign(s, from.foot)
    show(s)
    assert.ok(surveyBlocks(from.x, from.z))
    assert.ok(!surveyBlocks(s.x, s.z))
    assert.ok(targets.visible)
    const a = new T.Vector3(s.x, floor(s.x, s.z) + 1.77, s.z)
    const b = new T.Vector3().copy(crosshair(to, floor))
    const hits = new T.Raycaster(a, b.clone().sub(a).normalize()).intersectObject(targets)
    assert.equal(hits[0]?.instanceId, to.i, 'occluded from ' + from.i)
    for (let i = 0; i <= 350; i++) {
      const { x, y, z } = a.clone().lerp(b, i / 350)
      assert.ok(y > floor(x, z) + .32, 'rock hides ' + to.i + ' from ' + from.i)
      trees.each(x, z, 2, (a, b, h) => assert.ok(Math.hypot(a - x, b - z) > trunkRadius(h) + .14))
    }
  }
  show({ ...s, mode: 'map' })
  assert.ok(!targets.visible)
  show({ ...s, x: 1100, z: 100 })
  assert.ok(!targets.visible)
  show(s)
  assert.equal(scene.children.length, 1)
})

test('the two short readings work at ordinary magnification, the far halves meet only under zoom', () => {
  for (const [from, to] of both) {
    const { s, player } = walk(from.foot)
    const off = aim(to, player.surface)
    s.fov = 24
    const focus = surveyFocus(s, player.surface, [], off)
    const far = d(from, to) > 100
    assert.equal(focus.ready, !far)
    assert.equal(focus.enlargement < 1, far)
    assert.equal(!!surveyOffer(s, player.surface, [], off), !far)
    s.fov = 12
    const shown = surveyOffer(s, player.surface, [], off)
    assert.equal(shown.what, to)
    const attempt = (patch, sight = off) => surveyStride({ ...s, ...patch }, shown, player, [], 0, sight)
    assert.ok(attempt({}).at)
    for (const patch of [{ sighted: false }, { neural: false }, { mode: 'map' }, { binoculars: null }, { lens: false },
      { x: s.x + 9 }, { stairStep: 24 }, { jump: 1 }, { swimming: true }, { seat: {} }, { hold: 1 }, { food: 'tea' }])
      assert.ok(!attempt(patch))
    assert.ok(!attempt({}, () => .08))
    assert.ok(attempt({ splintered: true }).error)
    if (far) assert.ok(!attempt({ fov: 24 }))
    play('explore')
    assert.ok(!attempt({}))
    play('tuesday')
  }
})

test('a partner supplies the missing half at the far end and can lower the beam before the step', () => {
  const [from, to] = staffs.slice(2)
  const { s, player } = walk(from.foot)
  s.fov = 24
  s.sighted = false
  const off = aim(to, player.surface)
  const point = crosshair(to, player.surface)
  const ally = { x: to.x, z: to.z + 2, y: point.y - 1.55, yaw: 0, pitch: .11, torch: true }
  const partner = told => ({ ...ally, told })
  const see = p => surveyOffer(s, player.surface, [p], off)
  const shown = see(partner(ally))
  assert.equal(shown?.what, to)
  assert.ok(surveyStride(s, shown, player, [partner(ally)], 0, off)?.at)
  for (const change of [{ torch: false }, { pitch: 1 }, { yaw: Math.PI }, { busy: true }, { hid: true },
    { z: to.z + 7 }, { stairStep: 24 }]) {
    const guest = partner({ ...ally, ...change })
    assert.ok(!see(guest))
    assert.ok(!surveyStride(s, shown, player, [guest], 0, off))
  }
})

test('each slot gets its own dry, level landing, even on simultaneous crossings in opposite directions', () => {
  for (const [from, to] of both) {
    const { player } = walk(from.foot)
    const places = []
    for (let i = 0; i < 4; i++) {
      const at = surveyLanding(from, to, player, [], i)
      assert.ok(at, 'slot ' + i + ' at staff ' + to.i)
      assert.ok(places.every(p => d(at, p) > 1))
      assert.ok(d(at, to) < 5 && d(at, to) >= .85)
      assert.ok(!water(at.x, at.z) && !surveyBlocks(at.x, at.z) && !quarryBlocks(at.x, at.z))
      places.push(at)
    }
    for (const [i, blocked] of places.entries()) {
      const spare = surveyLanding(from, to, player, [blocked], i)
      assert.ok(spare && places.every(p => d(p, spare) > 1), 'keep the other three places free')
    }
    const replacement = surveyLanding(from, to, player, places.map(told => ({ ...from, told })), 2)
    assert.ok(replacement && places.every(p => d(p, replacement) >= 1))
    assert.equal(surveyLanding(from, to, { start: () => ({ error: true }) }, [], 1), undefined)
  }
  assert.equal(surveyLanding(staffs[0], staffs.at(-1), {}, [], 0), undefined)
})
