import assert from 'node:assert/strict'
import test from 'node:test'
import { food } from '../src/foodPlan.js'
import { groceryPrint } from '../src/marketPrint.js'
import { snackShape, snackSize } from '../src/marketProducts.js'
import { range, snacks, sodaIds } from '../src/marketRange.js'
import { printStock } from '../src/marketStock.js'
import { packet } from '../src/packShapes.js'

globalThis.Path2D ??= class { rect() {} ellipse() {} moveTo() {} }

function lettering(paint) {
  const labels = []
  const context = new Proxy({
    fillText: text => labels.push(String(text)),
    measureText: () => ({ width: 50 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (g, key) => g[key] ?? (() => {}) })
  paint((w, h, draw) => Array.from(draw(context, w, h)))
  return labels
}

test('the printed card in each shelf slot shows the actual whole-rouble total', () => {
  const prices = keys => keys.flatMap(id => [String(food(id).price), '₽'])
  const stock = lettering(printStock)
  const totals = labels => labels.flatMap((s, i) => s === '₽' ? [labels[i - 1], s] : [])
  assert.deepEqual(totals(stock), prices([...snacks.map(([id]) => id), ...sodaIds]))
  const cards = []
  for (const [family, items] of Object.entries(range)) {
    for (const [key, item] of Object.entries(items)) {
      const product = food(family + '-' + key)
      if (product) assert.equal(item[3], product.price, key)
      cards.push(String(item[3]), '₽')
    }
  }
  assert.deepEqual(totals(lettering(groceryPrint)), cards)
})

test('four illustrated bags use the pinched packet profile and sample only their own print', () => {
  const atlas = printStock(() => null)
  const model = packet(16, 10).scale(...snackSize)
  const titles = lettering(printStock)
  for (const [v, [id, title]] of snacks.entries()) {
    if (id === 'korochki') continue
    assert.ok(titles.filter(s => s === title.toUpperCase()).length >= 2, title + ' on the pack and the card')
    const rect = atlas.item('snack', v)
    const g = snackShape(rect)
    assert.deepEqual(g.attributes.position.array, model.attributes.position.array)
    const [x, y, w, h] = rect, uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      assert.ok(uv.getX(i) >= x && uv.getX(i) <= x + w)
      assert.ok(1 - uv.getY(i) >= y && 1 - uv.getY(i) <= y + h)
    }
  }
})
