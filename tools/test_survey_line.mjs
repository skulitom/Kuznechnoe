import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { cairnRadius, topOf } from '../src/summitPlan.js'
import { surveyBoxView } from '../src/surveyBox.js'
import { rods } from '../src/surveyLine.js'
import { surveyBlocks, surveyPoint } from '../src/surveyPlan.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, trees, visitor, water } from './land.mjs'

const cliff = topOf('cliff')
const vector = ({ x, z }, h) => new T.Vector3(x, floor(x, z) + h, z)
const road = new T.Line3(vector(surveyPoint, 0).setY(0), vector(cliff, 0).setY(0))
const path = rods.map(p => road.closestPointToPoint(vector(p, 0), true, new T.Vector3()))
const start = { x: 948, z: -1523.15 }, end = { x: cliff.x - 1.35, z: cliff.z }
const stops = [start, ...path, end]
const distance = (p, q) => Math.hypot(q.x - p.x, q.z - p.z)

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('both directions have an unbroken sight line from each station to the next striped rod', () => {
  for (const [i, pole] of rods.entries()) {
    assert.ok(distance(path[i], pole) >= 1 && !water(pole.x, pole.z))
    for (const neighbour of [stops[i], stops[i + 2]]) {
      const a = vector(neighbour, 1.65), b = vector(pole, 1.54)
      assert.ok(distance(a, b) < 27)
      for (let step = 0; step <= 125; step++) {
        const { x, y, z } = a.clone().lerp(b, step / 125)
        assert.ok(y > floor(x, z) + .65, 'behind terrain at ' + i)
        trees.each(x, z, 2, (u, v, h) => {
          assert.ok(Math.hypot(u - x, v - z) > trunkRadius(h) + .2, 'behind tree at ' + i)
        })
      }
    }
  }
})

test('a solo walker follows the striped line up and back without climbing or crossing a marker', () => {
  const { s, player } = visitor(start.x, start.z, 0, {
    round(x, z, visit) {
      trees.each(x, z, .9, (u, v, h) => visit(u, v, trunkRadius(h)))
      if (distance({ x, z }, cliff) < 2) visit(cliff.x, cliff.z, cairnRadius)
    },
  })
  for (const p of [...stops.slice(1), ...stops.toReversed().slice(1)]) {
    for (let i = 0; i < 420 && distance(s, p) > .35; i++) {
      s.yaw = Math.atan2(s.x - p.x, s.z - p.z)
      player.step(1 / 30, 0, -1, false)
      assert.ok(!player.climbing && !s.swimming && !s.wading && !surveyBlocks(s.x, s.z))
      assert.ok(rods.every(rod => distance(s, rod) > .4))
    }
    assert.ok(distance(s, p) <= .35, `Stopped at ${s.x}, ${s.z} short of ${p.x}, ${p.z}`)
  }
})

test('the flags rise with the recorder, lower again, and stay visible on the far side of the ridge', () => {
  const scene = new T.Scene(), draw = surveyBoxView(scene, floor, () => {}, false)
  const s = { mode: 'walk', ...start }
  play('explore')
  draw(s, 0)
  assert.equal(scene.children.length, 0)
  play('tuesday')
  draw(s, 0)
  const flags = scene.getObjectByName('survey flags'), poles = scene.getObjectByName('survey rods')
  assert.equal(flags.count, rods.length)
  assert.equal(poles.count, rods.length)
  const m = new T.Matrix4()
  const angle = () => { flags.getMatrixAt(0, m); return m.elements[1] }
  assert.ok(angle() < -.99)
  s.surveyOn = true
  draw(s, .12)
  assert.ok(angle() > -.99 && angle() < -.01)
  draw(s, .32)
  draw(s, .52)
  assert.equal(angle(), 0)
  for (const [i, rod] of rods.entries()) {
    poles.getMatrixAt(i, m)
    assert.ok(new T.Vector3().setFromMatrixPosition(m).distanceTo(vector(rod, 0)) < .001)
    flags.getMatrixAt(i, m)
    const flag = new T.Vector3(.2, -.09, 0).applyMatrix4(m)
    assert.ok(distance(flag, path[i]) > distance(rod, path[i]))
    for (const neighbour of [stops[i], stops[i + 2]]) {
      const eye = vector(neighbour, 1.65)
      const ray = new T.Raycaster(eye, flag.clone().sub(eye).normalize())
      assert.equal(ray.intersectObjects([poles, flags])[0]?.instanceId, i)
    }
  }
  Object.assign(s, end, { surveyOn: false })
  for (let i = 1; i < 6; i++) draw(s, .52 + i * .1)
  assert.ok(poles.visible && flags.visible && angle() < -.99)
  draw({ ...s, mode: 'map' }, 2)
  assert.ok(!poles.visible && !flags.visible)
  draw({ ...s, z: 0 }, 3)
  assert.ok(!poles.visible && !flags.visible)
})

test('reduced motion, a brief pulse and arriving at a live line use the same positions', () => {
  const scene = new T.Scene(), draw = surveyBoxView(scene, floor, () => {}, true)
  const s = { mode: 'walk', ...end, surveyOn: true }
  draw(s, 0)
  const flags = scene.getObjectByName('survey flags')
  const open = flags.instanceMatrix.array.slice()
  draw({ ...s, surveyOn: false }, .01)
  assert.notDeepEqual(flags.instanceMatrix.array, open)
  draw({ ...s, surveyOn: false, quarryPulse: true }, .02)
  assert.deepEqual(flags.instanceMatrix.array, open)
})
