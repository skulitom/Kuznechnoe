import assert from 'node:assert/strict'
import test from 'node:test'
import { standing, walkView } from '../src/walkView.js'
import { readWalkLink } from '../src/walkLink.js'

const player = { start: (x, z) => ({ x, z }), surface: () => 24, onRoof: false }
const origin = { x: 16, z: 21, yaw: 3, pitch: 1, fov: 55, autoLens: false, flashlight: true }

test('returning to a walk restores the view under the binoculars and keeps a manual lens', () => {
  const position = standing({ ...origin, fov: 12, binoculars: { fov: 55, autoLens: false } }, player)
  const view = walkView({}, player, { position, lens: 72 })
  for (const key in origin) assert.equal(view[key], origin[key], key)
  assert.equal(view.walkLens, 72)
  const resized = walkView({}, player, { position: { ...position, autoLens: true }, lens: 66 })
  assert.equal(resized.fov, 66)
  assert.equal(resized.autoLens, true)
})

test('a shared walk chooses the correct floor before looking for open ground', () => {
  for (const [link, upper, step] of [['61.12212793,29.88260168,212,12,73,25', false, 24], ['61.12246520,29.88209237,21,12,60,2', true, 0]]) {
    const position = readWalkLink('#walk=' + link)
    const view = walkView({}, { start(...args) {
      assert.deepEqual(args, [position.x, position.z, 110, upper, true, step])
      return position
    } }, { position, lens: 72 })
    assert.equal(view.sunUpper, upper)
    assert.equal(view.stairStep, step)
  }
})

test('a roof keeps its location and a blocked arrival leaves the current view alone', () => {
  const state = Object.freeze({ ...origin, mode: 'map' })
  const position = { ...origin, roof: true, x: -10, z: 27, y: 33 }
  const roof = walkView(state, {}, { position, lens: 68 })
  assert.deepEqual([roof.x, roof.z, roof.stairStep], [-10, 27, 0])
  const blocked = { start: () => ({ error: 'blocked' }) }
  assert.equal(walkView(state, blocked, { position: origin, lens: 68 }), null)
})

test('a place uses its walking point, portrait heading and tilt with the current lens', () => {
  const place = { id: 'station', walk: [4, 9], pose: [2, 7], walkFov: 42 }
  const arrive = portrait => walkView(origin, player, { place, portrait, lens: 75 })
  const first = arrive(false)
  assert.deepEqual([first.x, first.z, first.yaw, first.pitch], [4, 9, -14 * Math.PI / 180, -.112])
  assert.deepEqual([first.fov, first.autoLens, first.flashlight], [75, true, false])
  Object.assign(place, { heading: 90, portraitHeading: 0, tilt: 0 })
  assert.equal(arrive(false).yaw, -Math.PI / 2)
  assert.equal(arrive(true).yaw, -0)
  assert.equal(arrive(true).pitch, 0)
})
