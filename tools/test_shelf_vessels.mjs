import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { packs } from '../src/classicRange.js'
import { everestPrint } from '../src/everestPrint.js'
import { thermos } from '../src/flaskModel.js'
import { preserveSize } from '../src/forestLabels.js'
import { batch } from '../src/shopBatch.js'
import { side } from '../src/shopKit.js'
import { shelfFlask } from '../src/shelfFlask.js'
import { preserveJar, springWater } from '../src/shelfVessels.js'
import { offered, stall } from '../src/wares.js'
import { volcanoPrint } from '../src/volcanoPrint.js'
import { umkaPrint } from '../src/umkaPrint.js'

test('the enamel flasks at both shops match the closed flask and sit on the shelf', () => {
  const size = new T.Box3().setFromObject(thermos().group).getSize(new T.Vector3())
  for (const draw of [volcanoPrint, everestPrint]) {
    const group = new T.Group(), parts = batch(group)
    const print = draw(() => new T.Texture(), parts)
    const w = side({ ...parts, print }, 0, 0, 0, 1)
    shelfFlask(w, 0, 1, 0, 2)
    parts.finish()
    const bounds = new T.Box3().setFromObject(group)
    assert.ok(bounds.getSize(new T.Vector3()).distanceTo(size) < .0001)
    assert.ok(Math.abs(bounds.min.y - 1) < .0001)
  }
})

for (const id of ['honey', 'jam', 'istochnik']) {
  test(id + ' has a curved label on both sides, a narrower cap and no pieces left after a sale', () => {
    const water = id === 'istochnik', group = new T.Group(), parts = batch(group)
    const print = (water ? umkaPrint : volcanoPrint)(() => new T.Texture(), parts)
    const shop = stall(group), kit = { ...parts, print, shop }
    const [w, h] = water ? packs.pet.size : preserveSize
    const height = water ? h : h * 1.015
    for (const x of [0, .12])
      offered(kit, id, [x, 1, 1], [w, height, w], () => {
        if (water) springWater(kit, x, 1, 1, Math.PI / 2)
        else preserveJar(kit, id, x, 1, 1, .1)
      }, { loose: true })
    parts.finish()
    const [first, next] = shop.goods
    const depth = (g, y, offset = 0, side = 1) =>
      g.pick(new T.Vector3(g.x + offset, 1 + y, g.z + side), new T.Vector3(0, 0, -side))
    for (const side of [-1, 1]) {
      const at = water ? h * .5 : h * .4
      assert.ok(Math.abs(depth(first, at, 0, side) - (1 - .506 * w)) < .001)
      assert.ok(depth(first, at, w * .4, side) > depth(first, at, 0, side) + .01)
    }
    const high = height - .006
    assert.ok(depth(first, high) < 1)
    assert.equal(depth(first, high, w * .48), Infinity)
    const original = depth(next, high)
    first.take(true)
    for (const level of [.01, .4 * h, high, height - .002]) assert.equal(depth(first, level), Infinity)
    assert.equal(depth(next, high), original)
    first.take(false)
    assert.ok(Math.abs(depth(first, high) - original) < .0001)
  })
}
