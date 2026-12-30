import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play as setGame } from '../src/gameMode.js'
import { armTime, circlePose, pointLife, pointPlay, pointPose, readPoint, writePoint } from '../src/pointing.js'
import { sightline } from '../src/sightline.js'
import { pointView } from '../src/pointView.js'
import { carryHand } from '../src/carryHand.js'
import { openHand } from '../src/wave.js'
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

test('laser points have just two explicit suffixes and one stow command', () => {
  for (const grade of [1, 2]) {
    const at = { x: 1.25, y: -2, z: 3, grade }
    assert.equal(writePoint(at), '1.25 -2 3 beam' + grade)
    assert.deepEqual(readPoint(writePoint(at)), at)
  }
  assert.equal(writePoint({ x: 1, y: 2, z: 3, grade: 0 }), '1 2 3')
  assert.deepEqual(readPoint(writePoint({ grade: 0 })), { grade: 0 })
  for (const suffix of ['beam', 'beam0', 'beam3', 'beam-1', 'beam01', 'beam1.0', 'beam1 ', 'beam2 beam1', 'BEAM1'])
    assert.equal(readPoint('1 2 3 ' + suffix), undefined, suffix)
  for (const text of ['beam1', 'beam0 ', 'beam0 1 2 3', '1 2 3beam2', '99999 1 2 beam2'])
    assert.equal(readPoint(text), undefined, text)
})

function world({ distance = 10, way = { x: 0, y: 0, z: -1 }, water, surface = 20, ...more } = {}) {
  const s = { mode: 'walk' }, sent = [], seen = { distance, way }
  const play = pointPlay({
    s, player: { waterAt: () => water && { level: water }, surface: () => surface }, send: at => sent.push(at),
    sight: aim => ({ from: { x: 5, y: 20, z: 7 }, aim: seen.aim = aim, ...seen }), ...more,
  })
  return { s, play, sent, seen }
}

test('a laser needs dry ground within the crafted pointer’s range', () => {
  for (const [grade, range] of [[1, 12], [2, 24]]) {
    const atEdge = world({ distance: range, surface: 19.55 })
    assert.ok(atEdge.play.point(undefined, grade))
    assert.deepEqual(atEdge.sent, [{ x: 5, y: 20, z: 7 - range, grade }])
    for (const [setup, reason] of [
      [{ distance: range + .01 }, 'range'], [{ distance: Infinity }, 'ground'],
      [{ distance: NaN }, 'ground'], [{ distance: null }, 'ground'], [{ distance: -1 }, 'ground'],
      [{ water: 20 }, 'ground'], [{ surface: NaN }, 'ground'],
      [{ surface: 19.54 }, 'ground'], [{ surface: 20.46 }, 'ground'],
    ]) {
      const missed = [], { play, sent } = world({ ...setup, miss: why => missed.push(why) })
      assert.equal(play.point(undefined, grade), false)
      assert.deepEqual(missed, [reason])
      assert.deepEqual(play.lasers, [])
      assert.deepEqual(sent, [])
    }
  }
})

test('a centimetre-rounded laser cannot slip across a shoreline locally or on a friend’s walk', () => {
  const missed = [], { play, sent } = world({
    distance: 9.997,
    player: { waterAt: (_, z) => z <= -3, surface: () => 20 },
    miss: why => missed.push(why),
  })
  assert.equal(play.point(null, 1), false)
  assert.deepEqual(sent, [])
  play.receive({ x: 5, y: 20, z: -3, grade: 2 }, 1)
  play.receive({ x: 5, y: 23, z: 1, grade: 2 }, 1)
  assert.deepEqual(play.lasers, [])
  assert.deepEqual(missed, ['ground'], 'only a local miss prompts the player')
})

test('a physical dot is visible without projections and keeps one target for cats until redirected or expired', t => {
  setGame('tuesday')
  t.after(() => setGame('explore'))
  const { play, sent, seen } = world()
  play.receive({ x: 5, y: 20, z: 6 }, 1)
  play.receive({ x: 5, y: 20, z: 2, grade: 2 }, 2)
  assert.ok(play.point(null, 1))
  const [theirs, mine] = play.lasers
  assert.deepEqual(mine, { ...sent[0], who: 'me', age: 0 })
  assert.deepEqual(theirs, { x: 5, y: 20, z: 2, grade: 2, who: 2, age: 0 })
  assert.deepEqual(play.status().marks, [{ x: 5, y: 20, z: 2, grade: 2, who: 2 }, { ...sent[0], who: 'me' }])
  play.step(7.8)
  assert.equal(play.lasers[1], mine)
  assert.equal(mine.age, 7.8)
  assert.equal(play.hand.grade, 1)
  close(play.hand.lift, .5)
  assert.equal(play.arm(2).grade, 2)
  assert.equal(play.arm(2).lift, 1)
  play.step(.2)
  assert.equal(play.hand, null)
  assert.deepEqual(play.marks, [theirs])
  assert.equal(play.lasers[0], theirs)
  play.step(6)
  assert.deepEqual(play.lasers, [])
  assert.equal(play.arm(2), null)
  assert.ok(play.point(null, 2))
  const previous = play.lasers[0]
  play.step(.2)
  seen.distance = 18
  assert.ok(play.point(null, 2))
  assert.equal(play.lasers.length, 1)
  assert.notEqual(play.lasers[0], previous)
  assert.equal(play.lasers[0].z, -11)
  assert.equal(play.hand.lift, 1)
})

test('stowing clears only the sender’s laser and does not remove a newer circle', () => {
  for (const how of ['cancel', 'pickup']) {
    const a = world(), b = world()
    a.play.point(null, 1)
    b.play.receive(a.sent[0], 2)
    b.play.point(null, 2)
    if (how === 'cancel') a.play.cancel()
    else {
      a.s.food = 'apple'
      a.play.step(.1)
    }
    assert.deepEqual(a.play.lasers, [])
    assert.deepEqual(a.sent[1], { grade: 0 })
    a.play.cancel()
    assert.equal(a.sent.length, 2)
    b.play.receive(a.sent[1], 2)
    assert.deepEqual(b.play.lasers.map(m => m.who), ['me'])
    b.play.receive({ x: 2, y: 7, z: 3 }, 2)
    b.play.receive(a.sent[1], 2)
    assert.deepEqual(b.play.marks.map(m => m.who), ['me', 2])
    b.play.receive(a.sent[0], 2)
    b.play.forget(2)
    assert.deepEqual(b.play.lasers.map(m => m.who), ['me'])
  }
})

test('an outstanding laser read follows the current empty hand and walk', async () => {
  for (const how of ['success', 'cancel', 'pickup', 'returned', 'map', 'range', 'sky']) {
    const depth = Promise.withResolvers(), missed = []
    const { play, sent, s } = world({ distance: depth.promise, miss: why => missed.push(why) })
    assert.ok(play.point(null, 2))
    play.step(.1)
    assert.equal(play.hand.grade, 2)
    assert.deepEqual(play.lasers, [])
    if (how === 'cancel') play.cancel()
    if (how === 'map') s.mode = 'map'
    if (how === 'pickup' || how === 'returned') s.food = 'apple'
    if (how === 'returned') { play.step(.1); s.food = null }
    if (how === 'range') Object.assign(s, { x: 35, z: 7 })
    depth.resolve(how === 'sky' ? Infinity : 10)
    await depth.promise
    assert.deepEqual(missed, how === 'sky' ? ['ground'] : how === 'range' ? ['range'] : [], how)
    assert.equal(sent.length, +(how === 'success'), how)
    assert.equal(play.lasers.length, sent.length)
    if (how === 'success') {
      assert.equal(play.hand.grade, 2)
      close(play.hand.lift, pointPose(.1))
    }
  }
})

test('a laser glint uses scene depth without extra visibility reads and leaves the normal glove and circle intact', () => {
  const camera = new T.PerspectiveCamera(), { play } = world()
  camera.position.set(5, 20, 7)
  const view = pointView(new T.Scene(), camera, () => assert.fail('extra depth read'))
  const hand = view.sleeve.children[0], ring = view.group.children[0]
  for (const grade of [1, 2]) {
    play.point(null, grade)
    play.step(5)
    view.draw(play.marks, 0, 720, play.hand, 5)
    view.look(play.marks)
    assert.ok(hand.userData.laser.visible)
    assert.ok(!ring.visible)
    const [dot] = view.group.children.filter(o => o.visible)
    assert.ok(dot.material.depthTest)
    assert.ok(!dot.material.depthWrite)
    assert.ok(dot.scale.x < .3)
    close(dot.position.z, -3)
  }
  play.point()
  play.step(.3)
  view.draw(play.marks, 0, 720, play.hand, 6)
  assert.deepEqual(view.group.children.filter(o => o.visible), [ring])
  assert.ok(!ring.material.depthTest)
  assert.ok(!hand.userData.laser.visible)
})

test('the viewer controls projections while both walkers can point and see each other’s arms', t => {
  setGame('tuesday')
  t.after(() => setGame('explore'))
  const a = world(), b = world()
  b.s.neural = true
  assert.ok(a.play.point())
  assert.ok(b.play.point())
  assert.deepEqual(a.sent, [{ x: 5, y: 20, z: -3 }])
  b.play.receive(a.sent[0], 0)
  a.play.receive(b.sent[0], 1)
  for (const viewer of [a, b]) {
    viewer.play.step(.4)
    assert.equal(viewer.play.hand.lift, 1)
    assert.equal(viewer.play.arm(viewer === a ? 1 : 0).lift, 1)
  }
  assert.deepEqual(a.play.marks, [])
  assert.deepEqual(a.play.status(), { marks: [] })
  assert.deepEqual(b.play.marks.map(m => m.who), ['me', 0])
  assert.deepEqual(b.play.status().marks, [{ ...b.sent[0], who: 'me' }, { ...a.sent[0], who: 0 }])
  a.s.neural = true
  assert.deepEqual(a.play.marks.map(m => m.who), ['me', 1])
  for (const value of [false, 'true', 1]) {
    b.s.neural = value
    assert.deepEqual(b.play.marks, [])
    assert.deepEqual(b.play.status().marks, [])
  }
  b.play.step(pointLife)
  b.s.neural = true
  assert.deepEqual(b.play.marks, [], 'hidden gestures still expire')
})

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

function depthView() {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), mirror = new T.Mesh()
  const pending = [], original = {}, calls = []
  let target = original, bound = null
  const gl = {
    canvas: new EventTarget(), isContextLost: () => false,
    ALREADY_SIGNALED: 1, TIMEOUT_EXPIRED: 2, WAIT_FAILED: 3,
    createBuffer: () => ({}),
    bindBuffer(type, buffer) { bound = buffer },
    bufferData(type, size) { bound.bytes = new Uint8Array(size) },
    readPixels(x, y, w, h, format, type, offset) {
      assert.notEqual(target, original)
      assert.deepEqual([x, y, w, h, offset], [0, 0, 1, 1, 0])
      pending.push(bound)
    },
    fenceSync: () => pending.at(-1),
    flush() {},
    clientWaitSync(mark) { calls.push('wait'); return mark.state ?? gl.TIMEOUT_EXPIRED },
    getBufferSubData(type, offset, data) { calls.push('read'); data.set(bound.bytes) },
    deleteSync() { calls.push('delete sync') },
    deleteBuffer() { calls.push('delete buffer') },
  }
  const renderer = {
    getContext: () => gl,
    shadowMap: { needsUpdate: true },
    getRenderTarget: () => target,
    setRenderTarget: next => { target = next },
    initRenderTarget() {}, compile() {},
    render() {
      assert.ok(!camera.visible && !mirror.visible)
      assert.equal(renderer.shadowMap.needsUpdate, false)
    },
  }
  const read = sightline(renderer, scene, camera, { hidden: [mirror] })
  const restored = () => {
    assert.equal(bound, null)
    assert.equal(target, original)
    assert.ok(camera.visible && mirror.visible && renderer.shadowMap.needsUpdate)
  }
  return { gl, pending, calls, read, camera, restored }
}

test('depth reads return the renderer to the walk immediately and keep independent pixels', async () => {
  const { gl, pending, calls, read, camera, restored } = depthView()
  read.prepare(new T.PerspectiveCamera())
  assert.equal(pending.length, 0, 'preparing a view never asks for its depth')
  restored()
  const first = read(camera.position, new T.Vector3(0, 1, 0))
  restored()
  const second = read(camera.position, new T.Vector3(0, 0, -1))
  restored()
  pending[1].bytes.set([128, 0, 0])
  pending[1].state = gl.ALREADY_SIGNALED
  close(await second, .24)
  pending[0].state = gl.ALREADY_SIGNALED
  close(await first, .12)
  restored()
  assert.equal(calls.filter(c => c === 'delete buffer').length, 2)
})

test('a reset cancels outstanding sightlines without reading or deleting old pixels', async () => {
  const { gl, pending, calls, read, camera, restored } = depthView()
  const click = () => read(camera.position, new T.Vector3(0, 0, -1))
  const first = click(), next = click()
  gl.isContextLost = () => true
  gl.canvas.dispatchEvent(new Event('webglcontextlost'))
  const lost = click()
  gl.isContextLost = () => false
  gl.canvas.dispatchEvent(new Event('webglcontextrestored'))
  assert.deepEqual(await Promise.all([first, next, lost]), [null, null, null])
  assert.equal(pending.length, 2)
  assert.deepEqual(calls, [])
  const failed = click()
  pending[2].state = gl.WAIT_FAILED
  assert.equal(await failed, null)
  assert.deepEqual(calls, ['wait', 'delete sync', 'delete buffer'])
  const fresh = click()
  pending[3].state = gl.ALREADY_SIGNALED
  close(await fresh, .12)
  restored()
})

test('a click is accepted while depth is pending and shared once the spot is known', async () => {
  const depth = Promise.withResolvers()
  const { play, sent } = world({ distance: depth.promise, way: { x: 0, y: -.6, z: -.8 }, water: 17 })
  assert.equal(play.point(), true)
  assert.ok(play.step(.1))
  const { lift } = play.hand
  assert.ok(lift > 0 && lift < 1, 'start the gesture without waiting for the marker')
  assert.equal(play.point(), false)
  assert.deepEqual(play.marks, [])
  assert.deepEqual(sent, [])
  depth.resolve(10)
  await depth.promise
  assert.deepEqual(sent, [{ x: 5, y: 17, z: 3 }])
  assert.equal(play.marks.length, 1)
  assert.deepEqual(play.marks[0].seen, { x: 5, y: 20, z: 7 })
  assert.deepEqual(play.hand, { x: 5, y: 17, z: 3, lift }, 'continue the gesture without a second lift')
})

test('a newer click wins even if its depth arrives first and outstanding reads stay bounded', async () => {
  const slow = Promise.withResolvers(), fast = Promise.withResolvers()
  const { play, sent, seen } = world({ distance: slow.promise })
  assert.ok(play.point())
  play.step(.12)
  seen.distance = fast.promise
  assert.ok(play.point())
  play.step(.12)
  assert.equal(play.point(), false)
  fast.resolve(4)
  await fast.promise
  slow.resolve(10)
  await slow.promise
  assert.deepEqual(sent, [{ x: 5, y: 20, z: 3 }])
  assert.equal(play.marks[0].z, 3)
  seen.distance = 5
  assert.ok(play.point(), 'cooldown starts at the click')
})

test('a cleared or abandoned click and a failed depth read never leave a circle', async () => {
  for (const how of ['clear', 'leave', 'return', 'cancel', 'expired', 'missing', 'reject']) {
    const depth = Promise.withResolvers()
    const { play, sent, s } = world({ distance: depth.promise })
    assert.ok(play.point())
    if (how === 'clear') play.clear()
    if (how === 'cancel') play.cancel()
    if (how === 'expired') play.step(pointLife)
    if (how === 'leave' || how === 'return') s.mode = 'map'
    if (how === 'return') {
      play.step(.1)
      s.mode = 'walk'
    }
    if (how === 'reject') depth.reject(new Error('read failed'))
    else depth.resolve(how === 'missing' ? null : 10)
    await depth.promise.catch(() => {})
    assert.deepEqual(sent, [], how)
    assert.deepEqual(play.marks, [], how)
  }
})

test('the click already checked visibility, friends and a new viewpoint need their own check', async () => {
  const { play } = world()
  const camera = new T.PerspectiveCamera()
  camera.position.set(5, 20, 7)
  const checks = []
  const view = pointView(new T.Scene(), camera, () => {
    const read = Promise.withResolvers()
    checks.push(read)
    return read.promise
  })
  function frame() {
    camera.updateMatrixWorld()
    view.look(play.marks)
  }
  assert.ok(play.point())
  frame()
  play.step(.5)
  frame()
  assert.equal(checks.length, 0)
  camera.position.x += .3
  frame()
  assert.equal(checks.length, 1)
  checks[0].resolve(1)
  await Promise.resolve()
  assert.ok(play.marks[0].behind)
  play.receive({ x: 5, y: 20, z: -5 }, 1)
  frame()
  assert.equal(checks.length, 2)
  play.step(.6)
  camera.position.x += .3
  frame()
  assert.equal(checks.length, 2, 'wait for the previous read even after moving')
  checks[1].resolve(1)
  await Promise.resolve()
  assert.ok(!play.marks[1].behind, 'ignore a late result for a previous viewpoint')
  frame()
  assert.equal(checks.length, 3, 'only one read when both are due')
  checks[2].resolve(Infinity)
  await Promise.resolve()
  assert.ok(!play.marks[0].behind)
  frame()
  checks[3].resolve(1)
  await Promise.resolve()
  assert.ok(play.marks[1].behind)
})

test('offscreen circles cost no depth checks and a failed read can be retried', async () => {
  const { play } = world()
  const camera = new T.PerspectiveCamera()
  let calls = 0
  const view = pointView(new T.Scene(), camera, async () => {
    if (++calls === 1) throw Error('read failed')
    return 1
  })
  play.receive({ x: 0, y: 0, z: 5 }, 1)
  play.receive({ x: 5, y: 0, z: -1 }, 2)
  view.look(play.marks)
  assert.equal(calls, 0)
  camera.lookAt(0, 0, 5)
  camera.updateMatrixWorld()
  view.look(play.marks)
  await Promise.resolve()
  view.look(play.marks)
  assert.equal(calls, 1)
  play.step(.5)
  view.look(play.marks)
  await Promise.resolve()
  assert.equal(calls, 2)
  assert.ok(play.marks[0].behind)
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

test('redirecting the arm keeps its lift through a delayed hit and a second click', async () => {
  const { play, seen } = world()
  play.point()
  play.step(.4)
  const read = Promise.withResolvers()
  seen.distance = read.promise
  assert.ok(play.point())
  assert.equal(play.hand.lift, 1)
  read.resolve(2)
  await read.promise
  assert.equal(play.hand.lift, 1)
  play.step(armTime - .4)
  const before = play.hand.lift
  assert.ok(before > 0 && before < 1)
  seen.distance = 3
  play.point()
  close(play.hand.lift, before)
})

test('pointing and waving use the carrying glove, with one straight finger for pointing', () => {
  const [held] = carryHand('ball').children, point = openHand(true), wave = openHand()
  for (const gesture of [point, wave]) {
    assert.equal(gesture.material, held.material)
    assert.deepEqual(gesture.geometry.userData.fingers.map(f => f.radius), held.geometry.userData.fingers.map(f => f.radius))
  }
  assert.equal(openHand(true).geometry, point.geometry, 'reuse the glove between players')
  const [index, ...curled] = point.geometry.userData.fingers
  const tip = index.curve.getPoint(1)
  for (const finger of curled) assert.ok(finger.curve.getPoint(1).y < tip.y - .07)
  const thumb = curled.at(-1), middle = curled[0]
  const contact = Math.min(...middle.curve.getPoints(40).map(p => p.distanceTo(thumb.curve.getPoint(1))))
  close(contact, thumb.radius + middle.radius, .003)
  for (const finger of wave.geometry.userData.fingers.slice(0, 4)) assert.ok(finger.curve.getPoint(1).y > .14)
})

test('the index lines up with the ring even on a wide tap or a zoomed phone', () => {
  for (const [width, height, fov] of [[1280, 720, 74], [844, 390, 90], [390, 844, 70], [390, 844, 12]]) {
    const camera = new T.PerspectiveCamera(fov, width / height, .12, 500)
    camera.position.set(2, 1, 0)
    camera.rotation.set(.2, -.8, .04)
    const view = pointView(new T.Scene(), camera)
    const [sleeve] = camera.children, [hand] = sleeve.children
    const [index] = hand.geometry.userData.fingers
    const screen = p => p.project(camera).multiply(new T.Vector3(width / 2, height / 2, 0))
    for (const [u, v] of [[0, 0], [-.85, .7], [.7, -.2], [.3, .8]]) {
      const point = camera.localToWorld(new T.Vector3(35 * u / camera.projectionMatrix.elements[0], 35 * v / camera.projectionMatrix.elements[5], -35))
      const aim = { ...point, who: 'me', age: .65, lift: 1 }
      view.draw([aim], 0, height, aim, 2)
      assert.ok(sleeve.visible)
      const base = screen(hand.localToWorld(index.curve.points[1].clone()))
      const tip = screen(hand.localToWorld(index.curve.getPoint(1).addScaledVector(index.curve.getTangent(1), index.radius)))
      const target = screen(point)
      assert.ok(tip.distanceTo(base) > 7, 'visible index')
      assert.ok(tip.distanceTo(target) > 13, 'tip stays clear of the ring')
      assert.ok(tip.clone().sub(base).normalize().dot(target.sub(tip).normalize()) > .999)
      const ring = view.group.children[0]
      close(ring.scale.x / 4.6 * camera.projectionMatrix.elements[5] * height / (2 * 35), 13)
      assert.ok(hand.quaternion.angleTo(new T.Quaternion()) > .05)
    }
    view.draw([], 0, height, { ...camera.localToWorld(new T.Vector3(0, 0, 1)), lift: 1 }, 3)
    assert.ok(!sleeve.visible)
  }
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

test('a pickup ends the pointing gesture but keeps both circles and the other arm', () => {
  const { s, play } = world()
  play.point()
  play.receive({ x: 7, y: 8, z: 9 }, 1)
  play.step(.3)
  assert.equal(play.hand.lift, 1)
  s.snowball = true
  play.step(.1)
  s.snowball = false
  assert.equal(play.hand, null, 'throwing does not bring back the old point')
  assert.equal(play.arm(), null)
  assert.equal(play.arm(1).lift, 1)
  assert.deepEqual(play.marks.map(m => [m.who, m.age]), [['me', .4], [1, .4]])
  assert.ok(play.point())
  play.step(.05)
  close(play.hand.lift, pointPose(.05))
})

test('a delayed hit still marks and shares the spot after the hand has picked something up', async () => {
  const depth = Promise.withResolvers()
  const { s, play, sent } = world({ distance: depth.promise })
  assert.ok(play.point())
  play.step(.1)
  s.food = 'apple'
  assert.ok(play.step(.1))
  s.food = null
  assert.equal(play.hand, null)
  depth.resolve(4)
  await depth.promise
  assert.deepEqual(sent, [{ x: 5, y: 20, z: 3 }])
  assert.equal(play.marks[0].z, 3)
  assert.equal(play.hand, null)
  play.step(pointLife)
  assert.equal(play.marks.length, 0)
})

test('a fresh click after a pickup starts from rest even with a depth read in flight', async () => {
  const depth = Promise.withResolvers()
  const { s, play, seen, sent } = world({ distance: depth.promise })
  play.point()
  s.rocket = true
  play.step(.25)
  s.rocket = false
  seen.distance = 5
  assert.ok(play.point())
  play.step(.05)
  close(play.hand.lift, pointPose(.05))
  depth.resolve(10)
  await depth.promise
  assert.deepEqual(sent, [{ x: 5, y: 20, z: 2 }])
  assert.equal(play.hand.z, 2)
})

const paint = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true })
test('a friend’s arm and finger run towards the spot, but not behind their back', t => {
  const before = globalThis.document
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
  const still = { x: 30, y: 4, z: -12, yaw: .7, pitch: 0, crouch: 0, depth: 0 }
  const forward = new T.Vector3(-Math.sin(still.yaw), 0, -Math.cos(still.yaw)), right = new T.Vector3(-forward.z, 0, forward.x)
  function pose(target, change = {}, lift = 1, grade) {
    const avatar = trailWalker(true)
    for (let i = 0; i < 3; i++) avatar.update({ ...still, ...change }, .1, 1, null, true, null, 0, target && { x: target.x, y: target.y, z: target.z, lift, grade })
    avatar.root.updateWorldMatrix(true, true)
    const fores = [], hands = []
    avatar.root.traverse(o => {
      if (o.position.y === -.299) fores.push(o)
      if (o.name === 'pointing hand') hands.push(o)
    })
    const fore = fores.find(f => f.parent.position.x > 0)
    return { fore, shoulder: fore.parent.getWorldPosition(new T.Vector3()), wrist: fore.localToWorld(new T.Vector3(0, -.3, 0)),
      laser: !!(hands[0]?.visible && hands[0].userData.laser?.visible),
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
  assert.equal(pose(ahead).laser, false)
  for (const grade of [1, 2]) assert.equal(pose(ahead, {}, 1, grade).laser, true)
  for (const change of [{ snowball: true }, { rocket: true }, { climbing: true }]) assert.equal(pose(ahead, change).finger, null, JSON.stringify(change))
  // Half way up, the wrist is between hanging and pointing.
  const heights = [0, .5, 1].map(lift => pose(ahead, {}, lift).wrist.y)
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2], `${heights}`)
})
