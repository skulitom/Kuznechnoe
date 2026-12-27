import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { installCanvas } from './pageParts.mjs'
import { carryView } from '../src/carryHand.js'
import { restingGrip } from '../src/restingGrip.js'

installCanvas()
const still = { x: 2, z: 4, pitch: .1, yaw: -.3, mealAge: Infinity, fling: Infinity }
const packet = { ...still, food: 'mishka', left: 6 }
const frame = (food, at = 5.85) => restingGrip()(at, { ...still, food }, 0, true)

test('a quiet interval between small changes of grip, staggered by walker and independent of frame rate', () => {
  const next = restingGrip()
  assert.equal(next(6, packet), null, 'must opt in')
  assert.equal(next(5, packet, 0, true), null)
  const peak = next(1, packet, 0, true)
  assert.ok(peak.look > .45 && peak.y > .08)
  for (const hz of [24, 60, 120]) {
    const draw = restingGrip()
    let pose
    for (let t = 0; t < 6 * hz; t++) pose = draw(1 / hz, packet, 0, true)
    for (const k of ['x', 'y', 'z', 'pitch', 'yaw', 'roll', 'look'])
      assert.ok(Math.abs(pose[k] - peak[k]) < .00001, k)
  }
  assert.equal(restingGrip()(5.85, packet, 1, true), null)
  assert.equal(next(.1, packet, 0, true), peak, 'one reusable result per walker')
  assert.equal(next(1, packet, 0, true), null)
  assert.equal(next(10, packet, 0, true), null)
  assert.equal(next(6.5, packet, 0, true).id, packet.food)
})

test('food and drink move according to their grip while tools and dishes keep their own animations', () => {
  const bag = frame('mishka'), bar = frame('alenka'), bottle = frame('buratino')
  assert.ok(bag.yaw < 0 && bar.yaw > 0)
  assert.ok(bottle.pitch < 0 && bottle.y < bar.y)
  assert.ok(frame('thermos', 6.32).y < 0, 'let the arm drop a little under the weight')
  for (const id of ['flask-tea', 'kruzhka', 'home-tea']) {
    const cup = frame(id)
    assert.ok(cup.y > .025 && cup.y < bottle.y)
    assert.equal(cup.pitch, 0)
    assert.equal(cup.roll, 0)
  }
  for (const id of [null, 'rest-buratino', 'home-borsch', 'uha', 'fire-sausage', 'tetrad', 'karta', 'whistle', 'unknown'])
    assert.equal(frame(id), null, id)
})

test('movement and active use unwind a grip promptly, swaps and hidden hands forget it entirely', () => {
  for (const change of [{ x: 2.1 }, { yaw: 1 }, { pitch: 1 }, { jump: .2 }, { up: 'clink' },
    { mealAge: -.2 }, { eating: true }, { pull: .42 }, { use: { left: .1 } }]) {
    const grip = restingGrip()
    const y = grip(5.85, packet, 0, true).y
    const moving = { ...packet, ...change }
    const unwind = grip(.06, moving, 0, true)
    assert.ok(unwind.y < y && unwind.y > y / 2)
    assert.equal(grip(.12, moving, 0, true), null)
    assert.equal(grip(2, packet, 0, true), null)
  }
  for (const change of [{ handoff: {} }, { busy: 'away' }, { food: 'buratino' }, { food: null },
    { seatYaw: 0 }, { pet: 0 }, { swimming: true }, { wave: {} }, { mode: 'map' }]) {
    const grip = restingGrip()
    assert.ok(grip(5.85, packet, 0, true))
    assert.equal(grip(.01, { ...packet, ...change }, 0, true), null)
    assert.equal(grip(1, packet, 0, true), null)
  }
})

test('a resting grip stays on screen, keeps the glove attached and yields to drinking, throws and reduced motion', () => {
  for (const aspect of [16 / 9, .46]) {
    const camera = new T.PerspectiveCamera(70, aspect, .02, 50), draw = carryView(camera, new T.Mesh())
    const [right] = camera.children
    const render = (food, restGrip, more = {}, reduced = false) => {
      draw({ ...still, food, foodLeft: 3, restGrip, ...more }, { lift: 1, release: 9 }, true, 0, reduced)
      camera.updateMatrixWorld(true)
      const hand = right.children.find(o => o.visible && o.userData.wrist)
      const wrist = hand.localToWorld(hand.userData.wrist.clone())
      assert.ok(wrist.distanceTo(right.children[0].getWorldPosition(new T.Vector3())) < 1e-6)
      return { at: right.position.clone().project(camera), turn: right.quaternion.clone() }
    }
    for (const food of ['alenka', 'mishka', 'flask-tea', 'buratino']) {
      const move = frame(food), raised = render(food, move), rest = render(food)
      assert.ok(raised.at.x < rest.at.x && raised.at.y > rest.at.y)
      assert.ok(raised.at.x > .18 && raised.at.y < -.06)
      assert.ok(rest.turn.angleTo(raised.turn) > .03)
      assert.deepEqual(render(food, move, {}, true), rest)
      assert.deepEqual(render(food, { ...move, id: 'other' }), rest)
      for (const active of [{ mealAge: .5 }, { raised: 1, offer: 'clink' }, { fling: .28, flung: 1 }])
        assert.deepEqual(render(food, move, active), render(food, null, active))
    }
  }
})
