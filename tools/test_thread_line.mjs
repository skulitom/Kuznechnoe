import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { nearComputer } from '../src/computer.js'
import { lampInView } from '../src/flatLamps.js'
import { beds, flatBlocked, flatDepth, flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { mineToken, printerTarget, printerTray, tokenTarget } from '../src/mineToken.js'
import { hush, wakeAll } from '../src/quietShapes.js'
import { halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'
import { nearTV } from '../src/television.js'
import { threadLineView, threadTarget } from '../src/threadLine.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const ids = ['rezistory', 'tranzistor', 'ferrit']
const floor = stairBay.sill + flatStep * rise, eye = () => floor + 1.62
const place = (u, d) => stairPoint(halfWidth + u, -flatDepth - d)
const byPrinter = [5.08, -3]
const centres = [[185.51, 6.41], [201.71, 7.70], [217.91, 6.41]]
function look(aim, from = byPrinter) {
  const [x, z] = place(...from)
  const [yaw, pitch] = Array.isArray(aim)
    ? [-aim[0] * Math.PI / 180, aim[1] * Math.PI / 180]
    : [Math.atan2(x - aim.x, z - aim.z), Math.atan2(eye() - aim.y, Math.hypot(x - aim.x, z - aim.z))]
  return { x, z, yaw, pitch, mode: 'walk', stairStep: flatStep, watch: { day: 4 } }
}
const ray = s => new T.Raycaster(new T.Vector3(s.x, eye(), s.z),
  new T.Vector3(0, 0, -1).applyEuler(new T.Euler(-s.pitch, s.yaw, 0, 'YXZ')))
function target(s, provider = threadTarget) {
  const { origin, direction } = ray(s).ray
  return provider(s, eye, at => direction.angleTo(new T.Vector3().copy(at).sub(origin)))
}
function hit(s, scene) {
  const meshes = []
  scene.traverseVisible(o => { if (o.isMesh) meshes.push(o) })
  return ray(s).intersectObjects(meshes, false)[0]
}

test('each morning adds one packet, claimed packets leave a tab and the other parts stay put', () => {
  const scene = new T.Scene(), show = threadLineView(scene)
  for (const day of [1, 2, 3, 4, 17, 1]) for (let mask = 0; mask < 8; mask++) {
    const state = { watch: { day }, threadMask: mask }
    show({ ...look(centres[0]), ...state }, mask)
    scene.updateMatrixWorld()
    assert.equal(scene.children.length, 1)
    const line = scene.children[0]
    assert.ok(hit(look(line.localToWorld(new T.Vector3(0, -58, 0))), scene))
    for (const [i, aim] of centres.entries()) {
      const s = { ...look(aim), ...state }
      const available = day >= 2 + i && !(mask & (1 << i))
      assert.equal(target(s)?.what, available ? ids[i] : undefined)
      assert.equal(!!hit(s, scene), available)
      if (day >= 2 + i) {
        const tab = line.children[i].localToWorld(new T.Vector3(0, -14, 0))
        assert.equal(hit(look(tab), scene)?.object, line.children[i])
      }
    }
  }
})

test('the line is pinned into both ends of the shelf and all three parts can be seen from the bed', () => {
  const room = new T.Group(), scene = new T.Scene()
  apartment(room, () => new T.Texture())
  const [x, z] = place(0, 0)
  room.position.set(x, floor, z)
  room.rotation.y = -stairBay.angle
  room.updateMatrixWorld()
  threadLineView(scene, true)(look(centres[1]))
  scene.updateMatrixWorld()
  const line = scene.children[0]
  for (const u of [-490, 490]) {
    const pin = line.localToWorld(new T.Vector3(u, 0, 0))
    const end = line.localToWorld(new T.Vector3(u, 0, -47))
    const back = new T.Raycaster(pin, end.clone().sub(pin).normalize())
    const wood = back.intersectObject(room)[0]
    assert.ok(wood.distance > .04 && wood.distance <= pin.distanceTo(end))
  }
  const parts = [[0, -64, 10], [0, -82, 10], [7, -60, 10]]
  for (const [i, aim] of centres.entries()) {
    const packet = line.children[i]
    const { kind, at, off } = target(look(aim))
    assert.equal(kind, 'thread')
    assert.ok(off < .001)
    const top = packet.localToWorld(new T.Vector3(...parts[i]))
    const peek = hit(look(top), scene)
    const depth = packet.worldToLocal(peek.point).z
    assert.ok(depth > -27 && depth < 44, ids[i])
    // The folded backs hang clear of the bookcase doors at all four corners.
    for (const u of [-76, 76]) for (const y of [-39, -176]) {
      const rear = packet.localToWorld(new T.Vector3(u, y, -28))
      const wall = packet.localToWorld(new T.Vector3(u, y, -128))
      const behind = new T.Raycaster(rear, wall.sub(rear).normalize()).intersectObject(room)
      assert.ok(behind[0].distance > .01)
    }
    for (const from of [byPrinter, beds[0].exits[0], [4.5, -2.7]]) {
      assert.ok(!flatBlocked(...from))
      const s = look(at, from)
      assert.equal(target(s)?.what, ids[i])
      assert.ok(!nearComputer(s) && !nearTV(s) && !lampInView(s, eye()))
      assert.ok(!target(s, printerTarget) && !target({ ...s, claimStage: 'sent' }, tokenTarget))
      const paper = hit(s, scene), shelf = hit(s, room)
      assert.equal(paper.object, packet)
      assert.ok(shelf.distance - paper.distance > .07)
    }
  }
})

test('only deliberate looks reach the line, and reduced motion keeps the paper still', () => {
  const scene = new T.Scene(), show = threadLineView(scene, true), s = look(centres[1])
  for (const aim of [printerTray, mineToken]) assert.equal(target(look(aim)), undefined)
  for (const change of [{ target: {} }, { seat: {} }, { jump: 1 }, { binoculars: true }, { pitch: -.25 }])
    assert.equal(target({ ...s, ...change }), undefined)
  const { at } = target(s)
  assert.equal(target(look(at, [4.5, -1.4])), undefined)
  const still = () => scene.children[0].children.map(o => o.rotation.z)
  show(s, 0)
  const before = still()
  show(s, 31)
  assert.deepEqual(still(), before)
  for (const change of [{ mode: 'map' }, { stairStep: 0 }, { watch: null }, look(at, [4.5, .1])]) {
    show({ ...s, ...change })
    assert.equal(target({ ...s, ...change }), undefined)
    assert.ok(!scene.children[0].visible)
  }
  show(s)
  assert.ok(scene.children[0].visible)
  play('explore')
  show(s)
  assert.equal(target(s), undefined)
  assert.ok(!scene.children[0].visible)
})

test('a tab already drawn on the shelf cannot invalidate the next morning’s paper', t => {
  t.after(wakeAll)
  const scene = new T.Scene(), show = threadLineView(scene, true)
  const s = look(centres[0])
  for (let i = 0; i < ids.length; i++) {
    s.watch.day = 2 + i
    s.threadMask = (1 << i) - 1
    show(s)
    const paper = scene.children[0].children[i]
    assert.ok(paper.geometry?.getAttribute('position').count > 0)
    const whole = paper.geometry
    s.threadMask |= 1 << i
    show(s)
    assert.notEqual(paper.geometry, whole)
    // The renderer stops enumerating static attributes once they are on the GPU.
    hush(paper.geometry)
    assert.deepEqual(Object.keys(paper.geometry.attributes), [])
  }
})
