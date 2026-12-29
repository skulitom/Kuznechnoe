import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { yardFences } from '../src/novYards.js'
import { yardGate as gate } from '../src/yardGate.js'
import { drawYardGate, updateYardGate } from '../src/yardGateView.js'
import { atOnce } from '../src/frameBudget.js'
import { placeForest } from '../src/forestPlacement.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), H = sampler(readHeights()), a = gate.rotation({})
const pose = (u, v) => {
  const [x, z] = gate.point(u, v)
  return { mode: 'walk', season: 1, x, z, yaw: -a, pitch: 0 }
}
function aim(s) {
  const target = gate.handle(s, H), eye = H(s.x, s.z) + 1.77
  s.yaw = Math.atan2(s.x - target.x, s.z - target.z)
  s.pitch = Math.atan2(eye - target.y, Math.hypot(s.x - target.x, s.z - target.z))
  return eye
}

test('the wicket leaves a strip for feet on both sides without clearing the rest of the fence', () => {
  for (const side of [-1, 1]) {
    assert.ok(gate.passage(...gate.point(0, side * (gate.width + .3)), 0))
    assert.ok(!gate.passage(...gate.point(0, side * (gate.width + 1)), .2))
  }
  // The tall shrub beside the latch can lean over it. Low growth here is fine.
  assert.ok(gate.passage(1255.18, 211.62, 1.35 * .9))
  assert.ok(!gate.passage(1255.18, 211.62, .3))
  assert.ok(!gate.passage(1254.25, 207.28, .78 * .9))
})

test('the forest leaves the actual yard approaches free of trunks and thickets', () => {
  const plants = {
    trees: [[1253.686, 209.822, 7.12, 0], [1256.951, 209.918, 7.76, -1]],
    shrubs: [
      1253.686, 19, 209.822, 2.42, 4, .56, .1, .77,
      1253.941, 19, 211.852, 2.37, 6, .56, .1, .97,
      1255.276, 19, 212.831, .57, 5, .56, .1, .69,
    ],
    posts: [], meadow: [],
  }
  const clear = () => false
  const { bushes, base } = atOnce(placeForest({
    plants, trees: [], roads: { blocked: clear }, H, treeGround: H, foothold: (x, z) => [x, z],
    drowned: clear, crowded: clear, exposed: clear, inChannel: clear, rand: () => .5,
  }))
  assert.deepEqual(plants.posts, [])
  assert.deepEqual(bushes, [1255.276, 212.831, .57])
  assert.equal(base.length, 4)
})

test('the Novostroyek wicket opens away from either approach and the handle follows the leaf', () => {
  const scene = new T.Scene(), leaf = drawYardGate(scene, H, new T.Texture())
  for (const side of [-1, 1]) {
    const s = pose(.77, side * 1.45), eye = aim(s)
    assert.ok(!gate.action({ ...s, yaw: s.yaw + Math.PI }, eye, H))
    assert.ok(!gate.action({ ...s, pitch: -1 }, eye, H))
    assert.ok(!gate.action({ ...s, seat: {} }, eye, H))
    const action = gate.action(s, eye, H)
    assert.ok(!action.open && action.off < 1e-6)
    assert.ok(gate.use(s, [], H, eye))
    assert.equal(s.yardGateOut, side < 0)
    for (let i = 0; i < 16; i++) {
      const before = s.yardGateSwing || 0
      gate.advance(s, .05, false)
      assert.ok(s.yardGateSwing >= before && s.yardGateSwing - before < .071)
      updateYardGate(scene, s)
      const hit = leaf.localToWorld(new T.Vector3(gate.latch, gate.grip, 0))
      const p = gate.handle(s, H)
      assert.ok(hit.distanceTo(new T.Vector3(p.x, p.y, p.z)) < 1e-6)
      assert.ok(gate.blocked(hit.x, hit.z, s, hit.y, H, .03))
      assert.ok(!gate.blocked(hit.x, hit.z, s, hit.y + 1, H, .03))
    }
    assert.equal(s.yardGateSwing, 1)
    assert.ok(!gate.blocked(gate.x, gate.z, s, -Infinity, H))
    Object.assign(s, pose(.8, -side * 2.25))
    const moved = aim(s)
    assert.ok(gate.action(s, moved, H)?.open)
    assert.ok(gate.use(s, [], H, moved) && gate.advance(s, .01, true))
    assert.equal(s.yardGateSwing, 0)
  }
})

test('nobody in the arc is swept aside, including on a reduced-motion turn', () => {
  const s = pose(.77, 1.45), eye = aim(s), friend = pose(0, -.9)
  assert.ok(!gate.valid(pose(0, 4.5), true, false, []))
  assert.ok(!gate.valid(s, true, true, []))
  assert.ok(!gate.use(s, [friend], H, eye))
  assert.ok(gate.use(s, [], H, eye))
  assert.ok(!gate.advance(s, 1, true, [friend]))
  assert.ok(gate.advance(s, 1, true))
  Object.assign(s, pose(.7, -2.2))
  assert.ok(!gate.valid(s, false, false, [friend]))
  assert.ok(gate.use(s, [], H, aim(s)))
  for (let i = 0; i < 12; i++) gate.advance(s, .1, false, [friend])
  assert.ok(s.yardGateSwing > 0 && s.yardGateSwing < 1)
  assert.ok(!gate.blocked(friend.x, friend.z, s, -Infinity, H))
  assert.ok(gate.advance(s, 1, false))
  assert.equal(s.yardGateSwing, 0)
})

test('a gate cannot close into the last few millimetres of a walker’s clearance', () => {
  for (const side of [-1, 1]) {
    const s = { ...pose(.77, -side * 1.45), yardGateOpen: false, yardGateOut: side > 0, yardGateSwing: 1 }
    const friend = pose(0, -side * .458)
    assert.ok(!gate.blocked(friend.x, friend.z, s, -Infinity, H))
    assert.ok(gate.blocked(friend.x, friend.z, { ...s, yardGateSwing: 0 }, -Infinity, H))
    assert.ok(!gate.clear(false, s.yardGateOut, [friend]))
    assert.ok(!gate.advance(s, 1, true, [friend]))
    assert.ok(gate.advance(s, 1, true))
  }
})

test('the open gate clears a walking route between the lane and the sheds without removing the fence', () => {
  const s = pose(0, 1.7), player = walker(town, s, true, H, H)
  const distance = () => (s.z - gate.z) * Math.cos(a) - (s.x - gate.x) * Math.sin(a)
  const fences = yardFences(town)
  assert.ok(!fences.some(f => f.contains(gate.x, gate.z)))
  const aimMiddle = gate.action({ ...s, pitch: .48 }, H(s.x, s.z) + 1.77, H)
  assert.equal(aimMiddle?.act, 'gate')
  assert.ok(Math.hypot(aimMiddle.at.x - gate.x, aimMiddle.at.z - gate.z) < .01)
  assert.ok(player.start(gate.x, gate.z, 0).error)
  player.step(.85, 0, -1, false)
  assert.ok(distance() > .44 && distance() < .53)
  assert.ok(gate.use(s, [], H, aim(s)) && gate.advance(s, 1, false))
  assert.deepEqual(player.start(gate.x, gate.z, 0), { x: gate.x, z: gate.z })
  assert.ok(!player.wallAt(gate.x, gate.level(H) + .8, gate.z))
  for (const u of [-1.5, 1.5]) assert.ok(player.start(...gate.point(u, 0), 0).error)
  s.yaw = -a
  player.step(.9, 0, -1, false)
  assert.ok(distance() < -2, 'walk into the shed yard')
  player.step(1.4, 0, 1, false)
  assert.ok(distance() > 1, 'walk back onto the lane')
})
