import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { installCanvas } from './pageParts.mjs'
import { handoffAt, handoffPose, handoffTime } from '../src/handoffMotion.js'
import { snowView } from '../src/snowView.js'
import { trailWalker } from '../src/trailWalker.js'
import { foreArm } from '../src/bodyShape.js'
import { roubleNote } from '../src/roubleNote.js'

installCanvas()
const still = { mode: 'walk', season: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, fling: Infinity }
const bottle = { food: 'buratino', left: 3, foodLeft: 3 }
const notes = { k: 'roubles', amount: 750 }
function grip(parent) {
  const visible = parent.children.filter(o => o.visible && o.userData.item)
  assert.equal(visible.length, 1)
  return visible[0]
}

test('both players see the same instant of release and a pause for the catch', () => {
  for (const reduced of [false, true]) {
    for (let i = 0; i < handoffTime * 100; i++) {
      const age = i / 100
      const give = handoffPose({ age, giving: true }, reduced), take = handoffPose({ age, giving: false }, reduced)
      assert.equal(give.holding, age < handoffAt)
      assert.equal(take.holding, !give.holding)
      if (reduced || Math.abs(age - handoffAt) < .03) assert.equal(give.reach, take.reach)
      if (reduced) assert.equal(give.reach, handoffPose({ age: 0, giving: true }, true).reach)
    }
    assert.equal(handoffPose({ age: handoffTime }, reduced), undefined)
  }
})

for (const aspect of [.45, 16 / 9]) test(`a free hand exchanges paper notes in summer at aspect ${aspect}`, () => {
  const camera = new T.PerspectiveCamera(60, aspect, .02, 50), view = snowView(new T.Scene(), camera, {})
  const [right, left] = camera.children
  function draw(handoff, held) {
    view({ ...still, ...held, handoff }, { lift: 1, release: 9 }, true, 0)
    camera.updateMatrixWorld(true)
    assert.equal(left.visible, false)
    return right.visible && grip(right)
  }
  assert.equal(draw(), false)
  const start = draw({ ...notes, age: .2, giving: true }), at = right.position.clone()
  const offered = draw({ ...notes, age: .53, giving: true })
  assert.equal(offered, start)
  assert.ok(right.position.y > at.y && right.position.z < at.z && right.position.x < at.x)
  const paper = offered.userData.item
  assert.ok(paper.visible)
  assert.deepEqual(paper.children.map(note => note.material), [500, 200, 50].map(v => roubleNote(v).material))
  const box = new T.Box3().setFromObject(paper)
  for (const v of [box.min, box.max]) {
    v.project(camera)
    assert.ok(Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1)
  }
  assert.equal(draw({ ...notes, age: handoffAt, giving: true }).userData.item.visible, false)
  assert.equal(draw(), false)
  const prior = draw(null, bottle)
  assert.equal(draw({ ...notes, age: .42, giving: false }, bottle).userData.item.visible, false)
  assert.equal(prior.visible, false)
  assert.equal(draw({ ...notes, age: .7, giving: false }, bottle).userData.item.visible, true)
  assert.equal(draw(null, bottle), prior)
  assert.ok(prior.userData.item.visible && !offered.visible)
})

test('the receiving hand stays at the end of the arm and the other item returns smoothly', () => {
  const friend = trailWalker(), { fore, fist } = friend.limbs[1]
  let last, original, caught
  for (let frame = -5; frame < 95; frame++) {
    const age = frame / 60
    // Onlookers know only that paper money is being given.
    const handoff = age >= 0 && age < handoffTime ? { k: 'roubles', age, giving: false, yaw: .6 } : null
    friend.update({ ...still, ...bottle, handoff }, 1 / 60)
    friend.root.updateMatrixWorld(true)
    const hand = grip(fore), wrist = fore.localToWorld(new T.Vector3(0, -foreArm, 0))
    assert.ok(wrist.distanceTo(hand.localToWorld(hand.userData.wrist.clone())) < 1e-6)
    assert.ok(!fist.visible)
    if (last) assert.ok(last.distanceTo(wrist) < .08, `wrist jumped at ${age} s`)
    last = wrist
    if (!handoff) {
      original ??= hand
      assert.equal(hand, original)
      assert.ok(hand.userData.item.visible)
    } else {
      assert.equal(hand.userData.item.visible, age >= handoffAt)
      assert.ok(!original.visible)
      if (frame === 35) {
        assert.ok(friend.root.rotation.y > .5)
        caught = hand.userData.item
        assert.ok(caught.children[0].material.map.isTexture)
        const at = caught.getWorldPosition(new T.Vector3())
        assert.ok(at.y > 1 && Math.hypot(at.x, at.z) > .55)
      }
    }
  }
  assert.ok(!caught.parent.visible)
})

test('seated players pass an actual item under reduced motion, then hold it normally', () => {
  const friend = trailWalker(true), { fore } = friend.limbs[1]
  function draw(age) {
    const handoff = age == null ? null : { k: bottle.food, r: 3, giving: false, age }
    friend.update({ ...still, ...bottle, seatYaw: 0, handoff }, 1 / 60)
    friend.root.updateMatrixWorld(true)
    return grip(fore)
  }
  const hand = draw(.2), before = hand.matrixWorld.clone()
  assert.equal(hand.userData.id, bottle.food)
  assert.ok(!hand.userData.item.visible)
  assert.equal(draw(.8), hand)
  assert.deepEqual(hand.matrixWorld, before)
  assert.ok(hand.userData.item.visible)
  assert.equal(draw(null), hand)
  assert.ok(hand.userData.item.visible)
})

test('turning to pass something behind keeps the same direction through a heading correction', () => {
  const friend = trailWalker()
  for (let frame = 0; frame <= 30; frame++) {
    const previous = friend.root.rotation.y
    const handoff = { k: 'berries', giving: true, age: frame / 60, yaw: Math.PI }
    friend.update({ ...still, yaw: frame < 13 ? .002 : -.002, handoff }, 1 / 60)
    const turned = friend.root.rotation.y - previous
    assert.ok(turned >= 0 && turned < .2, `turned ${turned} at frame ${frame}`)
  }
})
