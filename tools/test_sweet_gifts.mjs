import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { presentModel, floristDisplay } from '../src/presentModel.js'
import { sweets, sugarRooster } from '../src/sweetModel.js'
import { shopGlass } from '../src/shopKit.js'
import { stockKit } from '../src/stockKit.js'
import { sweetShopPrint } from '../src/sweetShopPrint.js'
import { fitOut } from '../src/sweetShopStock.js'
import { stall, takeWare, restock } from '../src/wares.js'

test('the tied gifts and sugar roosters keep the shape of the ones in hand', () => {
  for (const id of ['flowers-red', 'balloon-blue', 'petushok']) {
    const hand = id === 'petushok' ? sweets.petushok().skin : presentModel(id).group.children[0].geometry
    const shelf = id === 'petushok' ? sugarRooster() : floristDisplay(id)
    hand.computeBoundingBox()
    shelf.computeBoundingBox()
    for (const end of ['min', 'max'])
      assert.ok(shelf.boundingBox[end].distanceTo(hand.boundingBox[end]) < .001, id)
    assert.ok(shelf.index.count < hand.attributes.position.count, id)
    assert.ok(shelf.attributes.color.array.every(Number.isFinite), id)
  }
})

test('a balloon takes its string off the stone without making the string a target', () => {
  const room = new T.Group(), surface = (width, height) => new T.Texture({ width, height })
  for (const _ of stockKit(room, surface, shopGlass(), sweetShopPrint, 3.5, 'Юбилейная',
    kit => fitOut(kit, surface(64, 64))));
  const shop = stall(room), ware = shop.goods.find(g => g.id === 'balloon-red')
  const eye = new T.Vector3(ware.x, ware.y, ware.z - 1), ray = new T.Vector3(0, 0, 1)
  const distance = ware.pick(eye, ray)
  assert.ok(distance < 1)
  // The stone is at (.2, -1.68, .05) relative to the red balloon.
  const string = eye.clone().add(new T.Vector3(.1, -.923, 0))
  assert.equal(ware.pick(string, ray), Infinity)
  const rods = room.children.find(m => m.geometry?.type === 'CylinderGeometry' && m.isInstancedMesh)
  const original = rods.instanceMatrix.array.slice(), place = new T.Matrix4()
  takeWare({ shop, ware })
  assert.equal(ware.pick(eye, ray), Infinity)
  const missing = []
  for (let i = 0; i < rods.count; i++) {
    rods.getMatrixAt(i, place)
    if (place.determinant() === 0) missing.push(new T.Vector3().setFromMatrixPosition(place.fromArray(original, 16 * i)))
  }
  assert.equal(missing.length, 1)
  assert.ok(missing[0].distanceTo(string.setZ(ware.z + .025)) < .001)
  restock({ x: 60, z: 0 })
  assert.equal(ware.pick(eye, ray), distance)
  assert.deepEqual(rods.instanceMatrix.array, original)
})
