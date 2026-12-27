import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { clothesBlocked, clothesLevel, clothesPoint } from '../src/clothesPlan.js'
import { clothesPrint } from '../src/clothesPrint.js'
import { frontRoom } from '../src/clothesStock.js'
import { play } from '../src/gameMode.js'
import { garmentOffer, garmentRack } from '../src/garmentRack.js'
import { garments } from '../src/garments.js'
import { batch } from '../src/shopBatch.js'

function display(game) {
  play(game)
  const shop = new T.Group(), parts = batch(shop), map = new T.Texture(), labels = []
  const kit = { ...parts, print: clothesPrint(() => new T.Texture(), parts) }
  function surface(w, h, draw) {
    const noop = () => {}
    draw({ fillRect: noop, beginPath: noop, ellipse: noop, fill: noop, translate: noop, fillText(text) { labels.push(text) } }, w, h)
    return map
  }
  for (const _ of frontRoom(kit, surface)) {}
  parts.finish()
  shop.updateMatrixWorld(true)
  return { shop, map, labels }
}

function customer(u, d) {
  const [x, z] = clothesPoint(u, d)
  return { x, z, mode: 'walk' }
}

for (const game of ['tuesday', 'explore']) test(game + ' shows the right price or fitting label and targets each visible card', () => {
  const { shop, map, labels } = display(game)
  assert.deepEqual(garmentRack.map(item => item.id).sort(), Object.keys(garments).sort())
  assert.deepEqual(labels, garmentRack.flatMap(({ id }) => [...garments[id].name,
    ...(game === 'tuesday' ? [garments[id].price.toLocaleString('en-US').replace(',', ' ') + ' ₽'] : ['Примерить', 'Try on'])]))
  for (const [i, item] of garmentRack.entries()) {
    const { id, x, d, y, at } = item
    const [u, v] = garments[id].slot === 'top' ? [3, 2.94] : [2.23, 1.14]
    const s = customer(u, v), height = clothesLevel + 1.77
    assert.ok(!clothesBlocked(s.x, s.z, s), id)
    const origin = new T.Vector3(u, 1.77, -v)
    const towards = new T.Vector3(x, y, -d).sub(origin).normalize()
    const first = new T.Raycaster(origin, towards).intersectObjects(shop.children, false)[0]
    assert.ok(first?.object.material.map === map, id)
    assert.ok(Math.abs(first.uv.y - (1 - (i + .5) / garmentRack.length)) < .01, id)
    const look = target => new T.Vector3(target.x - s.x, target.y - height, target.z - s.z)
    const aim = look(at)
    const offer = () => garmentOffer(s, () => height, target => aim.angleTo(look(target)))
    const selected = offer()
    assert.equal(selected?.what, item, id)
    assert.equal(selected.kind, 'garment')
    assert.equal(selected.at, at)
    s.jump = .1
    assert.equal(offer(), undefined)
    s.jump = 0
    aim.negate()
    assert.equal(offer(), undefined)
  }
})

test('garments cannot be selected through walls, from behind the rail or from too far away', () => {
  const testAt = (u, v, id) => garmentOffer(customer(u, v), () => clothesLevel + 1.77,
    at => at === garmentRack.find(item => item.id === id).at ? 0 : Math.PI)
  assert.equal(testAt(3, 5.1, 'hoodieOrange'), undefined)
  assert.equal(testAt(3.02, .12, 'trousers'), undefined)
  assert.equal(testAt(2.93, 2.12, 'teal'), undefined)
  assert.equal(testAt(2, 2.96, 'jeans'), undefined)
  assert.equal(testAt(2, -.2, 'jeans'), undefined)
  assert.equal(testAt(3, 1.6, 'puffer'), undefined)
})
