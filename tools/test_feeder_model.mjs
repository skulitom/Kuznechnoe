import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { feederState } from '../src/feeder.js'
import { feederModel } from '../src/feederModel.js'
import { play } from '../src/gameMode.js'
import { powerHouseFront } from '../src/powerHouse.js'
import { feederAt, feederTarget, level, powerHouse } from '../src/powerHousePlan.js'
import { yellow } from '../src/strandFinish.js'
import { strandMarkers } from '../src/strandMarkers.js'
import { strandSites } from '../src/strandSites.js'

function room() {
  const scene = new T.Scene()
  class Batch { face() {} finish() { return { material: { userData: {} } } } }
  const frame = () => ({
    local(x, y, z) {
      const [X, Z] = powerHouse.point(x, -z)
      return new T.Vector3(X, level + y - powerHouse.sill, Z)
    },
    box() {},
  })
  const update = powerHouseFront({ scene, Batch, frame, rod() {}, surface: () => new T.Texture() })
  const [x, z] = powerHouse.point(3.44, 2.07), eye = new T.Vector3(x, level + 1.77, z)
  const s = { mode: 'walk', timeOfDay: 'night', x, z, mains: 0 }
  update(eye, s)
  scene.updateMatrixWorld()
  return { scene, eye, s, update, meter: scene.getObjectByName('feeder') }
}

test('the ordinary diagram stays intact in Explore, the new dial and handle share one reachable target in Story', () => {
  play('explore')
  assert.equal(room().meter, undefined)
  play('tuesday')
  const { scene, meter, eye, s } = room()
  const centre = new T.Vector3().copy(feederAt)
  const ray = new T.Raycaster(eye, centre.clone().sub(eye).normalize())
  const [hit] = ray.intersectObject(scene)
  assert.equal(hit.object, meter.getObjectByName('board'))
  assert.ok(hit.point.distanceTo(centre) < .02)
  for (const name of ['needle', 'lever']) {
    const at = meter.getObjectByName(name).getWorldPosition(new T.Vector3())
    const direction = at.sub(eye)
    s.yaw = Math.atan2(-direction.x, -direction.z)
    s.pitch = Math.atan2(-direction.y, Math.hypot(direction.x, direction.z))
    assert.equal(feederTarget(s, eye.y).what, 'test')
  }
})

function paintAt(scene, eye, point) {
  const ray = new T.Raycaster(eye, point.clone().sub(eye).normalize())
  const [hit] = ray.intersectObject(scene)
  assert.ok(hit && hit.point.distanceTo(point) < .004)
  return new T.Color().fromBufferAttribute(hit.object.geometry.attributes.color, hit.face.a).getHex()
}

test('the two contact marks and loop are visible below the lever and can be examined up close', () => {
  play('tuesday')
  const { scene, eye, s, meter } = room()
  const face = (x, y) => meter.localToWorld(new T.Vector3(x, y, .028))
  const sample = x => paintAt(scene, eye, face(x, -.22))
  const ink = sample(-.091)
  assert.notEqual(ink, yellow)
  assert.equal(sample(-.028), yellow)
  for (const side of [-1, 1]) {
    assert.equal(sample(-.091 + side * .006), yellow)
    assert.equal(sample(-.028 + side * .006), ink)
  }
  assert.equal(paintAt(scene, eye, face(.083, -.22)), ink)
  assert.equal(paintAt(scene, eye, face(.114, -.221)), 0xba3927)
  for (const [x, z] of [[s.x, s.z], powerHouse.point(2.75, 2.94)]) {
    const direction = face(0, -.215).sub(new T.Vector3(x, eye.y, z))
    const aim = { ...s, x, z, yaw: Math.atan2(-direction.x, -direction.z),
      pitch: Math.atan2(-direction.y, Math.hypot(direction.x, direction.z)) }
    assert.equal(feederTarget(aim, eye.y)?.what, 'test')
    assert.equal(feederTarget({ ...aim, strandPower: true }, eye.y)?.what, 'tag')
    assert.equal(feederTarget({ ...aim, feederOn: true }, eye.y)?.what, 'tag')
  }
})

test('both sides of each yard switch show the corresponding numeral with the handle up or down', () => {
  play('tuesday')
  const scene = new T.Scene(), show = strandMarkers(scene, () => 18.82, () => {}, true)
  for (const powered of [false, true]) {
    show({ mode: 'walk', x: 438, z: -99, strandPower: powered }, 0)
    scene.updateMatrixWorld()
    for (const { act, x, y, z } of strandSites.filter(p => p.act === 'a' || p.act === 'b')) {
      for (const side of [-1, 1]) {
        const eye = new T.Vector3(x, y + .54, z + side * 1.6)
        const sample = offset => paintAt(scene, eye, new T.Vector3(x + offset, y + .068, z + side * .237))
        assert.equal(sample(0) === yellow, act === 'b')
        for (const offset of [-.021, .021]) assert.equal(sample(offset) === yellow, act === 'a')
      }
    }
  }
})

test('the duty room can be lit while the town pilot remains dark', () => {
  play('tuesday')
  const { meter, eye, s, update } = room()
  const town = () => meter.getObjectByName('town').material.color.getHex()
  const mine = () => meter.getObjectByName('mine').material.color.getHex()
  const dark = town(), idle = mine()
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
  meter.getObjectByName('board').material.onBeforeCompile(shader)
  const lights = shader.uniforms.houseLamps.value
  assert.ok(lights.w < .3)
  update(eye, { ...s, feederOn: true, dutyCorridorSwing: 1 })
  assert.equal(town(), dark)
  assert.notEqual(mine(), idle)
  assert.equal(lights.w, 1)
  assert.equal(lights.x, 1)
  update(eye, { ...s, mains: 1 })
  assert.notEqual(town(), dark)
  assert.equal(mine(), idle)
})

test('a momentary signal sends the needle past zero, a sustained signal releases the catch', () => {
  play('tuesday')
  const group = new T.Group(), update = feederModel(group, false)
  const needle = group.getObjectByName('needle'), lever = group.getObjectByName('lever')
  const bolt = group.getObjectByName('catch')
  update(feederState({}), 0)
  const locked = bolt.position.x, raised = lever.rotation.x, start = needle.rotation.z
  assert.ok(needle.rotation.z < 0)
  update(feederState({ quarryPulse: true }), .03)
  assert.ok(needle.rotation.z > start && needle.rotation.z < 0)
  update(feederState({ quarryPulse: true }), .4)
  assert.ok(needle.rotation.z > .9)
  assert.equal(bolt.position.x, locked)
  update(feederState({ surveyOn: true }), .5)
  assert.ok(bolt.position.x < locked)
  assert.equal(lever.rotation.x, raised)
  update(feederState({ feederOn: true }), .54)
  assert.ok(lever.rotation.x > raised && lever.rotation.x < Math.PI / 2)
  update(feederState({ feederOn: true }), 1)
  assert.ok(lever.rotation.x > Math.PI / 2)
})

test('reduced motion and a late arrival show the lever already in place', () => {
  play('tuesday')
  for (const reduced of [true, false]) {
    const group = new T.Group(), update = feederModel(group, reduced)
    if (reduced) {
      update(feederState({ mains: 0 }), 0)
      assert.equal(group.getObjectByName('needle').rotation.z, 0)
    }
    update(feederState({ feederOn: true }), 0)
    assert.ok(group.getObjectByName('needle').rotation.z > .9)
    assert.equal(group.getObjectByName('lever').rotation.x, .75 * Math.PI)
  }
})
