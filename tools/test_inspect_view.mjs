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

const stage = () => ({
  style: {}, captured: new Set(),
  setPointerCapture(id) { this.captured.add(id) },
  hasPointerCapture(id) { return this.captured.has(id) },
  getBoundingClientRect: () => ({ width: 200, height: 200, top: 0, left: 0 }),
})
const finger = (pointerId, clientX, buttons = 1) => ({ button: buttons === 2 ? 2 : 0, buttons, pointerId, clientX, clientY: 100 })

test('lost presses neither turn an object on hover nor reserve fingers for a later pinch', () => {
  const view = inspectionView(), surface = stage()
  inspectGestures(surface, view, () => {})
  surface.onpointerdown(finger(0, 50))
  surface.captured.clear()
  surface.onpointermove(finger(0, 140, 0))
  assert.equal(view.state.yaw, 0)
  assert.equal(surface.style.cursor, '')
  for (const id of [1, 2]) {
    surface.onpointerdown(finger(id, 40))
    surface.captured.clear()
  }
  surface.onpointerdown(finger(3, 50))
  surface.onpointermove(finger(3, 150))
  assert.ok(Math.abs(view.state.yaw - Math.PI / 2) < 1e-10)
  assert.equal(view.state.zoom, 1)
})

test('inspection light keeps the angle and crop, and resets with the item', () => {
  const view = inspectionView()
  view.turn(Math.PI, .2)
  view.zoom(2, .1, -.1)
  const pose = { ...view.state }
  assert.equal(pose.lit, false)
  assert.equal(view.key('l'), true)
  assert.deepEqual(view.state, { ...pose, lit: true })
  view.key('l')
  assert.deepEqual(view.state, pose)
  view.key('l')
  view.key('home')
  assert.deepEqual(view.state, inspectionView().state)
})

test('pinching and right dragging pan the zoomed view, cancelling a touch releases the camera', () => {
  const view = inspectionView(), initial = { ...view.state }
  const surface = stage()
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

test('a fitted sheet turns, a magnified sheet pans and double click keeps the same face', () => {
  const view = inspectionView(), surface = stage()
  inspectGestures(surface, view, () => {}, true)
  surface.onpointerdown(finger(1, 0))
  surface.onpointermove(finger(1, 200))
  surface.onpointerup(finger(1, 200))
  const back = { ...view.state }
  assert.ok(Math.cos(back.yaw) < 0)
  const spot = { clientX: 150, clientY: 50 }
  surface.ondblclick(spot)
  assert.deepEqual(view.state, { ...back, zoom: 2, panX: -.25, panY: .25 })
  surface.onpointerdown(finger(1, 100))
  surface.onpointermove(finger(1, 150))
  surface.onpointerup(finger(1, 150))
  assert.deepEqual(view.state, { ...back, zoom: 2, panY: .25 })
  surface.ondblclick(spot)
  assert.deepEqual(view.state, back)
  view.key('home')
  assert.equal(view.state.yaw, 0)
})

test('two nearby taps zoom once, even with a synthetic double click, while pinching still works', () => {
  const view = inspectionView(), surface = stage()
  inspectGestures(surface, view, () => {}, true)
  const touch = (pointerId, x, timeStamp) => ({ ...finger(pointerId, x), pointerType: 'touch', timeStamp })
  function tap(id, x, t) {
    surface.onpointerdown(touch(id, x, t))
    surface.onpointermove(touch(id, x + 1, t + 20))
    surface.onpointerup(touch(id, x, t + 50))
    surface.onlostpointercapture(touch(id, x, t + 52))
  }
  view.turn(Math.PI, 0)
  const back = { ...view.state }
  tap(1, 50, 0)
  tap(2, 150, 150)
  assert.deepEqual(view.state, back)
  tap(3, 150, 300)
  surface.ondblclick(finger(3, 150))
  assert.deepEqual(view.state, { ...back, zoom: 2, panX: -.25 })
  tap(4, 150, 500)
  tap(5, 150, 650)
  assert.deepEqual(view.state, back)
  surface.onpointerdown(touch(6, 50, 800))
  surface.onpointerdown(touch(7, 150, 850))
  surface.onpointermove(touch(7, 200, 900))
  assert.deepEqual(view.state, { ...back, zoom: 1.5, panX: .125 })
})

test('ordinary items still turn when magnified and reset on double click', () => {
  const view = inspectionView(), surface = stage(), home = { ...view.state }
  inspectGestures(surface, view, () => {})
  view.zoom(2)
  surface.onpointerdown(finger(1, 50))
  surface.onpointermove(finger(1, 150))
  assert.ok(view.state.yaw > 0)
  assert.equal(view.state.panX, 0)
  surface.onpointerup(finger(1, 150))
  surface.ondblclick(finger(1, 150))
  assert.deepEqual(view.state, home)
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
