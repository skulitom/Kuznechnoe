import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { presents } from '../src/presents.js'
import { presentModel } from '../src/presentModel.js'
import { batch } from '../src/shopBatch.js'
import { shopGlass, side } from '../src/shopKit.js'
import { shelfToy } from '../src/toyShelf.js'
import { crops, priceCards, size, umkaPrint } from '../src/umkaPrint.js'
import { fitOut } from '../src/umkaStock.js'
import { aimedWare, stall, takeWare, warePosition } from '../src/wares.js'

test('the light shelf toys stand on their bases and have the proportions of the gifts in hand', () => {
  const vertex = new T.Vector3(), matrix = new T.Matrix4()
  for (const id of ['teddy-dark', 'truck-blue', 'pyramid', 'doll-pink', 'matryoshka', 'pail-green']) {
    const group = new T.Group(), parts = batch(group)
    shelfToy(side({ ...parts, print: {} }, 0, 0, 0, -1), presents[id], 0, 1, 0, 1)
    parts.finish()
    const bounds = new T.Box3()
    for (const mesh of group.children) {
      const { position } = mesh.geometry.attributes
      for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
        if (mesh.isInstancedMesh) mesh.getMatrixAt(i, matrix)
        else matrix.identity()
        for (let j = 0; j < position.count; j++)
          bounds.expandByPoint(vertex.fromBufferAttribute(position, j).applyMatrix4(matrix))
      }
    }
    const held = new T.Box3().setFromObject(presentModel(id).group).getSize(new T.Vector3())
    assert.ok(Math.abs(bounds.min.y - 1) < .001, id)
    assert.ok(bounds.getSize(vertex).distanceTo(held) < .005, id)
  }
})

function display(x) {
  const group = new T.Group(), parts = batch(group), shop = stall(group)
  const print = umkaPrint(() => new T.Texture(), parts)
  for (const _ of fitOut({ ...parts, print, shop, glass: shopGlass() }, new T.Texture())) {}
  parts.finish()
  group.position.x = x
  group.updateMatrixWorld()
  return { group, shop, print }
}

function pointAt(shop, from, target) {
  const eye = new T.Vector3(...from).applyMatrix4(shop.parent.matrixWorld)
  const v = new T.Vector3(...target).applyMatrix4(shop.parent.matrixWorld).sub(eye)
  return aimedWare(eye, Math.atan2(-v.x, -v.z), Math.atan2(-v.y, Math.hypot(v.x, v.z)))?.ware
}

test('taking a toy at Umka removes its curved surfaces and artwork until it returns', () => {
  const { group, shop, print } = display(0)
  const page = group.children.find(mesh => mesh.material.map === print.plain.map)
  const { array } = page.geometry.index, full = array.slice()
  for (const id of ['nevalyashka', 'yula', 'puzyri', 'block-u', 'book-abc', 'toy-lotto', 'matryoshka', 'pail-blue', 'pyramid']) {
    const ware = shop.goods.find(g => g.id === id)
    ware.take(true)
    assert.ok(array.some((v, i) => v !== full[i]), id)
    ware.take(false)
    assert.deepEqual(array, full, id)
  }
})

test('Umka leaves the checkout price below each group of toys and each stack of games', () => {
  globalThis.Path2D ??= class { rect() {} ellipse() {} moveTo() {} }
  const text = new Map(), words = []
  const context = new Proxy({
    fillText: value => words.push(String(value)),
    measureText: () => ({ width: 60 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (g, key) => g[key] ?? (() => {}) })
  umkaPrint((w, h, draw) => {
    if (w !== size) return
    const paint = draw(context, w, h)
    for (const key of Object.keys(crops)) {
      paint.next()
      text.set(key, words.splice(0))
    }
    return new T.Texture()
  }, {})
  const { shop, group, print } = display(400)
  const page = group.children.find(mesh => mesh.material.map === print.plain.map).geometry
  for (const item of shop.goods) {
    if (!item.id || item.id === 'stakan') continue
    const card = priceCards.get(item.id)
    assert.ok(text.get(card)?.includes(item.price + ' ₽'), item.id)
    item.take(true)
  }
  // A card is a separate sheet, so even an empty shelf has a price.
  const { uv } = page.attributes
  const count = id => {
    const [u, v] = print.crop(priceCards.get(id)).uv
    let corners = 0
    for (const i of page.index.array)
      if (Math.abs(uv.getX(i) - u) < 1e-6 && Math.abs(uv.getY(i) - (1 - v)) < 1e-6) corners++
    return corners / 2
  }
  assert.equal(count('block-u'), 1, 'one price for the whole alphabet row')
  assert.equal(count('yula'), 3, 'three separate tops with different toys between them')
  assert.equal(count('toy-mosaic'), 1, 'one label under all three copies')
})

test('from the end of the aisle, a toy can be seen past the empty corners of its neighbour', () => {
  const { shop } = display(200)
  const row = id => shop.goods.filter(g => g.id === id)
  const doll = pointAt(shop, [1.4, 1.77, -.434], [.2, .62, -2])
  assert.equal(row('nevalyashka').indexOf(doll), 2)
  const ball = pointAt(shop, [.8727, 1.1, -4.8509], [.312, .2042, -3.1782])
  assert.equal(row('myach').indexOf(ball), 2)
  assert.equal(pointAt(shop, [.6981, 1.1, -5.3269], [.2404, .6608, -3.7399])?.id, 'pyramid')
  assert.equal(pointAt(shop, [1.3778, 1.77, -1.8776], [.1828, .9823, -2.867])?.id, 'truck-green')
  assert.equal(pointAt(shop, [1.6627, 1.77, -.9699], [.275, .9905, -1.6432])?.id, 'block-u')
})

test('the recessed edge of a stack leaves the neighbouring book or game visible', () => {
  const { shop } = display(300)
  assert.equal(pointAt(shop, [1.8905, 1.1, -2.4364], [.2123, 1.3779, -2.7875])?.id, 'toy-kit')
  assert.equal(pointAt(shop, [1.7675, 1.1, -4.3336], [.238, 1.3207, -3.7565])?.id, 'toy-puzzle')
  assert.equal(pointAt(shop, [.858, 1.77, -4.6582], [.1766, 1.4189, -3.9925])?.id, 'toy-clay')
  assert.equal(pointAt(shop, [.7152, 1.77, -4.6406], [.237, 1.7063, -4.0116])?.id, 'book-tales')
})

test('the glass case serves the cup under the pointer and the price sign serves the centre one', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { shop } = display(100)
  const cups = shop.goods.filter(g => g.id === 'stakan')
  assert.equal(cups.length, 1)
  const [ware] = cups
  const look = new T.Vector3(-1, 0, 0)
  const d = i => .83 + .109 * i
  const visible = i => Number.isFinite(ware.pick(new T.Vector3(1.3, .77, -d(i)), look))
  const point = (i, sign, slack = 0) => {
    const eye = { x: 101.3, y: 1.6, z: -d(i) }
    const pitch = Math.atan2(eye.y - (sign ?? .777), 1.3 - (sign ? .624 : .522))
    const found = aimedWare(eye, Math.PI / 2, pitch, slack)
    assert.equal(found?.ware.id, 'stakan')
    assert.equal(found.ware.price, 45)
    return found
  }
  const buy = (i, found) => {
    const centre = new T.Vector3(100.522, .777, -d(i))
    assert.ok(warePosition(found).distanceTo(centre) < .01, 'reach for the cup, including when ordering at the sign')
    takeWare(found)
    assert.ok(ware.gone)
    for (let n = -4; n <= 4; n++) assert.equal(visible(n), n !== i)
    assert.ok(Number.isFinite(ware.pick(new T.Vector3(1.3, .52, -.83), look)), 'the sign stays on the case')
    t.mock.timers.tick(1499)
    assert.ok(ware.gone)
    t.mock.timers.tick(1)
    assert.ok(!ware.gone && visible(i))
  }
  for (let i = -4; i <= 4; i++) buy(i, point(i))
  buy(0, point(0, .52))
  // Just below the sign, aim assistance offers the counter. It must not
  // reuse the last cup looked at through the glass.
  point(4)
  buy(0, point(0, .35, .035))
  const left = point(-4)
  point(3)
  buy(-4, left)
})
