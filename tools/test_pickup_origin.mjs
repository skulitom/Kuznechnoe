import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { food } from '../src/foodPlan.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { thingView } = await import('../src/thingView.js')

const drop = k => ({ k, x: 4, y: 2, z: -5, a: .73, s: 3, age: 2, time: 0, touch: 0, lift: .08, r: food(k)?.portions })

test('the hand starts at the grip on the side of the bottle, including its turn and the snow under it', () => {
  const scene = new T.Scene(), draw = thingView(scene, false)
  const bottle = drop('dushes')
  draw(new Map([[1, bottle]]), null, 0)
  const origin = draw.pickupOrigin(bottle)
  assert.deepEqual(origin, JSON.parse(JSON.stringify(origin)))
  const q = new T.Quaternion().copy(origin.rotation)
  const axis = new T.Vector3(0, 1, 0).applyQuaternion(q)
  assert.ok(axis.distanceTo(new T.Vector3(-Math.sin(bottle.a), 0, -Math.cos(bottle.a))) < 1e-6)
  // The glove closes 42% of the way up this 326 mm bottle.
  const centre = new T.Vector3().copy(origin).addScaledVector(axis, .326 * .08)
  assert.ok(centre.distanceTo(scene.children[0].position) < .001)
  assert.ok(Math.abs(centre.y - (bottle.y + bottle.lift + .05)) < .001)

  const next = { ...bottle, x: -3, a: 0 }, saved = structuredClone(origin)
  draw(new Map([[2, next]]), null, 0)
  assert.equal(draw.pickupOrigin(bottle), undefined)
  assert.notDeepEqual(draw.pickupOrigin(next), origin)
  assert.deepEqual(origin, saved)
})

test('hidden drops have no pickup pose and a loose bunch only supplies its centre', () => {
  const scene = new T.Scene(), draw = thingView(scene, false)
  const item = { ...drop('berries'), n: 3 }, items = new Map([[1, item]])
  assert.equal(draw.pickupOrigin(item), undefined)
  draw(items, null, 0)
  assert.deepEqual(draw.pickupOrigin(item), { ...scene.children[0].position })
  item.asked = item.age
  draw(items, null, 0)
  assert.equal(draw.pickupOrigin(item), undefined)
})

test('placing another bottle reuses measured bounds and leaves its neighbour where it was', t => {
  const scene = new T.Scene(), draw = thingView(scene, false)
  const first = drop('dushes'), items = new Map([[1, first]])
  draw(items, null, 0)
  const start = draw.pickupOrigin(first)
  const shapes = new Set()
  scene.children[0].traverseVisible(mesh => {
    if (mesh.isMesh) shapes.add(mesh.geometry)
  })
  assert.ok(shapes.size > 1)
  for (const g of shapes) {
    assert.ok(g.boundingBox)
    t.mock.method(g, 'computeBoundingBox', () => assert.fail('already measured'))
  }
  const second = { ...first, z: first.z + 2 }
  items.set(2, second)
  draw(items, null, 1)
  assert.deepEqual(draw.pickupOrigin(first), start)
  const at = draw.pickupOrigin(second)
  assert.equal(at.y, start.y)
  assert.ok(Math.abs(at.z - start.z - 2) < 1e-6)
  assert.deepEqual(at.rotation, start.rotation)
})
