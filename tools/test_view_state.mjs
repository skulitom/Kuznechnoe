import assert from 'node:assert/strict'
import test from 'node:test'
import { viewState } from '../src/viewState.js'

const player = { surface: () => 27, onRoof: false }
function walking() {
  const s = {
    mode: 'walk', x: 14, z: 33, yaw: .6, pitch: -.1, stairStep: 24,
    flashlight: true, fov: 25, binoculars: { fov: 65, autoLens: false },
  }
  const saved = { x: 4, z: 3 }
  const views = viewState(s, () => saved)
  const at = views.checkpoint(player)
  views.remember(player)
  return { s, views, saved, at }
}

test('the map can cover a live walk while reload saves its ordinary lens and floor', () => {
  const { s, views, saved, at } = walking()
  const binoculars = s.binoculars
  views.clear(true)
  views.enter('map')
  assert.equal(views.overWalk, true)
  assert.deepEqual(views.checkpoint(player), at)
  assert.equal(at.fov, 65)
  assert.equal(at.stairStep, 24)
  assert.equal(views.canResume(), true)
  assert.equal(views.mapButton(), 'walk')
  views.clear(true)
  views.enter('walk')
  assert.equal(views.overWalk, false)
  assert.equal(views.walkSpot(), saved)
  assert.equal(s.binoculars, binoculars)
  assert.equal(s.flashlight, true)
  assert.equal(views.canResume(), false)
})

test('the map toggle never takes a walker to a pending pin, including after a failed pick', () => {
  const { s, views, at } = walking()
  views.clear(true)
  views.enter('map')
  views.selected = { id: 'station' }
  for (const choice of [null, { error: 'Outside the map' }, { x: 4, z: 8 }]) {
    views.pick(choice)
    assert.equal(views.selected, null)
    assert.equal(s.picking, true)
    assert.equal(views.mapButton(), 'map')
    assert.equal(views.canResume(), false)
    assert.equal(views.spot, choice?.error ? null : choice)
    assert.equal(views.pickError, choice?.error)
    assert.deepEqual(views.walkSpot(), at)
  }
  views.clear(true)
  assert.equal(s.picking, false)
  assert.equal(views.spot, null)
  assert.equal(views.overWalk, true)
  assert.equal(views.mapButton(), 'walk')
})

test('leaving a walk for another view keeps Resume separate from reload', () => {
  const { s, views, at } = walking()
  views.clear(true)
  views.enter('map')
  views.marked = { x: 1, z: 2 }
  views.clear()
  views.enter('aerial')
  assert.equal(views.overWalk, false)
  assert.equal(views.marked, null)
  assert.equal(s.binoculars, null)
  assert.equal(s.flashlight, false)
  assert.deepEqual(views.walkSpot(), at)
  assert.ok(!views.checkpoint(player))
  assert.equal(views.canResume(), true)
  assert.equal(views.canResume({ d: 70 }), false)
  views.enter('photo')
  assert.equal(views.canResume(), false)
})

test('a later invitation can supply a position while a map is open without a walk beneath it', () => {
  let saved
  const views = viewState({ mode: 'map' }, () => saved)
  assert.equal(views.mapButton(), 'map')
  saved = { x: 10, z: 30 }
  assert.equal(views.mapButton(), 'walk')
  assert.equal(views.walkSpot(), saved)
  assert.equal(views.overWalk, false)
  assert.ok(!views.checkpoint(player))
})
