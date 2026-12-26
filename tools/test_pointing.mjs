import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { armTime, circlePose, pointLife, pointPlay, pointPose, readPoint, writePoint } from '../src/pointing.js'
import { pointView } from '../src/pointView.js'
import { trailWalker } from '../src/trailWalker.js'

const close = (a, b, by = .011) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`)

test('the circle closes on its spot and the arm outlasts it only by a glance', () => {
  let last = Infinity
  for (let age = 0; age < .5; age += .02) {
    const { radius } = circlePose(age)
    assert.ok(radius < last && radius >= 1)
    last = radius
  }
  assert.ok(circlePose(0).radius > 4)
  assert.deepEqual(circlePose(1.5), { radius: 1, opacity: 1 })
  assert.ok(circlePose(pointLife - .1).opacity < .2)
  assert.equal(circlePose(pointLife), null)
  assert.equal(pointPose(0), 0)
  assert.equal(pointPose(1), 1)
  assert.equal(pointPose(armTime), 0)
  assert.equal(pointPose(undefined), 0)
  // With reduced motion nothing closes or swings.
  assert.deepEqual(circlePose(0, true), { radius: 1, opacity: 1 })
  assert.equal(pointPose(0, true), 1)
})

test('only a plain place in the world is accepted from friends', () => {
  assert.deepEqual(readPoint(writePoint({ x: 1204.9712, y: -3.456, z: -88 })), { x: 1204.97, y: -3.46, z: -88 })
  for (const text of ['', '1 2', '1 2 3 4', 'NaN 2 3', '1e3 2 3', '1 2 Infinity', '99999 2 3', '1 -900 3', '{"x":1}', ' 1 2 3'])
    assert.equal(readPoint(text), undefined, text)
})

function world({ distance = 10, way = { x: 0, y: 0, z: -1 }, water, ...more } = {}) {
  const s = { mode: 'walk' }, sent = [], seen = { distance, way }
  const play = pointPlay({
    s, player: { waterAt: () => water && { level: water } }, send: at => sent.push(at),
    sight: aim => ({ from: { x: 5, y: 20, z: 7 }, aim: seen.aim = aim, ...seen }), ...more,
  })
  return { s, play, sent, seen }
}

test('pointing marks what is seen, the sky and the top of the water', () => {
  const wall = world()
  assert.ok(wall.play.point({ x: 30, y: 40 }))
  assert.deepEqual(wall.seen.aim, { x: 30, y: 40 })
  assert.deepEqual(wall.sent, [{ x: 5, y: 20, z: -3 }])
  assert.equal(wall.play.marks.length, 1)
  const sky = world({ distance: Infinity, way: { x: 0, y: .6, z: -.8 } })
  assert.ok(sky.play.point())
  assert.deepEqual(sky.sent, [{ x: 5, y: 260, z: -313 }])
  // A lake bed 10 m down the line of sight, under water that starts half way.
  const lake = world({ way: { x: 0, y: -.6, z: -.8 }, water: 17 })
  assert.ok(lake.play.point())
  assert.deepEqual(lake.sent, [{ x: 5, y: 17, z: 3 }])
})

test('the click already checked visibility, friends and a new viewpoint need their own check', () => {
  const { play } = world()
  const camera = new T.PerspectiveCamera()
  camera.position.set(5, 20, 7)
  let checks = 0
  const view = pointView(new T.Scene(), camera, () => { checks++; return 1 })
  assert.ok(play.point())
  view.look(play.marks)
  play.step(.5)
  view.look(play.marks)
  assert.equal(checks, 0)
  camera.position.x += .3
  view.look(play.marks)
  assert.equal(checks, 1)
  assert.ok(play.marks[0].behind)
  play.receive({ x: 0, y: 20, z: -5 }, 1)
  view.look(play.marks)
  assert.equal(checks, 2)
  assert.ok(play.marks[1].behind)
})

test('each click moves the one circle, which goes by itself', () => {
  const { s, play, sent, seen } = world()
  assert.ok(play.point())
  assert.equal(play.point(), false, 'twice within a moment')
  play.step(.2)
  seen.distance = 4
  assert.ok(play.point())
  assert.equal(play.marks.length, 1)
  close(play.marks[0].z, 3)
  assert.equal(sent.length, 2)
  for (let i = 0; i < 31; i++) assert.ok(play.step(.1) || i === 30)
  assert.deepEqual(play.marks, [])
  assert.equal(play.step(.1), false)
  s.mode = 'map'
  assert.equal(play.point(), false)
})

test('friends keep a circle each, and it leaves with them', () => {
  const { play } = world()
  play.receive({ x: 1, y: 2, z: 3 }, 1)
  play.receive({ x: 4, y: 5, z: 6 }, 2)
  play.receive({ x: 7, y: 8, z: 9 }, 1)
  play.step(1)
  assert.deepEqual(play.marks.map(m => [m.who, m.x]), [[1, 7], [2, 4]])
  assert.deepEqual(play.arm(1), { x: 7, y: 8, z: 9, lift: 1 })
  assert.equal(play.arm(3), null)
  play.forget(1)
  assert.equal(play.arm(1), null)
  assert.equal(play.marks.length, 1)
})

test('your own arm gives way to whatever else the hands are doing', () => {
  const { s, play } = world()
  play.point()
  play.step(1)
  assert.equal(play.hand.lift, 1)
  for (const [key, value] of Object.entries({ rocket: true, food: 'apple', snowball: true, wave: {}, binoculars: {} })) {
    s[key] = value
    assert.equal(play.hand, null, key)
    delete s[key]
  }
  assert.ok(play.hand)
})

const paint = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true })
test('a friend’s arm and finger run towards the spot, but not behind their back', t => {
  const before = globalThis.document
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
  const still = { x: 30, y: 4, z: -12, yaw: .7, pitch: 0, crouch: 0, depth: 0 }
  const forward = new T.Vector3(-Math.sin(still.yaw), 0, -Math.cos(still.yaw)), right = new T.Vector3(-forward.z, 0, forward.x)
  function pose(target, change = {}, lift = 1) {
    const avatar = trailWalker(true)
    for (let i = 0; i < 3; i++) avatar.update({ ...still, ...change }, .1, 1, null, true, null, 0, target && { x: target.x, y: target.y, z: target.z, lift })
    avatar.root.updateWorldMatrix(true, true)
    const fores = [], hands = []
    avatar.root.traverse(o => {
      if (o.position.y === -.299) fores.push(o)
      if (o.name === 'pointing hand') hands.push(o)
    })
    const fore = fores.find(f => f.parent.position.x > 0)
    return { fore, shoulder: fore.parent.getWorldPosition(new T.Vector3()), wrist: fore.localToWorld(new T.Vector3(0, -.3, 0)),
      finger: hands[0]?.visible ? new T.Vector3(0, 1, 0).transformDirection(hands[0].matrixWorld) : null }
  }
  const from = new T.Vector3(still.x, still.y + 1.4, still.z)
  const spots = { ahead: [1, 0, 0], left: [.4, -1, 0], right: [.1, 1, 0], 'at the sky': [.5, .1, 2], 'at the ground': [1, .2, -.9] }
  for (const change of [{}, { crouch: .67 }, { seatYaw: still.yaw }, { swimming: true, depth: 1 }]) for (const [name, [ahead, side, up]] of Object.entries(spots)) {
    const target = from.clone().addScaledVector(forward, 9 * ahead).addScaledVector(right, 9 * side).add(new T.Vector3(0, 9 * up, 0))
    const { shoulder, wrist, finger, fore } = pose(target, change), way = target.clone().sub(shoulder).normalize()
    const label = `${name} ${JSON.stringify(change)}`
    assert.ok(wrist.clone().sub(shoulder).normalize().dot(way) > .995, label)
    assert.ok(finger?.dot(way) > .995, label)
    assert.ok(wrist.distanceTo(shoulder) > .55, label)
    assert.ok(fore.quaternion.angleTo(new T.Quaternion()) < .7, label)
  }
  const behind = from.clone().addScaledVector(forward, -9)
  assert.equal(pose(behind).finger, null)
  assert.equal(pose(null).finger, null)
  const ahead = from.clone().addScaledVector(forward, 9)
  for (const change of [{ snowball: true }, { rocket: true }, { climbing: true }]) assert.equal(pose(ahead, change).finger, null, JSON.stringify(change))
  // Half way up, the wrist is between hanging and pointing.
  const heights = [0, .5, 1].map(lift => pose(ahead, {}, lift).wrist.y)
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2], `${heights}`)
})
