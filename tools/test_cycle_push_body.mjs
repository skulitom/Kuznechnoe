import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { ankleHeight } from '../src/bodyShape.js'
import { cycleGrip, cyclePedal } from '../src/cycleModel.js'
import { roadsterId } from '../src/cyclePlan.js'
import { besideBike } from '../src/cycleWalk.js'
import { trailWalker } from '../src/trailWalker.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const pushing = push => ({
  x: 420, y: 11, z: -58, yaw: .43, seatYaw: .43, pitch: .28, depth: 0, crouch: 0,
  cycle: { id: roadsterId, push, steer: 0, wheel: 0, crank: .87, pitch: 0, lean: 0 },
})
const at = (root, joint) => root.worldToLocal(joint.getWorldPosition(new T.Vector3()))
const bikes = root => root.children.filter(c => c.visible && c.isGroup && c.getObjectByName('Crank'))

test('the walker stays alongside the tilted frame with the nearer hand steering it in both views', () => {
  for (const own of [true, false]) {
    const figure = trailWalker(false, own)
    const { root, limbs, chest } = figure
    for (const push of [-1, 1]) {
      const p = pushing(push)
      const grip = limbs.find(l => l.side === -push).fist
      for (let i = 0; i < 120; i++) {
        const a = i * Math.PI / 60
        p.seatYaw = p.yaw = a
        p.cycle.pitch = .7 * Math.sin(a)
        p.cycle.steer = .34 * Math.cos(2 * a)
        p.cycle.wheel += .06
        figure.update(p, 1 / 60, 1, null, own)
        assert.equal(root.rotation.x, 0)
        assert.equal(root.rotation.z, 0)
        assert.ok(Math.abs(chest.parent.position.x - push * besideBike) < .02)
        const frames = bikes(root)
        assert.equal(frames.length, own ? 0 : 1)
        if (!own) {
          assert.equal(frames[0].rotation.x, p.cycle.pitch)
          assert.equal(frames[0].getObjectByName('Crank').rotation.x, -p.cycle.crank)
        }
        const target = cycleGrip(push, p.cycle.steer).applyEuler(new T.Euler(p.cycle.pitch, 0, 0))
        assert.ok(grip.visible && at(root, grip).distanceTo(target) < .001)
        for (const { foot } of limbs) assert.ok(at(root, foot).x * push > .24)
      }
    }
  }
})

test('the wheel drives alternating steps and a free arm through wraps, reversals and stops', () => {
  for (const own of [true, false]) {
    const figure = trailWalker(false, own)
    const { root, limbs } = figure
    const p = pushing(1)
    const turn = 64 * Math.PI
    for (const direction of [1, -1]) {
      let wheel = direction > 0 ? turn - .2 : .2
      const lifted = [false, false], hand = []
      for (let i = 0; i < 100; i++) {
        // The local bike is mutated in place. Remote angles wrap every 32 turns.
        wheel += direction * .07
        p.cycle.wheel = own ? wheel : (wheel + turn) % turn
        figure.update(p, 1 / 60, 1, null, own)
        hand.push(at(root, limbs[1].fist).z)
        for (const [j, { foot }] of limbs.entries()) {
          if (at(root, foot).y > ankleHeight + .06) lifted[j] = true
        }
      }
      assert.deepEqual(lifted, [true, true])
      assert.ok(Math.max(...hand) - Math.min(...hand) > .18)
      for (let i = 0; i < 65; i++) figure.update(p, 1 / 60, 1, null, own)
      for (const { foot } of limbs) assert.ok(Math.abs(at(root, foot).y - ankleHeight) < .002)
    }
  }
})

test('reduced motion holds still at rest and a remount puts both feet back on the pedals', () => {
  const figure = trailWalker(true)
  const { root, limbs } = figure, p = pushing(-1)
  p.cycle.pitch = .43
  figure.update(p, 1 / 60)
  const boot = at(root, limbs[0].foot)
  for (let i = 0; i < 10; i++) figure.update(p, 1 / 60)
  assert.ok(at(root, limbs[0].foot).distanceTo(boot) < .001)
  delete p.cycle.push
  figure.update(p, 1 / 60)
  assert.equal(root.rotation.x, p.cycle.pitch)
  assert.equal(bikes(root)[0].rotation.x, 0)
  for (const { side, foot } of limbs) {
    const sole = root.worldToLocal(foot.localToWorld(new T.Vector3(0, -ankleHeight - .012, -.055)))
    assert.ok(sole.distanceTo(cyclePedal(side, p.cycle.crank)) < .001)
  }
  p.cycle.push = -1
  figure.update(p, 1 / 60)
  figure.update({ ...p, cycle: undefined, seatYaw: undefined }, 1 / 60)
  assert.equal(bikes(root).length, 0)
  for (const { foot } of limbs) assert.ok(Math.abs(at(root, foot).x) < .15)
})
