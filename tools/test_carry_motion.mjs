import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
import { contactTime, liftAge, pickupTime, pickupWeight } from '../src/carryMotion.js'
import { food, openTime } from '../src/foodPlan.js'
import { snowPlay } from '../src/snowPlay.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
function hands(aspect = 16 / 9) {
  const camera = new T.PerspectiveCamera(60, aspect, .02, 50)
  const draw = carryView(camera, new T.Mesh())
  const [right, left] = camera.children
  return (item, lift, pickup, reduced = false, motion = {}) => {
    const state = { mealAge: Infinity, fling: Infinity, mode: 'walk', pitch: 0, ...item }
    draw(state, { lift, pickup, release: 9, ...motion }, true, 1, reduced)
    camera.updateMatrixWorld(true)
    const hand = right.children.find(o => o.visible && o.userData.wrist)
    const { wrist } = hand.userData
    assert.ok(hand.localToWorld(wrist.clone()).distanceTo(right.children[0].getWorldPosition(new T.Vector3())) < 1e-6)
    return { at: right.position.clone(), turn: right.quaternion.clone(), screen: right.position.clone().project(camera),
      glove: hand.children[0].geometry, other: left.visible && right.matrix.clone().invert().multiply(left.matrix) }
  }
}
const same = (a, b) => {
  assert.ok(a.at.distanceTo(b.at) < 1e-7)
  assert.ok(a.turn.angleTo(b.turn) < 1e-6)
}

test('the fingers close on a shelf pickup before drawing it in, while a pocket item rises from below', () => {
  for (const aspect of [16 / 9, .46]) {
    const frame = hands(aspect)
    for (const food of ['kruzhka', 'mishka', 'home-borsch', 'myach']) {
      const item = { food, foodLeft: 3 }
      const rest = frame(item, 1), low = frame(item, 0, 'pocket')
      const far = frame(item, 0, 'reach'), grasp = frame(item, .13, 'reach')
      assert.ok(low.screen.y < -1)
      assert.ok(far.at.z < rest.at.z - .2 && Math.abs(far.screen.x) < .3)
      assert.notEqual(far.glove, grasp.glove)
      assert.equal(grasp.glove, rest.glove)
      assert.ok(grasp.at.z < rest.at.z - .15)
      for (const path of ['pocket', 'reach', 'scoop', 'more']) {
        let prev = frame(item, 0, path)
        same(frame(item, .08, path, true), rest)
        for (let i = 1; i <= 100; i++) {
          const next = frame(item, i * pickupTime / 100, path)
          assert.ok(prev.at.distanceTo(next.at) < .012 && prev.turn.angleTo(next.turn) < .035, food + ' ' + path)
          prev = next
        }
        same(prev, rest)
      }
    }
  }
})

test('a full bottle lifts more slowly than its empty shell without delaying contact or the next action', () => {
  const frame = hands(), id = 'nikola', full = food(id).portions
  const load = pickupWeight(id, full), empty = pickupWeight('rest-' + id, 0)
  assert.ok(load > pickupWeight(id, 1) && pickupWeight(id, 1) > empty)
  assert.ok(pickupWeight('rest-buratino', 0) > empty)
  for (const weight of [load, empty, pickupWeight('chips-crab')]) {
    for (const t of [0, contactTime, pickupTime]) assert.equal(liftAge(t, weight), t)
    for (let t = .01; t <= pickupTime; t += .01) assert.ok(liftAge(t, weight) > liftAge(t - .01, weight))
  }
  const held = (foodLeft, t, from = 'reach') => frame({ food: id, foodLeft }, t, from)
  same(held(full, contactTime), held(1, contactTime))
  assert.ok(held(full, .235).at.z < held(1, .235).at.z - .025)
  same(held(full, .235, 'pocket'), held(1, .235, 'pocket'))
  same(held(full, pickupTime), held(1, pickupTime))
})

test('adding to a handful reaches out without dropping or reopening the occupied hand', () => {
  const state = { mode: 'walk', season: 1, berries: 2 }
  const play = snowPlay(state, {}), frame = hands()
  play.takeInHand('berries', 'reach')
  assert.equal(play.pickup, 'reach')
  play.step(.5)
  const before = frame(state, play.lift, play.pickup)
  play.gatherMore()
  same(before, frame(state, play.lift, play.pickup))
  play.step(.12)
  const out = frame(state, play.lift, play.pickup)
  assert.equal(out.glove, before.glove)
  assert.ok(out.at.z < before.at.z - .1)
  play.gatherMore()
  assert.ok(play.lift > .1)
  play.step(.3)
  same(before, frame(state, play.lift, play.pickup))
  play.takeInHand('berries')
  assert.equal(play.pickup, 'pocket')
})

test('using a new bottle immediately keeps the other hand in register with the cap', () => {
  const frame = hands()
  for (const t of [.03, .09, .14, .27]) {
    const s = { food: 'buratino', foodLeft: food('buratino').portions, mealAge: t - openTime }
    const expected = frame(s, 1), now = frame(s, t, 'reach')
    assert.ok(now.other && now.other.elements.every((n, i) => Math.abs(n - expected.other.elements[i]) < 1e-6))
    if (t > .2) same(now, expected)
  }
})

test('steps swing a loose item more than a drink and settle at a stop', () => {
  const frame = hands(), slow = hands(), calm = hands()
  const held = { food: 'mishka', foodLeft: 4 }, drink = { food: 'kruzhka', foodLeft: 3 }
  const still = calm(held, 1, 'pocket', true)
  let wide = 0, narrow = 0
  for (let i = 0; i < 150; i++) {
    const time = i / 60, stride = Math.min(time, 1.2) * 13
    const motion = { time, stride }
    const hand = frame(held, 1, 'pocket', false, motion)
    const mug = slow(drink, 1, 'pocket', false, motion)
    const swing = Math.abs(hand.at.z + .43)
    wide = Math.max(wide, swing)
    narrow = Math.max(narrow, Math.abs(mug.at.z + .43))
    if (time > 1.65) assert.ok(swing < .004)
    same(still, calm({ ...held, yaw: time }, 1, 'pocket', true, motion))
    same(hand, frame(held, 1, 'pocket', false, motion))
  }
  assert.ok(wide > .012 && wide < .022 && narrow < .65 * wide)
})

test('the hand trails a turn smoothly through north at different frame rates', () => {
  function turn(rate, wrap) {
    const frame = hands()
    let pose
    for (let i = 0; i <= rate; i++) {
      const time = i / rate, yaw = Math.PI - 1 + 2 * time
      pose = frame({ rocket: true, yaw: wrap && yaw > Math.PI ? yaw - 2 * Math.PI : yaw },
        1, 'pocket', false, { time, stride: 8 * time })
    }
    return pose
  }
  const a = turn(30, true), b = turn(120, false)
  same(a, b)
  assert.ok(a.at.x > hands()({ rocket: true }, 1).at.x)
})

test('movement leaves spray aim, an extended sparkler and a spoon at the mouth undisturbed', () => {
  const frame = hands()
  for (const item of [{ can: 'sprayRed', canReach: 1, spraying: 2 }, { sparkler: true, sparkReach: 1, reaching: true, sparkTime: 10 },
    { food: 'home-borsch', foodLeft: 2, mealAge: .72 }]) {
    const rest = frame(item, 1)
    for (let i = 0; i <= 20; i++) {
      const pose = frame({ ...item, pitch: 0, yaw: i * .06 }, 1, 'pocket', false, { time: i / 60, stride: i * .3 })
      same(pose, rest)
      if (rest.other) assert.ok(rest.other.equals(pose.other))
    }
  }
})
