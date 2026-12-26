import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { flow } from '../src/liquid.js'
import { packModel } from '../src/packModel.js'
import { whistle } from '../src/whistleModel.js'

test('a whistle swings by its cord only in the hand that moved it', () => {
  const held = whistle(), other = whistle(), { time, still } = flow
  const pose = (model, blowing) => {
    model.show(1, blowing)
    model.group.updateMatrixWorld(true)
    return model.group.children.map(o => o.matrixWorld.clone())
  }
  try {
    flow.still = false
    flow.time = 4
    const rest = pose(held, false)
    assert.deepEqual(pose(held, true), rest)
    flow.time += .1
    const moving = pose(held, true)
    assert.deepEqual(moving[0], rest[0])
    assert.notDeepEqual(moving[1], rest[1])
    assert.deepEqual(new T.Vector3().setFromMatrixPosition(moving[1]), new T.Vector3().setFromMatrixPosition(rest[1]))
    assert.deepEqual(pose(other, false), rest)
    flow.time += 1
    assert.deepEqual(pose(held, true), rest)
    pose(held, false)
    flow.time += .1
    assert.notDeepEqual(pose(held, false), rest)
    flow.still = true
    assert.deepEqual(pose(held, false), rest)
  } finally {
    Object.assign(flow, { time, still })
  }
})

test('packs share one mesh geometry per strap layout and sit against the coat when worn', () => {
  const worn = packModel(true), loose = packModel(false)
  assert.equal(worn.geometry, packModel(true).geometry)
  assert.equal(loose.geometry, packModel(false).geometry)
  assert.equal(worn.material, loose.material)
  for (const pack of [worn, loose]) {
    assert.ok(pack.isMesh && !pack.children.length)
    const box = new T.Box3().setFromObject(pack, true)
    assert.ok(box.min.y > .1 && box.max.y < .62)
    assert.ok(box.max.z < .35 && box.max.z > .3)
    assert.ok(pack === worn ? box.min.z < -.13 : box.min.z > 0)
  }
})
