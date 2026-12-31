import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { classicPrint } from '../src/classicPrint.js'
import { classicStock } from '../src/classicShelves.js'
import { groceryPrint } from '../src/marketPrint.js'
import { groceryShelves, sizes } from '../src/marketShelves.js'
import { batch } from '../src/shopBatch.js'
import { stall } from '../src/wares.js'

const surface = (width, height) => new T.Texture({ width, height })
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b)

test('stamped lids share the existing sheets without covering any ticket or label', () => {
  for (const print of [classicPrint, groceryPrint]) {
    const { slots, lids } = print(surface)
    const occupied = [...slots.values()].flatMap(s => [s.wrap, s.ticket]).filter(Boolean)
    if (print === groceryPrint) occupied.push([1800 / 2048, 1680 / 2048, 200 / 2048, 260 / 2048])
    for (const [name, rect] of Object.entries(lids)) {
      const [x, y, w, h] = rect
      assert.ok(w > 0 && h > 0 && x >= 0 && y >= 0 && x + w <= 1 && y + h <= 1, name)
      for (const [a, b, c, d] of occupied)
        assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y, name)
      occupied.push(rect)
    }
  }
})

test('each tub and tin stays sealed when the one above it sells', () => {
  for (const key of ['smetana', 'fruktovoe', 'sgush', 'tushonka']) {
    const room = new T.Group(), stock = classicStock(room, surface, { label() {} }, 'Test')
    stock.row({ keys: [key], x: 0, y: 1, d: 0, nx: 0, nd: -1, length: .92, front: .23, room: .20 })
    stock.finish()
    const { goods } = stall(room), tops = room.getObjectByName('Test · top')
    const print = tops.geometry.attributes.printRect, m = tops.instanceMatrix
    const before = m.array.slice()
    const lower = goods.find(g => goods.some(f => f.x === g.x && f.z === g.z && f.y > g.y))
    assert.ok(lower, key)
    const upper = goods.filter(g => g.x === lower.x && g.z === lower.z).sort((a, b) => b.y - a.y)[0]
    const visible = () => Array.from({ length: tops.count }, (_, i) => i)
      .filter(i => print.getZ(i) > 0 && m.getComponent(i, 5) > 0)
    const sealed = visible()
    assert.equal(sealed.length, goods.length, key)
    const wrap = stock.slots.get(key).wrap
    const { lids } = classicPrint(surface)
    const left = stock.slots.get(key).pack.shape === 'tub' ? wrap[0] + .01 * wrap[2] : lids[key === 'sgush' ? 'tin' : 'wide'][0]
    for (const i of sealed) close(print.getX(i), left)
    const directlyAbove = i => Math.abs(m.getComponent(i, 12) - upper.x) < .001 &&
      Math.abs(m.getComponent(i, 14) - upper.z) < .001 && Math.abs(m.getComponent(i, 13) - (upper.y + upper.h)) < .005
    const remaining = sealed.filter(i => !directlyAbove(i))
    assert.equal(remaining.length, goods.length - 1)
    upper.take(true)
    assert.deepEqual(visible(), remaining)
    upper.take(false)
    assert.deepEqual(m.array, before)
  }
})

test('the coloured snap lids stay with their own coffee tins in both rows', () => {
  const room = new T.Group(), stock = classicStock(room, surface, {}, 'Coffee')
  stock.place('indian', 0, 1, 1, 0, { gain: 1 })
  stock.place('pele', 0, 1, 1.09, 0, { gain: 1, back: true })
  stock.finish()
  const caps = room.getObjectByName('Coffee · cap')
  assert.equal(caps.count, 2)
  assert.equal(room.getObjectByName('Coffee · top'), undefined)
  const { lids } = classicPrint(surface)
  const { goods } = stall(room)
  for (const [i, ware] of goods.entries()) {
    const { pack: { size: [, h], snap }, lid } = stock.slots.get(ware.id)
    const colour = new T.Color(), matrix = new T.Matrix4()
    caps.getColorAt(i, colour)
    caps.getMatrixAt(i, matrix)
    assert.equal(colour.getHex(), lid)
    const stamp = new T.Vector4().fromBufferAttribute(caps.geometry.attributes.printRect, i)
    stamp.toArray().forEach((v, j) => close(v, lids.snap[j]))
    close(matrix.elements[0], snap.width)
    close(matrix.elements[5], snap.height)
    close(matrix.elements[13] + snap.height, 1 + h)
  }
  const full = caps.instanceMatrix.array.slice()
  goods[0].take(true)
  close(caps.instanceMatrix.getComponent(0, 5), 0)
  close(caps.instanceMatrix.getComponent(1, 5), full[21])
  goods[0].take(false)
  assert.deepEqual(caps.instanceMatrix.array, full)
})

test('hanging snacks, crisp bags and both orientations of biscuit cartons sell one pack at a time', () => {
  const room = new T.Group(), parts = batch(room), shelves = groceryShelves(room, surface, parts)
  for (const [i, type] of ['beer', 'sweet', 'snack'].entries()) shelves.fill(type, i * 4, .48, 0, -1, 2.6, .45)
  shelves.finish()
  parts.finish()
  const batches = new Map()
  for (const name of ['bag', 'box', 'upright']) {
    const { count, instanceMatrix: m } = room.getObjectByName('Пятёрочка · ' + name)
    batches.set(name, { m, before: m.array.slice(), indices: Array.from({ length: count }, (_, i) => i) })
  }
  for (const shape of ['hook', 'bag', 'box', 'upright']) {
    const { m, before, indices } = batches.get(shape === 'hook' ? 'bag' : shape)
    const [w, h] = sizes[shape]
    const item = stall(room).goods.find(g => g.id && g.w === w / 2 && g.h === h / 2)
    assert.ok(item, shape)
    item.take(true)
    const gone = indices.filter(i => !m.getComponent(i, 5))
    assert.equal(gone.length, 1, shape)
    for (const other of batches.values()) if (other.m !== m) assert.deepEqual(other.m.array, other.before, shape)
    const start = gone[0] * 16
    close(before[start + 12], item.x)
    close(before[start + 13], item.y - item.h)
    close(before[start + 14], item.z)
    item.take(false)
    assert.deepEqual(m.array, before)
  }
})

test('carton spouts follow the front, and buying a dip leaves no lid, filling or label behind', () => {
  const room = new T.Group(), parts = batch(room), shelves = groceryShelves(room, surface, parts)
  shelves.fill('juice', 0, .48, 0, -1, 2.6, .45)
  shelves.fill('snack', 4, .48, 0, -1, 2.6, .45)
  shelves.finish()
  parts.finish()
  const mesh = name => room.getObjectByName('Пятёрочка · ' + name)
  const carton = mesh('carton'), cap = mesh('cap'), m = new T.Matrix4(), top = new T.Matrix4()
  let sideways = 0
  for (let i = 0; i < carton.count; i++) {
    carton.getMatrixAt(i, m)
    cap.getMatrixAt(i, top)
    const front = new T.Vector3().setFromMatrixColumn(m, 2).normalize()
    if (Math.abs(front.x) > .9) sideways++
    close(top.elements[12], m.elements[12] + .008 * front.x)
    close(top.elements[14], m.elements[14] + .008 * front.z)
  }
  assert.ok(sideways > 0)
  const jar = stall(room).goods.find(g => g.id === 'dip-salsa')
  const pieces = [mesh('jar'), mesh('preserve'), cap]
  const before = pieces.map(p => p.instanceMatrix.array.slice())
  jar.take(true)
  for (const piece of pieces) {
    const matrix = piece.instanceMatrix
    assert.equal(Array.from({ length: piece.count }, (_, i) => matrix.getComponent(i, 5)).filter(y => !y).length, 1)
  }
  jar.take(false)
  pieces.forEach((p, i) => assert.deepEqual(p.instanceMatrix.array, before[i]))
})
