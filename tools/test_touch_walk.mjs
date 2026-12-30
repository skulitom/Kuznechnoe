import assert from 'node:assert/strict'
import test from 'node:test'
import { touchWalk } from '../src/touchWalk.js'
import { WalkKeys, walkControls } from '../src/walkKeys.js'
import { walkKeyboard } from '../src/walkKeyboard.js'
import { element } from './pageParts.mjs'

function button() {
  const node = element()
  node.setPointerCapture = id => { node.held = id }
  node.hasPointerCapture = id => node.held === id
  node.releasePointerCapture = id => {
    assert.equal(node.held, id)
    node.held = null
  }
  node.down = (pointerId, timeStamp = 0) => node.onpointerdown({ pointerId, timeStamp, preventDefault() {}, clientX: 80, clientY: 90 })
  node.lose = (pointerId, timeStamp = 0) => {
    node.releasePointerCapture(pointerId)
    node.onlostpointercapture({ pointerId, timeStamp })
  }
  node.up = (pointerId, timeStamp = 0) => {
    node.onpointerup?.({ pointerId, timeStamp })
    node.lose(pointerId, timeStamp)
  }
  return node
}

function controls() {
  const joystick = button(), duck = button(), jump = button(), hurl = button()
  joystick.firstChild = element()
  joystick.getBoundingClientRect = () => ({ x: 30, y: 40, width: 100, height: 100 })
  joystick.drag = (pointerId, x, y) => joystick.onpointermove({ pointerId, clientX: 80 + x, clientY: 90 + y })
  const keys = new WalkKeys(), modal = { open: false }, s = {}, actions = []
  const touch = touchWalk({
    el: id => ({ joystick, duck, jump, throw: hurl })[id], modal, keys, s,
    paddling: () => s.swimming, grasp: () => s.grasp,
    interact: () => actions.push('interact'), jumpOrStand: () => actions.push('jump'),
    windUp: () => actions.push('aim'), throwIt: () => actions.push('throw'), cancelThrow: () => actions.push('cancel'),
  })
  return { stick: joystick, duck, jump, hurl, touch, keys, modal, s, actions }
}

test('only the finger that started a throw can release it, even with two fingers on the button', () => {
  const { hurl, actions } = controls()
  hurl.down(0)
  hurl.down(1)
  hurl.onpointerup({ pointerId: 1 })
  hurl.onlostpointercapture({ pointerId: 1 })
  hurl.onclick({ detail: 0 })
  assert.equal(hurl.held, 0)
  assert.deepEqual(actions, ['aim'])
  hurl.up(0)
  hurl.onclick({ detail: 1 })
  assert.deepEqual(actions, ['aim', 'throw'])
  hurl.onclick({ detail: 0 })
  assert.deepEqual(actions, ['aim', 'throw', 'aim', 'throw'])
})

test('lost capture, a cancelled gesture or a view change disarms the throw', () => {
  const { hurl, touch, actions } = controls()
  hurl.down(1)
  hurl.lose(1)
  hurl.down(2)
  hurl.onpointerup({ pointerId: 1 })
  hurl.onpointercancel({ pointerId: 2 })
  hurl.lose(2)
  hurl.down(3)
  touch.release(true)
  assert.equal(hurl.held, null)
  hurl.onpointerup({ pointerId: 3 })
  hurl.onlostpointercapture({ pointerId: 3 })
  assert.deepEqual(actions, ['aim', 'cancel', 'aim', 'cancel', 'aim', 'cancel'])
})

test('losing a pending capture needs no later event to release the thumb', () => {
  const { stick, duck, jump, hurl, s, keys, touch, actions } = controls()
  s.swimming = true
  stick.down(0)
  stick.drag(0, 0, 70)
  duck.down(1)
  jump.down(2)
  hurl.down(3)
  touch.stepped()
  assert.ok(keys.has('stickRun') && keys.has('touchCrouch') && keys.has('touchSwim'))
  // Capture can move away before gotpointercapture. The old control
  // then gets neither lostpointercapture nor the final pointerup.
  stick.releasePointerCapture(0)
  jump.releasePointerCapture(2)
  hurl.releasePointerCapture(3)
  touch.stepped()
  assert.deepEqual(touch.move, [0, 0])
  assert.deepEqual([...keys], ['touchCrouch'])
  duck.releasePointerCapture(1)
  touch.stepped()
  assert.equal(keys.size, 0)
  assert.deepEqual(actions, ['aim', 'cancel'])
  hurl.down(4)
  hurl.up(4)
  assert.deepEqual(actions, ['aim', 'cancel', 'aim', 'throw'])
})

test('an interrupted tap cannot latch crouch or throw even if it ends on the button', () => {
  const { duck, hurl, touch, keys, actions } = controls()
  duck.down(0)
  duck.lose(0, 30)
  touch.stepped()
  assert.ok(!keys.has('touchCrouch'))
  hurl.down(1)
  hurl.releasePointerCapture(1)
  hurl.onpointerup({ pointerId: 1 })
  touch.stepped()
  assert.deepEqual(actions, ['aim', 'cancel'])
})

test('sitting stops held sticks and keys independently until each starts a new step', () => {
  const { stick, touch, keys, modal, s } = controls()
  const keyboard = walkKeyboard({ keys, modal, s, browser: {} })
  let pad = { move: [0, -1] }
  const input = walkControls(keyboard, keys, touch, () => pad)
  const step = (x, z) => assert.deepEqual(input.sample(.05), { x, z, turn: 0 })
  stick.down(0)
  stick.drag(0, 0, -70)
  keys.add('padRun')
  keys.press('d', 0)
  input.standStill()
  assert.ok(!keys.has('padRun') && !keys.has('stickRun'))
  stick.drag(0, 0, -64)
  step(0, 0)
  keys.press('a', 10)
  step(-1, 0)
  keys.release('a', 80)
  stick.drag(0, 0, 0)
  stick.drag(0, 19.5, 0)
  step(.5, 0)
  input.standStill()
  stick.up(0)
  stick.down(1)
  stick.drag(1, -19.5, 0)
  step(-.5, 0)
  stick.up(1)
  pad.move = [0, 0]
  step(0, 0)
  pad.move = [0, .8]
  step(0, .8)
  input.standStill()
  step(0, 0)
  pad = { switched: true, move: [.25, 0] }
  step(.25, 0)
})

test('only the steering thumb moves the stick, and the rim holds a run until it comes back inside', () => {
  const { stick, touch, keys, modal } = controls()
  stick.down(0)
  stick.drag(0, 6, 0)
  assert.deepEqual(touch.move, [0, 0])
  stick.drag(0, 19.5, 0)
  assert.deepEqual(touch.move, [.5, 0])
  stick.down(1)
  stick.drag(1, 0, -80)
  assert.deepEqual(touch.move, [.5, 0])
  for (const [distance, running] of [[54, false], [60, true], [50, true], [47, false]]) {
    stick.drag(0, 0, -distance)
    assert.deepEqual(touch.move, [0, -1])
    assert.equal(keys.has('stickRun'), running)
    assert.equal(stick.classList.contains('run'), running)
  }
  modal.open = true
  stick.drag(0, -60, 0)
  assert.deepEqual(touch.move, [0, -1])
  stick.up(0)
  assert.deepEqual(touch.move, [0, 0])
  assert.equal(stick.firstChild.style.transform, '')
})

test('a thumb landing outside the ring starts at a walk and can still push into a run', () => {
  const { stick, touch, keys } = controls()
  const moving = () => stick.classList.contains('moving')
  // Ten pixels outside the 50px radius, beyond the usual run threshold.
  stick.onpointerdown({ pointerId: 1, clientX: 80, clientY: 30 })
  assert.deepEqual(touch.move, [0, -1])
  assert.ok(moving() && !keys.has('stickRun'))
  stick.drag(1, 0, -63)
  assert.ok(!keys.has('stickRun'))
  stick.drag(1, 0, -68)
  assert.ok(keys.has('stickRun'))
  stick.drag(1, 0, -50)
  assert.ok(keys.has('stickRun'))
  stick.drag(1, 0, -45)
  assert.ok(!keys.has('stickRun'))
  stick.drag(1, 0, -58)
  assert.ok(keys.has('stickRun'))
  stick.drag(1, 0, -2)
  assert.ok(!moving())
  stick.drag(1, -35, 0)
  assert.ok(moving())
  stick.up(1)
  assert.ok(!moving())
})

test('a diagonal start on the outer margin stays at a walk, even after a cancelled run', () => {
  const { stick, keys, touch } = controls()
  stick.down(1)
  stick.drag(1, -70, 0)
  assert.ok(keys.has('stickRun'))
  touch.release(true)
  assert.ok(!stick.classList.contains('moving'))
  stick.onpointerdown({ pointerId: 2, clientX: 116, clientY: 42 })
  assert.deepEqual(touch.move, [.6, -.8])
  assert.ok(!keys.has('stickRun'))
  stick.onpointercancel({ pointerId: 2 })
  assert.ok(!stick.classList.contains('moving'))
  assert.deepEqual(touch.move, [0, 0])
})

test('a tap locks crouch, a second tap stands, and a hold lasts only through the last step', () => {
  const { duck, touch, keys } = controls()
  const low = () => keys.has('touchCrouch')
  duck.down(1)
  duck.up(1, 249)
  touch.stepped()
  assert.ok(low())
  duck.down(2)
  duck.up(2, 20)
  assert.ok(low())
  touch.stepped()
  assert.ok(!low())
  duck.down(3)
  touch.stepped()
  assert.ok(low())
  duck.up(3, 250)
  touch.stepped()
  assert.ok(!low())
  duck.down(4)
  duck.onpointercancel({ pointerId: 4 })
  duck.up(4, 30)
  touch.stepped()
  assert.ok(!low())
})

test('entering water clears a crouch, then a tap dives and holding jump swims faster', () => {
  const { duck, jump, keys, s, touch } = controls()
  duck.onclick({ detail: 0 })
  touch.stepped()
  assert.ok(keys.has('touchCrouch'))
  s.swimming = true
  touch.stepped()
  assert.ok(!keys.has('touchCrouch'))
  duck.down(1)
  duck.up(1, 80)
  touch.stepped()
  assert.ok(keys.has('touchCrouch'))
  jump.down(2)
  assert.ok(keys.fast)
  jump.up(2)
  assert.ok(!keys.fast)
})

test('a finger and a controller can take turns keeping up a fast swim', () => {
  const { jump, keys, s, touch } = controls()
  s.swimming = true
  keys.add('padSwim')
  jump.down(0)
  jump.lose(0)
  assert.ok(keys.fast)
  touch.release(true) // resizing also releases touch controls
  assert.ok(keys.fast)
  jump.down(1)
  keys.delete('padSwim')
  assert.ok(keys.fast)
  jump.up(1)
  assert.ok(!keys.fast)

  jump.down(2)
  keys.add('padSwim')
  keys.stopSwimming()
  assert.ok(!keys.fast)
})

test('jump stands the walker, waits on a wall, and pulls up while hanging', () => {
  const { duck, jump, keys, s, touch, actions } = controls()
  duck.onclick({ detail: 0 })
  jump.down(1)
  jump.onclick({ detail: 1 })
  touch.stepped()
  assert.ok(!keys.has('touchCrouch'))
  s.grasp = 'still'
  jump.down(2)
  s.hang = true
  jump.onclick({ detail: 0 })
  assert.deepEqual(actions, ['jump', 'interact'])
})

test('leaving releases every captured thumb and delayed releases cannot cancel new presses', () => {
  const { stick, duck, jump, keys, touch, s } = controls()
  s.swimming = true
  stick.down(1)
  stick.drag(1, 0, 60)
  duck.down(2)
  jump.down(3)
  touch.release()
  assert.deepEqual([stick.held, duck.held, jump.held], [null, null, null])
  assert.equal(keys.size, 0)
  assert.ok(!stick.classList.contains('run'))
  stick.drag(1, 80, 0)
  assert.deepEqual(touch.move, [0, 0])
  stick.down(4)
  stick.drag(4, -80, 0)
  duck.down(5)
  jump.down(6)
  stick.onlostpointercapture({ pointerId: 1 })
  duck.onlostpointercapture({ pointerId: 2, timeStamp: 300 })
  jump.onlostpointercapture({ pointerId: 3 })
  touch.stepped()
  assert.deepEqual(touch.move, [-1, 0])
  assert.ok(keys.has('stickRun') && keys.has('touchCrouch') && keys.has('touchSwim'))
})

test('the map preserves a latched crouch but releases an active thumb and movement', () => {
  const { stick, duck, touch, keys } = controls()
  duck.down(1)
  duck.up(1, 100)
  stick.down(2)
  stick.drag(2, 0, -60)
  touch.release(true)
  touch.stepped()
  assert.deepEqual(touch.move, [0, 0])
  assert.deepEqual([...keys], ['touchCrouch'])
  duck.down(3)
  duck.up(3, 80)
  touch.stepped()
  assert.equal(keys.size, 0)
  duck.down(4)
  touch.release(true)
  assert.equal(duck.held, null)
  assert.equal(keys.size, 0)
})
