import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group } from 'three'
import { flatBlocked, flatStep, studySleepers } from '../src/flatPlan.js'
import { occupiedBedding, studySleeper, studyWake } from '../src/flatSeats.js'
import { studyBedding } from '../src/flatStudy.js'
import { play } from '../src/gameMode.js'
import { partySize } from '../src/partyPlayers.js'
import { sampler } from '../src/paving.js'
import { flatRoom, rise, stairBay, stairBlocked } from '../src/stairPlan.js'
import { walker } from '../src/walk.js'
import { passOn, position, readPosition, shorten } from '../src/walkParty.js'
import { walkView } from '../src/walkView.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), H = sampler(readHeights())
const floor = stairBay.sill + flatStep * rise

function sleeper(slot) {
  const seat = studyWake(slot)
  const s = { ...seat.exit, yaw: seat.lookYaw, pitch: 0, mode: 'walk', season: 1 }
  const w = walker(town, s, true, H, H)
  const at = { ...seat.exit, yaw: seat.lookYaw, stairStep: flatStep }
  Object.assign(s, walkView(s, w, { position: at, lens: 68 }))
  assert.equal(s.stairStep, flatStep)
  w.rest(seat)
  w.step(.05, 0, 0)
  const raw = shorten(JSON.stringify(position(s, w)))
  const pose = readPosition(passOn(raw, readPosition(raw, true)))
  return { s, w, pose: { ...pose, slot } }
}

test('all four walkers wake in the study and can get up in any order', t => {
  play('tuesday')
  t.after(() => play('explore'))
  assert.equal(studySleepers.length, partySize)
  const group = studySleepers.map((_, i) => sleeper(i))
  const poses = group.map(p => p.pose)
  for (const { s, w, pose } of group) {
    const others = poses.filter(p => p !== pose)
    assert.equal(flatRoom(s.x, s.z), 'computer')
    assert.ok(studySleeper(pose))
    assert.ok(Math.abs(pose.y - floor - (pose.slot < 2 ? .5 : .04)) < .002)
    assert.ok(others.every(p => Math.hypot(p.x - pose.x, p.z - pose.z) > .45))
    assert.equal(occupiedBedding(s.seat, others), 15)
    // A delayed pose from the last visit cannot evict a sleeper.
    w.step(.05, 0, 0, false, undefined, false, [{ ...pose, slot: 0 }], pose.slot)
    assert.ok(s.seat?.woken)
    assert.ok(w.toggleSeat())
    s.sleepers = occupiedBedding(s.seat, others)
    assert.equal(s.sleepers, 15 ^ (1 << pose.slot))
    assert.equal(s.stairStep, flatStep)
    assert.equal(flatRoom(s.x, s.z), 'computer')
    assert.ok(!stairBlocked(s.x, s.z, s))
    assert.ok(!position(s, w).woken)
  }
  for (const { s } of group) {
    for (const other of group) {
      if (s !== other.s) assert.ok(Math.hypot(s.x - other.s.x, s.z - other.s.z) > .45)
    }
  }
})

test('only a wake-up pose on the right pillow can bring out bedding', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { pose, s, w } = sleeper(2)
  assert.ok(studySleeper(readPosition(JSON.stringify(pose))))
  for (const change of [{ woken: false }, { lying: false }, { sweep: 0 }, { slot: 1 }, { x: pose.x + 2 }]) {
    const p = { ...pose, ...change }
    assert.equal(occupiedBedding(null, [{ ...readPosition(JSON.stringify(p)), slot: p.slot }]), 0)
  }
  play('explore')
  assert.ok(!position(s, w).woken)
  assert.ok(!readPosition(JSON.stringify(pose)).woken)
})

test('a returning sleeper cannot trap a walker where the sofa pulls out', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { s, w, pose } = sleeper(1)
  w.toggleSeat()
  assert.ok(!stairBlocked(s.x, s.z, s))
  s.sleepers = occupiedBedding(null, [pose])
  assert.ok(stairBlocked(s.x, s.z, s))
  assert.ok(w.giveWay())
  assert.equal(flatRoom(s.x, s.z), 'computer')
  assert.ok(!stairBlocked(s.x, s.z, s))
})

test('the sofa folds back and each quilt disappears as its owner gets up', () => {
  const root = new Group()
  const update = studyBedding(root, () => ({ box() {}, pad() {}, block() {}, finish() {} }))
  const visible = () => root.children.map(c => c.visible)
  update(1)
  assert.equal(root.children.length, 0)
  update(3)
  assert.deepEqual(visible(), [true])
  const [x, d] = studySleepers[1].head
  assert.equal(flatBlocked(x, d, true), true)
  assert.equal(flatBlocked(x, d), false)
  update(15)
  assert.deepEqual(visible(), [true, true, true])
  update(9)
  assert.deepEqual(visible(), [false, false, true])
  update(0)
  assert.deepEqual(visible(), [false, false, false])
  update(15)
  assert.deepEqual(visible(), [true, true, true])
})
