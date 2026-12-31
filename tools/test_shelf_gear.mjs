import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { batch } from '../src/shopBatch.js'
import { side } from '../src/shopKit.js'
import { stockKit } from '../src/stockKit.js'
import { tools } from '../src/sheet.js'
import { stall } from '../src/wares.js'
import { draw, iceMenu, tags, everestPrint } from '../src/everestPrint.js'
import { fitOut, flavours } from '../src/everestStock.js'
import { snowSlider } from '../src/shopGear.js'
import { hangingRope, ropeInHand } from '../src/ropeModel.js'

test('the Everest board pictures all eight frozen treats at their checkout prices', () => {
  assert.deepEqual(new Set(iceMenu.map(([id]) => id)), new Set(flavours.flat(2)))
  const parent = new T.Group(), surface = () => new T.Texture()
  for (const _ of stockKit(parent, surface, new T.MeshBasicMaterial(), everestPrint, 3.3, 'Эверест', kit => fitOut(kit, surface()))) {}
  const stock = stall(parent).goods
  const prices = []
  globalThis.Path2D ??= class {}
  const gradient = () => ({ addColorStop() {} })
  const ctx = new Proxy({
    fillText(label) { if (String(label).endsWith(' ₽')) prices.push(label) },
    createLinearGradient: gradient, createRadialGradient: gradient,
  }, { get: (g, key) => g[key] ?? (() => {}) })
  draw.menu(tools(ctx), 300, 400)
  assert.deepEqual(prices, iceMenu.map(([id]) => stock.find(g => g.id === id).price + ' ₽'))
})

test('the Everest pegboard and rod bin keep the same prices and pickable parts after a sale', () => {
  const room = new T.Group(), surface = () => new T.Texture()
  const kit = stockKit(room, surface, new T.MeshBasicMaterial(), everestPrint, 3.3, 'Эверест', parts => fitOut(parts, surface()))
  for (const _ of kit) {}
  const item = id => stall(room).goods.find(g => g.id === id)
  assert.equal(tags.frisbee[1], item('tarelka').price)
  assert.equal(tags.ball[1], item('myach').price)
  const bottle = item('puzyri'), across = new T.Vector3(1, 0, 0)
  const ring = new T.Vector3(bottle.x - 1, 1.46 + .144 * .95, bottle.z)
  assert.equal(bottle.pick(ring, across), Infinity)
  ring.z += .0165 * .95
  assert.ok(bottle.pick(ring, across) < 1.01)
  for (const id of ['pistolet', 'puzyri', 'tarelka', 'udochka']) {
    const g = item(id), aim = new T.Vector3(id === 'udochka' ? -1 : 1, 0, 0)
    const from = new T.Vector3(g.x, g.y, g.z).sub(aim)
    const hit = () => g.pick(from, aim)
    const distance = hit()
    assert.ok(Math.abs(distance - 1) < .03, id)
    g.take(true)
    assert.equal(hit(), Infinity, id)
    g.take(false)
    assert.equal(hit(), distance, id)
  }
})

test('a hung slider has an open handle and the climbing rope retains both tied ends', () => {
  const parts = batch(new T.Group()), before = parts.mark()
  snowSlider(parts, side({ ...parts, print: {} }, 0, 0, 0, -1), 1, 1, 1)
  const { pick } = parts.pickShape(parts.since(before))
  parts.finish()
  const hit = y => pick(new T.Vector3(1, y, 2), new T.Vector3(0, 0, -1))
  assert.ok(hit(1.18) < 1.02)
  assert.equal(hit(1.50), Infinity)
  assert.ok(hit(1.53) < 1.02)

  const rope = hangingRope(), carried = ropeInHand().geometry
  assert.deepEqual(rope.attributes.position.array, carried.attributes.position.array)
  assert.notEqual(rope.attributes.color, carried.attributes.color)
  assert.equal(rope, hangingRope())
})
