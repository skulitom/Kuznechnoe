import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { counterGlass, dispenser } from '../src/counterDrinks.js'
import { dishModel, servedSoup } from '../src/dishModel.js'
import { counterDrinks, glassSize, vessel } from '../src/glassware.js'
import { batch } from '../src/shopBatch.js'
import { aimedWare, stall, takeWare } from '../src/wares.js'

const size = g => {
  g.computeBoundingBox()
  return g.boundingBox.getSize(new T.Vector3())
}
test('the ready drinks match the glasses in hand, including mug handle, juice colour and fill level', () => {
  for (const [id, [, colour]] of Object.entries(counterDrinks)) {
    const profile = glassSize(id), held = vessel(profile)
    const samples = []
    const kit = { shape(g) { samples.push(g) } }
    counterGlass(kit, id, 0, 0, 0)
    counterGlass(kit, id, 1, 1, 1)
    const [shelf, copy] = samples
    assert.equal(shelf, copy)
    assert.ok(size(shelf).distanceTo(size(held)) < .003, id)
    assert.ok(shelf.attributes.position.count < held.attributes.position.count, id)
    assert.ok(shelf.attributes.color.array.every(Number.isFinite))
    if (profile.mug) continue
    const { position, color } = shelf.attributes, target = new T.Color(colour)
    let centre
    for (let i = 0; i < position.count; i++)
      if (Math.abs(position.getY(i) - profile.full) < 1e-6 && Math.hypot(position.getX(i), position.getZ(i)) < .001)
        centre = new T.Color().fromBufferAttribute(color, i)
    assert.equal(centre?.getHex(), target.getHex(), id)
  }
})

test('the whole dispenser remains selectable and only its drink vanishes until the refill', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const group = new T.Group(), shop = stall(group), kit = { ...batch(group), shop }
  dispenser(kit, 'gazirovka', [0, 1, 1], [.3, .45, .25], () => counterGlass(kit, 'gazirovka', 0, 1, 1))
  counterGlass(kit, 'gazirovka', .6, 1, 1, { share: 0, upsideDown: true })
  kit.finish()
  const draw = group.children[0].geometry.index.array, original = draw.slice()
  const aim = () => aimedWare({ x: .1, y: 1.38, z: 0 }, 0, 0)
  const sale = aim()
  assert.equal(sale.ware.id, 'gazirovka')
  takeWare(sale)
  assert.equal(aim(), undefined)
  assert.notDeepEqual(draw, original)
  assert.ok(draw.some(i => i > 0))
  t.mock.timers.tick(3000)
  assert.equal(aim().ware, sale.ware)
  assert.deepEqual(draw, original)
})

test('Milka serves the same full fish soup as the one carried away', () => {
  const dish = dishModel('uha', 1)
  dish.show(1)
  const portion = servedSoup(), shapes = []
  dish.group.traverseVisible(mesh => { if (mesh.isMesh) shapes.push(mesh.geometry) })
  const food = shapes.find(g => g.attributes.color)
  for (const key of ['position', 'color']) assert.deepEqual(portion.attributes[key].array, food.attributes[key].array)
})
