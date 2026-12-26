import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { eaves } from '../src/eaves.js'
import { roofRunoff } from '../src/conditions.js'
import { humMap } from '../src/townHums.js'
import { stairPoint, stairBay } from '../src/stairPlan.js'
import { readTown } from './townData.mjs'

test('dripping continues after a storm, tails off and stops, with no dripping on a fresh dry walk', () => {
  const wet = roofRunoff(), at = humMap(readTown()), [x, z] = stairPoint(.6, 2)
  const level = time => at({ x, z, season: 1, yaw: 0, weather: 'clear', runoff: wet('clear', time) }).eaves
  assert.equal(level(0), 0)
  assert.equal(wet('thunderstorm', 1), 0)
  const start = level(2), later = level(48)
  assert.ok(start > later && later > 0)
  assert.equal(level(78), 0)
  wet('rain', 90)
  assert.ok(level(91) > 0)
  assert.equal(level(136), 0)
})

test('drops fall from the canopy lip to the next roof or the ground only when nearby', () => {
  const [x, z] = stairPoint(.5, 6), scene = new T.Scene()
  const s = { x, z, mode: 'walk', weather: 'clear' }
  const y = stairBay.sill + 2.46
  const ledge = [-1.9, 1.9].map(u => {
    const [x, z] = stairPoint(u, 1.67)
    return { x, y, z }
  })
  const draw = eaves(scene, () => y - 5, { ledges: [ledge], height: () => y - 2.6 }, false)
  const [rain] = scene.children
  assert.equal(draw(s, 0), false)
  assert.equal(draw({ ...s, weather: 'rain' }, 1), false)
  assert.equal(draw(s, 2), true)
  assert.ok(rain.visible && rain.geometry.drawRange.count > 0)
  const p = rain.geometry.attributes.position, first = p.array.slice()
  draw(s, 2.12)
  assert.notDeepEqual(p.array, first)
  for (let i = 0; i < rain.geometry.drawRange.count; i++) assert.ok(p.getY(i) >= y - 2.6 && p.getY(i) <= y)
  assert.equal(draw({ ...s, x: 0, z: 0 }, 4), false)
  assert.equal(draw(s, 50), false)
  assert.equal(rain.visible, false)
})
