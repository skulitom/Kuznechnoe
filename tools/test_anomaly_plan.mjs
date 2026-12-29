import assert from 'node:assert/strict'
import test from 'node:test'
import { anomalyTarget } from '../src/anomalyPlan.js'
import { foldRoom } from '../src/foldRoomPlan.js'
import { play } from '../src/gameMode.js'
import { loopBits } from '../src/loopIds.js'
import { scalePoint } from '../src/quarryPath.js'
import { datum, deck, railPoint } from '../src/stationPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('a fresh look checks range, aim, hands and walls even after a prompt has appeared', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, attuned: 45, seat: { y: 1 } }
  const player = { dropPoint: () => ({ x: 0, z: -3, y: .5 }) }
  const target = () => anomalyTarget(s, player, 1.81, true)
  assert.equal(target().what, 'echo')
  player.dropPoint = assert.fail
  for (const state of [{ mode: 'map' }, { target: {} }, { yaw: Math.PI }, { pitch: .45 }, { z: 2 },
    { hold: true }, { ride: true }, { seatMotion: {} }, { climb: {} }, { seat: { woken: true } }]) {
    assert.equal(anomalyTarget({ ...s, ...state }, player, 1.81, true), undefined)
  }
  player.wallAt = (x, y, z) => z < -1 && z > -1.2
  assert.equal(target(), undefined)
  player.wallAt = (x, y, z) => Math.abs(z + 1.12) <= .03
  assert.equal(target(), undefined, 'a thin door still blocks a known echo')
  player.wallAt = () => false
  assert.equal(target().what, 'echo')
  s.attuned = 0
  s.loopMask = loopBits.echo
  assert.equal(target(), undefined)
})

test('each site wins over a coincident echo and remains readable after the timer runs out', () => {
  for (const [what, [x, z], [u, v], y] of [
    ['station', railPoint(28, 0), railPoint(30, 0), datum + deck + 1.5],
    ['scales', [scalePoint.x, scalePoint.z + 1.5], [scalePoint.x + 2.4, scalePoint.z + 1], scalePoint.y + .35],
    ['fold', [foldRoom.x, foldRoom.front - 4], [foldRoom.x, foldRoom.front - 2], foldRoom.y + 1.45],
  ]) {
    const s = { mode: 'walk', x, z, yaw: Math.atan2(x - u, z - v), pitch: 0 }
    const player = { dropPoint: () => ({ x: u, z: v, y: y - 1.45 }) }
    const target = () => anomalyTarget(s, player, y, true)
    assert.equal(target(), undefined)
    s.attuned = 42
    assert.equal(target().what, what)
    s.attuned = 0
    s.loopMask = loopBits.echo
    assert.equal(target().what, what)
    s.loopMask |= loopBits[what]
    assert.equal(target().what, what)
    s.pitch = .3
    assert.equal(target(), undefined)
    s.pitch = 0
    s.z += 10
    assert.equal(target(), undefined)
  }
})

test('Explore rejects even a stale Story timer and recorded sites without consulting the walker', () => {
  play('explore')
  const s = { mode: 'walk', x: foldRoom.x, z: foldRoom.front - 4, yaw: Math.PI, pitch: 0, loopMask: 15, attuned: 45 }
  const player = { surface: assert.fail, dropPoint: assert.fail, wallAt: assert.fail }
  assert.equal(anomalyTarget(s, player, foldRoom.y + 1.45), undefined)
  s.attuned = 0
  assert.equal(anomalyTarget(s, player, foldRoom.y + 1.45), undefined)
})
