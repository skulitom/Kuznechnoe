import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { food } from '../src/foodPlan.js'
import { groceryPrint } from '../src/marketPrint.js'
import { snackShape, snackSize } from '../src/marketProducts.js'
import { range, snacks, sodaIds } from '../src/marketRange.js'
import { groceryShelves, sizes } from '../src/marketShelves.js'
import { batch } from '../src/shopBatch.js'
import { stall } from '../src/wares.js'
import { printStock } from '../src/marketStock.js'
import { frontShare } from '../src/packPaper.js'
import { foldedPack } from '../src/packetModel.js'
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

test('the narrow biscuit shelf stands the same cartons on end and removes only one facing per sale', () => {
  const parent = new T.Group(), parts = batch(parent)
  const stock = groceryShelves(parent, () => new T.Texture(), parts)
  stock.fill('sweet', 0, 2, 0, -1, 7.334, .48)
  stock.finish()
  parts.finish()
  const box = parent.getObjectByName('Пятёрочка · box'), standing = parent.getObjectByName('Пятёрочка · upright')
  const size = (mesh) => {
    const matrix = new T.Matrix4()
    mesh.getMatrixAt(0, matrix)
    return new T.Vector3().setFromMatrixScale(matrix)
  }
  const [w, h, d] = sizes.box
  assert.ok(size(box).distanceTo(new T.Vector3(w, h, d)) < 1e-6)
  assert.ok(size(standing).distanceTo(new T.Vector3(h, w, d)) < 1e-6)
  const { goods } = stall(parent)
  assert.deepEqual([...new Set(goods.map(g => g.id))].sort(), Object.keys(range.sweets).map(key => 'sweets-' + key).sort())
  const copy = goods.find(g => g.h === w / 2)
  const before = standing.instanceMatrix.array.slice()
  copy.take(true)
  const matrices = standing.instanceMatrix.array
  let gone = 0
  for (let i = 0; i < standing.count; i++) if (matrices[i * 16] === 0) gone++
  assert.equal(gone, 1)
  copy.take(false)
  assert.deepEqual(matrices, before)
})

test('biscuits and juice share a draw but keep their own prints, sizes and places when sold', () => {
  const parent = new T.Group(), parts = batch(parent), { slots } = groceryPrint(() => null)
  const stock = groceryShelves(parent, () => new T.Texture(), parts)
  stock.fill('sweet', 0, 2, 0, -1, 3.667, .48)
  stock.fill('juice', 4, 2, 0, -1, 3.667, .48)
  stock.finish()
  parts.finish()
  const boxes = parent.getObjectByName('Пятёрочка · box'), rect = boxes.geometry.attributes.printRect
  const items = stall(parent).goods.filter(g => g.id.startsWith('juice-') ||
    g.id.startsWith('sweets-') && g.w === sizes.box[0] / 2)
  assert.equal(items.length, boxes.count)
  const m = new T.Matrix4()
  for (const [i, { id }] of items.entries()) {
    boxes.getMatrixAt(i, m)
    const size = id.startsWith('juice-') ? sizes.carton : sizes.box
    assert.ok(new T.Vector3().setFromMatrixScale(m).distanceTo(new T.Vector3(...size)) < 1e-6, id)
    const key = id.split('-')[1]
    assert.deepEqual(rect.array.slice(4 * i, 4 * i + 4), new Float32Array(slots.get(key).wrap), id)
  }
  const before = boxes.instanceMatrix.array.slice()
  for (const kind of ['juice', 'sweets']) {
    const i = items.findIndex(item => item.id.startsWith(kind + '-'))
    assert.ok(i >= 0)
    items[i].take(true)
    for (const j of items.keys()) assert.equal(boxes.instanceMatrix.getComponent(j, 5) === 0, i === j)
    items[i].take(false)
    assert.deepEqual(boxes.instanceMatrix.array, before)
  }
})

test('the shared bag batch keeps the right printed flavour for each peg and crisp packet', () => {
  const parent = new T.Group(), parts = batch(parent), { slots } = groceryPrint(() => null)
  const stock = groceryShelves(parent, () => new T.Texture(), parts)
  stock.fill('snack', 0, 2, 0, -1, 3.667, .48)
  stock.fill('beer', 4, 2, 0, -1, 3.667, .48)
  stock.finish()
  parts.finish()
  const bags = parent.getObjectByName('Пятёрочка · bag'), rect = bags.geometry.attributes.printRect
  const items = stall(parent).goods.filter(g => /^(chips|hanging)-/.test(g.id))
  assert.equal(items.length, bags.count)
  const seen = new Set()
  for (const [i, { id }] of items.entries()) {
    const key = id.split('-')[1]
    seen.add(key)
    assert.deepEqual(rect.array.slice(4 * i, 4 * i + 4), new Float32Array(slots.get(key).wrap), id)
  }
  assert.deepEqual(seen, new Set([...Object.keys(range.chips), ...Object.keys(range.hanging)]))
})

test('carton folds do not pull the nutrition panel across the front or reverse it on the other side', () => {
  for (const size of [sizes.carton, sizes.box]) {
    const { position, normal, uv } = foldedPack('carton', size).attributes
    const ends = new Set()
    for (let i = 0; i < uv.count; i += 3) {
      const u = [0, 1, 2].map(j => uv.getX(i + j))
      assert.ok(Math.min(...u) >= 0 && Math.max(...u) <= 1)
      assert.ok(u.every(x => x < frontShare) || u.every(x => x > frontShare))
      // The large flat triangles between the softened corners.
      if (Math.max(...u) - Math.min(...u) < .21) continue
      const side = Math.abs(normal.getX(i)) > .99
      if (!side && Math.abs(normal.getZ(i)) < .99) continue
      const sign = Math.sign(side ? normal.getX(i) : normal.getZ(i))
      const right = j => sign * (side ? -position.getZ(j) : position.getX(j))
      assert.equal(u[0] > frontShare, side)
      const a = u.indexOf(Math.min(...u)), b = u.indexOf(Math.max(...u))
      assert.ok(right(i + a) < right(i + b))
      ends.add((side ? 'side' : 'face') + sign)
    }
    assert.equal(ends.size, 4)
  }
})
