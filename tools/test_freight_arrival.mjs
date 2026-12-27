import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { drawBinLids, lidMounts } from '../src/binLids.js'
import { binReplyView } from '../src/binReply.js'
import { binKey } from '../src/claimPlan.js'
import { plain } from '../src/foodParts.js'
import { freightArrivalView } from '../src/freightArrival.js'
import { play } from '../src/gameMode.js'
import { newBins } from '../src/litterPlan.js'
import { sampler } from '../src/paving.js'
import { railPoint, stationBins } from '../src/stationPlan.js'
import { readHeights, readTown } from './townData.mjs'

const data = readTown(), H = sampler(readHeights())
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function yard(reduced) {
  const scene = new T.Scene()
  drawBinLids(scene, data, H, newBins(data), plain())
  const update = freightArrivalView(scene, reduced)
  const lids = lidMounts(scene)
  const [x, z] = railPoint(...stationBins[0])
  const station = lids.find(m => m.key === binKey({ x, z }))
  function show(s, time) {
    update(s, time)
    scene.updateMatrixWorld()
    return scene.getObjectByName('freight arrival')
  }
  return { scene, lids, station, show }
}

const ride = lid => ({ mode: 'walk', x: lid.x, z: lid.z, passenger: { id: 'freight', source: lid.key, left: 4, yaw: 0 } })
const bounds = (item, lid) => new T.Box3().setFromBufferAttribute(item.geometry.attributes.position)
  .applyMatrix4(lid.pose.clone().invert().multiply(item.matrixWorld))

test('one small parcel rests on the actual right lip of every bin, including the raised railway platform', () => {
  const { lids, show, station } = yard(true)
  const item = show(ride(station), 0)
  for (const [i, lid] of lids.entries()) {
    assert.ok(show(ride(lid), i + 1) === item)
    const { min, max } = bounds(item, lid)
    assert.ok(Math.abs(min.y - .0165) < .00001 && max.y > .08)
    assert.ok(min.x > .058 && max.x < .1245)
    assert.ok(min.z > -.034 && max.z < .032)
  }
})

test('the seat is visible alongside a delivery flag without covering the print or blocking interaction', () => {
  const { scene, station, show } = yard(true)
  const s = { ...ride(station), replyFrom: '*', claimMark: 'moon', claimStage: 'sent' }
  binReplyView(scene, true)(s)
  const item = show(s, 0)
  const reply = scene.children.find(m => m.name === 'bin reply' &&
    m.matrixWorld.elements[12] === station.pose.elements[12] && m.matrixWorld.elements[14] === station.pose.elements[14])
  assert.ok(reply?.visible)
  const proxy = new T.Mesh(item.geometry, item.material)
  proxy.matrixWorld.copy(item.matrixWorld)
  const eye = new T.Vector3(0, .55, .97).applyMatrix4(station.pose)
  const ray = (x, y, z) => new T.Raycaster(eye,
    new T.Vector3(x, y, z).multiplyScalar(.001).applyMatrix4(item.matrixWorld).sub(eye).normalize())
  for (const [x, y, z, colour] of [[0, 54, -10.5, 0x628d87], [0, 39.8, 5, 0x9c3926],
    [15, 14, 23, 0x9c3926], [13, 17, 23, 0xf4c75a]]) {
    const aim = ray(x, y, z)
    assert.equal(aim.intersectObject(item).length, 0)
    const [hit] = aim.intersectObjects([proxy, reply])
    assert.ok(hit.object === proxy)
    assert.equal(new T.Color().fromBufferAttribute(proxy.geometry.attributes.color, hit.face.a).getHex(), colour)
  }
  const ribbon = new T.Vector3(.028, .076, -.010).applyMatrix4(reply.matrixWorld)
  const aim = new T.Raycaster(eye, ribbon.sub(eye).normalize())
  assert.ok(aim.intersectObjects([proxy, reply])[0].object === reply)
})

test('the box settles on its base, stays still with reduced motion, and disappears without replaying stale rides', () => {
  for (const reduced of [true, false]) {
    const { station, show } = yard(reduced)
    const s = ride(station)
    assert.equal(show({ ...s, passenger: { id: 'bench' } }, 0), undefined)
    assert.equal(show({ ...s, passenger: { id: 'freight', source: 'unknown' } }, 1), undefined)
    const item = show(s, 2), start = item.matrixWorld.clone()
    for (const age of [.13, .5, 1, 2.7]) {
      show(s, 2 + age)
      assert.equal(item.matrixWorld.equals(start), reduced)
      assert.ok(Math.abs(bounds(item, station).min.y - .0165) < .00001)
    }
    assert.equal(show(s, 5), undefined)
    assert.equal(show(s, 5.5), undefined)
    for (const patch of [{ mode: 'map' }, { passenger: null }, { x: s.x + 9 }]) {
      const again = ride(station)
      assert.ok(show(again, 6))
      assert.equal(show({ ...again, ...patch }, 6.1), undefined)
    }
    play('explore')
    assert.equal(show(ride(station), 7), undefined)
    play('tuesday')
  }
})
