import test from 'node:test'
import assert from 'node:assert/strict'
import { shopperModel } from '../src/shopperModel.js'

const shoppers = ['vera', 'tamara', 'pavel']
test('all the clothes, features and shopping of each neighbour share one bounded mesh', () => {
  const heights = []
  for (const id of shoppers) {
    const { geometry, names, size } = shopperModel(id)
    heights.push(size)
    assert.equal(new Set(names).size, names.length)
    assert.equal(names.includes('goods'), id !== 'pavel')
    assert.ok(geometry.index.count / 3 < 21000)
    for (const attribute of Object.values(geometry.attributes)) assert.ok(attribute.array.every(Number.isFinite))
    const { position, skinIndex, skinWeight } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      assert.ok(skinIndex.getX(i) < names.length)
      assert.equal(skinWeight.getX(i), 1)
    }
  }
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2])
})
