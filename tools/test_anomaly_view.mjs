import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { anomalyTarget } from '../src/anomalyPlan.js'
import { anomalyView } from '../src/anomalyView.js'
import { foldRoom } from '../src/foldRoomPlan.js'
import { play } from '../src/gameMode.js'
import { loopBits } from '../src/loopIds.js'
import { scalePoint } from '../src/quarryPath.js'
import { railPoint } from '../src/stationPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('a carbon loop stays where it appeared when the walker leaves the bench or consults the map', () => {
  const scene = new Scene(), show = anomalyView(scene, true)
  const s = { mode: 'walk', attuned: 45, x: 12, z: 15, yaw: 0, seat: { y: 6.4 } }
  const player = { dropPoint: turn => turn === 0 ? undefined : { x: 13, y: 6, z: 12 } }
  show(s, player)
  const [loop] = scene.children
  assert.equal(scene.children.length, 1)
  const first = loop.position.clone()
  assert.equal(first.x, 13)
  assert.equal(first.z, 12)
  assert.ok(Math.abs(first.y - 7.21) < 1e-8)
  assert.ok(loop.material.vertexColors && !loop.castShadow)
  assert.ok(loop.geometry.attributes.position.count < 2400)
  assert.ok(loop.geometry.attributes.position.array.every(Number.isFinite))
  player.dropPoint = assert.fail
  show({ ...s, mode: 'map' }, player)
  assert.equal(scene.children.length, 0)
  show({ ...s, seat: null, yaw: Math.PI, attuned: 41 }, player)
  assert.equal(scene.children[0], loop)
  assert.deepEqual(loop.position, first)
  show({ ...s, attuned: 0 }, player)
  assert.equal(scene.children.length, 0)
})

test('distinct sites share the local geometry and leave the scene outside the reveal radius', () => {
  const scene = new Scene(), show = anomalyView(scene, false)
  const s = { mode: 'walk', attuned: 44, x: 0, z: 0, yaw: 0 }
  const draw = () => show(s, { surface: () => 0 })
  draw()
  const [loop] = scene.children, initial = loop.position.y
  assert.equal(loop.position.z, -3)
  s.attuned--
  draw()
  assert.notEqual(loop.position.y, initial)
  for (const [x, z] of [railPoint(30, -4), [scalePoint.x, scalePoint.z], [foldRoom.x, foldRoom.front - 5]]) {
    Object.assign(s, { x, z })
    draw()
    assert.equal(scene.children.length, 1)
    const [site] = scene.children
    assert.ok(Math.hypot(site.position.x - x, site.position.z - z) < 6)
    assert.equal(site.geometry, loop.geometry)
    s.z += 50
    draw()
    assert.equal(scene.children.length, 0)
  }
})

test('no anomalies in Explore, comparison photos or inactive Story walks', () => {
  const scene = new Scene(), show = anomalyView(scene, false)
  const s = { mode: 'walk', attuned: 45, x: 0, z: 0, yaw: 0 }
  const player = { dropPoint: assert.fail, surface: assert.fail }
  show({ ...s, attuned: 0 }, player)
  show({ ...s, target: {} }, player)
  show({ ...s, mode: 'map' }, player)
  show(s)
  play('explore')
  show(s, player)
  assert.equal(scene.children.length, 0)
})

test('an unrecorded walk leaves no trace and the first record reveals only a nearby glint', () => {
  const scene = new Scene(), show = anomalyView(scene, false)
  const s = { mode: 'walk', x: foldRoom.x, z: foldRoom.front - 4, yaw: Math.PI }
  const player = { surface: assert.fail, dropPoint: assert.fail }
  show(s, player)
  assert.equal(scene.children.length, 0)
  s.loopMask = loopBits.echo
  show(s, player)
  const [trace] = scene.children
  const ink = trace.material.color.clone(), faint = trace.scale.x
  assert.ok(faint > 0 && faint < .25)
  s.loopMask |= loopBits.fold
  show(s, player)
  assert.ok(!ink.equals(trace.material.color))
  s.z -= 5
  show(s, player)
  assert.equal(scene.children.length, 0)
  s.z += 5
  s.attuned = 43
  player.dropPoint = () => ({ x: s.x, z: s.z + 2, y: foldRoom.y })
  show(s, player)
  assert.equal(scene.children.length, 1)
  assert.equal(scene.children[0], trace)
  assert.ok(trace.scale.x > 2 * faint)
  play('explore')
  show(s, player)
  assert.equal(scene.children.length, 0)
})

test('the focus ring matches the loop when input gets there before the first frame', () => {
  for (const reduced of [true, false]) {
    const scene = new Scene(), show = anomalyView(scene, reduced)
    const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .1, attuned: 44 }
    const player = { surface: () => 0 }
    const offer = anomalyTarget(s, player, 1.77, reduced)
    assert.equal(offer.kind, 'anomaly')
    assert.equal(offer.what, 'echo')
    s.z = -.9
    show(s, player)
    const [mesh] = scene.children
    assert.deepEqual(mesh.position.toArray(), [offer.at.x, offer.at.y, offer.at.z])
    const scale = mesh.scale.x
    s.z = 0
    show(s, player)
    assert.ok(mesh.scale.x < scale)
    s.attuned = 0
    assert.equal(anomalyTarget(s, player, 1.77, reduced), undefined)
    s.z = 5
    s.attuned = 44
    assert.equal(anomalyTarget(s, player, 1.77, reduced).at.z, 2)
  }
})
