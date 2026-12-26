import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { foreArm, upperArm } from '../src/bodyShape.js'
import { trailWalker } from '../src/trailWalker.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const dt = 1 / 120
const at = (node, y = 0) => node.localToWorld(new T.Vector3(0, y, 0))
const down = new T.Vector3(0, -1, 0)
function friend(pose = {}) {
  const walker = trailWalker(), { arm, fore, fist } = walker.limbs[1]
  const still = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, ...pose }
  function step(state, instant = false) {
    walker.update({ ...still, ...state }, dt, 1, null, instant)
    walker.root.updateWorldMatrix(true, true)
    const shoulder = at(arm), elbow = at(fore), wrist = at(fore, -foreArm)
    const hand = fore.children.find(o => o.visible && o.children[0]?.geometry?.userData.pose)
    assert.ok(Math.abs(shoulder.distanceTo(elbow) - upperArm) < 1e-6)
    assert.ok(Math.abs(elbow.distanceTo(wrist) - foreArm) < 1e-6)
    assert.ok(fore.rotation.x > .05 && fore.rotation.x < 2.65)
    assert.ok(Math.abs(fore.rotation.y) + Math.abs(fore.rotation.z) < 1e-6)
    if (hand) {
      const { place, wrist: joint } = hand.children[0].geometry.userData
      assert.ok(hand.localToWorld(joint.clone()).distanceTo(wrist) < 1e-6, 'hand meets the cuff')
      assert.ok(new T.Vector3(...place.y).applyQuaternion(hand.quaternion).angleTo(down) < .56, 'no broken wrist')
      assert.ok(!fist.visible)
    }
    return { shoulder, elbow, wrist, hand, bend: fore.rotation.x }
  }
  return { walker, step, fist }
}

test('the snowball stays in the palm and the elbow sweeps out as the hand rises', () => {
  const { step } = friend()
  let last, low
  for (let i = 0; i <= 120; i++) {
    const now = step({ snowball: true, pull: i / 120 }, true)
    const ball = at(now.hand.userData.item)
    assert.ok(ball.distanceTo(now.wrist) < .14 && ball.distanceTo(now.wrist) > .1)
    if (last) {
      assert.ok(now.elbow.distanceTo(last.elbow) < .02, 'no elbow flip')
      assert.ok(now.wrist.distanceTo(last.wrist) < .04)
    }
    if (i === 42) low = now
    last = now
  }
  assert.ok(low.wrist.y < low.shoulder.y - .45)
  assert.ok(last.wrist.y > last.shoulder.y + .2 && last.wrist.z > last.shoulder.z)
  assert.ok(last.elbow.x > last.shoulder.x + .2)
})

test('quick, underhand and overhand throws start at the actual grip, open and recover', () => {
  for (const [pull, force, pose] of [[0, 1, {}], [.35, 0, {}], [.75, .5, { crouch: .67 }], [1, 1, {}]]) {
    const { walker, step, fist } = friend(pose)
    let last = step({ snowball: true, pull }, true)
    const held = last.hand, closed = held.children[0].geometry.attributes.position
    walker.fling(force)
    for (let i = 1; i <= 55; i++) {
      // For the first few frames the last report still says they have it.
      const now = step({ snowball: i < 10 })
      assert.ok(!held.visible)
      assert.ok(now.elbow.distanceTo(last.elbow) < .07)
      assert.ok(now.wrist.distanceTo(last.wrist) < (i === 1 ? .012 : .12))
      if (i === 18) {
        assert.ok(now.wrist.z < now.shoulder.z - .42)
        assert.ok(now.bend < .7)
        const opened = now.hand.children[0].geometry.attributes.position
        assert.ok(opened.array.some((v, k) => Math.abs(v - closed.array[k]) > .02), 'the fingers open')
      }
      last = now
    }
    assert.ok(fist.visible && !last.hand)
  }
})

test('the torch stays in the other hand through the throw', () => {
  const { walker, step } = friend()
  step({ snowball: true, torch: true, pull: 1 }, true)
  const [left, right] = walker.limbs
  const torch = limb => limb.fore.children.some(o => o.visible && o.children[0]?.userData.lens)
  walker.fling()
  for (let i = 0; i < 40; i++) {
    step({ torch: true })
    assert.ok(torch(left) && !torch(right))
  }
  for (let i = 0; i < 16; i++) step({ torch: true })
  assert.ok(!torch(left) && torch(right))
})
