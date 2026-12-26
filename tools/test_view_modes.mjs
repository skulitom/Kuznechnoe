import assert from 'node:assert/strict'
import test from 'node:test'
import { aerialFrame, mapFrame, photoPosition, startsAtDoor, viewMode, windowView } from '../src/viewModes.js'

test('Tuesday stays on foot and only offers a map when the player has access to one', () => {
  const modes = ['aerial', 'walk', 'photo', 'map']
  assert.deepEqual(modes.map(mode => viewMode(mode, false, true)), modes)
  assert.deepEqual(modes.map(mode => viewMode(mode, true, false)), ['walk', 'walk', 'walk', null])
  assert.deepEqual(modes.map(mode => viewMode(mode, true, true)), ['walk', 'walk', 'walk', 'map'])
})

test('the first walk and the map agree on whether the camera is close to the town', () => {
  const far = { mode: 'aerial', x: 10, z: 25, r: 720 }
  assert.equal(startsAtDoor(far), true)
  assert.equal(mapFrame(far), null)
  for (const view of [{ ...far, r: 230 }, { ...far, mode: 'walk' }, { ...far, mode: 'photo' }]) {
    assert.equal(startsAtDoor(view), false)
    assert.deepEqual(mapFrame(view), { x: 10, z: 25, scale: .62 })
  }
  assert.deepEqual(mapFrame(far, null, { d: 120 }), { x: 10, z: 25, scale: .62 })
  assert.deepEqual(mapFrame(far, { pose: [100, 200, .1, .4] }), { x: 100, z: 200, scale: .62 })
})

test('map scale follows exploration in Tuesday and limits the height on return to 3D', () => {
  const walk = { mode: 'walk', x: 5, z: 9 }
  assert.equal(mapFrame(walk, null, null, 0).scale, 2)
  assert.equal(mapFrame(walk, null, null, 200).scale, 1.2)
  const back = scale => aerialFrame({ mode: 'map' }, { x: 5, z: 9, scale })
  assert.equal(back(.32), null)
  assert.equal(back(.4).r, 1200)
  assert.deepEqual(back(1), { x: 5, z: 9, r: 750, pitch: .7, lift: 0 })
  assert.equal(back(9).r, 145)
  assert.deepEqual(aerialFrame(walk), { r: 230, pitch: .46, lift: 3 })
})

test('leaving a panorama for Walk keeps the tilt and accounts for the surveyed heading', () => {
  const at = { x: 12, z: 3, yaw: .75, pitch: .21 }
  assert.deepEqual(photoPosition(at, {}), at)
  assert.deepEqual(photoPosition(at, { yaw: .25, match: [10, 30, 90] }),
    { x: 10, z: 30, pitch: .21, yaw: .5 - Math.PI / 2 })
})

test('a narrow screen widens the window view without moving the observer', () => {
  const ground = (x, z) => x / 2 + z / 3
  for (const aspect of [.4, 1.5]) {
    const { x, z, yaw, pitch, r, lift, orbitFov } = windowView([2, 4, 30, 18, 6, 70], ground, aspect)
    assert.equal(orbitFov, aspect < 1 ? 76 : 70)
    assert.ok(Math.abs(x + Math.sin(yaw) * Math.cos(pitch) * r - 2) < 1e-10)
    assert.ok(Math.abs(z + Math.cos(yaw) * Math.cos(pitch) * r - 4) < 1e-10)
    assert.ok(Math.abs(ground(x, z) + lift + Math.sin(pitch) * r - 30) < 1e-10)
  }
})
