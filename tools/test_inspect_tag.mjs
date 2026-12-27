import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { inspectModel, inspectSnapshot } from '../src/inspectModel.js'
import { tagRect } from '../src/luggageCheck.js'
import { mailbox } from '../src/previewFrames.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('only an issued luggage tag follows the backpack and keeps its personal carbon mark', () => {
  const before = inspectSnapshot({ luggageTag: true }, { bay: false }, 'backpack')
  assert.ok(!before.luggageTag)
  const plain = inspectModel(before)
  assert.ok(!plain.root.getObjectByName('luggageTag'))
  plain.dispose()
  let snap
  for (const mark of ['pine', 'moon', 'fish', undefined, 'constructor']) {
    snap = inspectSnapshot({}, { bay: true, claim: { mark } }, 'backpack')
    const known = !!mark && mark !== 'constructor'
    assert.equal(snap.luggageTag, true)
    assert.equal(snap.claimMark, known ? mark : null)
    const { root, dispose } = inspectModel(structuredClone(snap))
    const tag = root.getObjectByName('luggageTag')
    const { color } = tag.geometry.attributes
    let ink = false
    for (let i = 0; i < color.count && !ink; i++)
      ink = new T.Color().fromBufferAttribute(color, i).getHex() === 0x243763
    assert.equal(ink, known)
    let freed = 0
    tag.geometry.addEventListener('dispose', () => freed++)
    dispose()
    assert.equal(freed, 1)
  }
  play('explore')
  assert.ok(!inspectSnapshot({}, { bay: true }, 'backpack').luggageTag)
  const stale = inspectModel(snap)
  assert.ok(!stale.root.getObjectByName('luggageTag'))
  stale.dispose()
})

test('the hit area follows the brass face across a turn, zoom and pan, clear of the receiver', () => {
  for (const receiver of [false, true]) {
    const bag = { bay: true, pack: true, receiver, claim: { mark: 'pine' } }
    const snap = inspectSnapshot({ deck: { fit: 0, tape: 2 } }, bag, 'backpack')
    const { root, dispose } = inspectModel(snap)
    assert.equal(!!root.getObjectByName('receiver'), receiver)
    const tag = root.getObjectByName('luggageTag')
    const box = new T.Box3().setFromObject(root, true).getSize(new T.Vector3())
    root.scale.setScalar(2 / Math.max(box.x, box.y, box.z))
    function view(yaw, pitch, zoom = 1, panX = 0, panY = 0) {
      const h = 1.2 / zoom, w = h * 1.5
      const camera = new T.OrthographicCamera(-w * (1 + 2 * panX), w * (1 - 2 * panX),
        h * (1 + 2 * panY), -h * (1 - 2 * panY), .1, 30)
      camera.position.z = 5
      camera.updateMatrixWorld()
      root.rotation.set(pitch, yaw, 0)
      root.updateMatrixWorld(true)
      const rect = tagRect(tag, camera)
      if (!rect) return null
      const { left, top, width, height } = rect
      assert.ok(width > 0 && height > 0 && left >= 0 && top >= 0 && left + width <= 100 && top + height <= 100)
      const ray = new T.Raycaster()
      ray.setFromCamera({ x: (left + width / 2) / 50 - 1, y: 1 - (top + height / 2) / 50 }, camera)
      assert.equal(ray.intersectObject(root)[0]?.object.name, tag.name)
      return rect
    }
    const start = view(0, 0)
    assert.ok(start)
    assert.ok(view(-.4, .28))
    const close = view(0, 0, 2, -.1, .12)
    assert.ok(Math.abs(close.width - 2 * start.width) < .001)
    assert.equal(view(Math.PI / 2, 0), null)
    assert.equal(view(Math.PI, 0), null)
    assert.equal(view(0, 0, 2, .45), null)
    dispose()
  }
})

test('worker hit areas stay with the rendered frame and never replace imprint visibility', async () => {
  const worker = { postMessage() {} }, box = mailbox(async () => worker), shown = []
  const tag = { left: 30, top: 25, width: 12, height: 15 }
  for (const [yaw, data] of [
    [0, { bitmap: 'pack', tag }], [1, { bitmap: 'watch', visible: true }], [2, 'unmarked'],
  ]) {
    box.draw({ kind: 'item', subject: { inspectId: 'backpack' }, yaw }, (...args) => shown.push(args))
    await new Promise(resolve => setImmediate(resolve))
    worker.onmessage({ data })
  }
  assert.deepEqual(shown.map(([picture, visible, frame, area]) => [picture, visible, frame.yaw, area]), [
    ['pack', false, 0, tag], ['watch', true, 1, null], ['unmarked', false, 2, null],
  ])
})
