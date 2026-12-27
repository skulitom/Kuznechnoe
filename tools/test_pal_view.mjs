import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
import { strikeTime } from '../src/pals.js'
import { cameraWave, waveView } from '../src/wave.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

function lens(aspect, reduced = false) {
  const camera = new T.PerspectiveCamera(73, aspect, .12, 50)
  const wave = waveView(camera, reduced), hold = carryView(camera, new T.Mesh())
  const [sleeve, right] = camera.children
  const palm = sleeve.children[0]
  return function draw(food, age, { yaw = 0, pitch = .3, dy = 0, lift = 1, seat, crouch = 0, waveOnly = false } = {}) {
    const state = { mode: 'walk', yaw: 0, pitch, seat, crouch, palAim: { yaw, distance: 1.35, dy }, raised: lift,
      offer: food ? 'clink' : 'five', food, foodLeft: 3, mealAge: Infinity, fling: Infinity, strikeAge: age }
    camera.position.y = seat ? seat.eye : 1.77 - crouch
    camera.lookAt(0, camera.position.y - Math.sin(pitch), -Math.cos(pitch))
    wave(!food && { five: !waveOnly, slot: 1, lift, swing: 0, strikeAge: age }, state)
    hold(state, { release: 9, lift: 1 }, !!food, 1, reduced)
    camera.updateMatrixWorld(true)
    const grip = food ? right.children.find(c => c.visible && c.userData.item) : palm
    const point = food ? grip.userData.lips.clone() : new T.Vector3(0, .075, -.021)
    const pin = grip.localToWorld(point).project(camera)
    const target = new T.Vector3(-.675 * Math.sin(yaw), (food ? 1.49 : 1.6) + dy / 2 - (seat ? .8 : .5 * crouch), -.675 * Math.cos(yaw)).project(camera)
    const arm = food ? right : sleeve
    return { pin, target, at: arm.position.clone(), turn: grip.getWorldQuaternion(new T.Quaternion()), sleeve, camera }
  }
}

for (const aspect of [.45, 16 / 9]) {
  test('the centres of the palm and both drink rims meet their partner in view at aspect ' + aspect, () => {
    const draw = lens(aspect)
    for (const food of [null, 'buratino', 'flask-tea']) {
      for (const pose of [{ yaw: .045, dy: .04 }, { yaw: -.075, dy: -.075 }, { seat: { eye: .81 }, pitch: .11 },
        { crouch: .37, pitch: .07 }, { lift: .9 }]) {
        const { pin, target } = draw(food, strikeTime / 2, pose)
        assert.ok(Math.hypot(pin.x - target.x, pin.y - target.y) < .001, JSON.stringify({food, pin, target}))
      }
      for (const [yaw, pitch, dy] of [[.6, .9, .65], [-1.4, -.54, -.64]]) {
        const { pin } = draw(food, strikeTime / 2, { yaw, pitch, dy })
        assert.ok(Math.abs(pin.x) < .4 && Math.abs(pin.y) < .55)
      }
    }
  })

  test('a short windup and recoil flank a steady tap, reduced motion holds the pose at aspect ' + aspect, () => {
    const draw = lens(aspect), still = lens(aspect, true)
    for (const food of [null, 'buratino', 'flask-tea']) {
      const ready = draw(food, Infinity), rest = still(food, Infinity)
      assert.ok(draw(food, .14 * strikeTime).at.z > ready.at.z)
      assert.ok(draw(food, .5 * strikeTime).at.z < ready.at.z - .04)
      assert.ok(draw(food, .85 * strikeTime).at.z > ready.at.z)
      let prev = ready
      for (let i = 0; i <= 60; i++) {
        const age = strikeTime * i / 60, frame = draw(food, age), calm = still(food, age)
        assert.ok(frame.at.distanceTo(prev.at) < .024 && frame.turn.angleTo(prev.turn) < .07)
        assert.ok(calm.at.distanceTo(rest.at) < 1e-6 && calm.turn.angleTo(rest.turn) < 1e-6)
        prev = frame
      }
      assert.ok(prev.at.distanceTo(ready.at) < 1e-6)
    }
  })
}

test('after a high five the hand clears the screen and the next wave has its normal angle', () => {
  const draw = lens(16 / 9)
  const before = draw(null, Infinity, { waveOnly: true })
  draw(null, strikeTime / 2)
  assert.ok(draw(null, Infinity, { lift: .02 }).pin.y < -1.2)
  const after = draw(null, Infinity, { waveOnly: true })
  assert.ok(before.turn.angleTo(after.turn) < 1e-6)
})

test('the sleeve continues off a portrait screen at full extension', () => {
  const draw = lens(.45)
  const { camera, sleeve } = draw(null, strikeTime / 2, { yaw: .3, pitch: .6, dy: .37 })
  const coat = sleeve.children[1], { height, radiusBottom } = coat.geometry.parameters
  for (let i = 0; i < 24; i++) {
    const angle = Math.PI * i / 12
    const point = new T.Vector3(radiusBottom * Math.cos(angle), -height / 2, radiusBottom * Math.sin(angle))
    const end = coat.localToWorld(point).project(camera)
    assert.ok(end.x > 1 || end.y < -1)
  }
})

test('a handoff takes over from a fading high five before the catch starts', () => {
  const camera = new T.PerspectiveCamera(73, .45, .12, 50)
  const wave = waveView(camera), hold = carryView(camera, new T.Mesh())
  const [sleeve, right] = camera.children
  const state = { mode: 'walk', wave: { five: true, lift: 1, swing: 0, slot: 1, strikeAge: strikeTime / 2 } }
  assert.equal(cameraWave(state), state.wave)
  function draw(age) {
    state.handoff = { giving: false, age, k: 'buratino', r: 3, distance: 1.35, yaw: 0, dy: 0 }
    const pose = cameraWave(state)
    wave(pose, state)
    hold(state, { lift: 1, release: 9 }, !pose, 1)
    camera.updateMatrixWorld(true)
    assert.notEqual(sleeve.visible, right.visible)
    return (sleeve.visible ? sleeve : right).position.clone().project(camera).y
  }
  const start = draw(0)
  assert.equal(cameraWave(state, true), null)
  assert.ok(draw(.06) < start)
  assert.ok(draw(.11) < -1)
  assert.ok(draw(.12) < -1)
  assert.ok(draw(.3) > -1)
  assert.equal(sleeve.visible, false)
  assert.equal(state.wave.lift, 1)
})
