import assert from 'node:assert/strict'
import test from 'node:test'
import { slick, tread } from '../src/tread.js'
import { walker } from '../src/walk.js'

const lake = [5, [[-100, -100], [100, -100], [100, 100], [-100, 100]], []]
const floor = () => 5

function crossing(cleatsGrade, { ice = true, shoes = 'street', patch, frozen } = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: ice || frozen ? 3 : 1, shoes, cleatsGrade }
  const p = walker({ buildings: [], lakes: ice ? [lake] : [] }, s, true, floor, floor, [], undefined,
    { frozen, tread: patch && (() => patch), chance: () => 0 })
  const run = (time = 4) => p.step(time, 0, -1, true)
  const stop = time => p.step(time, 0, 0, false)
  return { s, p, run, stop }
}

test('either pair stops a full run on ice within one second of letting go, with the same straight-line pace', () => {
  for (const water of [{}, { ice: false, frozen: () => 5.2 }]) {
    const ordinary = crossing(0, water)
    ordinary.run()
    const from = ordinary.s.z
    ordinary.stop(1)
    assert.ok(ordinary.p.sliding)
    for (const grade of [1, 2]) {
      const { p, s, run, stop } = crossing(grade, water)
      run()
      assert.equal(s.z, from)
      assert.ok(p.velocity().z < -7.99)
      stop(.1)
      assert.ok(p.iceSpeed > 0)
      stop(.9)
      assert.equal(p.velocity().z, 0)
      assert.ok(!p.sliding && from - s.z > 1 && from - s.z < 3)
    }
  }
})

test('the second row catches across a turn and a reversal, only with feet on the ice', () => {
  function turn(grade, jump, reverse) {
    const { p, s, run } = crossing(grade)
    run()
    if (jump) p.jump()
    p.step(.5, reverse ? 0 : 1, reverse ? 1 : 0, true)
    if (jump) assert.ok(s.jump > 0)
    return p.velocity()
  }
  for (const reverse of [false, true]) {
    assert.deepEqual(turn(1, false, reverse), turn(0, false, reverse))
    assert.ok(turn(2, false, reverse).z > turn(1, false, reverse).z + 2)
    assert.deepEqual(turn(2, true, reverse), turn(0, true, reverse))
  }
})

test('detaching mid-slide restores the ordinary coast and studded boots keep their stronger grip', () => {
  const bare = crossing(0), unclip = crossing(2)
  bare.run()
  unclip.run()
  unclip.s.cleatsGrade = 0
  bare.stop(1)
  unclip.stop(1)
  assert.deepEqual(bare.p.velocity(), unclip.p.velocity())
  for (const grade of [0, 1, 2]) {
    const studs = crossing(grade, { shoes: 'studs' })
    studs.run()
    studs.stop(.25)
    assert.ok(!studs.p.sliding && Math.abs(studs.p.velocity().z) < .1)
  }
})

test('full cleats prevent a slick footfall without removing water drag or changing the shared terrain', () => {
  for (const kind of ['stone', 'wood', 'brook']) {
    const patch = tread(kind, { wet: 1, damp: 1, depth: .5 })
    const heel = crossing(1, { ice: false, patch }), full = crossing(2, { ice: false, patch })
    heel.run()
    full.run()
    assert.ok(heel.s.slips > 0, kind)
    assert.ok(!full.s.slips, kind)
    assert.ok(patch.hold < slick)
    assert.deepEqual(full.p.tread, { ...patch, hold: slick })
    if (kind === 'brook') assert.ok(Math.abs(full.p.velocity().z) < 5)
  }
})

test('fitting and removing the cleats while stationary resamples wet stone, dry paths are unaffected', () => {
  const patch = tread('stone', { damp: 1 })
  const { p, s, stop } = crossing(0, { ice: false, patch })
  for (const grade of [0, 1, 2, 0]) {
    s.cleatsGrade = grade
    stop(.02)
    assert.equal(p.tread.hold, grade === 2 ? slick : patch.hold)
  }
  const dry = tread('stone')
  const full = crossing(2, { ice: false, patch: dry }), plain = crossing(0, { ice: false, patch: dry })
  for (const w of [full, plain]) { w.run(1); w.stop(.05) }
  assert.equal(full.s.z, plain.s.z)
  assert.deepEqual(full.p.velocity(), plain.p.velocity())
})
