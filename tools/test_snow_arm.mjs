import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
import { gravity, snowPlay } from '../src/snowPlay.js'
import { snowballModel, snowFlight } from '../src/snowView.js'
import { leavesAt, swingTime } from '../src/throwPose.js'
import { walker } from '../src/walk.js'

function rig(aspect) {
  const camera = new T.PerspectiveCamera(74, aspect, .12, 500), ball = snowballModel()
  const view = carryView(camera, ball), [hand] = camera.children, [arm] = hand.children
  view.prepareBall()
  function draw(force, pull, age = -1) {
    view({ snowball: age < 0, flung: force, fling: Infinity, pull }, { lift: 1, release: age < 0 ? 9 : age }, true, 0, false)
    camera.updateMatrixWorld(true)
  }
  return { camera, ball, hand, arm, view, draw }
}

test('the glove rolls thumb up and the wrist stays aligned with its own forearm', () => {
  const { ball, hand, arm, draw } = rig(16 / 9)
  const palm = ball.parent, { place } = palm.children[0].geometry.userData
  const wrist = new T.Vector3(), fingers = new T.Vector3(), fore = new T.Vector3()
  const before = new T.Quaternion()
  function check() {
    assert.ok(wrist.copy(palm.userData.wrist).applyMatrix4(palm.matrixWorld).distanceTo(arm.getWorldPosition(fore)) < 1e-6)
    fingers.set(...place.y).transformDirection(palm.matrixWorld)
    fore.set(0, 1, 0).transformDirection(arm.matrixWorld)
    assert.ok(fingers.angleTo(fore) < .72, 'less than 42 degrees of wrist flexion')
    assert.ok(hand.quaternion.angleTo(before) < .14, 'no flip between frames')
    before.copy(hand.quaternion)
  }
  for (const force of [.03, .25, .5, .75, 1]) {
    draw(force, 0)
    before.copy(hand.quaternion)
    for (let i = 0; i <= 100; i++) {
      draw(force, i / 100 * (.35 + .65 * force))
      check()
      const thumb = new T.Vector3(...place.x).negate().transformDirection(palm.matrixWorld)
      assert.ok(thumb.y > 0, 'the thumb never rolls under the palm')
    }
    if (force === 1) assert.ok(fingers.y > .9)
    for (let t = 0; t < swingTime; t += 1 / 240) {
      draw(force, 0, t)
      check()
    }
  }
})

test('the full wind-up keeps the glove in view on both wide and tall screens', () => {
  for (const aspect of [390 / 844, 16 / 9, 844 / 390, 21 / 9]) {
    const { draw, arm, ball, camera } = rig(aspect)
    draw(1, 1)
    const wrist = arm.getWorldPosition(new T.Vector3()).project(camera)
    assert.ok(wrist.x > 0 && wrist.x < 1 && Math.abs(wrist.y) < 1, wrist.toArray().join(', '))
    const grip = ball.getWorldPosition(new T.Vector3()).project(camera)
    assert.ok(grip.x > 0 && grip.x < .7 && grip.y > 0 && grip.y < .5)
  }
})

test('release matches the visible ball, even when turning or skipping the release frame', () => {
  for (const aspect of [390 / 844, 16 / 9, 844 / 390]) for (const [force, pull] of [[1, 0], [.04, .37], [.5, .61], [1, 1]]) {
    const { camera, ball, view, draw } = rig(aspect)
    const held = leavesAt('arm', force), speed = 6 + force * 13
    camera.position.set(8, 2, -11)
    camera.rotation.set(.4, -.65, .012, 'YXZ')
    draw(force, pull)
    draw(force, 0, held - 1e-9)
    const last = ball.matrixWorld.clone(), b = { held, vx: 2, vz: -speed }
    function advance(t) {
      const age = t + held
      Object.assign(b, { age, x: 8 + 2 * age, y: 1.86 - gravity * age * age / 2, z: -11 - speed * age, vy: -gravity * age })
      draw(force, 0, age)
    }
    const flight = snowFlight(camera, view.releasePose)
    advance(0)
    assert.equal(ball.visible, false)
    const first = flight(new T.Matrix4(), b)
    assert.ok(first.elements.every((v, i) => Math.abs(last.elements[i] - v) < 1e-6))
    advance(1 / 40)
    const late = snowFlight(camera, view.releasePose)(new T.Matrix4(), b)
    camera.rotation.y += .35
    camera.position.x += .35
    camera.updateMatrixWorld(true)
    const moved = flight(new T.Matrix4(), b)
    assert.ok(moved.elements.every((v, i) => Math.abs(late.elements[i] - v) < 1e-6))
    advance(.11)
    const flying = flight(new T.Matrix4(), b), release = new T.Matrix4().extractRotation(first)
    assert.deepEqual(new T.Vector3().setFromMatrixPosition(flying).toArray(), [b.x, b.y, b.z])
    const spun = new T.Matrix4().makeRotationX(.11 * 8).multiply(release)
    assert.ok(flying.elements.slice(0, 12).every((v, i) => Math.abs(spun.elements[i] - v) < 1e-6))
  }
})

test('a close hit clears the snow from the hand before the follow-through ends', () => {
  const { ball, view, hand } = rig(1)
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: 0, fling: Infinity }
  const player = walker({ buildings: [], lakes: [] }, s, true, () => 10), snow = snowPlay(s, player)
  player.snowBlocked = (x, y, z) => z <= -.35
  snow.step(0)
  snow.takeInHand('snowball')
  view(s, snow, true, 0, false)
  assert.equal(snow.use(), 'throw')
  snow.step(.005)
  view(s, snow, true, 0, false)
  assert.ok(ball.visible)
  snow.step(.03)
  view(s, snow, true, 0, false)
  assert.equal(snow.bursts.length, 1)
  assert.ok(hand.visible && !ball.visible)
})
