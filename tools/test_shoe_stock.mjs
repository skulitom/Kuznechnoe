import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { clothesBlocked, clothesCoords, clothesLevel, clothesPoint } from '../src/clothesPlan.js'
import { clothesPrint } from '../src/clothesPrint.js'
import { backRoom } from '../src/clothesStock.js'
import { play } from '../src/gameMode.js'
import { shoeNames, shoeOffer, shoeRack } from '../src/shoes.js'
import { batch } from '../src/shopBatch.js'

function stock(game) {
  play(game)
  const shop = new T.Group(), parts = batch(shop)
  const kit = { ...parts, print: clothesPrint(() => new T.Texture(), parts) }
  const maps = [], text = []
  function surface(width, height, draw) {
    const map = new T.Texture()
    maps.push(map)
    const noop = () => {}
    draw({
      fillRect: noop, lineTo: noop, stroke: noop, beginPath: noop, fill: noop, ellipse: noop, translate: noop,
      fillText(words) { text.push(words) },
    }, width, height)
    return map
  }
  for (const _ of backRoom(kit, surface)) {}
  parts.finish()
  shop.updateMatrixWorld(true)
  return { shop, maps, text }
}

test('Explore keeps its usual stock with no fitting cards', () => {
  const { maps, text } = stock('explore')
  assert.equal(maps.length, 0)
  assert.deepEqual(text, [])
})

test('each bilingual ticket faces the aisle under the pair a walker can try there', () => {
  const { shop, maps, text } = stock('tuesday')
  assert.equal(maps.length, 1)
  assert.deepEqual(text, shoeRack.flatMap(({ id }) => shoeNames[id]))
  const cards = shop.children.filter(m => m.material.map === maps[0])
  assert.equal(cards.length, 1)
  const { position } = cards[0].geometry.attributes
  assert.equal(position.count, shoeRack.length * 4)
  for (const [i, pair] of shoeRack.entries()) {
    const { id, x, d, y } = pair
    const origin = new T.Vector3(...(id === 'studs' ? [1.2, 1.77, 7.36] : [x, 1.77, 7.39]))
    const [wx, wz] = clothesPoint(origin.x, origin.z)
    const s = { x: wx, z: wz, mode: 'walk' }
    assert.ok(!clothesBlocked(wx, wz, s), id)
    const centre = new T.Vector3(x, y - .05, d), aim = centre.clone().sub(origin).normalize()
    const axis = new T.Vector3(1, 1, -1)
    const hit = new T.Raycaster(origin.clone().multiply(axis), aim.clone().multiply(axis)).intersectObjects(shop.children, false)[0]
    assert.ok(hit?.object === cards[0], id)
    assert.ok(Math.abs(hit.uv.y - (1 - (i + .5) / shoeRack.length)) < .1, id)
    const off = at => {
      const [u, v] = clothesCoords(at.x, at.z)
      return aim.angleTo(new T.Vector3(u, at.y - clothesLevel, v).sub(origin))
    }
    assert.equal(shoeOffer(s, () => clothesLevel + origin.y, off)?.what, pair, id)
  }
})
