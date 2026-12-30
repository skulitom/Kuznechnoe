import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { batch } from '../src/shopBatch.js'
import { offered } from '../src/wares.js'

test('picking up a shelf model takes its print and shaped parts, leaving tickets and neighbours', () => {
  const room = new T.Group(), parts = batch(room), paper = new T.Texture(), cloth = new T.Texture()
  const sales = [], kit = { ...parts, shop: { offer(...args) { sales.push(args.at(-1).take) } } }
  const ticket = x => parts.label(paper, x, .9, 3, .05, .03, 0, -1)
  const body = new T.BoxGeometry(), top = new T.ConeGeometry(1, 1, 6).toNonIndexed()
  ticket(0)
  for (const x of [1, 2]) {
    offered(kit, 'aport', [x, 1, 3], [.1, .2, .1], () => {
      parts.shape(body, x, 1.05, 3, .1, .1, .1, 0xff0000)
      parts.shape(top, x, 1.15, 3, .05, .1, .05)
      parts.label(paper, x, 1.04, 2.94, .07, .06, 0, -1)
      parts.sheet(cloth, [[[x, 1, 3], [x + .1, 1, 3]], [[x, 1.1, 3], [x + .1, 1.1, 3]]])
    })
    ticket(x)
  }
  parts.finish()
  assert.equal(room.children.length, 3)
  const [solid, labels, sheets] = room.children.map(mesh => mesh.geometry)
  assert.ok(solid.attributes.color.getX(0) > 0)
  assert.equal(solid.attributes.color.getY(0), 0)
  solid.computeBoundingBox()
  assert.ok(solid.boundingBox.min.distanceTo(new T.Vector3(.95, 1, -3.05)) < 1e-5)
  const n = body.index.count + top.attributes.position.count
  const original = [solid, labels, sheets].map(g => g.index.array.slice())
  for (const i of [1, 0, 1]) {
    sales[i](true)
    sales[i](true)
    for (const [j, [g, from, length]] of [[solid, n * i, n], [labels, 6 + 12 * i, 6], [sheets, 6 * i, 6]].entries()) {
      assert.deepEqual(g.index.array, original[j].slice().fill(0, from, from + length))
    }
    sales[i](false)
    assert.deepEqual([solid, labels, sheets].map(g => g.index.array), original)
  }
})
