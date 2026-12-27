import assert from 'node:assert/strict'
import test from 'node:test'
import { passingPose } from '../src/passing.js'
import { trailWalker } from '../src/trailWalker.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

const walker = { slot: 1, x: 0, y: 0, z: 0, yaw: 0 }

function pass({ x = .6, yaw = 0, hz = 60, local = false, blocked, extra, enabled = true, packet = hz } = {}) {
  const step = passingPose(), p = { ...walker, yaw }
  const q = { slot: 2, y: local ? 1.7 : 0, ...extra }
  const around = local ? { eye: q, people: [p], blocked } : { people: [p, q], blocked }
  let peak = 0, previous = 0, change = 0, at
  for (let i = 0; i < 2 * hz; i++) {
    const z = -2 + 2.5 * Math.floor(i * packet / hz) / packet
    q.x = x * Math.cos(yaw) + z * Math.sin(yaw)
    q.z = z * Math.cos(yaw) - x * Math.sin(yaw)
    const pose = step(1 / hz, p, around, enabled)
    const tuck = pose?.tuck ?? 0
    change = Math.max(change, Math.abs(tuck - previous))
    previous = tuck
    if (tuck > peak) {
      peak = tuck
      at = { ...pose, z }
    }
  }
  assert.equal(previous, 0, 'both shoulders settle')
  assert.deepEqual(p, { ...walker, yaw }, 'the collision pose is untouched')
  return { peak, at, change }
}

test('the near shoulder turns back and the torso leans away as sleeves pass', () => {
  for (const hz of [24, 60, 120]) {
    for (const x of [-.6, .6]) {
      const { peak, at, change } = pass({ hz, x, yaw: 1.9, local: x < 0 })
      assert.ok(peak > .8 && peak <= 1)
      assert.ok(at.yaw * x < 0 && at.lean * x > 0)
      assert.ok(Math.abs(at.lean) <= .11 && Math.abs(at.yaw) <= .33)
      assert.ok(at.z < 0, 'the arm tucks before contact')
      assert.ok(change <= 10.1 / hz)
    }
  }
  assert.ok(pass({ x: .87 }).peak < .35)
  assert.ok(pass({ packet: 9 }).peak > .8)
})

test('no turn through a wall, across floors, for hidden friends or while disabled', () => {
  let calls = 0
  const blocked = x => { calls++; return x >= .2 && x <= .42 }
  assert.equal(pass({ blocked }).peak, 0)
  assert.ok(calls > 0 && calls < 40)
  calls = 0
  for (const options of [{ x: 1.15 }, { enabled: false }, { extra: { y: 3 } }, { extra: { hid: true } }, { extra: { lying: true } }]) {
    assert.equal(pass({ ...options, blocked }).peak, 0)
  }
  assert.equal(calls, 0)
})

test('standing together, walking in step and teleporting nearby never trigger a turn', () => {
  const step = passingPose(), p = { ...walker }
  const eye = { slot: 0, x: .5, y: 1.7, z: -1.55 }
  const around = { people: [p], eye, blocked: () => assert.fail('unnecessary wall probe') }
  for (let i = 0; i < 120; i++) {
    if (i === 30) eye.z = -.1
    if (i > 60) {
      p.z -= .04
      eye.z -= .04
    }
    assert.equal(step(1 / 60, p, around, true), null)
  }
})

test('a more important action immediately releases an existing turn and forgets the encounter', () => {
  const step = passingPose(), p = { ...walker }, q = { ...walker, slot: 2, x: .49, z: -.2 }
  const around = { people: [p, q] }
  let pose
  for (let i = 0; i < 24; i++) {
    p.z = 1.15 - .049 * i
    pose = step(1 / 60, p, around, true)
  }
  assert.ok(pose.tuck > .7)
  assert.equal(step(0, null, null, false), null)
  for (let i = 0; i < 30; i++) assert.equal(step(1 / 60, p, around, true), null)
})

test('only the nearer elbow tucks, leaving the head upright and feet in place', () => {
  const p = { ...walker, pitch: 0, depth: 0, crouch: 0 }
  const eye = { slot: 0, y: 1.7, x: .52, z: -1.5 }
  const visitor = trailWalker(), reference = trailWalker(), reduced = trailWalker(true)
  // Keep the crossing short enough to isolate it from a social glance.
  for (let i = 0; i < 29; i++) {
    eye.z = -1.55 + i * .05
    for (const model of [visitor, reference, reduced]) {
      const around = { people: [], eye: model === reference ? undefined : eye }
      model.update(p, 1 / 60, p.slot, null, false, null, 0, null, Infinity, null, 0, null, 40, around)
      model.root.updateMatrixWorld(true)
    }
  }
  const [left, right] = visitor.limbs
  assert.ok(visitor.chest.rotation.z > .08 && visitor.chest.rotation.y < -.25)
  assert.ok(Math.abs(visitor.chest.rotation.z + visitor.head.rotation.z) < .05)
  assert.ok(right.fore.rotation.x > left.fore.rotation.x + .3)
  assert.equal(visitor.reacting, true)
  assert.equal(reduced.reacting, false)
  for (const i of [0, 1]) assert.ok(visitor.limbs[i].foot.matrixWorld.equals(reference.limbs[i].foot.matrixWorld))
  visitor.update(null)
  assert.equal(visitor.reacting, false)
})
