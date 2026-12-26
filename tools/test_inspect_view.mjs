import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectionView, inspectGestures } from '../src/inspectView.js'
import { mailbox } from '../src/previewFrames.js'

test('inspection turns in either direction and zooms around the pointer without losing the item', () => {
  const { state, turn, zoom, key } = inspectionView()
  const initial = { ...state }
  turn(7, -9)
  assert.ok(Math.abs(state.pitch) < 2 * Math.PI && Math.abs(state.yaw) < 2 * Math.PI)
  zoom(2, .25, -.25)
  assert.deepEqual([state.zoom, state.panX, state.panY], [2, -.25, .25])
  zoom(20, 0, 0, -30, 300)
  assert.deepEqual([state.zoom, state.panX, state.panY], [6, -2.5, 2.5])
  zoom(.001)
  assert.deepEqual([state.zoom, state.panX, state.panY], [1, 0, 0])
  for (const k of ['+', '-', 'arrowdown', 'arrowleft', 'home']) assert.ok(key(k))
  assert.deepEqual(state, initial)
  assert.equal(key('k'), false)
})

test('pinching and right dragging pan the zoomed view, cancelling a touch releases the camera', () => {
  const view = inspectionView(), initial = { ...view.state }
  const surface = { style: {}, setPointerCapture() {}, getBoundingClientRect: () => ({ width: 200, height: 200, top: 0, left: 0 }) }
  const finger = (pointerId, clientX, buttons = 1) => ({ button: buttons === 2 ? 2 : 0, buttons, pointerId, clientX, clientY: 100 })
  let redraws = 0, blocked = 0
  inspectGestures(surface, view, () => redraws++)
  surface.onpointerdown(finger(1, 50))
  surface.onpointerdown(finger(2, 150))
  surface.onpointermove(finger(2, 200))
  assert.equal(view.state.zoom, 1.5)
  assert.equal(view.state.panX, .125)
  surface.onpointercancel(finger(1, 50))
  surface.onlostpointercapture(finger(2, 200))
  surface.onpointermove(finger(2, 130))
  assert.equal(redraws, 1)
  surface.onpointerdown(finger(3, 100, 2))
  surface.onpointermove(finger(3, 75, 2))
  assert.equal(view.state.panX, 0)
  assert.equal(view.state.yaw, 0)
  surface.onpointerup(finger(3, 75, 2))
  surface.oncontextmenu({ preventDefault() { blocked++ } })
  surface.onwheel({ clientX: 100, clientY: 100, deltaY: -1, deltaMode: 1, preventDefault() { blocked++ } })
  assert.equal(blocked, 2)
  assert.ok(view.state.zoom > 1.5)
  surface.ondblclick()
  assert.deepEqual(view.state, initial)
})

test('worker renders the latest pending view and releases retired frames even across a failed start', async () => {
  const posted = [], shown = [], frame = yaw => ({ kind: 'player', yaw })
  const worker = { postMessage: item => posted.push(item.yaw), terminate() {} }
  const present = image => shown.push(image)
  let hired = 0, closed = 0
  const box = mailbox(async () => {
    if (!hired++) throw new Error('No canvas')
    return worker
  })
  const flush = () => new Promise(resolve => setImmediate(resolve))
  box.draw(frame(1), present)
  assert.deepEqual(posted, [])
  await flush()
  assert.deepEqual(shown, [undefined])
  box.draw(frame(2), present)
  await flush()
  for (let i = 3; i <= 99; i++) box.draw(frame(i), present)
  assert.deepEqual(posted, [2])
  worker.onmessage({ data: 'second' })
  assert.deepEqual(posted, [2, 99])
  box.draw(frame(100), present)
  box.cancel(present)
  box.draw(frame(101), present)
  worker.onmessage({ data: { close() { closed++ } } })
  worker.onmessage({ data: 'newest' })
  assert.deepEqual(posted, [2, 99, 101])
  assert.deepEqual(shown, [undefined, 'second', 'newest'])
  assert.equal(closed, 1)
  assert.equal(hired, 2)
})
