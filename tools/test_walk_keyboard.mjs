import assert from 'node:assert/strict'
import test from 'node:test'
import { walkKeyboard } from '../src/walkKeyboard.js'
import { WalkKeys } from '../src/walkKeys.js'

function setup(lock) {
  const s = { mode: 'walk' }, modal = {}, canvas = {}, tuning = {}, keys = new WalkKeys()
  const hints = [], events = new Map(), document = {}
  const browser = {
    document, navigator: { keyboard: lock },
    addEventListener: (name, fn) => events.set(name, fn),
    removeEventListener(name, fn) { if (events.get(name) === fn) events.delete(name) },
  }
  const keyboard = walkKeyboard({ s, modal, canvas, keys, tuning, hint: id => hints.push(id), browser })
  keyboard.listen((e, k) => {
    if (modal.open || keyboard.crouch(e, k) || keyboard.browserShortcut(e, k)) return
    if (k === ' ' && s.mode === 'walk') e.preventDefault()
    else keyboard.move(e, k)
  })
  function down(key, code, options) {
    const event = { key, code, timeStamp: 10, target: {}, preventDefault() { this.defaultPrevented = true }, ...options }
    browser.onkeydown(event)
    return !!event.defaultPrevented
  }
  const up = (key, code) => browser.onkeyup({ key, code, timeStamp: 35 })
  return { s, modal, canvas, tuning, keys, hints, events, document, keyboard, down, up }
}

test('physical keys work across layouts and quick taps belong only to the walk', () => {
  const { s, down, up, keys, keyboard } = setup()
  assert.ok(down('ц', 'KeyW'))
  assert.ok(up('w', 'KeyW'))
  assert.equal(keys.sample(.05).z, -.5)
  down('ArrowLeft')
  down('ы', 'KeyS')
  up('ы', 'KeyS')
  down('о', 'KeyJ')
  keyboard.standStill()
  assert.deepEqual(keys.sample(.05), { x: 0, z: 0, turn: 1 })
  up('j', 'KeyJ')
  s.mode = 'map'
  down('ц', 'KeyW')
  up('ц', 'KeyW')
  assert.equal(keys.sample(.05).z, 0)
})

test('auto-repeat cannot get a seated walker back up or restart a cancelled step', () => {
  const { keyboard, keys, down, up } = setup()
  for (const cancel of [keyboard.standStill, () => keys.stopMoving(), () => keys.clear()]) {
    for (const [key, code] of [['ц', 'KeyW'], ['ArrowLeft', 'ArrowLeft']]) {
      down(key, code)
      down(key, code, { repeat: true })
      const held = keys.sample(.05)
      assert.equal(held.x + held.z, -1)
      cancel()
      down(key, code, { repeat: true })
      assert.deepEqual(keys.sample(.05), { x: 0, z: 0, turn: 0 })
      up(key, code)
      down(key, code)
      up(key, code)
      const { x, z } = keys.sample(.05)
      assert.equal(x + z, -.5)
    }
  }
})

test('swapping hands on Shift keeps a run or a fast pan until the last key comes up', () => {
  for (const mode of ['walk', 'map', 'aerial']) {
    for (const first of ['ShiftLeft', 'ShiftRight']) {
      const { s, down, up, keys } = setup()
      s.mode = mode
      const last = first === 'ShiftLeft' ? 'ShiftRight' : 'ShiftLeft'
      down('Shift', first)
      down('Shift', last)
      up('Shift', first)
      assert.ok(mode === 'walk' ? keys.fast : keys.shiftHeld, mode + ' after lifting ' + first)
      up('Shift', last)
      assert.ok(!keys.fast)
    }
  }
})

test('stride toggles once per Shift press and only a jump consumes the Space release', () => {
  const { down, up, keys, tuning, s } = setup()
  tuning.stride = true
  down('Shift', 'ShiftRight')
  down('Shift', 'ShiftRight', { repeat: true })
  up('Shift', 'ShiftRight')
  assert.ok(keys.has('stride'))
  assert.ok(!keys.shiftHeld)
  down('Shift')
  down('Shift', 'ShiftLeft', { repeat: true })
  up('Shift')
  assert.ok(!keys.has('stride'))
  assert.ok(down(' '))
  assert.equal(up(' '), false)
  s.mode = 'map'
  assert.equal(down(' '), false)
  assert.equal(up(' '), true)
  assert.ok(down('Shift'))
  assert.ok(keys.has('shift'))
})

test('Ctrl guards the tab only while crouching in a walk, and releases both held keys and taps', () => {
  const { keyboard, events, keys, hints, modal, down, up, s } = setup()
  keyboard.sync()
  const exit = events.get('beforeunload')
  const e = { preventDefault() { this.prevented = true } }
  down('с', 'KeyC')
  exit(e)
  assert.ok(!e.prevented)
  up('с', 'KeyC')
  down('Control', 'ControlLeft', { target: { tagName: 'INPUT' } })
  assert.equal(keyboard.ctrlHeld(), false)
  assert.equal(down('w', 'KeyW', { ctrlKey: true }), false)
  down('Control', 'ControlRight')
  down('Control', 'ControlLeft')
  up('Control', 'ControlRight')
  assert.deepEqual(hints, ['ctrl'])
  assert.equal(keyboard.ctrlHeld(), true)
  assert.equal(down('c', 'KeyC', { ctrlKey: true }), false)
  assert.ok(!keys.has('c'))
  assert.ok(down('w', 'KeyW', { ctrlKey: true, shiftKey: true }))
  up('w', 'KeyW')
  exit(e)
  assert.ok(e.prevented && e.returnValue)
  assert.equal(keys.size, 0)
  assert.equal(keys.sample(.05).z, 0)
  modal.open = true
  keyboard.sync()
  assert.ok(!events.has('beforeunload'))
  modal.open = false
  s.mode = 'map'
  keyboard.sync()
  assert.ok(!events.has('beforeunload'))
})

test('WASD lock follows fullscreen pointer capture and ignores a late result after changing modes', async () => {
  const requests = []
  let unlocks = 0
  const { keyboard, canvas, document, s, modal, hints, down } = setup({
    lock(codes) {
      assert.deepEqual(codes, ['KeyW', 'KeyA', 'KeyS', 'KeyD'])
      const request = Promise.withResolvers()
      requests.push(request)
      return request.promise
    },
    unlock() { unlocks++ },
  })
  document.pointerLockElement = canvas
  keyboard.sync()
  document.fullscreenElement = {}
  document.pointerLockElement = {}
  keyboard.sync()
  assert.equal(requests.length, 0)
  document.pointerLockElement = canvas
  keyboard.sync()
  keyboard.sync()
  assert.equal(requests.length, 1)
  s.mode = 'map'
  keyboard.sync()
  assert.equal(unlocks, 1)
  s.mode = 'walk'
  keyboard.sync()
  requests[0].resolve()
  await requests[0].promise
  assert.ok(!keyboard.wasdLocked)
  requests[1].resolve()
  await requests[1].promise
  assert.ok(keyboard.wasdLocked)
  down('Control', 'ControlLeft')
  assert.deepEqual(hints, [])
  modal.open = true
  keyboard.sync()
  assert.ok(!keyboard.wasdLocked)
  assert.equal(unlocks, 2)
})

test('a browser that declines Keyboard Lock keeps the Ctrl warning', async () => {
  const { keyboard, document, canvas, down, hints } = setup({ lock: () => Promise.reject(new Error('unavailable')) })
  document.pointerLockElement = canvas
  document.fullscreenElement = {}
  keyboard.sync()
  await Promise.resolve()
  assert.ok(!keyboard.wasdLocked)
  down('Control', 'ControlLeft')
  assert.deepEqual(hints, ['ctrl'])
})
