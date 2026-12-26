import assert from 'node:assert/strict'
import test from 'node:test'
import { walkLens, widen } from '../src/mouseLook.js'
import { notches, turnOf } from '../src/wheel.js'

const click = (n, timeStamp = 0) => ({ deltaY: 100 * n, wheelDeltaY: -120 * n, timeStamp })

test('each notch of a wheel counts, however many come at once and however far one scrolls', () => {
  const count = notches()
  assert.deepEqual([1, 1, -1, 3, -2].map((n, i) => count(click(n, 8 * i))), [1, 1, -1, 3, -2])
  // Windows can be told to scroll one line or ten for a notch.
  assert.equal(count({ deltaY: 33, wheelDeltaY: -120, timeStamp: 50 }), 1)
  assert.equal(count({ deltaY: -1000, wheelDeltaY: 120, timeStamp: 60 }), -1)
  // Lines instead of pixels, and a browser that does not count notches.
  assert.equal(count({ deltaY: 3, deltaMode: 1, timeStamp: 900 }), 1)
})

test('a wheel still turns while Shift is held for a run', () => {
  const count = notches()
  assert.equal(count({ deltaX: 100, deltaY: 0, wheelDeltaX: -120, wheelDeltaY: 0, timeStamp: 0 }), 1)
  assert.equal(count({ deltaX: -100, deltaY: 0, wheelDeltaX: 120, wheelDeltaY: 0, timeStamp: 9 }), -1)
  assert.equal(turnOf({ deltaX: -100, deltaY: 0 }), -100)
  assert.equal(turnOf({ deltaX: 2, deltaY: 40 }), 40)
})

test('a swipe on a trackpad goes a few things on, and a light touch none', () => {
  const swipe = (sizes, start = 0) => {
    const count = notches()
    return sizes.map((deltaY, i) => count({ deltaY, wheelDeltaY: -3 * deltaY - .5, timeStamp: start + 16 * i }))
  }
  const sum = list => list.reduce((a, b) => a + b, 0)
  assert.equal(sum(swipe([2, 5, 8, 6, 3])), 0)
  assert.equal(sum(swipe([5, 12, 20, 18, 12, 5])), 1)
  // It rolls on for most of a second.
  const long = swipe(Array.from({ length: 45 }, (_, i) => 90 * .93 ** i))
  assert.ok(sum(long) >= 3 && sum(long) <= 7, String(sum(long)))
  assert.ok(long.every(n => n === 0 || n === 1))
  // Turning back does not have to undo what is left of the way there.
  assert.equal(sum(swipe([50, -35, -30])), -1)
})

test('a link keeps its own lens until the first steps, and then the view is as wide as ever', () => {
  const usual = walkLens(1600, 900), view = { fov: 30, walkLens: usual, autoLens: false }
  for (let i = 0; i < 60; i++) assert.ok(!widen(view, .016, 0))
  assert.equal(view.fov, 30)
  assert.ok(widen(view, .016, 1))
  assert.ok(view.fov > 30 && view.fov < 40)
  // One step is enough. It goes on by itself, and never back.
  let last = view.fov, frames = 0
  while (widen(view, .016, 0)) {
    assert.ok(view.fov >= last && ++frames < 200)
    last = view.fov
  }
  assert.deepEqual([view.fov, view.autoLens], [usual, true])
  // At once for whoever asks for less motion, and also from a wider lens.
  const wider = { fov: 73, walkLens: usual, autoLens: false }
  assert.ok(widen(wider, .016, -1, true))
  assert.equal(wider.fov, usual)
})

test('walking takes nothing away from binoculars or from two fingers', () => {
  for (const by of [{ binoculars: { fov: 60 } }, { pinched: true }]) {
    const view = { fov: 20, walkLens: 60, autoLens: false, ...by }
    for (let i = 0; i < 30; i++) assert.ok(!widen(view, .1, 1))
    assert.equal(view.fov, 20)
  }
})
