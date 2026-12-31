import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { chilledPack } from '../src/chilledPack.js'
import { classicStock } from '../src/classicShelves.js'
import { packs } from '../src/classicRange.js'
import { deliRoll } from '../src/packetModel.js'
import { food, softPacket } from '../src/foodPlan.js'
import { aimedWare, restock, takeWare } from '../src/wares.js'

test('the seal stays thin, flat on the shelf and within the printed area at all three detail levels', () => {
  for (const detail of [1, 2, 4]) {
    const tray = chilledPack(detail)
    tray.computeBoundingBox()
    const { position, uv } = tray.attributes
    const size = tray.boundingBox.getSize(new T.Vector3())
    assert.ok(size.distanceTo(new T.Vector3(.992, 1, 1)) < 1e-6)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      if (Math.abs(x) > .48 || y > .98 || y < .02) assert.ok(Math.abs(z) < .06)
      assert.ok(Math.abs(x + .5 - uv.getX(i)) < 1e-6)
      assert.equal(y, uv.getY(i))
    }
    // The film faces outwards, including the centre of each side.
    const p = i => new T.Vector3().fromBufferAttribute(position, tray.index.getX(i))
    for (let i = 0; i < tray.index.count; i += 3) {
      const face = new T.Triangle(p(i), p(i + 1), p(i + 2))
      assert.ok(face.getArea() > 0)
      if (!i) assert.ok(face.getNormal(new T.Vector3()).z > 0)
    }
  }
})

test('a gap beyond a rounded corner and a sale both reveal the pack behind it', () => {
  const parent = new T.Group(), stock = classicStock(parent, () => new T.Texture(), {}, 'Холодильник', { deepChiller: true })
  const ids = ['rossiysky', 'gollandsky', 'kosichka', 'sosiski', 'salo', 'seld', 'skumbria', 'krab']
  for (const [i, id] of ids.entries()) {
    assert.equal(stock.slots.get(id).pack, packs.vac)
    assert.ok(softPacket(id))
    stock.place(id, i, 1, 1, 0)
    stock.place(ids[(i + 1) % ids.length], i + .02, 1, 1.05, 0, { back: true })
  }
  for (const id of ['arahis', 'bigbon', 'rollton', 'kalmar']) assert.equal(stock.slots.get(id).pack.shape, 'pillow')
  stock.finish()
  const aim = (x, y = 1.06) => aimedWare({ x, y, z: 0 }, 0, 0, 0)
  const original = parent.children.map(m => m.instanceMatrix.array.slice())
  for (const [i, id] of ids.entries()) {
    const first = aim(i), second = ids[(i + 1) % ids.length]
    assert.equal(first.ware.id, id)
    assert.equal(first.ware.price, food(id).price)
    assert.equal(aim(i + .084, 1.125).ware.id, second)
    takeWare(first)
    assert.equal(aim(i).ware.id, second)
  }
  restock({ x: 100, z: 0 })
  for (const [i, id] of ids.entries()) assert.equal(aim(i).ware.id, id)
  parent.children.forEach((m, i) => assert.deepEqual(m.instanceMatrix.array, original[i]))
})

test('the sausage casing narrows under both metal clips on the shelf and in hand', () => {
  const [w, h, d] = packs.chub.size
  for (const g of [deliRoll().scale(w, h, d), deliRoll([w, h, d])]) {
    const { position: p, uv } = g.attributes
    let clips = 0
    for (let i = 0; i < p.count; i++) {
      const length = .5 + p.getX(i) / w
      assert.ok(Math.abs(length - uv.getX(i)) < 1e-6)
      const edge = Math.min(length, 1 - length)
      const radius = Math.hypot(p.getY(i) - h / 2, p.getZ(i))
      if (edge >= .02 && edge < .035) {
        assert.ok(Math.abs(radius - .072 * h) < 1e-6)
        clips++
      } else if (edge > .14) assert.ok(radius > h * .49)
    }
    assert.ok(clips > 0)
  }
})
