import assert from 'node:assert/strict'
import { test } from 'node:test'
import { captureMouse, mouseLook, walkCursor, walkLens } from '../src/mouseLook.js'

test('only a browser release of the focused walk counts as Escape', () => {
  const canvas = {}
  const page = {
    pointerLockElement: null,
    hidden: false,
    hasFocus: () => true,
    exitPointerLock() { this.pointerLockElement = null },
  }
  const cursor = walkCursor(canvas, page)
  function capture() {
    page.pointerLockElement = canvas
    assert.equal(cursor.changed(), false)
  }
  assert.equal(cursor.release(), false)
  capture()
  assert.equal(cursor.release(), true)
  assert.equal(cursor.changed(), false)
  capture()
  page.exitPointerLock()
  assert.equal(cursor.changed(), true)
  assert.equal(cursor.changed(), false)
  capture()
  page.pointerLockElement = {}
  assert.equal(cursor.changed(), false)
  assert.equal(cursor.release(), false)
  capture()
  page.hidden = true
  page.exitPointerLock()
  assert.equal(cursor.changed(), false)
  capture()
  page.hidden = false
  page.hasFocus = () => false
  page.exitPointerLock()
  assert.equal(cursor.changed(), false)
})

test('a rapid map round trip asks for capture once the earlier release completes', () => {
  const canvas = {}
  const page = { pointerLockElement: canvas, hasFocus: () => true, exitPointerLock() {} }
  const cursor = walkCursor(canvas, page)
  cursor.changed()
  assert.ok(!cursor.request())
  assert.ok(cursor.release())
  // M was pressed again before the browser did the first release.
  assert.ok(!cursor.request())
  page.pointerLockElement = null
  assert.ok(!cursor.changed())
  assert.ok(cursor.resume(true))
  assert.ok(cursor.request())
  assert.ok(!cursor.resume(true))
  // A later Escape is still the browser's own release.
  page.pointerLockElement = canvas
  cursor.changed()
  page.pointerLockElement = null
  assert.ok(cursor.changed())
  assert.ok(!cursor.resume(true))
})

test('repeated map taps queue only one release and Escape cancels a late capture', () => {
  const canvas = {}
  let exits = 0
  const page = { pointerLockElement: canvas, hasFocus: () => true, exitPointerLock() { exits++ } }
  const cursor = walkCursor(canvas, page)
  cursor.changed()
  for (let i = 0; i < 4; i++) {
    cursor.release()
    assert.ok(!cursor.request())
  }
  assert.equal(exits, 1)
  page.pointerLockElement = null
  assert.ok(!cursor.request()) // the release event has not run yet
  assert.ok(!cursor.changed())
  assert.ok(cursor.resume(true))
  assert.ok(cursor.request())
  assert.ok(!cursor.request())
  cursor.release()
  page.pointerLockElement = canvas
  assert.ok(!cursor.changed())
  assert.equal(exits, 2)
  page.pointerLockElement = null
  assert.ok(!cursor.changed())
  assert.ok(!cursor.resume(true))
  assert.ok(cursor.request())
  cursor.denied()
  assert.ok(cursor.request())
})

test('a pending return to mouse-look can still be cancelled', () => {
  for (const cancel of ['escape', 'menu', 'tab']) {
    const canvas = {}
    const page = { pointerLockElement: canvas, hasFocus: () => true, exitPointerLock() {} }
    const cursor = walkCursor(canvas, page)
    cursor.changed()
    cursor.release()
    cursor.request()
    if (cancel === 'escape') cursor.release()
    if (cancel === 'tab') page.hidden = true
    page.pointerLockElement = null
    assert.ok(!cursor.changed())
    assert.ok(!cursor.resume(cancel !== 'menu'))
    page.hidden = false
    assert.ok(!cursor.resume(true))
  }
})

test('two quick panels return the mouse once, even when the last closes before release', () => {
  const canvas = {}
  const page = { pointerLockElement: canvas, hasFocus: () => true, exitPointerLock() {} }
  const cursor = walkCursor(canvas, page)
  cursor.changed()
  cursor.suspend()
  assert.equal(cursor.resume(true), false)
  page.pointerLockElement = null
  assert.equal(cursor.changed(), false)
  cursor.suspend()
  assert.equal(cursor.resume(true), true)
  assert.equal(cursor.resume(true), false)

  // The requested lock came through over a newly opened sheet.
  cursor.suspend()
  page.pointerLockElement = canvas
  cursor.changed()
  cursor.suspend()
  page.pointerLockElement = null
  assert.equal(cursor.changed(), false)
  assert.equal(cursor.resume(true), true)
})

test('closing a panel preserves a free cursor and respects leaving the walk or tab', () => {
  const canvas = {}
  const page = { pointerLockElement: null, hasFocus: () => true, exitPointerLock() { this.pointerLockElement = null } }
  const cursor = walkCursor(canvas, page)
  cursor.suspend()
  assert.equal(cursor.resume(true), false)
  for (const stop of [() => cursor.release(), () => cursor.resume(false), () => { page.hidden = true }]) {
    page.pointerLockElement = canvas
    cursor.changed()
    cursor.suspend()
    stop()
    assert.equal(cursor.changed(), false)
    assert.equal(cursor.resume(true), false)
    page.hidden = false
    assert.equal(cursor.resume(true), false)
  }
})

test('mouse capture retries without raw movement only if unsupported', async () => {
  const calls = []
  await captureMouse({
    requestPointerLock: async (option) => {
      calls.push(option)
      if (option) throw new DOMException('unsupported', 'NotSupportedError')
    },
  })
  assert.deepEqual(calls, [{ unadjustedMovement: true }, undefined])
  let count = 0
  await assert.rejects(
    captureMouse({
      requestPointerLock() {
        count++
        throw new DOMException('cancelled', 'NotAllowedError')
      },
    }),
  )
  assert.equal(count, 1)
})

test('walk look rejects isolated warps in both axes and cancels stale input on relock', () => {
  const view = { yaw: 0, pitch: 0 }
  const look = mouseLook(view)
  const move = (movementX, movementY, timeStamp) => look.move({ movementX, movementY, timeStamp })
  assert.equal(move(-447, 301, 0), false)
  assert.equal(move(4, 2, 5), true)
  for (const [dx, dy] of [
    [-694, 361],
    [1, -802],
    [-773, 1],
    [0, 97],
    [108, 0],
    [NaN, 0],
  ])
    assert.equal(move(dx, dy, 7), false)
  assert.equal(move(91, 7, 13), false)
  look.reset()
  assert.equal(move(94, 7, 14), false)
  assert.equal(move(101, 7, 123), false)
  assert.equal(move(-2, -4, 126), true)
  assert.ok(Math.abs(view.yaw + 0.0046) < 1e-9 && Math.abs(view.pitch + 0.0046) < 1e-9)
})

test('fast swipes preserve distance including coalesced samples and zoom sensitivity', () => {
  const view = { yaw: 0, pitch: 0, fov: 36.5 }
  const look = mouseLook(view)
  const samples = Array.from({ length: 16 }, (_, i) => ({ movementX: 85, movementY: -1, timeStamp: i * 6 }))
  samples.splice(5, 0, { movementX: -600, movementY: 378, timeStamp: 29 })
  look.move({ movementX: 760, movementY: 362, getCoalescedEvents: () => samples })
  assert.ok(Math.abs(view.yaw + (1360 * 0.0023) / 2) < 1e-9)
  assert.ok(Math.abs(view.pitch + (16 * 0.0023) / 2) < 1e-9)
  assert.equal(look.move({ pointerType: 'touch', movementX: 3, movementY: 2 }), false)
})

test('unlocked drags reach a close drawer and keep the full pitch of a walk link', () => {
  for (const swipe of [false, true]) for (const invert of [false, true]) {
    const view = { yaw: 0, pitch: Math.PI / 6 }
    const look = mouseLook(view, { look: 1, swipe, invert })
    const down = swipe !== invert ? 1 : -1
    look.drag(0, 170 * down)
    assert.ok(Math.abs(view.pitch - 1.3375) < .005, 'look down at the open handle')
    for (const sign of [-1, 1]) {
      view.pitch = sign * 1.45
      look.drag(1, 0)
      assert.equal(view.pitch, sign * 1.45, 'a horizontal drag must not tilt the view')
      look.drag(-1, sign * 100 * down)
      assert.equal(view.pitch, sign * 1.5)
      assert.equal(view.yaw, 0)
    }
  }
})

test('wide desktop walks keep a natural horizontal view and portrait stays usable', () => {
  for (const [w, h] of [
    [1680, 855],
    [1920, 1080],
    [2560, 1080],
    [1280, 800],
  ]) {
    const lens = (walkLens(w, h) * Math.PI) / 180
    const across = (2 * Math.atan((Math.tan(lens / 2) * w) / h) * 180) / Math.PI
    assert.ok(Math.abs(across - 96) < 0.01)
  }
  assert.equal(walkLens(390, 844), 73)
  assert.equal(walkLens(3840, 900), 44)
})
