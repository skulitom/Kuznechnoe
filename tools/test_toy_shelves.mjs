import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { presents } from '../src/presents.js'
import { presentModel } from '../src/presentModel.js'
import { batch } from '../src/shopBatch.js'
import { shopGlass, side } from '../src/shopKit.js'
import { shelfToy } from '../src/toyShelf.js'
import { umkaPrint } from '../src/umkaPrint.js'
import { fitOut } from '../src/umkaStock.js'
import { aimedWare, stall, takeWare } from '../src/wares.js'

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

test('taking a toy at Umka removes its curved surfaces and artwork until it returns', () => {
  const group = new T.Group(), parts = batch(group), shop = stall(group)
  const print = umkaPrint(() => new T.Texture(), parts)
  for (const _ of fitOut({ ...parts, print, shop, glass: shopGlass() }, new T.Texture())) {}
  parts.finish()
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

test('the glass case serves the cup under the pointer and the price sign serves the centre one', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const group = new T.Group(), parts = batch(group), shop = stall(group)
  const print = umkaPrint(() => new T.Texture(), parts)
  for (const _ of fitOut({ ...parts, print, shop, glass: shopGlass() }, new T.Texture())) {}
  parts.finish()
  group.position.x = 100
  group.updateMatrixWorld()
  const cups = shop.goods.filter(g => g.id === 'stakan')
  assert.equal(cups.length, 1)
  const [ware] = cups
  const look = new T.Vector3(-1, 0, 0)
  const d = i => .83 + .109 * i
  const visible = i => Number.isFinite(ware.pick(new T.Vector3(1.3, .77, -d(i)), look))
  const buy = (i, sign = false) => {
    const eye = { x: 101.3, y: 1.6, z: -d(i) }
    const pitch = Math.atan2(eye.y - (sign ? .52 : .777), 1.3 - (sign ? .624 : .522))
    const found = aimedWare(eye, Math.PI / 2, pitch, 0)
    assert.equal(found?.ware.id, 'stakan')
    assert.equal(found.ware.price, 45)
    takeWare(found)
    assert.ok(ware.gone)
    for (let n = -4; n <= 4; n++) assert.equal(visible(n), n !== i)
    assert.ok(Number.isFinite(ware.pick(new T.Vector3(1.3, .52, -.83), look)), 'the sign stays on the case')
    t.mock.timers.tick(1499)
    assert.ok(ware.gone)
    t.mock.timers.tick(1)
    assert.ok(!ware.gone && visible(i))
  }
  for (let i = -4; i <= 4; i++) buy(i)
  buy(0, true)
})
