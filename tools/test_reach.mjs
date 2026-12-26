import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { pickupTime } from '../src/carryMotion.js'
import { contactTime } from '../src/pickupView.js'
import { snowPlay, radius } from '../src/snowPlay.js'
import { walker } from '../src/walk.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { carryView } = await import('../src/carryHand.js')
const close = (a, b, tolerance = 1e-5) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b)
function rig(aspect) {
  const camera = new T.PerspectiveCamera(73, aspect, .12, 300), view = carryView(camera, new T.Mesh())
  camera.position.set(20, 4, -11)
  camera.rotation.set(-.45, 1.07, 0, 'YXZ')
  camera.updateMatrixWorld()
  const [group] = camera.children, [arm] = group.children
  const draw = (age, at, item = { food: 'dushes', foodLeft: 4 }, reduced = false, pickup = 'reach') => {
    view({ mode: 'walk', season: 3, fling: Infinity, mealAge: Infinity, ...item },
      { lift: age, release: 9, pickup, pickupOrigin: at }, true, 0, reduced)
    camera.updateMatrixWorld(true)
    const hand = group.children.find(child => child.visible && child.userData.wrist)
    const thing = hand.userData.item, wrist = arm.getWorldPosition(new T.Vector3())
    close(hand.localToWorld(hand.userData.wrist.clone()).distanceTo(wrist), 0)
    return { glove: hand.children[0].geometry, item: thing.getWorldPosition(new T.Vector3()), wrist, turn: thing.getWorldQuaternion(new T.Quaternion()), scale: thing.getWorldScale(new T.Vector3()) }
  }
  return { camera, draw }
}

test('a dropped bottle stays in its world pose as the hand approaches and is gripped on its sightline', () => {
  for (const aspect of [16 / 9, 390 / 844]) {
    const { camera, draw } = rig(aspect)
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, .76, 0, 'YXZ'))
    const origin = camera.localToWorld(new T.Vector3(-.37 * aspect, .16, -1.7))
    const at = { ...origin, rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w } }
    const rest = draw(1), start = draw(0, at)
    camera.rotation.y += .04
    for (const frame of [start, draw(.038, at)]) {
      close(frame.item.distanceTo(origin), 0)
      close(frame.turn.angleTo(rotation), 0)
      close(frame.scale.x, 1)
    }
    const mid = draw(contactTime, at), goal = origin.clone().project(camera), projected = mid.item.clone().project(camera)
    close(goal.x, projected.x)
    close(goal.y, projected.y)
    assert.ok(mid.wrist.distanceTo(start.wrist) > .25)
    assert.notEqual(mid.glove, rest.glove)
    assert.equal(draw(.14, at).glove, rest.glove)
    const end = draw(pickupTime, at)
    close(end.item.distanceTo(draw(1).item), 0)
    close(end.scale.x, rest.scale.x)
    close(end.turn.angleTo(draw(1).turn), 0)
  }
})

test('a repeated gather reaches toward the next bunch with a closed hand and respects motion preferences', () => {
  const { camera, draw } = rig(.48), item = { finds: 'berries', berries: 3 }
  const rest = draw(1, null, item)
  const at = camera.localToWorld(new T.Vector3(-.18, .2, -.9))
  const reach = (age, reduced = false) => draw(age, at, item, reduced, 'more')
  close(reach(0).item.distanceTo(rest.item), 0)
  const out = reach(.13)
  assert.equal(out.glove, rest.glove)
  close(out.item.project(camera).x, at.clone().project(camera).x)
  close(reach(.1, true).item.distanceTo(rest.item), 0)
  const behind = camera.localToWorld(new T.Vector3(.1, .1, 1))
  close(draw(.12, behind, item).item.distanceTo(draw(.12, undefined, item).item), 0)
})

test('origins are a snapshot of one successful pickup, including the surface under a scoop', () => {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: .94 }
  const player = walker({ buildings: [], lakes: [] }, s, true, () => 10)
  const play = snowPlay(s, player)
  play.step(0)
  assert.equal(play.use(), 'scoop')
  close(play.pickupOrigin.y, player.snowGround(0, play.pickupOrigin.z) + radius)
  assert.ok(play.pickupOrigin.z < -1)
  const at = { x: 1, y: 2, z: 3 }
  play.takeInHand('berries', 'reach', at)
  at.x = 4
  assert.equal(play.pickupOrigin.x, 1)
  play.step(.4)
  assert.equal(play.pickupOrigin, undefined)
  play.gatherMore(at)
  assert.equal(play.pickupOrigin.x, 4)
  play.takeInHand('berries')
  assert.equal(play.pickupOrigin, undefined)
  play.takeInHand('berries', 'reach', { x: NaN, y: 2, z: 1 })
  assert.equal(play.pickupOrigin, undefined)
})
