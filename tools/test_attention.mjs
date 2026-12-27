import assert from 'node:assert/strict'
import test from 'node:test'
import { walkerAttention } from '../src/attention.js'
import { trailWalker } from '../src/trailWalker.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const p = { slot: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, fling: Infinity }
const eye = { slot: 1, x: 2, y: 1.7, z: -2 }
const wall = x => x > .8 && x < 1.2
const empty = { people: [] }

test('a glance follows a passing face and lets go at a wall or a disconnect', () => {
  const attention = walkerAttention()
  const friend = { ...p, slot: 2, x: -1.5, z: -2 }
  const around = { people: [p, friend], eye }
  const step = t => attention.step(t, p, around, true)
  assert.equal(step(.4), null)
  assert.equal(step(.2).kind, 'glance')
  const look = step(.4)
  assert.ok(look.yaw > .25 && look.target.slot === friend.slot)
  friend.x = 1.5
  assert.ok(step(.24).yaw < -.25)
  around.blocked = wall
  step(.21)
  assert.equal(step(.3), null)
  assert.equal(step(7), null)
  around.blocked = null
  attention.notice('wave', p, eye)
  assert.ok(step(.6).yaw < -.4)
  around.eye = null
  step(.05)
  assert.equal(step(.3), null)
})

test('a wave must be visible, a whistle can reach around a corner, neither can come from oneself', () => {
  const a = walkerAttention()
  const step = () => a.step(.5, p, empty, true)
  for (const [event, at] of [['wave', eye], ['wave', { ...eye, z: 3 }], ['whistle', { ...eye, z: -30 }], ['whistle', { ...eye, slot: 0 }]]) {
    a.notice(event, p, at, at === eye ? wall : null)
    assert.equal(step(), null)
  }
  a.notice('whistle', p, eye, wall)
  assert.ok(step().yaw < -.5)
  a.notice('wave', p, eye)
  assert.equal(step().kind, 'whistle')
  assert.ok(!step())
})

test('casual glances take a break, and ignore hidden or sleeping neighbours', () => {
  const a = walkerAttention()
  const around = { people: [{ ...p, slot: 2, z: -2, hid: true }, { ...p, slot: 3, z: -1, lying: true }] }
  assert.equal(a.step(.7, p, around, true), null)
  around.eye = eye
  assert.ok(a.step(.7, p, around, true).yaw < 0)
  assert.equal(a.step(1, p, around, true), null)
  assert.equal(a.step(3, p, around, true), null)
})

test('the landing point draws a smaller flinch than a direct hit, and only at close range', () => {
  function impact(extra) {
    const a = walkerAttention()
    a.notice('snow', p, { x: 1, y: .1, z: -.5, by: 1, ...extra })
    return a.step(.16, p, empty, true)
  }
  const landing = impact({})
  assert.ok(landing.flinch > 0 && landing.flinch < .4 && landing.pitch < 0)
  assert.ok(impact({ target: p.slot }).flinch > .7)
  assert.equal(impact({ x: 4 }), null)
  assert.equal(impact({ by: p.slot }), null)
})

function visitor(reduced = false) {
  const model = trailWalker(reduced)
  function run(seconds, extra, around = empty) {
    for (let i = 0; i < seconds * 60; i++)
      model.update({ ...p, ...extra }, 1 / 60, p.slot, null, false, null, 0, null, Infinity, null, 0, null, 40, around)
  }
  run(.1)
  return { model, run }
}

test('skyward gaze gives way to a blink and recoil without moving the feet or camera', () => {
  const { model, run } = visitor()
  const sky = { x: .1, y: 60, z: .1 }
  model.notice('firework', p, sky)
  run(.6)
  assert.ok(model.head.rotation.x > .7)
  assert.ok(Math.abs(model.head.rotation.y) < .05)
  model.notice('snow', p, { x: 0, y: 1.4, z: -.2, by: 1, target: p.slot })
  run(.12)
  assert.ok(model.face.closed > .8 && model.head.rotation.x < -.1)
  run(1.25)
  assert.ok(!model.reacting && Math.abs(model.head.rotation.x) < .03)
  assert.equal(model.root.rotation.y, p.yaw)
  assert.equal(model.root.position.x, p.x)
  model.notice('firework', p, sky)
  run(.6, { busy: 'bag' })
  assert.equal(model.reacting, false)
  run(.3)
  assert.equal(model.reacting, false)
})

test('checking a packet lowers the gaze, giving priority to meals and reduced motion', () => {
  const packet = { food: 'mishka', left: 6 }
  for (const reduced of [false, true]) {
    const { model, run } = visitor(reduced)
    run(6, packet)
    assert.equal(model.reacting, !reduced)
    if (!reduced) assert.ok(model.head.rotation.x < -.25)
    run(.05, { ...packet, eating: true })
    assert.equal(model.reacting, false)
  }
})

test('a brief nod and brow lift require mutual eye contact and do not repeat with each glance', () => {
  function sample(changes = {}, hz = 60) {
    const a = walkerAttention()
    const around = { ...empty, eye: { ...eye, x: 0, yaw: Math.PI, ...changes } }
    let low = 0, brow = 0, later = 0
    for (let frame = 0; frame < 11 * hz; frame++) {
      const pose = a.step(1 / hz, p, around, true)
      if (!pose) continue
      if (frame > 2 * hz) later = Math.max(later, Math.abs(pose.nod))
      low = Math.min(pose.nod, low)
      brow = Math.max(pose.brow, brow)
    }
    return { low, brow, later }
  }
  for (const hz of [24, 60, 120]) {
    const { low, brow, later } = sample({}, hz)
    assert.ok(low < -.14 && brow > .48)
    assert.equal(later, 0)
  }
  for (const away of [{ yaw: 0 }, { pitch: -.9 }, { busy: 'phone' }, { z: -4 }])
    assert.equal(sample(away).low, 0)
})

test('the eyes lead the head to a shared spot, even when the pointing arm changes direction', () => {
  const a = walkerAttention(), around = { ...empty, eye }
  const spot = { x: -120, y: 200, z: -80 }
  const step = dt => a.step(dt, p, around, true)
  a.notice('point', p, { ...eye, spot })
  assert.ok(step(.42).yaw < -.3)
  spot.x = 120
  const first = step(.13)
  assert.ok(first.target.x < 0 && first.yaw < 0)
  assert.ok(step(.6).yaw > .6 && first.pitch > .4)
  a.notice('point', p, { ...eye, spot })
  assert.equal(step(.05).target.y, 200)
  assert.ok(step(.3).yaw < -.55)
  assert.equal(step(2.3), null)
})

test('a hidden speaker or pointer cannot give away a location through a wall', () => {
  for (const kind of ['point', 'talk']) {
    const a = walkerAttention()
    const at = { ...eye, spot: { x: -2, y: 2, z: -3 } }
    a.notice(kind, p, at, wall)
    assert.equal(a.step(.35, p, empty, true), null)
    a.notice(kind, p, at)
    a.step(.15, p, { ...empty, eye }, true)
    a.step(.1, p, empty, true)
    assert.equal(a.step(.3, p, empty, true), null)
  }
})
