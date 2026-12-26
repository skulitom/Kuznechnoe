import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Vector3 } from 'three'
import { pickerModel } from '../src/pickerModel.js'

const bounds = model => new Box3().setFromObject(model, true)

test('the forager listens, leans and points forward with both feet on the ground', () => {
  const model = pickerModel()
  const pose = (...args) => {
    model.userData.pose(...args)
    const box = bounds(model)
    assert.ok(Math.abs(box.min.y) < .001)
    assert.ok(box.max.y > 1.65 && box.max.y < 1.85)
    assert.ok(box.min.x > -.6 && box.max.x < .6)
    return box
  }
  const listening = pose(1), idle = pose(4)
  assert.ok(listening.max.x > idle.max.x + .08)
  const leaning = pose(4, 1), pointing = pose(4, 1, 1)
  assert.ok(leaning.max.z > idle.max.z)
  assert.ok(pointing.max.z > leaning.max.z + .2 && pointing.max.z < 1)
  assert.deepEqual(pose(1), listening)
})

test('the forager shares batched meshes but keeps joint motion local', () => {
  const a = pickerModel(), b = pickerModel(), rest = bounds(b)
  const shapes = model => {
    const list = []
    model.traverse(child => { if (child.isMesh) list.push(child.geometry) })
    return list
  }
  const first = shapes(a), second = shapes(b)
  assert.ok(first.length > 0 && first.length <= 12)
  assert.ok(first.every((shape, i) => shape === second[i]))
  a.userData.pose(1, .7, .9)
  assert.notDeepEqual(bounds(a), rest)
  assert.deepEqual(bounds(b), rest)
})

test('speech draws the beard and lower lip down and lifts the moustache slightly', () => {
  const face = (model, speaking) => {
    model.userData.pose(2, .6, .3, true, speaking)
    let head
    model.traverse(m => { if (m.morphTargetInfluences) head = m })
    return head
  }
  const model = pickerModel(), silent = face(pickerModel()), quiet = face(pickerModel(), .5), loud = face(model, 1)
  const rest = new Vector3(), half = new Vector3(), open = new Vector3()
  let beard = 0, lip = 0, lift = 0
  for (let i = 0; i < loud.geometry.attributes.position.count; i++) {
    silent.getVertexPosition(i, rest)
    loud.getVertexPosition(i, open)
    if (rest.y > .12) assert.ok(rest.equals(open))
    if (rest.y < -.04) beard = Math.max(beard, rest.y - open.y)
    if (Math.abs(rest.x) < .005 && rest.y > .012 && rest.z > .14) lip = Math.max(lip, rest.y - open.y)
    if (rest.z > .18 && rest.y < .08) lift = Math.max(lift, open.y - rest.y)
    quiet.getVertexPosition(i, half)
    assert.ok(half.distanceTo(rest.lerp(open, .5)) < 1e-6)
  }
  assert.ok(beard > .006 && beard < .014)
  assert.ok(lip > beard && lip < .02)
  assert.ok(lift > .002 && lift < .006)
  for (const [value, expected] of [[1.5, 1], [-1, 0], [.35, .35], [undefined, 0]])
    assert.equal(face(model, value).morphTargetInfluences[0], expected)
})
