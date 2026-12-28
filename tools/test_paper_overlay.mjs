import test from 'node:test'
import assert from 'node:assert/strict'
import { doorOverlay, doorSheet, matchDoors } from '../src/doorOverlay.js'
import { inspectGestures, inspectionView, inspectPad } from '../src/inspectView.js'

function papers() {
  let saved = false
  return {
    claim: { mark: 'pine' }, claimStage: 'pending', pencil: [512, 1568, 911],
    paperSeen: () => true, canMatchDoors: true, writes: 0,
    knows: () => saved,
    learn(id, required) {
      assert.equal(id, 'door-sketch')
      assert.equal(required, true)
      this.writes++
      return saved = true
    },
  }
}

test('the two watermarks share a drawing without showing either tag early', () => {
  const bag = papers()
  for (const id of ['tracing-call', 'duplicate']) {
    assert.ok(doorSheet(id, bag))
    const ink = doorOverlay(bag, id)
    assert.match(ink, /06:00/)
    assert.match(ink, /7–20/)
    assert.doesNotMatch(ink, /data-overlay-reveal/)
    assert.equal(ink.includes('data-overlay-sheet'), id === 'tracing-call')
  }
  assert.ok(!doorSheet('tracing-air', bag))
  bag.claimStage = 'copy'
  assert.ok(!doorSheet('duplicate', bag))
  assert.match(doorOverlay(bag), /class="carbonLabel"/)
  assert.match(doorOverlay(bag), /data-overlay-reveal/)
  assert.equal(bag.writes, 0)
})

test('one drag matches at every scale, including after a pinch, and never records twice', () => {
  for (const scale of [.48, 1, 2.5, 6]) {
    const bag = papers(), pair = matchDoors(bag)
    assert.ok(!pair.drag(-42, 36, 0))
    assert.ok(pair.drag(-42 * scale, 36 * scale, scale))
    assert.deepEqual(pair.state, { x: 0, y: 0, matched: true, failed: false })
    assert.ok(!pair.drag(24, 13, scale))
    pair.key('arrowleft')
    assert.ok(matchDoors(bag).state.matched)
    pair.key('home')
    assert.ok(!pair.state.matched)
    pair.drag(-42, 36, 1)
    assert.equal(bag.writes, 1)
  }
})

test('both marks stay reachable and a failed save can be retried with arrows', () => {
  const bag = papers(), save = bag.learn
  bag.canMatchDoors = false
  assert.equal(matchDoors(bag), undefined)
  bag.canMatchDoors = true
  const pair = matchDoors(bag)
  pair.drag(900, -900, 1)
  assert.deepEqual(pair.state, { x: 60, y: -48, matched: false, failed: false })
  for (let i = 0; i < 10; i++) pair.key('arrowleft')
  assert.equal(bag.writes, 0)
  bag.learn = () => false
  for (let i = 0; i < 8; i++) pair.key('arrowdown')
  assert.ok(pair.state.failed && !pair.state.matched)
  bag.learn = save
  pair.key('arrowup')
  assert.ok(pair.state.matched && !pair.state.failed)
  assert.equal(bag.writes, 1)
})

test('a finger slides the loose sheet, a pinch zooms the pair and cancellation releases it', () => {
  const view = inspectionView(), pair = matchDoors(papers())
  const surface = { style: {}, setPointerCapture() {}, hasPointerCapture: () => true,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 420, height: 320 }) }
  const touch = (pointerId, clientX) => ({ pointerId, clientX, clientY: 110, pointerType: 'touch', button: 0, buttons: 1 })
  inspectGestures(surface, view, () => {}, true, (x, y) => pair.drag(x, y, view.state.zoom))
  surface.onpointerdown(touch(1, 128))
  surface.onpointermove(touch(1, 86))
  assert.equal(pair.state.x, 0)
  assert.equal(view.state.yaw, 0)
  surface.onpointerdown(touch(2, 186))
  surface.onpointermove(touch(2, 286))
  assert.equal(view.state.zoom, 2)
  surface.onpointerup(touch(1, 86))
  // This residual movement alone would put the two marks exactly together.
  surface.onpointermove({ ...touch(2, 286), clientY: 182 })
  assert.equal(pair.state.y, -36)
  assert.ok(!pair.state.matched)
  surface.onlostpointercapture(touch(2, 286))
  surface.onpointermove(touch(2, 320))
  assert.equal(pair.state.x, 0)
  surface.onpointerdown(touch(3, 286))
  surface.onpointermove({ ...touch(3, 286), clientY: 182 })
  assert.ok(pair.state.matched)
})

test('the pad shares the keyboard back stack and leaves folder navigation free', () => {
  const keys = []
  const active = {
    key(k) { keys.push(k); return true },
    pages: { aligning: false, browsing: false },
    panel: { querySelector: () => ({ focus() { keys.push('focus') } }) },
    box: { close() { keys.push('close') } },
  }
  assert.equal(inspectPad(undefined, 'b'), false)
  assert.equal(inspectPad(active, 'left', [-1, 0]), false)
  assert.ok(inspectPad(active, 'x'))
  active.pages.aligning = true
  assert.ok(inspectPad(active, 'left', [-1, 0]))
  active.pages.browsing = true
  assert.equal(inspectPad(active, 'down', [0, 1]), false)
  assert.equal(inspectPad(active, 'x'), false)
  assert.equal(inspectPad(active, 'rb'), false)
  assert.ok(inspectPad(active, 'b'))
  active.pages.browsing = false
  assert.ok(inspectPad(active, 'b'))
  assert.ok(inspectPad(active, 'menu'))
  assert.deepEqual(keys, ['l', 'focus', 'arrowleft', 'escape', 'escape', 'close'])
})

test('shoulder buttons browse objects and papers in either direction', () => {
  const keys = []
  const active = { key(k) { keys.push(k); return true } }
  assert.ok(inspectPad(active, 'rb'))
  active.pages = { browsing: false }
  assert.ok(inspectPad(active, 'lb'))
  assert.deepEqual(keys, ['pagedown', 'pageup'])
})
