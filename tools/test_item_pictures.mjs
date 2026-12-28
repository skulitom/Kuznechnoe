import test from 'node:test'
import assert from 'node:assert/strict'
import { itemPicture } from '../src/craftMaterials.js'
import { foodIds, isRest } from '../src/foodPlan.js'
import { recipes } from '../src/cookPlan.js'

test('every kitchen input, dish and discarded container has safe reusable art', () => {
  const items = new Set(foodIds.filter(isRest))
  for (const { dish, goods } of recipes.values()) {
    items.add(dish)
    for (const item of goods) items.add(item)
  }
  for (const id of items) {
    const art = itemPicture(id)
    assert.match(art, /^<svg [^>]*class="bagArt"/, id)
    assert.doesNotMatch(art, /undefined|NaN|<script|<image|\sid="/, id)
  }
  for (const id of [null, 'rest-invented', '<html>', '__proto__']) assert.equal(itemPicture(id), '')
  const mushrooms = [...recipes.values()].find(recipe => recipe.dish === 'home-mushrooms').goods
  assert.equal(new Set(mushrooms.map(itemPicture)).size, mushrooms.length)
})

test('the complete pocket catalogue has safe, distinct pictures for full and empty items', () => {
  const art = new Map()
  for (const id of foodIds) {
    const svg = itemPicture(id)
    assert.match(svg, /^<svg [^>]*class="bagArt"/, id)
    assert.doesNotMatch(svg, /undefined|NaN|<script|<image|\sid="/, id)
    assert.ok(!art.has(svg), id + ' shares a drawing with ' + art.get(svg))
    art.set(svg, id)
  }
})
