import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { grandmaModel } from '../src/grandmaModel.js'

const acts = ['idle', 'wave', 'knit', 'stir', 'watch', 'listen', 'offer', 'point', 'mend', 'shush']

// Hidden work and kitchen utensils must not contribute to her reach.
function meshes(model, pose) {
  model.pose(pose)
  model.root.updateMatrixWorld(true)
  const list = []
  model.root.traverseVisible(m => { if (m.isMesh) list.push(m) })
  return list
}

function bounds(list) {
  const box = new Box3()
  for (const m of list) box.union(new Box3().setFromObject(m, true))
  return box
}

function snapshot(list) {
  return list.map(m => [m.geometry.id, ...m.matrixWorld.elements])
}

test('Grandma waves to her right, points ahead and puts each prop away', () => {
  const model = grandmaModel(), rest = meshes(model), before = snapshot(rest)
  const poses = {}
  for (const act of acts) {
    const list = meshes(model, { act })
    const box = poses[act] = bounds(list)
    assert.ok(Math.abs(box.min.y) < .001)
    assert.ok(box.max.y > 1.55 && box.max.y < 1.7)
    assert.ok(list.length <= 16)
    assert.ok(list.reduce((count, m) => count + m.geometry.index.count / 3, 0) < 20000)
    assert.deepEqual(snapshot(meshes(model)), before)
  }
  assert.ok(poses.wave.min.x < poses.idle.min.x - .12)
  assert.ok(poses.point.max.z > poses.idle.max.z + .3)
  assert.ok(poses.listen.min.x < poses.idle.min.x - .06)
  assert.ok(poses.knit.max.z > poses.idle.max.z + .1)
  assert.ok(poses.mend.max.z > poses.idle.max.z + .1)
})

test('the toast raises a level glass, assistance offers a bandage, and the spoon circles the pan', () => {
  const model = grandmaModel(), rest = new Set(meshes(model))
  function prop(act, options) {
    const extra = meshes(model, { act, ...options }).filter(m => !rest.has(m))
    assert.equal(extra.length, 1)
    return extra[0]
  }
  const tea = prop('offer', { progress: 0 }), before = tea.matrixWorld.clone()
  assert.equal(prop('offer', { progress: .5 }), tea)
  assert.ok(tea.position.y > before.elements[13] + .1)
  assert.ok(tea.position.z > before.elements[14] + .08)
  assert.ok(new Vector3(0, 1, 0).applyQuaternion(tea.quaternion).y > .99)
  assert.notEqual(prop('offer', { cup: false }).geometry, tea.geometry)
  for (let i = 0; i < 8; i++) {
    const spoon = prop('stir', { time: i * Math.PI / 16 })
    const tip = new Vector3(0, -.166, .067).applyMatrix4(spoon.matrixWorld)
    const radius = Math.hypot(tip.x + .094, tip.z - .533)
    assert.ok(Math.abs(radius - .04) < .001 && Math.abs(tip.y - .976) < .001)
  }
})

test('one slipper stays grounded and her waist clears the kitchen between the table and cooker', () => {
  const model = grandmaModel(), p = new Vector3()
  let reach = 0, waist = 0, hem = 0
  for (let i = 0; i < 24; i++) {
    const list = meshes(model, { walk: 1, stride: i * Math.PI / 12, time: i / 8 })
    const box = bounds(list)
    assert.ok(Math.abs(box.min.y) < .001)
    for (const m of list) {
      const { position } = m.geometry.attributes
      for (let j = 0; j < position.count; j++) {
        p.fromBufferAttribute(position, j).applyMatrix4(m.matrixWorld)
        if (p.y < .12) reach = Math.max(reach, p.z)
        if (p.y < .47) hem = Math.max(hem, Math.abs(p.x))
        if (p.y > .71 && p.y < .92) waist = Math.max(waist, Math.hypot(p.x, p.z))
      }
    }
  }
  assert.ok(reach > .31 && reach < .34)
  assert.ok(hem < .25 && waist < .218)
})

test('the joint meshes share shapes but keep independent poses and room light', () => {
  const a = grandmaModel(), b = grandmaModel()
  const one = meshes(a), two = meshes(b), before = snapshot(two)
  assert.ok(one.every((m, i) => m.geometry === two[i].geometry))
  assert.notEqual(one[0].material, two[0].material)
  assert.notDeepEqual(snapshot(meshes(a, { turn: -.5, tilt: .2 })), before)
  assert.deepEqual(snapshot(two), before)
})

test('reduced motion keeps the gestures readable without idle or repetitive movement', () => {
  const model = grandmaModel(), gestures = new Set()
  for (const act of acts) {
    const pose = { act, reduced: true, walk: act === 'idle' ? 1 : 0 }
    const still = snapshot(meshes(model, pose))
    assert.deepEqual(snapshot(meshes(model, { ...pose, stride: 1.2, time: 3.84, progress: .04 })), still)
    gestures.add(JSON.stringify(still))
  }
  assert.equal(gestures.size, acts.length)
})
