import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { chilledPack, noodleTray } from '../src/chilledPack.js'
import { classicStock } from '../src/classicShelves.js'
import { packs } from '../src/classicRange.js'
import { deliRoll } from '../src/packetModel.js'
import { food, softPacket } from '../src/foodPlan.js'
import { aimedWare, restock, stall, takeWare } from '../src/wares.js'

test('a noodle tray has a rigid rim, a peel-back lid and a single removable shelf slot', () => {
  const ray = new T.Raycaster(new T.Vector3(0, .8, 2), new T.Vector3(0, 0, -1))
  for (const open of [false, true]) {
    const shape = noodleTray(4, open)
    const mesh = new T.Mesh(shape, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    const hits = ray.intersectObject(mesh)
    assert.ok(hits.length && Math.abs(hits[0].point.z - (open ? -.5 : .49)) < 1e-5)
    const { position, uv } = shape.attributes
    for (let i = 0; i < position.count; i++) {
      assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1 && uv.getY(i) >= 0 && uv.getY(i) <= 1)
      if (position.getZ(i) < 0) assert.ok(Math.abs(position.getX(i)) < .42)
    }
  }
  const group = new T.Group(), stock = classicStock(group, () => new T.Texture(), {}, 'Лапша')
  for (const [i, id] of ['doshirak', 'kurochka'].entries()) {
    assert.equal(stock.slots.get(id).pack, packs.tray)
    assert.equal(softPacket(id), false)
    stock.place(id, 0, 1, 1 + i * .06, 0, { back: !!i })
  }
  stock.finish()
  const [front, rear] = stall(group).goods
  const hit = (ware, x = 0) => ware.pick(new T.Vector3(x, 1.07, 0), new T.Vector3(0, 0, -1))
  const first = hit(front), second = hit(rear)
  assert.ok(first < second && second < Infinity)
  assert.equal(hit(front, .0569), Infinity)
  front.take(true)
  assert.equal(hit(front), Infinity)
  assert.equal(hit(rear), second)
  front.take(false)
  assert.equal(hit(front), first)
})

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

test('the bevel of a cocoa carton leaves the coffee behind its corner visible', () => {
  for (const side of [-1, 1]) {
    const parent = new T.Group(), stock = classicStock(parent, () => new T.Texture(), {}, 'Coffee')
    parent.position.x = side * 20
    stock.place('jockey', 0, 1, 1, 0)
    stock.place('yarlyk', side * .12, 1, 1, 0)
    stock.finish()
    parent.updateMatrixWorld(true)
    // The line crosses the front plane half a millimetre inside the
    // missing corner and reaches the flat side of the coffee carton.
    const eye = { x: parent.position.x + side * .682, y: 1.06, z: 0 }
    const aim = (shift = 0, slack) => aimedWare(eye, side * Math.atan(.625 - shift), 0, slack)
    const coffee = aim()
    assert.equal(coffee.ware.id, 'jockey')
    assert.equal(aim(.003).ware.id, 'yarlyk')
    takeWare(coffee)
    assert.equal(aim(0, 0), undefined)
    assert.equal(aim(.003).ware.id, 'yarlyk')
    restock({ x: 100, z: 0 })
    assert.equal(aim().ware, coffee.ware)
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
