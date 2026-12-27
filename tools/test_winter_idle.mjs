import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { foreArm } from '../src/bodyShape.js'
import { palmFace } from '../src/handShape.js'
import { trailWalker } from '../src/trailWalker.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const standing = { x: 0, y: 0, z: 0, yaw: 0, pitch: .05, crouch: 0, depth: 0, season: 3, mode: 'walk', fling: Infinity }
const world = node => node.getWorldPosition(new T.Vector3())
const wrist = limb => limb.fore.localToWorld(new T.Vector3(0, -foreArm, 0))
const palm = limb => limb.fore.children.find(c => c.isMesh && c.visible && c.geometry.userData.pose)

function visitor(slot, reduced = false, around = { cold: true }) {
  const model = trailWalker(reduced)
  const draw = (pose = {}, wave) => {
    model.update({ ...standing, ...pose }, 1 / 60, slot, null, false, wave, 0, null, Infinity, null, 0, null, 40, around)
    model.root.updateMatrixWorld(true)
  }
  draw()
  const wait = (frames, pose) => {
    for (let i = 0; i < frames; i++) draw(pose)
  }
  return { model, limbs: model.limbs, wait, draw }
}

test('hands brush past one another in a shared plane with the gloves fixed to the cuffs', () => {
  const { model, wait, draw, limbs } = visitor(0)
  wait(140)
  assert.ok(!model.warming && limbs.every(l => l.fist.visible))
  wait(66)
  let low = Infinity, high = -Infinity
  for (let i = 0; i < 74; i++) {
    draw()
    assert.ok(model.warming)
    const [a, b] = limbs.map(limb => {
      const hand = palm(limb)
      assert.ok(hand && !limb.fist.visible)
      assert.ok(world(hand).distanceTo(wrist(limb)) < 1e-6)
      return hand.localToWorld(new T.Vector3(0, .079, palmFace))
    })
    assert.ok(Math.abs(a.x - b.x) < .001)
    low = Math.min(low, a.y - b.y)
    high = Math.max(high, a.y - b.y)
  }
  assert.ok(low < -.04 && high > .04)
  wait(50)
  assert.ok(!model.warming && limbs.every(l => !palm(l) && l.fist.visible))
})

test('two short stamps shift weight to the standing leg and land back in the same prints', () => {
  for (const snow of [0, .22]) {
    const snowDepth = Object.assign(() => snow, { surface: (x, z) => snow + .12 * x })
    const { model, limbs, draw, wait } = visitor(2, false, { cold: true, ground: x => .12 * x, snowDepth })
    wait(248)
    const prints = limbs.map(l => world(l.foot)), peak = [0, 0]
    for (let frame = 0; frame < 115; frame++) {
      draw()
      const up = limbs.map(({ foot }, i) => {
        const shift = world(foot).sub(prints[i])
        assert.ok(Math.hypot(shift.x, shift.z) < .001 && shift.y > -.001)
        if (shift.y > .04) assert.ok(model.chest.parent.position.x * limbs[i].side < -.04)
        peak[i] = Math.max(peak[i], shift.y)
        return shift.y
      })
      assert.ok(Math.min(...up) < .001)
    }
    assert.ok(peak.every(y => y > (snow ? .105 : .068) && y < .12))
    assert.ok(limbs.every(({ foot }, i) => world(foot).distanceTo(prints[i]) < .001))
    assert.ok(!model.warming)
  }
})

test('a shiver settles, while indoor, occupied and reduced-motion walkers stay clear', () => {
  const { model, wait, draw } = visitor(1)
  wait(230)
  let peak = 0
  for (let f = 0; f < 36; f++) {
    draw()
    peak = Math.max(peak, Math.abs(model.chest.rotation.y))
  }
  assert.ok(peak > .015 && peak < .04)
  wait(36)
  assert.ok(!model.warming)
  for (const [reduced, cold, pose] of [[true, true], [false, false], [false, true, { food: 'buratino', left: 3 }], [false, true, { seatYaw: 0 }]]) {
    const v = visitor(0, reduced, { cold })
    v.wait(215, pose)
    assert.ok(!v.model.warming && v.limbs.every(l => !palm(l)))
  }
})

test('walking eases the arms down, while an action or a departure immediately releases both hands', () => {
  const { model, wait, draw, limbs } = visitor(0)
  wait(217)
  const high = wrist(limbs[0])
  draw({ x: .03 })
  assert.ok(wrist(limbs[0]).distanceTo(high) < .07)
  for (let i = 2; i <= 20; i++) draw({ x: .03 * i })
  assert.ok(limbs.every(l => !palm(l) && l.fist.visible))
  wait(219)
  assert.ok(limbs.every(palm))
  draw({}, { lift: 1, swing: 0 })
  assert.ok(!palm(limbs[0]) && limbs[0].fist.visible)
  assert.equal(limbs[1].fore.children.filter(c => c.visible && c.isMesh).length, 1)
  wait(217)
  assert.ok(limbs.every(palm))
  model.update(null)
  draw()
  assert.ok(!model.warming && limbs.every(l => !palm(l)))
})
