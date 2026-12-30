import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { ankleHeight, boneNames } from '../src/bodyShape.js'
import { cycleGrip, cyclePedal } from '../src/cycleModel.js'
import { cycleAt, racks } from '../src/cyclePlan.js'
import { evenPace, stay } from '../src/evenPace.js'
import { trailWalker } from '../src/trailWalker.js'
import { passOn, position, readPosition, shorten } from '../src/walkParty.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const player = { surface: () => 12, onRoof: false, climbing: false }
const walker = { x: 1184.103, z: 62.345, yaw: .32, pitch: .25, crouch: 0, jump: 0, immersion: 0 }
const ride = (id, more) => {
  const cycle = { ...cycleAt(id, walker, 13.251), ...more }
  return position({ ...walker, x: cycle.x, z: cycle.z, seat: { yaw: cycle.yaw, y: cycle.y, cycle },
    food: 'alenka', foodLeft: 2, pack: true }, player)
}

test('a bicycle goes through the host with turning wheels, hands free and feet above the road', () => {
  for (const id of racks.keys()) {
    const raw = JSON.stringify(ride(id, { pitch: -.4, lean: .24, steer: -.62, wheel: 3489.52, crank: -6.74 }))
    assert.ok(raw.length < 300)
    const pose = readPosition(raw)
    assert.equal(pose.y, 13.251)
    assert.equal(pose.food, undefined)
    assert.equal(pose.ride, undefined)
    assert.equal(pose.pack, true)
    assert.equal(pose.cycle.id, id)
    assert.equal(pose.cycle.lean, .24)
    assert.equal(pose.cycle.steer, -.62)
    assert.equal(pose.cycle.pitch, -.4)
    assert.ok(Math.abs(Math.cos(pose.cycle.wheel - 3489.52) - 1) < .00001)
    assert.ok(Math.abs(Math.cos(pose.cycle.crank + 6.74) - 1) < .00001)
    assert.deepEqual(readPosition(passOn(raw)), pose)
    const short = shorten(raw)
    assert.deepEqual(readPosition(passOn(short, readPosition(short, true))), pose)
  }
})

test('a bad bicycle or a conflicting seat stays out of a validated pose', () => {
  const p = ride(0)
  for (const cycle of ['bike', [], [...p.cycle, 2], [...p.cycle, 0], [6, 0, 0, 0, 0, 0], [0, 600, 241, 0, 0, 0],
    [1, 0, 0, -900, 0, 0], [0, 0, 0, 0, 70000, 2], [1, 0, 0, 0, null, 0], [0, 0, 0, 0, 0, .1]]) {
    assert.equal(readPosition(JSON.stringify({ ...p, cycle })).cycle, undefined)
  }
  for (const more of [{ seatYaw: undefined }, { lying: true }, { ride: 0 }, { low: true }]) {
    assert.equal(readPosition(JSON.stringify({ ...p, ...more })).cycle, undefined)
  }
})

test('wheel, pedals and fork follow the road through an angle wrap', () => {
  const pace = evenPace()
  const first = readPosition(JSON.stringify(ride(1, { yaw: 3.1, wheel: -.5, crank: .3, steer: .4 })))
  const next = readPosition(JSON.stringify(ride(1, { yaw: -3.1, wheel: 3.5, crank: -.3, steer: -.4, z: walker.z + 1.38 })))
  pace.hear(first, 0, 0)
  pace.hear(next, 120, 120)
  const shown = { ...next }
  stay(first, shown)
  assert.equal(shown.cycle, first.cycle)
  let frames = 0
  for (let now = 120; now < 400; now += 10) {
    pace.step(.01, now, shown)
    const f = (shown.z - first.z) / (next.z - first.z)
    if (f <= .01 || f >= .99) continue
    frames++
    assert.ok(Math.abs(shown.seatYaw) >= 3.09)
    assert.ok(Math.abs(shown.cycle.steer - (.4 - f * .8)) < .001)
    assert.ok(Math.abs(Math.cos(shown.cycle.wheel) - Math.cos(4 * f - .5)) < .004)
    assert.ok(Math.abs(Math.sin(shown.cycle.crank) - Math.sin(.3 - .6 * f)) < .004)
  }
  assert.ok(frames >= 6)
  assert.deepEqual(shown.cycle, next.cycle)
})

test('in both views the hands stay on the grips and the soles on the pedals around a bend', () => {
  for (const own of [false, true]) {
    const figure = trailWalker(false, own)
    const point = new T.Vector3()
    const frames = () => figure.root.children.filter(c => c.visible && c.isGroup && c.getObjectByName('Crank'))
    for (let i = 0; i < 96; i++) {
      const a = i * Math.PI / 24
      const p = readPosition(JSON.stringify(ride(i < 48 ? 0 : 1, { yaw: a, steer: .62 * Math.cos(a), pitch: .23 * Math.sin(a),
        lean: .24 * Math.cos(a), crank: Math.min(a, 8), wheel: 3 * a })))
      figure.update(p, 1 / 60, 1)
      const { root } = figure
      root.updateMatrixWorld(true)
      assert.equal(frames().length, own ? 0 : 1)
      assert.ok(Math.abs(Math.cos(root.rotation.y - p.seatYaw) - 1) < 1e-6)
      assert.equal(root.rotation.z, p.cycle.lean)
      for (const { fist, foot, side } of figure.limbs) {
        assert.ok(fist.visible)
        const hand = root.worldToLocal(fist.getWorldPosition(point))
        assert.ok(hand.distanceTo(cycleGrip(side, p.cycle.steer)) < .001)
        const sole = root.worldToLocal(foot.localToWorld(point.set(0, -ankleHeight - .012, -.055)))
        assert.ok(sole.distanceTo(cyclePedal(side, p.cycle.crank)) < .001)
      }
    }
    figure.update(readPosition(JSON.stringify(position(walker, player))), .1, 1)
    assert.equal(frames().length, 0)
    assert.equal(figure.root.rotation.z, 0)
    assert.equal(figure.root.rotation.x, 0)
  }
})

test('upper sleeves stay out of the riding view while both forearms and gloves remain', () => {
  const p = readPosition(JSON.stringify(ride(1)))
  for (const own of [true, false]) {
    const figure = trailWalker(false, own)
    figure.update(p, 1 / 60, 0)
    const { body } = figure.view
    const { index, groups, attributes } = body.geometry
    const front = new Set()
    for (const { start, count, materialIndex } of own ? groups : [{ start: 0, count: index.count }]) {
      if (own && !body.material[materialIndex].colorWrite) continue
      for (let i = start; i < start + count; i++) front.add(boneNames[attributes.skinIndex.getX(index.getX(i))])
    }
    for (const side of ['L', 'R']) {
      assert.equal(front.has('arm' + side), !own)
      assert.ok(front.has('fore' + side) && front.has('hand' + side))
    }
  }
})

test('the host relays which side the walker is on and accepts steeper angles only on foot', () => {
  for (const push of [-1, 1]) {
    const raw = JSON.stringify(ride(3, { pitch: .685, push, wheel: 6.25 }))
    const { cycle } = readPosition(passOn(raw))
    assert.equal(cycle.push, push)
    assert.equal(cycle.id, 3)
    assert.equal(cycle.pitch, .685)
    assert.ok(!readPosition(JSON.stringify(ride(3, { pitch: .685 }))).cycle)
  }
})
