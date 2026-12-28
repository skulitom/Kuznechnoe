import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { cans } from '../src/sprayPlan.js'
import { pointView } from '../src/pointView.js'
import { leavesAt, swingTime } from '../src/throwPose.js'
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
  const draw = (age, at, item = { food: 'dushes', foodLeft: 4 }, reduced = false, pickup = 'reach', pointing) => {
    view({ mode: 'walk', season: 3, fling: Infinity, mealAge: Infinity, ...item },
      { lift: age, release: 9, pickup, pickupOrigin: at }, true, 0, reduced, pointing)
    camera.updateMatrixWorld(true)
    const hand = group.children.find(child => child.visible && child.userData.wrist)
    const thing = hand.userData.item, wrist = arm.getWorldPosition(new T.Vector3())
    close(hand.localToWorld(hand.userData.wrist.clone()).distanceTo(wrist), 0)
    return { glove: hand.children[0].geometry, item: thing.getWorldPosition(new T.Vector3()), wrist, turn: thing.getWorldQuaternion(new T.Quaternion()), scale: thing.getWorldScale(new T.Vector3()) }
  }
  return { camera, view, group, arm, draw }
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
    for (const t of [.09, .105, contactTime]) {
      const frame = draw(t, at)
      close(frame.turn.angleTo(rotation), 0)
      // The model moves into arm's reach but its apparent size stays put.
      const depth = v => -camera.worldToLocal(v.clone()).z
      close(frame.scale.x / depth(frame.item), 1 / depth(origin))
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

test('picking up a bottle end-on keeps the sleeve continuous and turns without flipping', () => {
  const item = { food: 'nikola', foodLeft: 6 }
  for (const aspect of [16 / 9, .46]) {
    const { camera, draw, arm } = rig(aspect), upper = arm.children[1]
    const rest = draw(1, null, item)
    for (const angle of [.72, 3.2, 3.34, 4.68]) {
      const rotation = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, angle + camera.rotation.y, 0, 'YXZ'))
      const at = { ...camera.localToWorld(new T.Vector3(-.22 * aspect, -.1, -1.7)), rotation }
      let prev = draw(contactTime, at, item)
      close(prev.turn.angleTo(rotation), 0)
      const end = upper.localToWorld(new T.Vector3(0, -upper.geometry.parameters.height / 2, 0))
      assert.ok(camera.worldToLocal(end).z >= -camera.near)
      for (let n = 1; n <= 62; ++n) {
        const next = draw(contactTime + n / 250, at, item)
        assert.ok(next.turn.angleTo(prev.turn) < .15)
        prev = next
      }
      draw(.17, at, item)
      const interrupted = draw(1, null, item)
      close(interrupted.turn.angleTo(rest.turn), 0)
      close(interrupted.item.distanceTo(rest.item), 0)
      close(upper.scale.y, 1)
    }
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

test('material contact follows the fingers once, or sounds immediately with reduced motion', () => {
  const state = { mode: 'walk', season: 1 }
  const heard = []
  const lift = (play, id) => {
    play.takeInHand(id, 'reach', { x: 0, y: 1, z: -1 })
    play.onGrip(() => heard.push(id))
  }
  const play = snowPlay(state, {})
  lift(play, 'pepsi')
  play.step(contactTime - .001)
  assert.deepEqual(heard, [])
  play.step(.01)
  play.step(1)
  assert.deepEqual(heard, ['pepsi'])
  lift(play, 'baikal')
  play.takeInHand('pistolet')
  play.step(.4)
  assert.deepEqual(heard, ['pepsi'])
  lift(play, 'goroshek')
  play.step(.6)
  assert.deepEqual(heard, ['pepsi', 'goroshek'])
  lift(snowPlay(state, {}, undefined, true), 'chips-crab')
  assert.deepEqual(heard, ['pepsi', 'goroshek', 'chips-crab'])
})

test('origins are a snapshot of one successful pickup, including the surface under a scoop', () => {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: .94 }
  const snowDepth = Object.assign(() => .14, { surface: () => 10.14 })
  const player = walker({ buildings: [], lakes: [] }, s, true, () => 10, undefined, [], undefined, { snowDepth })
  const play = snowPlay(s, player)
  play.step(0)
  assert.equal(play.use(), 'scoop')
  close(play.pickupOrigin.y, player.snowTop(0, play.pickupOrigin.z) + radius)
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

test('pointing matches the first frame of ordinary grips, binoculars, valves, triggers and flicks', () => {
  for (const aspect of [16 / 9, 390 / 844]) for (const item of [
    { food: 'dushes', foodLeft: 4 }, { snowball: true }, { lens: true }, { can: cans[0].id },
    { finds: 'burs', burs: 2, burThrow: Infinity }, { food: 'pistolet', foodLeft: 1 },
  ]) {
    const { camera, view, arm, draw, group } = rig(aspect)
    const points = pointView(new T.Scene(), camera), at = camera.localToWorld(new T.Vector3(-.33 * aspect, .15, -1.5))
    const mark = { ...at, who: 'me', age: .4 }
    points.draw([mark], 0, 844, { ...at, lift: 1 }, .4)
    const { sleeve } = points
    const wrist = sleeve.getWorldPosition(new T.Vector3()), turn = sleeve.getWorldQuaternion(new T.Quaternion())
    const start = draw(0, at, item, false, 'reach', sleeve)
    close(start.wrist.distanceTo(wrist), 0)
    if (item.food === 'dushes') close(start.item.distanceTo(at), 0)
    close(arm.getWorldQuaternion(new T.Quaternion()).angleTo(turn), 0)
    const hand = group.children.find(child => child.visible && child.userData.item)
    const vertex = (mesh, i) => mesh.localToWorld(new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, i))
    const glove = item.lens ? hand.children[1].children[0] : hand.children[0]
    for (let i = 0; i < glove.geometry.attributes.position.count; i += 43) {
      close(vertex(sleeve.children[0], i).distanceTo(vertex(glove, i)), 0)
    }
    assert.equal(view.occupied(), true)
    points.draw([mark], 0, 844, null, .42)
    assert.equal(sleeve.visible, false)
    assert.equal(points.group.children[0].visible, true)
    const next = draw(.01, at, item)
    assert.ok(next.wrist.distanceTo(wrist) < .02)
    if (item.food === 'dushes') close(next.item.distanceTo(at), 0)
    if (item.can) {
      draw(.035, at, { ...item, spraying: true, canReach: 1 })
      const pressed = camera.userData.nozzle.clone()
      draw(1, null, { ...item, spraying: true, canReach: 1 })
      close(camera.userData.nozzle.distanceTo(pressed), 0)
    }
    draw(1, null, item)
    assert.equal(glove.geometry, glove.userData.base)
  }
})

test('throwing during a scoop starts at the current wrist and meets the actual flight at release', () => {
  for (const age of [.01, .05, .14, .22]) {
    const { camera, group, arm, view } = rig(.46)
    const at = camera.localToWorld(new T.Vector3(-.23, -.25, -1.7))
    const sample = release => {
      view({ snowball: release < 0, flung: 1, fling: Infinity },
        { lift: age + Math.max(0, release), pickup: 'scoop', pickupOrigin: at, release: release < 0 ? 9 : release }, true, 0, false)
      camera.updateMatrixWorld(true)
      return arm.getWorldPosition(new T.Vector3())
    }
    close(sample(-1).distanceTo(sample(0)), 0)
    const t = leavesAt('arm', 1), exact = new T.Group()
    view.releasePose(exact, t)
    sample(t - .0001)
    const snow = group.children.find(child => child.visible && child.userData.item)
    close(snow.userData.item.scale.x, 1, .001)
    sample(t)
    close(group.position.distanceTo(exact.position), 0)
    close(group.quaternion.angleTo(exact.quaternion), 0)
    assert.equal(view.occupied(), true)
    sample(swingTime)
    assert.equal(view.occupied(), false)
  }
})

test('manual swaps change grips below the screen and stowing ends with a free hand', () => {
  for (const aspect of [16 / 9, .46]) {
    const { camera, group, view, draw } = rig(aspect)
    const rest = draw(1), snack = { food: 'mishka', foodLeft: 3 }
    const before = draw(0, null, snack, false, 'swap')
    close(before.wrist.distanceTo(rest.wrist), 0)
    const low = draw(.106, null, snack, false, 'swap')
    assert.equal(low.glove, rest.glove)
    assert.ok(low.item.project(camera).y < -1)
    const change = draw(contactTime, null, snack, false, 'swap')
    assert.notEqual(change.glove, rest.glove)
    assert.ok(change.item.project(camera).y < -1)
    draw(pickupTime, null, snack, false, 'swap')
    const height = group.position.y
    const stow = (lift, reduced = false) => view({}, { pickup: 'stow', lift, release: 9 }, true, 0, reduced)
    stow(0)
    close(group.position.y, height)
    stow(.065)
    assert.ok(group.position.y < height)
    assert.equal(view.occupied(), true)
    stow(.14)
    assert.equal(view.occupied(), false)
    draw(1)
    stow(0, true)
    assert.equal(view.occupied(), false)
  }
})
