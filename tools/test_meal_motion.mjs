import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
import { again, food, mealTime, openTime, pinchAt, sealBreak, sealGrip, swallow } from '../src/foodPlan.js'
import { lumpDrop, lumpTime } from '../src/teaPlan.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

// As foodPlay advances, one serving disappears at swallow time, then the
// clock winds back if the button is still down.
function eating(aspect = 16 / 9) {
  const camera = new T.PerspectiveCamera(60, aspect, .02, 50)
  const draw = carryView(camera, new T.Mesh(new T.BufferGeometry()))
  return (id, age, round = 0, reduced = false, alreadyEaten = round, tea) => {
    const { portions, way } = food(id)
    const left = portions - alreadyEaten - Number(age >= swallow[way] && age < mealTime[way])
    draw({ mode: 'walk', food: id, foodLeft: left, mealAge: age, mealRound: round, tea, fling: Infinity, pitch: 0 },
      { lift: 1, release: 9 }, true, 1, reduced)
    camera.updateMatrixWorld(true)
    const [right, other] = camera.children
    const hand = right.children.find(o => o.visible && o.userData.lips)
    const bit = other.visible && other.children.find(o => o.visible && o.userData.bit).userData.bit
    const pose = node => ({ at: node.position.clone(), turn: node.quaternion.clone() })
    return { right: pose(right), other: other.visible && pose(other), bit, hand,
      lips: hand.userData.lips.clone().applyMatrix4(hand.matrixWorld), height: .43 / camera.projectionMatrix.elements[5] }
  }
}

function same(a, b, id) {
  assert.ok(a.at.distanceTo(b.at) < .0003, id + ' position')
  assert.ok(a.turn.angleTo(b.turn) < .001, id + ' wrist')
}

test('opening, swallowing and winding back for another bite keep the hands in place', () => {
  for (const aspect of [16 / 9, .54]) {
    const frame = eating(aspect)
    for (const id of ['mishka', 'home-borsch', 'shproty', 'fire-sausage', 'nareznoy', 'alenka', 'buratino']) {
      const { way } = food(id), { at, to } = again[way]
      if (['mishka', 'shproty', 'alenka', 'buratino'].includes(id)) {
        const open = frame(id, -.000001), ready = frame(id, 0)
        same(open.right, ready.right, id)
        if (way === 'bag') same(open.other, ready.other, id)
      }
      const before = frame(id, swallow[way] - .000001), after = frame(id, swallow[way])
      same(before.right, after.right, id)
      const from = frame(id, at), repeat = frame(id, to, 1)
      same(from.right, repeat.right, id)
      if (way === 'bite') same(from.right, frame(id, to + .002, 1).right, id)
      if (way === 'bag') {
        same(before.other, after.other, id)
        same(from.other, repeat.other, id)
      }
      const down = frame(id, mealTime[way] - .000001)
      same(down.right, frame(id, Infinity).right, id)
    }
  }
})

test('the cap turns under the fingers and both gulps pivot at the lips', () => {
  const frame = eating(), id = 'buratino'
  const closed = frame(id, -.44), turning = frame(id, -.34)
  for (const { other, lips } of [closed, turning]) assert.ok(other.at.distanceTo(lips) < .001)
  assert.ok(closed.other.turn.angleTo(turning.other.turn) > .3)
  const first = frame(id, .72), second = frame(id, 1.08)
  assert.ok(first.lips.distanceTo(second.lips) < .001)
  assert.ok(first.right.turn.angleTo(second.right.turn) > .01)
  // An interrupted or already-open drink starts from the carrying pose.
  for (const drink of [id, 'home-tea']) {
    const idle = frame(drink, Infinity)
    const next = frame(drink, 0, 0, false, drink === id ? 1 : 0)
    same(idle.right, next.right, drink)
    assert.equal(next.other, false)
  }
})

test('one cap turns on the neck, leaves with the fingers and resets for an unopened drink', () => {
  for (const aspect of [16 / 9, .46]) {
    const frame = eating(aspect)
    for (const id of ['buratino', 'nikola', 'juice-apple', 'steklo', 'tarhun']) {
      const at = t => frame(id, t - openTime)
      const { hand, bit } = at(sealGrip - .01), cap = hand.userData.closure
      assert.ok(!bit.visible && (!cap.lid || cap.lid.visible), id)
      // A crown, foil and a screw top all turn on the axis of their own neck.
      const centre = () => cap.centre.clone().applyMatrix4(bit.matrixWorld)
      const neck = () => cap.at.clone().applyMatrix4(hand.matrixWorld)
      for (const t of [sealGrip + .02, sealBreak - .001, sealBreak + .00001]) {
        const { other } = at(t)
        assert.ok(other.at.distanceTo(neck()) < .00001, id)
        if (cap.lid || t > sealBreak) {
          assert.ok(bit.visible && !cap.lid?.visible, id)
          assert.equal(bit.geometry, cap.geometry)
          assert.ok(centre().distanceTo(other.at) < 1e-6, id)
          const up = new T.Vector3(0, 1, 0)
          assert.ok(up.clone().transformDirection(bit.matrixWorld).angleTo(up.transformDirection(hand.matrixWorld)) < .001, id)
        }
      }
      const pulled = at(.54)
      assert.ok(bit.visible && centre().distanceTo(pulled.other.at) < 1e-6)
      assert.ok(centre().distanceTo(neck()) > .025)
      assert.ok(!frame(id, .15).other)
      assert.ok(!frame(id, -.34, 0, true).other)
      at(sealGrip - .01)
      assert.ok(!bit.visible && (!cap.lid || cap.lid.visible))
    }
  }
})

test('a wrapper stays between the fingers until it actually tears away', () => {
  const frame = eating()
  for (const id of ['alenka', 'chips-crab']) {
    const before = frame(id, sealBreak - openTime - .001)
    assert.ok(!before.bit.visible && before.other.at.distanceTo(before.lips) < 1e-6)
    const after = frame(id, .52 - openTime)
    assert.ok(after.bit.visible && after.other.at.distanceTo(after.lips) > .04)
  }
})

test('a pinch takes the actual piece in the pack, even on the last dip and between frames', () => {
  for (const aspect of [16 / 9, .46]) {
    const frame = eating(aspect)
    for (const id of ['chips-crab', 'mishka', 'sosiski', 'solomka', 'monpanse']) {
      const { portions } = food(id)
      for (const round of [0, 1, portions - 1]) {
        const before = frame(id, pinchAt - .00001, round)
        const { pick } = before.hand.userData
        const piece = pick(portions - round - 1, new T.Vector3(), new T.Vector3())
        assert.ok(piece.visible && !before.bit.visible, id)
        const start = piece.matrixWorld.clone()
        const { bit } = frame(id, pinchAt + .00001, round)
        assert.ok(!piece.visible && bit.visible)
        assert.equal(bit.geometry, piece.geometry)
        assert.ok(start.elements.every((x, i) => Math.abs(x - bit.matrixWorld.elements[i]) < .0001), id)
        for (const age of [swallow.bag - .00001, swallow.bag, .62, .78]) {
          frame(id, age, round)
          assert.ok(!piece.visible)
          assert.equal(bit.visible, age < .76)
        }
      }
    }
  }
})

test('the packet yields under the pinch and recovers even if the motion is interrupted', () => {
  const frame = eating(), id = 'chips-onion'
  const { hand } = frame(id, 0)
  const scales = () => {
    const sizes = []
    hand.userData.item.traverseVisible(o => { if (o.scale.z !== 1) sizes.push(o.scale.z) })
    return sizes
  }
  assert.deepEqual(scales(), [])
  frame(id, pinchAt)
  assert.ok(scales().some(z => z > 1.1))
  frame(id, .5)
  assert.deepEqual(scales(), [])
  frame(id, pinchAt)
  frame(id, pinchAt, 0, true)
  assert.deepEqual(scales(), [])
})

test('the bare spoon or fork reaches into the food and brings the loaded tip to the mouth', () => {
  const frame = eating()
  for (const id of ['home-borsch', 'home-pelmeni', 'shproty', 'honey']) {
    const { bit } = frame(id, .25), mesh = bit.children[0], empty = mesh.geometry
    const end = () => new T.Vector3(0, -bit.userData.tip, 0).applyMatrix4(mesh.matrixWorld)
    const pick = frame(id, .27)
    assert.notEqual(mesh.geometry, empty)
    assert.ok(end().y < pick.lips.y - .025, id)
    const { height } = frame(id, .72)
    assert.ok(Math.abs(end().x) < .02 && end().z > -.23 && end().y < -.45 * height, id)
    frame(id, .78)
    assert.ok(bit.visible)
    assert.equal(mesh.geometry, empty)
  }
})

test('reduced motion keeps the carrying pose and hides the helping hand throughout a meal', () => {
  const frame = eating()
  for (const id of ['alenka', 'mishka', 'buratino', 'home-noodles', 'fire-sausage']) {
    const idle = frame(id, Infinity, 0, true)
    for (const age of [-.34, .26, .55, .9]) {
      const pose = frame(id, age, 0, true)
      same(idle.right, pose.right, id)
      assert.equal(pose.other, false, id)
    }
  }
})

test('the pinch releases the lump above the glass and the cube passes inside the rim', () => {
  for (const aspect of [16 / 9, 1, .54]) {
    const draw = eating(aspect)
    const held = (spoon, reduced = false) => draw('home-tea', Infinity, 0, reduced, 0, { spoon })
    assert.equal(held(.12).bit.visible, false)
    assert.equal(held(.26).bit.visible, true)
    let last = Infinity
    for (let i = 0; i <= 8; i++) {
      const { bit, lips } = held(lumpDrop - .10 + .10 * i / 8)
      const v = bit.getWorldPosition(new T.Vector3()).sub(lips)
      assert.ok(bit.visible && v.y < last && Math.hypot(v.x, v.z) < .01, v.toArray())
      last = v.y
    }
    assert.ok(last < 0)
    assert.equal(held(lumpDrop + .03).bit.visible, false)
    assert.ok(!held(lumpTime).other && !held(.25, true).other)
  }
})

test('a held snack has one moving hand until the other reaches for the wrapper', () => {
  const camera = new T.PerspectiveCamera(60, 1.8, .02, 50)
  const draw = carryView(camera, new T.Mesh(new T.BufferGeometry()))
  function show(id, age, visible = true, reduced = false) {
    const state = { mode: 'walk', food: id, foodLeft: food(id).portions, mealAge: age, mealRound: 0, fling: Infinity, pitch: 0 }
    draw(state, { lift: 1, release: 9 }, visible, 1, reduced)
    return draw.biteHands()
  }
  assert.equal(draw.biteHands(), 0)
  for (const id of ['stakan', 'lakomka']) {
    assert.equal(show(id, -.3), 2)
    assert.equal(show(id, .85), 1)
    assert.equal(show(id, Infinity), 1)
    assert.equal(show(id, -.2, false), 0)
    assert.equal(show(id, -.2, true, true), 0)
    assert.equal(show(id, .9), 1)
    assert.equal(show('buratino', .2), 0)
  }
})
