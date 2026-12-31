import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { clothesShop } from '../src/clothes.js'
import { along, clothesBlocked, clothesCoords, clothesLevel, clothesPoint, entry, sill } from '../src/clothesPlan.js'
import { clothesPrint, porchPrint } from '../src/clothesPrint.js'
import { fittingShoes, fittingWorkwear } from '../src/fittingDisplay.js'
import { side } from '../src/shopKit.js'
import { backRoom } from '../src/clothesStock.js'
import { pair, slipperRise } from '../src/shelfShoes.js'
import { play } from '../src/gameMode.js'
import { hatNames } from '../src/hats.js'
import { fittingRack, hatRack, layerNames, shoeNames, shoeOffer } from '../src/shoes.js'
import { batch } from '../src/shopBatch.js'
import { batchesFor } from '../src/townBatch.js'

test('the pairs fit their shelves from the smallest booties to the tall rubber boots', () => {
  for (const [options, clearance] of [
    [{}, .11], [{ sport: true }, .11], [{ boot: .32 }, .33],
    [{ open: true }, .075], [{ open: true, out: true, k: .88 }, .066],
    [{ out: true, k: .72, boot: .185 }, .30], [{ out: true, k: .36, boot: .048 }, .1],
  ]) {
    const { out, k = 1 } = options
    const feet = [new T.Box3(), new T.Box3()]
    let triangles = 0
    const shelf = {
      plain: {},
      cloth(image, rows) {
        assert.equal(image, this.plain)
        triangles += (rows.length - 1) * (rows[0].length - 1) * 2
        const left = rows[0][0][out ? 0 : 2] < 0
        for (const row of rows) for (const point of row) {
          assert.ok(point.every(Number.isFinite))
          assert.equal(point[out ? 0 : 2] < 0, left, 'the two shoes touch')
          feet[Number(left)].expandByPoint(new T.Vector3(...point))
        }
      },
    }
    pair(shelf, 0, 0, 0, 0x7b2334, 0x15161a, options)
    assert.ok(triangles < 1100)
    for (const foot of feet) {
      assert.equal(foot.min.y, 0)
      assert.ok(foot.max.y < clearance)
      if (options.open) assert.ok(foot.max.y >= k * slipperRise, 'a stacked slipper would float')
      const size = foot.getSize(new T.Vector3())
      assert.ok(Math.abs(size[out ? 'z' : 'x'] - .27 * k) < .002)
      assert.ok(size[out ? 'x' : 'z'] < .10 * k)
    }
  }
})

test('the fitting samples clear the neighbouring pairs, rail and shelf above', () => {
  for (const { id, layer } of fittingRack.filter(item => !item.hat && item.id !== 'coat')) {
    const shop = new T.Group(), parts = batch(shop)
    const print = clothesPrint(() => new T.Texture(), parts)
    const shelf = side({ ...parts, print }, 0, 0, 0, -1)
    if (layer) fittingWorkwear(shelf, 0, 0, id)
    else fittingShoes(shelf, 0, 0, id)
    parts.finish()
    const { min, max } = new T.Box3().setFromObject(shop, true)
    assert.ok(min.x >= -.145 && max.x <= .145 && min.x < 0 && max.x > 0, id)
    assert.ok(min.y >= -.001 && min.y <= .001 && max.y <= .26, id)
    assert.ok(min.z >= .02 && max.z <= .36, id)
  }
})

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

test('the winter print faces an arriving customer below the door glass in Story', () => {
  const local = (u, y, w) => new T.Vector3(u - along, y - sill, w)
  const surface = () => new T.Texture(), noop = () => {}
  const { map, uv } = porchPrint(surface), { box: [u, v, w, h] } = uv('fox')
  for (const game of ['tuesday', 'explore']) {
    play(game)
    const scene = new T.Scene()
    clothesShop({
      scene, local, surface, Batch: batchesFor(), angle: 0, base: -sill,
      box: noop, rod: noop, roof: { awning: noop }, steps: { add: noop }, porchLight: noop,
    })
    scene.updateMatrixWorld(true)
    const from = new T.Vector3(entry.x, 1.77 - sill, 4), centre = new T.Vector3(entry.x, .47, entry.w)
    const [hit] = new T.Raycaster(from, centre.sub(from).normalize()).intersectObjects(scene.children)
    if (game === 'explore') assert.equal(hit.object.material.map, null)
    else {
      assert.equal(hit.object.material.map, map)
      assert.ok(Math.abs(hit.uv.x - u - w / 2) < .01 && Math.abs(hit.uv.y - v - h / 2) < .01)
    }
  }
})

test('the bilingual tickets for shoes, layers and hats face the aisle', () => {
  const { shop, maps, text } = stock('tuesday')
  assert.equal(maps.length, 1)
  assert.deepEqual(text, fittingRack.flatMap(({ id }) => shoeNames[id] ?? layerNames[id] ?? hatNames[id]))
  const cards = shop.children.filter(m => m.material.map === maps[0])
  assert.equal(cards.length, 1)
  const { position } = cards[0].geometry.attributes
  assert.equal(position.count, fittingRack.length * 4)
  for (const [i, pair] of fittingRack.entries()) {
    const { id, x, d, y } = pair
    const origin = pair.hat ? new T.Vector3(x, 1.77, 5.93)
      : id === 'studs' ? new T.Vector3(1.2, 1.77, 7.36)
      : id === 'coat' ? new T.Vector3(5, 1.77, d) : new T.Vector3(x, 1.77, 7.39)
    const [wx, wz] = clothesPoint(origin.x, origin.z)
    const s = { x: wx, z: wz, mode: 'walk' }
    assert.ok(!clothesBlocked(wx, wz, s), id)
    const centre = new T.Vector3(x, y - .05, d), aim = centre.clone().sub(origin).normalize()
    const axis = new T.Vector3(1, 1, -1)
    const hit = new T.Raycaster(origin.clone().multiply(axis), aim.clone().multiply(axis)).intersectObjects(shop.children, false)[0]
    assert.ok(hit?.object === cards[0], id)
    assert.ok(Math.abs(hit.uv.y - (1 - (i + .5) / fittingRack.length)) < .1, id)
    const off = at => {
      const [u, v] = clothesCoords(at.x, at.z)
      return aim.angleTo(new T.Vector3(u, at.y - clothesLevel, v).sub(origin))
    }
    const offer = () => shoeOffer(s, () => clothesLevel + origin.y, off)
    assert.equal(offer()?.what, pair, id)
    if (pair.hat) {
      s.helmet = 1
      assert.equal(offer(), undefined)
      s.helmet = 0
    }
    s.jump = .1
    assert.equal(offer(), undefined)
    s.jump = 0
    play('explore')
    assert.equal(offer(), undefined)
    play('tuesday')
  }
})

test('the shop offers both climates from the hat aisle, never through the partition', () => {
  play('tuesday')
  assert.deepEqual(hatRack.map(item => item.id), ['brim', 'pompom'])
  for (const hat of hatRack) {
    const offer = d => {
      const [x, z] = clothesPoint(hat.x, d)
      return shoeOffer({ x, z, mode: 'walk' }, () => clothesLevel + 1.77, at => at === hat.at ? 0 : Math.PI)
    }
    assert.equal(offer(3.15), undefined)
    assert.equal(offer(5.5).what, hat)
  }
})
