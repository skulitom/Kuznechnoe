import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { batch } from '../src/shopBatch.js'
import { produceIsland } from '../src/marketProduce.js'
import { fixtures } from '../src/marketPlan.js'

test('the fruit and all its trimmings come off the stand and restock together', () => {
  const group = new T.Group(), parts = batch(group), offers = [], tickets = new Map()
  const classics = { ticket(id) { tickets.set(id, (tickets.get(id) || 0) + 1) } }
  function offered(id, at, size, lay) {
    const start = parts.mark()
    lay()
    offers.push({ id, at, size, pieces: parts.since(start) })
  }
  const random = () => T.MathUtils.seededRandom()
  T.MathUtils.seededRandom(42)
  for (const stand of fixtures.filter(f => f.kind === 'produce'))
    produceIsland(stand, parts, classics, offered, random)
  parts.finish()

  assert.equal(tickets.size, 8)
  for (const [id, count] of tickets) {
    assert.equal(count, 4)
    assert.equal(offers.filter(o => o.id === id).length, 60)
  }
  const meshes = group.children, matrix = new T.Matrix4()
  const original = meshes.map(m => m.instanceMatrix.array.slice())
  for (const { id, at, size, pieces } of offers) {
    assert.ok(pieces.length > 1, id)
    if (id === 'cucumber') assert.ok(size[0] > 2 * size[2])
    for (const [k, i] of pieces) {
      meshes[k].getMatrixAt(i, matrix)
      const [x, y, z] = matrix.elements.slice(12, 15)
      assert.ok(matrix.determinant() > 0)
      assert.ok(Math.abs(x - at[0]) <= size[0] / 2 && Math.abs(z + at[2]) <= size[2] / 2, id)
      assert.ok(y >= at[1] && y <= at[1] + size[1] + 0.02, id)
    }
    parts.hide(pieces, true)
    for (const [k, i] of pieces) {
      meshes[k].getMatrixAt(i, matrix)
      assert.equal(matrix.determinant(), 0)
    }
  }
  for (const { pieces } of offers) parts.hide(pieces, false)
  meshes.forEach((m, k) => assert.deepEqual(m.instanceMatrix.array, original[k]))
})
