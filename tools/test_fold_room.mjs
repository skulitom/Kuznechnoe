import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { foldBlocked, foldButton, foldCeiling, foldInside, foldRoof, foldRoom, foldStep } from '../src/foldRoomPlan.js'
import { foldRoomView, chairView } from '../src/foldRoom.js'
import { walker } from '../src/walk.js'
import { strandPlay } from '../src/strandPlay.js'
import { eastGrade } from '../src/eastRidge.js'
import { sampler } from '../src/paving.js'
import { gradePowerHouse } from '../src/powerHousePlan.js'
import { readHeights, readTown } from './townData.mjs'

const { x, z, y, front, balcony, roof } = foldRoom
const town = readTown(), raw = readHeights()
eastGrade(raw, town)
gradePowerHouse(raw)
const H = sampler(raw)
function visit(X = x, Z = front - 4) {
  play('tuesday')
  const s = { mode: 'walk', x: X, z: Z, yaw: Math.PI, pitch: 0, season: 1, jump: 0, crouch: 0 }
  const p = walker(town, s, true, H, H)
  const feet = () => p.surface(s.x, s.z) + s.jump
  function go(a, b) {
    for (let i = 0; i < 90 && Math.hypot(a - s.x, b - s.z) > .14; i++) {
      s.yaw = Math.atan2(s.x - a, s.z - b)
      foldStep(s, .05, false, [], feet())
      p.step(.05, 0, -1, false)
    }
    return Math.hypot(a - s.x, b - s.z) <= .14
  }
  return { s, p, feet, go }
}

test('the closed front stops footsteps, a starting point and things in flight', () => {
  const { s, p, go } = visit()
  assert.ok(!go(x, z - .6))
  assert.ok(s.z < front && !s.foldSlide)
  assert.ok(p.start(x, z - 1, 0).error)
  assert.ok(p.snowBlocked(x, y + 1.4, front))
  assert.equal(foldRoof(x, z, roof - .01), -Infinity)
  assert.equal(foldCeiling(x, z, roof), Infinity)
  assert.ok(!foldBlocked(x, front, s, roof))
  assert.ok(!foldBlocked(x, z + 3, s, roof))
})

test('both approaches meet the doorway and nobody gets shut in on the way back out', () => {
  for (const side of [-1, 1]) {
    const { s, p, go } = visit(x + side * 9, front - 7)
    assert.ok(go(x, front - 7))
    s.foldOpen = true
    assert.ok(go(x, front - 1))
    assert.ok(!p.snowBlocked(x, y + 1.4, front))
    assert.ok(go(x, z - .4))
    assert.ok(Math.hypot(s.x - foldButton.x, s.z - foldButton.z) < 1)
    assert.ok(!go(x, z + 1.5))
    assert.ok(go(x + 2 * side, z - .7))
    assert.ok(go(x + 2 * side, z + 1.3))
    assert.ok(!go(x + 4 * side, z + 1.3))
    s.foldOpen = false
    assert.ok(go(x + 2 * side, z - .8))
    assert.ok(go(x, z - .8))
    assert.equal(s.foldSlide, 1)
    assert.ok(go(x, front - 5))
    assert.equal(s.foldSlide, 0)
  }
})

test('the balcony and roof carry a walker without releasing the door below', () => {
  const { s, p, feet, go } = visit(x, front - .9)
  p.standOnRoof(balcony)
  assert.equal(feet(), balcony)
  p.jump()
  assert.ok(go(x, z))
  assert.equal(feet(), roof)
  assert.ok(!s.foldSlide)
  assert.ok(go(x + 6, z))
  assert.ok(!p.onRoof)
  assert.ok(!s.foldSlide)
})

test('a returning friend holds the leaves only at ground level, with no motion in reduced mode', () => {
  const { s } = visit()
  foldStep(s, .05, true, [{ x, z, y: roof }])
  assert.equal(s.foldSlide, 0)
  foldStep(s, .05, true, [{ x, z, y }])
  assert.equal(s.foldSlide, 1)
  foldStep(s, .05, false, [{ x, z: front - .2, y }])
  assert.equal(s.foldSlide, 1)
  foldStep(s, .05, false)
  assert.ok(s.foldSlide > 0 && s.foldSlide < 1)
  s.foldOn = true
  foldStep(s, .05, true)
  assert.equal(s.foldBloom, 1)
})

test('the exterior is local, the mechanism is built once and Explore has no extra geometry', () => {
  const scene = new T.Scene(), draw = foldRoomView(scene, true, () => {})
  const s = { x, z: front - 2, mode: 'walk' }
  play('explore')
  draw(s, 0)
  assert.equal(scene.children.length, 0)
  assert.ok(!foldBlocked(x, front, s))
  assert.ok(!foldInside(x, z))
  assert.equal(foldRoof(x, z), -Infinity)
  assert.equal(foldCeiling(x, z, y), Infinity)
  play('tuesday')
  draw({ ...s, x: x + 400 }, 1)
  assert.equal(scene.children.length, 0)
  draw(s, 2)
  const root = scene.children[0], count = root.children.length
  s.foldOpen = true
  draw(s, 3)
  assert.equal(root.children.length, count + 1)
  s.foldOn = true
  draw(s, 4)
  const before = []
  root.traverseVisible(o => {
    if (o.geometry) {
      o.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
    }
    before.push(o.quaternion.toArray())
  })
  draw(s, 17)
  const after = []
  root.traverseVisible(o => after.push(o.quaternion.toArray()))
  assert.deepEqual(after, before)
  assert.equal(root.children.length, count + 1)
  draw({ ...s, x: x + 400 }, 18)
  assert.equal(root.visible, false)
})

test('the selector meets the marked spot and the clock only moves when switched on', () => {
  play('tuesday')
  const scene = new T.Scene(), draw = foldRoomView(scene, false, () => {})
  const s = { x, z: z - 1, mode: 'walk', foldOpen: true }
  const visible = time => {
    draw(s, time)
    scene.updateMatrixWorld(true)
    const parts = []
    scene.traverseVisible(item => {
      if (item.isMesh) parts.push(item)
    })
    return parts
  }
  const before = visible(0)
  const ray = new T.Raycaster(new T.Vector3(x, foldButton.y, s.z), new T.Vector3(0, 0, 1))
  const hit = ray.intersectObjects(before, false)[0]
  assert.ok(Math.abs(hit.point.z - foldButton.z) < .006)
  const pose = () => before.map(m => m.matrixWorld.toArray())
  const atRest = pose()
  visible(4)
  assert.deepEqual(pose(), atRest)
  s.foldOn = true
  const moving = visible(5).filter(item => !before.includes(item))
  assert.ok(moving.length)
  const rotation = hit.object.rotation.z
  const a = moving.map(m => m.rotation.z)
  visible(6)
  assert.ok(moving.some((m, i) => m.rotation.z < a[i]))
  s.foldOn = false
  assert.deepEqual(visible(7).length, before.length)
  assert.notEqual(hit.object.rotation.z, rotation)
  assert.deepEqual(pose(), atRest)
})

test('only a finished boundary impact brings a chair, and a later shot reuses it', () => {
  play('tuesday')
  const scene = new T.Scene(), draw = chairView(scene, true)
  const shot = { from: { x: 1, y, z: 3 }, to: { x: 1, y, z: -8 }, kind: 'hook', edge: true }
  draw([{ ...shot, progress: .9 }, { ...shot, edge: false }])
  assert.equal(scene.children.length, 0)
  draw([shot, { ...shot, kind: 'wire' }], 1)
  const [left, right] = scene.children
  assert.ok(left.position.x < 1 && right.position.x > 1)
  assert.ok(left.position.z > -8 && right.position.z > -8)
  const paused = left.quaternion.clone()
  draw([{ ...shot, edgeProgress: .87 }], 2)
  assert.ok(left.quaternion.equals(paused))
  assert.ok(!right.visible)
  draw([], 3)
  assert.ok(!left.visible)
  draw([shot], 4)
  assert.equal(scene.children.length, 2)
  assert.ok(left.visible)
})

test('the control is visible to the action ray from a standing walker on either side', () => {
  for (const side of [-1, 1]) {
    const { s, p, feet } = visit(x + .5 * side, z - 1)
    s.strandWire = s.strandLatch = true
    const eye = () => feet() + 1.77
    let folds = 0
    const play = strandPlay({ s, player: p, eye, friends: () => ({ others: [], moved() {} }), sound() {}, reduced: true, folded: () => folds++ })
    play.step(.05)
    const dx = s.x - foldButton.x, dz = s.z - foldButton.z
    s.yaw = Math.atan2(dx, dz)
    s.pitch = Math.atan2(eye() - foldButton.y, Math.hypot(dx, dz))
    assert.equal(play.target()?.act, 'fold')
    assert.ok(play.fire())
    assert.ok(s.foldOn)
    assert.equal(folds, 1)
    assert.ok(play.fire())
    assert.ok(!s.foldOn)
    assert.equal(folds, 1)
    // Joining a friend in an already active room leaves our bearings intact.
    s.foldOn = true
    play.step(.05)
    assert.equal(folds, 1)
  }
})

test('the dials anticipate a report and the far switch reverses the escapement', () => {
  play('tuesday')
  const scene = new T.Scene(), show = foldRoomView(scene, false, () => {})
  const s = { x, z: z - 1.4, mode: 'walk', foldOpen: true }
  const pose = t => {
    show(s, t)
    const angles = []
    scene.traverseVisible(m => { if (m.isMesh) angles.push(m.rotation.z) })
    return angles
  }
  const rest = pose(1)
  s.quarryPulse = true
  assert.equal(pose(1).filter((a, i) => a !== rest[i]).length, 2)
  s.quarryPulse = false
  assert.deepEqual(pose(1), rest)
  s.foldOn = true
  s.surveyOn = true
  const before = pose(1)
  assert.ok(pose(2).some((a, i) => a > before[i]))
})
