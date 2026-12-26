import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3 } from 'three'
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
