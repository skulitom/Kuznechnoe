import assert from 'node:assert/strict'
import test from 'node:test'
import { viewGestures } from '../src/viewGestures.js'
import { touchLook } from '../src/touch.js'

const finger = (pointerId, clientX = 0, clientY = 0) => ({ pointerId, clientX, clientY, button: 0, shiftKey: false })

test('a middle click on a walk survives a wobble, but a drag, cancellation or map pan never uses neck gear', () => {
  const g = viewGestures(), press = { ...finger(1), button: 1 }, walk = { middle: true }
  g.down(press, walk)
  assert.equal(g.up(finger(1, 3, 4)).middle, true)
  g.down(press, walk)
  assert.equal(g.drag(finger(1, 12)).dx, 12)
  assert.equal(g.up(press), undefined)
  g.down(press, walk)
  g.cancel(press)
  assert.equal(g.up(press), undefined)
  g.down(press)
  assert.ok(g.drag(finger(1, 12), true).pan)
  assert.equal(g.up(press), undefined)
})

test('a pin tolerates a little wobble, but a drag pans from the original contact and never taps', () => {
  const g = viewGestures(), pin = {}
  g.down(finger(1), { pin })
  assert.equal(g.drag(finger(1, 3, 4), true), undefined)
  assert.equal(g.up(finger(1, 3, 4)).pin, pin)
  g.down(finger(1), { pin })
  g.drag(finger(1, 3, 4), true)
  assert.equal(g.drag(finger(1, 6, 4), true).dx, 6)
  assert.equal(g.up(finger(1)), undefined)
  g.down(finger(1))
  assert.equal(g.up(finger(1, 0, 6)), undefined)
  g.down(finger(1), { searching: true })
  assert.equal(g.up(finger(1)), undefined)
})

test('drawing consumes motion but remembers the last position, and a shift drag pans', () => {
  const g = viewGestures()
  g.down({ ...finger(1), shiftKey: true })
  assert.equal(g.drag(finger(1, 8), true, () => true), undefined)
  const drag = g.drag(finger(1, 9), true, () => false)
  assert.equal(drag.dx, 1)
  assert.ok(drag.pan)
  g.cancel(finger(1))
  assert.equal(g.drag(finger(1), true, () => assert.fail()), undefined)
})

test('a stolen press never pans or draws on hover or joins a later pinch', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const held = new Set(), lost = [], calls = []
  const layer = { hasPointerCapture: id => held.has(id) }
  const g = viewGestures(undefined, e => lost.push(e.pointerId))
  const down = (id, options) => {
    held.add(id)
    return g.down(finger(id), { capture: layer, ...options })
  }
  down(1)
  held.delete(1) // No lostpointercapture before the first movement.
  assert.equal(g.drag(finger(1, 80), true, () => calls.push('draw')), undefined)
  assert.equal(g.up(finger(1)), undefined)
  down(2, { hold: () => calls.push('eat') })
  held.delete(2)
  t.mock.timers.tick(400)
  down(3)
  held.delete(3)
  assert.equal(down(4), false)
  assert.equal(g.drag(finger(4, 15), true).dx, 15)
  g.up(finger(4, 15))
  down(5)
  held.delete(5)
  assert.equal(g.up(finger(5)), undefined)
  assert.deepEqual(lost, [1, 2, 3, 5])
  assert.deepEqual(calls, [])
})

test('a pinch follows the previous midpoint, including when the fingers meet and part', () => {
  const g = viewGestures()
  assert.equal(g.down(finger(1, 10, 5)), false)
  assert.equal(g.down(finger(2, 30, 5)), true)
  const out = g.drag(finger(2, 50, 5), true)
  assert.deepEqual([out.two, out.cx, out.cy, out.factor, out.dx, out.dy], [true, 20, 5, 2, 20, 0])
  const back = g.drag(finger(1, 10, 35), true)
  assert.deepEqual([back.cx, back.cy, back.factor], [30, 5, 1.25])
  assert.equal(g.drag(finger(2, 10, 35), true).factor, 0)
  assert.equal(g.drag(finger(1, 10, 5), true).factor, undefined)
  assert.equal(g.up(finger(1, 10, 5)), undefined)
  assert.equal(g.up(finger(2, 30, 5)), undefined)
})

test('only a steady single finger starts eating, and the hold consumes the tap', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const g = viewGestures(), calls = [], hold = id => calls.push(id)
  g.down(finger(1), { hold })
  g.drag(finger(1, 4))
  t.mock.timers.tick(339)
  assert.deepEqual(calls, [])
  g.up(finger(2))
  t.mock.timers.tick(1)
  assert.deepEqual(calls, [1])
  assert.equal(g.up(finger(1)).spark, true)
  g.down(finger(2), { hold })
  g.drag(finger(2, 6))
  t.mock.timers.tick(340)
  g.up(finger(2))
  g.down(finger(3), { hold })
  g.down(finger(4), { hold })
  t.mock.timers.tick(340)
  assert.deepEqual(calls, [1])
})

test('a touch starts painting after 150 ms, but a swipe can finish on release without a paint dab', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const view = { yaw: 0, pitch: 0, fov: 70, walkLens: 70 }, calls = []
  const g = viewGestures((f, e) => touchLook(f, e, view, { look: 1 }, 390, 844))
  const options = { viewTouch: true, draw: true, hold: id => calls.push(id) }
  g.down(finger(1), options)
  g.drag(finger(1, 6))
  t.mock.timers.tick(149)
  assert.deepEqual(calls, [])
  t.mock.timers.tick(1)
  assert.deepEqual(calls, [1])
  assert.ok(g.up(finger(1, 6)).spark)
  assert.equal(view.yaw, 0)
  g.down(finger(2), options)
  assert.equal(g.up(finger(2, 40)), undefined)
  assert.ok(view.yaw > 0)
  g.down(finger(3), options)
  g.drag(finger(3, 7))
  t.mock.timers.tick(150)
  assert.deepEqual(calls, [1])
})

test('only a completed single tap carries the original object through to release', () => {
  const view = { yaw: 0, pitch: 0, fov: 70, walkLens: 70 }
  const g = viewGestures((f, e) => touchLook(f, e, view, { look: 1 }, 390, 844))
  const focus = {}, down = () => g.down(finger(1), { viewTouch: true, focus })
  down()
  assert.equal(g.up(finger(1, 3, 4)).focus, focus)
  down()
  g.drag(finger(1, 20))
  assert.equal(g.up(finger(1)), undefined)
  down()
  g.down(finger(2, 100), { viewTouch: true })
  g.up(finger(2, 110))
  assert.equal(g.up(finger(1)), undefined)
  down()
  g.reset()
  assert.equal(g.up(finger(1)), undefined)
  g.down(finger(1), { viewTouch: true })
  assert.equal(g.up(finger(1)).focus, undefined)
})

test('lifting, cancellation and pointer id reuse cannot fire an old hold on a new tap', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const g = viewGestures(), e = finger(1)
  for (const end of [g.up, g.cancel, g.reset, () => {}]) {
    g.down(e, { hold: () => assert.fail('stale hold') })
    t.mock.timers.tick(300)
    end(e)
    g.down(e)
    t.mock.timers.tick(100)
    assert.ok(!g.up(e).spark)
  }
})

test('pointing waits for pointer lock and cannot survive a reset or a new press', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const g = viewGestures(), e = finger(1, 17, 9), points = []
  g.down(e, { points: true })
  assert.equal(g.up(e).points, true)
  g.pointLater(e, at => points.push(at))
  t.mock.timers.tick(249)
  assert.deepEqual(points, [])
  t.mock.timers.tick(1)
  assert.deepEqual(points, [{ x: 17, y: 9 }])
  const stale = () => assert.fail('stale action')
  g.pointLater(e, stale)
  g.down(e)
  t.mock.timers.tick(250)
  g.up(e)
  g.pointLater(e, stale)
  g.down(finger(2), { hold: stale })
  g.reset()
  t.mock.timers.tick(500)
  assert.equal(g.up(finger(2)), undefined)
})
