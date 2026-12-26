import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { plantedModel, rocketModel } from '../src/rocketModel.js'
import { rareIds } from '../src/rarePlan.js'

test('all six papers fit the same stick, with a separate burn for each planted rocket', () => {
  const hand = rocketModel(), papers = new Set([hand.material])
  for (const i of rareIds.keys()) {
    const rare = rocketModel(i + 1)
    assert.equal(rare.geometry, hand.geometry)
    papers.add(rare.material)
  }
  assert.equal(papers.size, 1 + rareIds.length)
  const a = plantedModel(1), b = plantedModel(1)
  const { geometry } = a.model, { index, attributes: { position } } = geometry
  assert.equal(index, hand.geometry.index)
  assert.equal(a.model.material, b.model.material)
  const tip = new T.Vector3(), edge = new T.Vector3()
  b.burn(0)
  let first = -1
  for (const f of [0, .08, .35, .6, .89, .999]) {
    a.burn(f, tip)
    const { start, count } = geometry.drawRange
    assert.ok(start > first && start + count === index.count)
    first = start
    edge.fromBufferAttribute(position, index.getX(start))
    assert.ok(edge.distanceTo(tip) < .005, 'the spark stays at the cut end of the cord')
    assert.equal(hand.geometry.drawRange.start, 0)
    assert.equal(b.model.geometry.drawRange.start, 0)
  }
  a.burn(0)
  assert.deepEqual(geometry.drawRange, b.model.geometry.drawRange)
})
