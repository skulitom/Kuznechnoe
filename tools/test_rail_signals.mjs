import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { terrain as H, house, roads, town, trees } from './land.mjs'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { footRails } from '../src/railFootpath.js'
import { throughRoute } from '../src/railRoute.js'
import { railSignals } from '../src/railSignals.js'
import { trackRuns } from '../src/railTrack.js'
import { streetProps } from '../src/streetProps.js'
import { railWires } from '../src/streets.js'
import { freightLength } from '../src/throughTrainModel.js'
import { freightTraffic } from '../src/freight.js'

const { beds } = footRails(town, H), runs = trackRuns(town.rails, beds, H)
const route = throughRoute(runs, beds)
function fixture(reduced = false) {
  const scene = new T.Scene(), plants = { posts: [] }
  const props = streetProps(scene, H, plants.posts)
  return { plants, props, ...railSignals({ scene, route, H, ...props, plants, reduced }) }
}
function lit({ lamps }) {
  const tint = new T.Color(), active = []
  for (let i = 0; i < lamps.count; i++) {
    lamps.getColorAt(i, tint)
    if (tint.r > .5) active.push(tint.g > .2 ? 'yellow' : 'red')
  }
  return active
}

test('only the authorized entrance clears and the nose resets it before the tail passes', () => {
  for (const direction of [1, -1]) {
    const { signals, update } = fixture()
    const entry = signals.find(p => p.direction === direction), other = signals.find(p => p !== entry)
    const approach = entry.s - 150 * direction
    assert.equal(update(approach, 0, 0), false)
    assert.equal(update(entry.s - 600 * direction, direction, 0), false)
    for (const post of signals) assert.deepEqual(lit(post), ['red'])
    assert.equal(update(approach, direction, .2), true)
    assert.deepEqual(lit(entry), ['yellow', 'yellow'])
    assert.deepEqual(lit(other), ['red'])
    assert.equal(update(approach, direction, .3), false)
    assert.equal(update(approach, direction, .8), true)
    assert.deepEqual(lit(entry), ['yellow'])
    assert.equal(update(approach, direction, 1.3), true)
    assert.equal(update(entry.s, direction, 1.4), true)
    for (const head of [entry.s, entry.s + freightLength * direction, other.s, other.s + freightLength * direction]) {
      assert.equal(update(head, direction, 2), false)
      for (const post of signals) assert.deepEqual(lit(post), ['red'])
    }
  }
})

test('reduced motion uses steady yellows and a cancelled approach returns to red', () => {
  const { signals: [north], update } = fixture(true)
  assert.ok(update(north.s - 1, 1, .1))
  assert.equal(update(north.s - 1, 1, .7), false)
  assert.deepEqual(lit(north), ['yellow', 'yellow'])
  assert.ok(update(north.s - 1, 0, .8))
  assert.deepEqual(lit(north), ['red'])
  assert.equal(railSignals({ route: null }).update(0, 0), false)
})

test('the red lens keeps its own colour under the night sky', () => {
  const { signals: [{ lamps }] } = fixture()
  const sky = atmosphere()
  sky.daylight.value.setRGB(.105, .178, .332)
  outdoorMaterials(sky).prepare(lamps.material)
  const shader = { ...T.ShaderLib.basic, uniforms: {} }
  lamps.material.onBeforeCompile(shader)
  assert.ok(!shader.fragmentShader.includes('daylight'))
  const red = new T.Color()
  lamps.getColorAt(2, red)
  assert.ok(red.r > .95 && red.g < .025 && red.b < .005)
})

test('signals face the incoming driver on the right, clear of the tracks, roads, trees and catenary', () => {
  const { signals, props, plants } = fixture(), poles = []
  railWires({ ...props, rails: town.rails, roadLookup: roads, H, frame(...args) {
    const f = props.frame(...args)
    return { ...f, box(u, v, w, width, height) {
      if (height > 6) poles.push(f.local(u, v, w))
    } }
  } })
  assert.equal(signals.length, 2)
  for (const { x, y, z, s, direction, bounds, lamps } of signals) {
    const centre = route.sample(s, new T.Vector3())
    const heading = route.sample(s + direction, new T.Vector3()).sub(centre).setY(0).normalize()
    assert.ok(heading.x * (z - centre.z) - heading.z * (x - centre.x) > 3.5)
    const matrix = new T.Matrix4()
    lamps.getMatrixAt(2, matrix)
    assert.ok(new T.Vector3(1, 0, 0).transformDirection(matrix).dot(heading) < -.999)
    assert.ok(bounds.containsPoint(new T.Vector3().setFromMatrixPosition(matrix)))
    assert.ok(plants.posts.some((v, i) => i % 4 === 0 && v === x && plants.posts[i + 2] === z))
    assert.ok(!roads.blocked(x, z, null, 3) && house(x, z) > 10)
    assert.ok(Math.abs(y - centre.y) < .5)
    trees.each(x, z, 6, (a, b) => assert.ok(Math.hypot(a - x, b - z) > 6))
    for (const pole of poles) assert.ok(Math.hypot(pole.x - x, pole.z - z) > 10)
    for (const { points } of runs) for (let i = 1; i < points.length; i++) {
      const p = points[i - 1], q = points[i], dx = q.x - p.x, dz = q.z - p.z
      const t = T.MathUtils.clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz), 0, 1)
      assert.ok(Math.hypot(x - p.x - t * dx, z - p.z - t * dz) > 3.5)
    }
  }
})

test('a first visit beside either mast lets its inbound train in, then protects it with a red light', () => {
  for (const direction of [1, -1]) {
    const entrances = fixture()
    const post = entrances.signals.find(p => p.direction === direction)
    const state = { x: post.x, z: post.z, mode: 'walk', yaw: direction > 0 ? Math.PI : 0 }
    const train = freightTraffic(new T.Scene(), { route, entrances, crossing: { update() {} } }, () => {})
    train.step(state, .05)
    assert.equal(train.status().direction, direction)
    assert.ok(post.clear)
    for (let tick = 0; tick < 300; tick++) train.step(state, .1)
    assert.ok((train.status().head - post.s) * direction > 0)
    assert.deepEqual(lit(post), ['red'])
  }
})
