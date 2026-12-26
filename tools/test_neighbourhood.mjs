import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { washing, parked, racks } from '../src/neighbourhood.js'
import { washingLines } from '../src/stationGardens.js'
import { readHeights } from './townData.mjs'
import { sampler } from '../src/paving.js'

const H = sampler(readHeights())
const dry = { x: 977, z: 1093.8, weather: 'clear', timeOfDay: 'daytime', season: 1 }

test('washing hangs from the sloping cables and the wind moves only the free cloth', () => {
  for (const still of [false, true]) {
    const scene = new T.Scene(), draw = washing(scene, H, still)
    assert.equal(draw(dry, 0), !still)
    const p = scene.children[0].geometry.attributes.position, first = p.array.slice()
    draw(dry, 2)
    const [a, b] = washingLines[0], span = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let i = 0; i < p.count; i += 13) {
      const t = p.getX(i) / span
      assert.ok(Math.abs(p.getY(i) - (2.08 + (H(...b) - H(...a)) * t - .24 * Math.min(t, 1 - t))) < .001)
      assert.ok(p.getZ(i) === 0)
    }
    if (still) assert.deepEqual(p.array, first)
    else assert.notDeepEqual(p.array, first)
    for (const more of [{ x: -30 }, { season: 3 }, { timeOfDay: 'night' }, { weather: 'rain' }, { weather: 'snow' }]) {
      draw({ ...dry, ...more }, 3)
      assert.ok(scene.children.every(m => !m.visible))
    }
  }
})

test('bicycles change between visits to the shop but stay parked when watched', () => {
  const scene = new T.Scene(), draw = parked(scene, H), visible = () => scene.children.map(m => m.visible)
  const shop = { ...dry, x: racks[0][0], z: racks[0][1] }
  draw(shop, 0)
  const first = visible()
  assert.ok(first.some(Boolean))
  draw(shop, 150)
  assert.deepEqual(visible(), first)
  draw(dry, 150)
  assert.ok(!visible().some(Boolean))
  draw(shop, 150)
  assert.notDeepEqual(visible(), first)
  draw(dry, 150)
  draw({ ...shop, season: 3 }, 150)
  assert.ok(!visible().some(Boolean))
  for (const mesh of scene.children) {
    mesh.geometry.computeBoundingBox()
    const size = mesh.geometry.boundingBox.getSize(new T.Vector3())
    assert.ok(size.x > 1.65 && size.y > 1 && size.z > .5)
  }
})

import { yardNeighbours, kitchen } from '../src/yardNeighbours.js'
import { middle, dice } from '../src/feedPlan.js'
import { flocks } from '../src/birds.js'
import { stairLocal } from '../src/stairPlan.js'

function yardScene(t, still = false) {
  const paint = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }), before = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
  const scene = new T.Scene(), step = yardNeighbours(scene, H, still)
  const [keeper, wall] = scene.children, [, sash, neighbour] = wall.children
  return { step, keeper, sash, neighbour }
}

const yard = { ...dry, mode: 'walk', yaw: 0, crouch: 0 }, flat = { ...yard, x: 1204.468, z: 81.539 }

test('preparing the kitchen window leaves the neighbour hidden until opening time', t => {
  const { step, sash, neighbour } = yardScene(t)
  const body = neighbour.getObjectByProperty('isSkinnedMesh', true)
  assert.equal(step.prepareWindow(), neighbour)
  const coat = body.geometry
  assert.ok(coat.attributes.position.count > 0)
  assert.equal(neighbour.visible, false)
  step(flat, 1)
  assert.equal(sash.rotation.y, 0)
  assert.equal(neighbour.visible, false)
  step(flat, .5)
  assert.ok(sash.rotation.y > 0 && neighbour.visible)
  assert.equal(body.geometry, coat)
})

test('broom strokes make a swish and two handfuls of seed go through the open kitchen window', t => {
  const { step, keeper, sash, neighbour } = yardScene(t)
  const flock = flocks({ ground: H, where: () => 'square', water: () => false, random: dice(4123) })
  const sounds = [], shots = [], ambience = { forage: name => sounds.push(name) }
  const birds = { strew(shot) {
    assert.ok(neighbour.visible && sash.rotation.y > 1)
    assert.ok(shot.hand > 32)
    assert.ok(Math.abs(stairLocal(...middle(shot))[1] - 2.8) < .01)
    shots.push(shot)
    flock.strew(shot)
  } }
  const wait = (s, seconds) => {
    for (let i = 0; i < seconds * 20; i++) {
      step(s, .05, ambience, birds)
      if (s === flat) flock.step(s, .05, [], 0)
    }
  }
  wait(yard, 9)
  assert.ok(keeper.visible)
  assert.deepEqual(sounds, ['sweep', 'sweep', 'sweep'])
  wait(flat, 12)
  assert.equal(shots.length, 2)
  assert.ok(flock.feeding(...middle(shots[0])) > 0)
  assert.ok(!keeper.visible && !neighbour.visible && !sash.rotation.y)
  wait(flat, 25)
  wait({ ...flat, weather: 'rain' }, 6)
  wait({ ...yard, timeOfDay: 'night' }, 9)
  assert.equal(shots.length, 2)
  assert.equal(sounds.length, 3)
})

test('the station keeper stops mid-stroke, then carries on without replaying the swish', t => {
  const { step, keeper } = yardScene(t)
  const sounds = [], ambience = { forage: name => sounds.push(name) }
  const brush = keeper.children.at(-1)
  const wait = seconds => {
    for (let i = 0; i < seconds * 20; i++) step(yard, .05, ambience)
  }
  wait(.5)
  const stroke = brush.rotation.z
  assert.deepEqual(sounds, ['sweep'])
  step(yard, .05, ambience, null, { notice: here => {
    assert.ok(Math.hypot(here.x - yard.x, here.z - yard.z) < 5)
    return { ...yard, kind: 'blast', y: H(yard.x, yard.z), radius: 14 }
  } })
  wait(1.5)
  assert.ok(keeper.visible)
  assert.equal(brush.rotation.z, stroke)
  assert.deepEqual(sounds, ['sweep'])
  wait(.6)
  assert.notEqual(brush.rotation.z, stroke)
  wait(5)
  assert.deepEqual(sounds, ['sweep', 'sweep', 'sweep'])
  assert.ok(step(yard, .05, ambience, null, { outside: false }))
  assert.ok(!keeper.visible)
})

test('a blast at the kitchen window cancels only the remaining seed tosses until the next opening', t => {
  const { step, sash, neighbour } = yardScene(t)
  const shots = [], birds = { strew: shot => shots.push(shot) }
  const wait = seconds => {
    for (let i = 0; i < seconds * 20; i++) step(flat, .05, null, birds)
  }
  for (const [when, already] of [[3.55, 0], [6.75, 1]]) {
    step(yard, .05, { forage() {} }, birds)
    shots.length = 0
    wait(when)
    assert.equal(shots.length, already)
    const open = sash.rotation.y
    assert.ok(open > 1 && neighbour.visible)
    step(flat, .05, null, birds, { notice: here => {
      assert.deepEqual([here.x, here.z], kitchen)
      return { ...here, kind: 'blast', radius: 14 }
    } })
    wait(.55)
    assert.ok(sash.rotation.y > 0 && sash.rotation.y < open)
    wait(.65)
    assert.ok(!neighbour.visible && !sash.rotation.y)
    wait(73)
    assert.equal(shots.length, already)
    wait(13)
    assert.equal(shots.length, already + 2)
  }
})

test('reduced motion keeps the broom still and skips abrupt reactions at the window', t => {
  const { step, keeper, sash } = yardScene(t, true)
  const ctx = { notice: () => assert.fail('quiet figures do not scan for disturbances') }
  const ambience = { forage: () => assert.fail('a stationary broom is silent') }
  let tosses = 0
  const birds = { strew() { tosses++ } }
  assert.ok(step(yard, .05, ambience, birds, ctx))
  assert.ok(keeper.visible && !step(yard, .05, ambience, birds, ctx))
  for (let i = 0; i < 240; i++) step(flat, .05, ambience, birds, ctx)
  assert.equal(tosses, 2)
  assert.ok(!sash.rotation.y)
})
