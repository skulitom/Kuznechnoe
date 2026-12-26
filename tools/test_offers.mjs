import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { choose, focusPosition, sameOffer, tappedOffer } from '../src/offers.js'
import { warePosition } from '../src/wares.js'

test('only the point of the winning action is projected, using its actual height', () => {
  const seat = { kind: 'seat', off: .12, at: { x: 3, y: 16, z: 2 } }
  const plant = { kind: 'plant', off: .01, at: { x: 4, y: 15.5, z: 1 } }
  const selected = choose([() => seat, () => plant])
  const project = (x, y, z) => {
    assert.deepEqual([x, y, z], [4, 15.5, 1])
    return [159.6, 89.1, .95]
  }
  assert.deepEqual(focusPosition(selected, project, 390, 844), [160, 89])
  assert.equal(focusPosition(null, project, 390, 844), undefined)
  assert.equal(focusPosition({ kind: 'seat', at: null }, project, 390, 844), undefined)
})

test('a target behind the camera, clipped or beyond the screen leaves no ring', () => {
  for (const point of [[150, 95, 1.05], [150, 95, -2], [5, 100, .5], [391, 90, .5], [90, 835, .5], [90, -3, .5]]) {
    assert.equal(focusPosition({ at: {} }, () => point, 390, 844), undefined)
  }
})

test('the ring follows the actual product on a rotated shop shelf', () => {
  const parent = new T.Group()
  parent.position.set(20, 12, -5)
  parent.rotation.y = Math.PI / 2
  parent.updateMatrixWorld()
  const ware = { x: 2, y: 1.25, z: -3 }
  const at = warePosition({ ware, shop: { parent } })
  assert.ok(at.distanceTo(new T.Vector3(17, 13.25, -7)) < 1e-8)
  assert.deepEqual(ware, { x: 2, y: 1.25, z: -3 })
})

const mark = { getBoundingClientRect: () => ({ left: 92, top: 192, width: 16, height: 16 }) }
const tap = { clientX: 100, clientY: 200 }
const spot = { x: 2, y: 5, z: 7, yaw: 1 }
const seat = { kind: 'seat', at: spot, what: spot }

test('a small visible ring accepts a thumb tap, while a hidden or covered one cannot', () => {
  assert.equal(tappedOffer(seat, mark, { ...tap, clientX: 124 }), seat)
  assert.equal(tappedOffer(seat, mark, { ...tap, clientY: 225 }), undefined)
  assert.equal(tappedOffer(seat, { hidden: true }, tap), undefined)
  const covered = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) }
  assert.equal(tappedOffer(seat, covered, { clientX: 10, clientY: 10 }), undefined)
  assert.equal(tappedOffer(undefined, mark, tap), undefined)
})

test('a tap cannot buy a product, discard empties or spend supplies on a fire', () => {
  for (const kind of ['ware', 'bin', 'hearth', 'dish', 'tea', 'action']) {
    const offer = { kind, at: spot, what: kind === 'action' ? 'rockets' : {} }
    assert.equal(tappedOffer(offer, mark, tap), undefined)
    assert.equal(sameOffer(offer, offer), false)
    assert.equal(sameOffer(seat, offer), false)
  }
})

test('a new offer must still refer to the same object, even in a pile', () => {
  for (const kind of ['cat', 'animal', 'plant', 'find', 'strip', 'tin']) {
    const first = { kind, at: spot, what: { id: 'item' } }
    assert.equal(tappedOffer(first, mark, tap), first)
    assert.ok(sameOffer(first, { ...first, at: { ...spot } }))
    assert.ok(!sameOffer(first, { ...first, what: { ...first.what } }))
    assert.ok(!sameOffer(first, undefined))
  }
  const drop = { kind: 'action', at: spot, what: 'pickup', id: 'a' }
  assert.ok(sameOffer(drop, { ...drop }))
  assert.ok(!sameOffer(drop, { ...drop, id: 'b' }))
  assert.ok(!sameOffer(drop, { ...drop, what: 'can' }))
})

test('recomputing a seat or light is safe only while its place and action stay the same', () => {
  const place = extra => {
    const what = { ...spot, ...extra }
    return { kind: 'seat', what, at: what }
  }
  assert.ok(sameOffer(seat, place({})))
  assert.ok(!sameOffer(seat, place({ x: 2.74 })))
  assert.ok(!sameOffer(seat, place({ lying: true })))
  assert.ok(!sameOffer(seat, { ...seat, at: null }))
  const lamp = on => ({ kind: 'lamp', at: spot, what: { name: 'hall', on } })
  assert.ok(sameOffer(lamp(true), lamp(true)))
  assert.ok(!sameOffer(lamp(true), lamp(false)))
})
