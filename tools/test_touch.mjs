import assert from 'node:assert/strict'
import { test } from 'node:test'
import { touchLook, touchStick } from '../src/touch.js'

test('a resting thumb stays put and a diagonal push keeps the same walking pace', () => {
  for (const rim of [42, 51.5, 65]) {
    const push = (x, y) => touchStick(x * rim, y * rim, rim, false).move
    assert.deepEqual(push(0, 0), [0, 0])
    assert.deepEqual(push(.08, -.1), [0, 0])
    const slow = push(.18, -.24), fast = push(.42, -.56)
    assert.ok(Math.hypot(...slow) > 0 && Math.hypot(...slow) < Math.hypot(...push(0, -.5)))
    assert.ok(Math.abs(Math.hypot(...slow) - push(.3, 0)[0]) < 1e-9)
    assert.ok(Math.abs(fast[0] - .6) < 1e-9 && Math.abs(fast[1] + .8) < 1e-9)
    assert.deepEqual(push(0, -.7), [0, -1])
  }
})

test('the rim gives some leeway both pushing into a run and easing back into a walk', () => {
  let running = false
  for (const [reach, expected] of [[.7, false], [1.05, false], [1.25, true], [1, true], [.9, false]]) {
    const { move, runs } = touchStick(30 * reach, 40 * reach, 50, running)
    assert.equal(runs, expected)
    assert.ok(Math.abs(Math.hypot(...move) - 1) < 1e-9)
    running = runs
  }
})

function gesture(tuning = {}, fov = 70, width = 390, height = 844) {
  const view = { yaw: 0, pitch: 0, fov, walkLens: 70 }, finger = { x: 0, y: 0, tap: true }
  const drag = (clientX, clientY) => touchLook(finger, { clientX, clientY }, view, { look: 1, ...tuning }, width, height)
  return { view, finger, drag }
}

test('tap jitter leaves the view still and a swipe never turns back into a tap', () => {
  const { view, finger, drag } = gesture()
  assert.equal(drag(4, 3), false)
  assert.equal(finger.tap, true)
  assert.equal(view.yaw, 0)
  assert.equal(view.pitch, 0)
  assert.equal(drag(7, 0), true)
  const first = view.yaw
  assert.ok(first > 0)
  drag(8, 0)
  assert.ok(Math.abs(view.yaw - first * 2) < 1e-9)
  drag(0, 0)
  assert.equal(finger.tap, false)
})

test('a single fast sample turns as far as a whole swipe, even after a pinch', () => {
  const slow = gesture(), fast = gesture()
  slow.finger.tap = false
  assert.equal(slow.drag(3, 0), false)
  for (let x = 4; x <= 120; x++) slow.drag(x, 0)
  fast.drag(120, 0)
  assert.ok(Math.abs(slow.view.yaw - fast.view.yaw) < 1e-9)
  assert.equal(slow.finger.tap, false)
})

test('look speed follows zoom and settings across phone orientations', () => {
  const swipe = (...args) => {
    const { view, drag } = gesture(...args)
    drag(100, 100)
    return [view.yaw, view.pitch]
  }
  const [yaw, pitch] = swipe()
  assert.ok(yaw > 0 && pitch < 0 && -pitch < yaw)
  assert.deepEqual(swipe({}, 70, 844, 390), [yaw, pitch])
  assert.deepEqual(swipe({ swipe: true }), [-yaw, -pitch])
  assert.deepEqual(swipe({ invert: true }), [yaw, -pitch])
  assert.deepEqual(swipe({ swipe: true, invert: true }), [-yaw, pitch])
  assert.deepEqual(swipe({}, 35), [yaw / 2, pitch / 2])
  assert.deepEqual(swipe({ look: 2 }, 35), [yaw, pitch])
  assert.deepEqual(swipe({}, 90), [yaw, pitch])
})
