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
    const handoff = { k: 'berries', giving: true, age: frame / 60, yaw: Math.PI, distance: 1.5, dy: .15 }
    friend.update({ ...still, yaw: frame < 13 ? .002 : -.002, handoff }, 1 / 60)
    const turned = friend.root.rotation.y - previous
    assert.ok(turned >= 0 && turned < .2, `turned ${turned} at frame ${frame}`)
    if (frame > 12) {
      const centre = grip(friend.limbs[1].fore).getWorldPosition(new T.Vector3())
      assert.ok(friend.chest.worldToLocal(centre).z < -.15, 'the hand stays in front of the coat')
    }
  }
})

test('opposite hands reach one shared point on a slope, and only the gift crosses a longer gap', () => {
  const giver = trailWalker(), receiver = trailWalker(), yaw = .71
  for (const [distance, dy] of [[.78, .12], [1.15, -.29], [1.53, .24], [2.75, .6]]) {
    const start = new T.Vector3(10, 4, -5)
    const end = start.clone().add(new T.Vector3(-Math.sin(yaw) * distance, dy, -Math.cos(yaw) * distance))
    const centre = start.clone().lerp(end, .5)
    centre.y += 1.31
    for (const gift of [notes, { k: bottle.food, r: 3 }]) {
      for (const giving of [true, false]) {
        const friend = giving ? giver : receiver, origin = giving ? start : end
        const handoff = { ...gift, giving, age: handoffAt - (giving ? .00001 : 0), distance, dy: giving ? dy : -dy, yaw: giving ? yaw : yaw + Math.PI }
        friend.update({ ...still, ...origin, handoff }, 1 / 60, giving ? 0 : 1, null, true)
        friend.root.updateMatrixWorld(true)
        const { fore } = friend.limbs[1], hand = grip(fore), item = hand.userData.item
        assert.ok(item.visible)
        const at = gift === notes ? item.children[0].getWorldPosition(new T.Vector3()) : item.getWorldPosition(new T.Vector3())
        if (gift === notes) at.y -= .013
        const wrist = fore.localToWorld(new T.Vector3(0, -foreArm, 0))
        assert.ok(wrist.distanceTo(hand.localToWorld(hand.userData.wrist.clone())) < 1e-6)
        if (distance < 1.6) {
          assert.ok(at.distanceTo(centre) < .005, `miss by ${at.distanceTo(centre)} m`)
          assert.ok(item.position.length() < .005, 'item stays in the palm')
        } else {
          assert.ok(Math.hypot(at.x - centre.x, at.z - centre.z) < .002)
          assert.ok(at.y > centre.y + .1 && wrist.distanceTo(at) > .45)
        }
      }
    }
  }
  giver.update({ ...still, ...bottle }, 1 / 60)
  assert.equal(grip(giver.limbs[1].fore).userData.item.position.length(), 0)
})

test('offer tea from underneath and take it by the side without moving the cup', () => {
  const friend = trailWalker(), { fore } = friend.limbs[1]
  function gripAt(giving) {
    const handoff = { k: 'flask-tea', r: 3, giving, age: handoffAt - (giving ? .00001 : 0), yaw: 0, distance: 1.34, dy: 0 }
    friend.update({ ...still, handoff }, 1 / 60, 0, null, true)
    friend.root.updateMatrixWorld(true)
    const hand = grip(fore)
    return { centre: hand.userData.item.getWorldPosition(new T.Vector3()), wrist: fore.localToWorld(new T.Vector3(0, -foreArm, 0)), hand }
  }
  const give = gripAt(true), take = gripAt(false)
  assert.ok(give.centre.distanceTo(take.centre) < .005)
  assert.ok(give.wrist.y < take.wrist.y - .015)
  assert.equal(gripAt(true).hand, give.hand)
  friend.update({ ...still, food: 'flask-tea', left: 3 }, 1 / 60)
  assert.equal(grip(fore), take.hand)
})

test('the camera hand follows the other palm, within the portrait view', () => {
  const camera = new T.PerspectiveCamera(60, .45, .02, 50), view = snowView(new T.Scene(), camera, {})
  const aim = (yaw, dy) => {
    const handoff = { ...notes, giving: true, age: .54, distance: 1.3, yaw, dy }
    view({ ...still, pitch: .51, handoff }, { lift: 1, release: 9 }, true, 0)
    camera.updateMatrixWorld(true)
    const paper = grip(camera.children[0]).userData.item
    return paper.children[0].getWorldPosition(new T.Vector3()).project(camera)
  }
  const left = aim(.24, .33), right = aim(-.24, -.29)
  assert.ok(left.x < -.2 && right.x > .2 && left.y > right.y + .35)
  for (const v of [left, right, aim(1.3, -.75)]) assert.ok(Math.abs(v.x) < .45 && Math.abs(v.y) < .6)
})

test('looking down at a handoff brings the gift up to the world midpoint in the camera', () => {
  const camera = new T.PerspectiveCamera(73, 16 / 9, .12, 50), view = snowView(new T.Scene(), camera, {})
  const handoff = { k: bottle.food, r: 3, giving: true, age: handoffAt - .00001, distance: 1.35, yaw: 0, dy: 0 }
  for (const pitch of [.28, Math.atan2(.46, .675), .72]) {
    camera.position.set(0, 1.77, 0)
    camera.lookAt(0, 1.77 - Math.sin(pitch), -Math.cos(pitch))
    view({ ...still, pitch, handoff }, { lift: 1, release: 9 }, true, 0)
    camera.updateMatrixWorld(true)
    const at = grip(camera.children[0]).userData.item.getWorldPosition(new T.Vector3()).project(camera)
    const target = new T.Vector3(0, 1.31, -.675).project(camera)
    assert.ok(Math.abs(at.y - target.y) < .00001)
  }
})
