import assert from 'node:assert/strict'
import test from 'node:test'
import { openGround } from '../src/outskirts.js'
import { front, lastStep, stairPoint, stairStep } from '../src/stairPlan.js'
import { shopPoint } from '../src/shopPlan.js'
import { stair, sunUpper } from '../src/sunPlan.js'
import { friendsWalk, readWalkLink, shareWalk, walkCoordinates } from '../src/walkLink.js'

const page = 'https://example.test/town/?lang=en&game=tuesday&crew=aabbccddeeff&weather=mist#together=old'
const outside = { x: 538.9, z: -1114.3, yaw: Math.PI / 2, pitch: Math.PI / 6, fov: 61.5,
  season: 3, weather: 'snow', timeOfDay: 'night', event: 'new-year' }

test('a walk link keeps the view and conditions, leaving out the story and the invitation', () => {
  const { text, coordinates } = shareWalk(page, outside)
  assert.equal(coordinates, '61.133000, 29.870000')
  assert.equal(text, 'https://example.test/town/?lang=en&season=winter&sky=snow&time=night&event=new-year#walk=61.133000,29.870000,270,30.00,61.50')
  const at = readWalkLink(new URL(text).hash)
  assert.ok(Math.hypot(at.x - outside.x, at.z - outside.z) < .001)
  assert.equal(at.yaw, -1.5 * Math.PI)
  assert.equal(at.pitch, outside.pitch)
  assert.equal(at.fov, outside.fov)
})

test('offline copying gives coordinates, and a move to Friends uses the short form', () => {
  assert.deepEqual(walkCoordinates({ x: 0, z: 0 }), ['61.123000', '29.860000'])
  assert.equal(shareWalk('file:///copy.html', outside).text, '61.133000, 29.870000')
  const short = friendsWalk(outside)
  assert.equal(short, '#walk=61.133000,29.870000,-90')
  const at = readWalkLink(short)
  assert.equal(at.yaw, outside.yaw)
  assert.equal(at.pitch, undefined)
  assert.equal(at.fov, undefined)
})

test('sharing the edge of a lane never rounds the destination off the walking map', () => {
  for (const [x, z] of [[443.0209936764752, 1958.8876456593905], [-731.5947, -2505.4757], [93.8, 2786]]) {
    const s = { ...outside, x, z }
    assert.ok(openGround(x, z))
    for (const hash of [friendsWalk(s), new URL(shareWalk(page, s).text).hash]) {
      const at = readWalkLink(hash)
      assert.ok(openGround(at.x, at.z), hash)
      assert.ok(Math.hypot(at.x - x, at.z - z) < .07)
    }
  }
})

test('the sixth field preserves stair treads and the upper floor of Solnishko', () => {
  const stairs = '#walk=61.12212793,29.88260168,212,12.00,73.00,'
  for (const floor of [2, 25, lastStep + 1]) {
    const at = readWalkLink(stairs + floor)
    assert.equal(at.stairStep, floor - 1)
    assert.equal(at.upper, false)
    assert.equal(new URL(shareWalk(page, { ...outside, ...at }).text).hash, stairs + floor)
    assert.equal(readWalkLink(friendsWalk({ ...outside, ...at })).stairStep, floor - 1)
  }
  for (const floor of [0, 1.5, lastStep + 2]) assert.equal(readWalkLink(stairs + floor), undefined)
  const shop = readWalkLink('#walk=61.12246520,29.88209237,21,12,60,2')
  assert.equal(shop.upper, true)
  assert.equal(shop.stairStep, 0)
  const link = shareWalk(page, { ...outside, ...shop, sunUpper: shop.upper })
  assert.equal(readWalkLink(new URL(link.text).hash).upper, true)
  assert.equal(readWalkLink(friendsWalk({ ...outside, ...shop, sunUpper: true })).upper, true)
  const edge = shareWalk(page, { ...outside, x: 1191.8, z: 63.6, sunUpper: true })
  assert.equal(readWalkLink(new URL(edge.text).hash).upper, true)
})

test('walk links keep the same flight at the turning point of the Solnishko stairs', () => {
  for (const [side, depth] of [[-.012, 6.904], [.00001, 6.967]]) {
    const [x, z] = shopPoint(stair.divider + side, -depth)
    const s = { ...outside, x, z, sunUpper: side < 0 }
    for (const hash of [friendsWalk(s), new URL(shareWalk(page, s).text).hash]) {
      const at = readWalkLink(hash)
      assert.equal(sunUpper(at.x, at.z, at.upper), s.sunUpper, hash)
      assert.ok(Math.hypot(at.x - x, at.z - z) < .002, hash)
    }
  }
})

test('rounding right beside a riser keeps the walker on the same tread', () => {
  const [x, z] = stairPoint(-1.24, -front - .00005)
  const s = { ...outside, x, z, stairStep: stairStep(x, z, 15) }
  for (const hash of [friendsWalk(s), new URL(shareWalk(page, s).text).hash]) {
    const at = readWalkLink(hash)
    assert.equal(stairStep(at.x, at.z, at.stairStep), s.stairStep)
  }
})

test('unrelated and malformed links are ignored and camera limits apply', () => {
  for (const hash of ['#map', '#walk=1,2', '#walk=1,2,3,4,5,6,7', '#walk=a,2,3', '#walk=1,2,Infinity',
    '#walk=61,29,', '#walk=61,,90', '#walk=1e308,29,90', '#walk=61,-181,90', '#walk=61,29,3,4,5,6'])
    assert.equal(readWalkLink(hash), undefined, hash)
  for (const [tilt, lens, pitch, fov] of [[-100, 11, -1.5, 12], [100, 100, 1.5, 73]]) {
    const view = readWalkLink(`#walk=61,29,0,${tilt},${lens}`)
    assert.equal(view.pitch, pitch)
    assert.equal(view.fov, fov)
  }
})

test('a very large bearing cannot overflow or freeze the camera when the walker turns', () => {
  for (const heading of ['1e308', '-1e308', '720.5']) {
    const { yaw } = readWalkLink('#walk=61.123,29.86,' + heading)
    assert.equal(yaw, -(Number(heading) % 360) * Math.PI / 180)
  }
})
