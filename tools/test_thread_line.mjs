import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { oldSet } from '../src/litterPlan.js'
import { mapperSpot } from '../src/mapperPlan.js'
import { choose } from '../src/offers.js'
import { partSpots } from '../src/partField.js'
import { oldSetParts } from '../src/partModel.js'
import { hush, wakeAll } from '../src/quietShapes.js'
import { shiftAt, shiftTarget } from '../src/shiftReader.js'
import { shiftReaderView } from '../src/shiftReaderModel.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { threadLineView, threadTarget } from '../src/threadLine.js'
import { eyeHeight, walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const town = readTown(), { H } = walkingTerrain(readHeights(), town)
const ids = ['rezistory', 'tranzistor', 'ferrit']
const lane = [1190, 113.816]
const centres = [[184.75, 49.38], [194.49, 50.80], [204.82, 51.01]]
const floor = H(oldSet.x, oldSet.z) + oldSet.lift
const eye = s => H(s.x, s.z) + eyeHeight(s)
function look(aim, [x, z] = lane) {
  const s = { x, z, mode: 'walk', stairStep: 0, season: 1, bob: 0, jump: 0, watch: { day: 4 } }
  const [yaw, pitch] = Array.isArray(aim)
    ? [-aim[0] * Math.PI / 180, aim[1] * Math.PI / 180]
    : [Math.atan2(x - aim.x, z - aim.z), Math.atan2(eye(s) - aim.y, Math.hypot(x - aim.x, z - aim.z))]
  return { ...s, yaw, pitch }
}
const ray = s => new T.Raycaster(new T.Vector3(s.x, eye(s), s.z),
  new T.Vector3(0, 0, -1).applyEuler(new T.Euler(-s.pitch, s.yaw, 0, 'YXZ')))
function target(s) {
  const { origin, direction } = ray(s).ray
  return threadTarget(s, () => eye(s), at => direction.angleTo(new T.Vector3().copy(at).sub(origin)), H)
}
function hit(s, scene) {
  const meshes = []
  scene.traverseVisible(o => { if (o.isMesh) meshes.push(o) })
  return ray(s).intersectObjects(meshes, false)[0]
}

test('each morning adds one packet, claimed packets leave a tab and the other parts stay put', () => {
  const scene = new T.Scene(), show = threadLineView(scene, H)
  for (const day of [1, 2, 3, 4, 17, 1]) for (let mask = 0; mask < 8; mask++) {
    const state = { watch: { day }, threadMask: mask }
    show({ ...look(centres[0]), ...state }, mask)
    scene.updateMatrixWorld()
    assert.equal(scene.children.length, 1)
    const line = scene.children[0]
    assert.ok(hit(look(line.localToWorld(new T.Vector3(0, -22, 0))), scene))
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

test('pins enter the TV case and the swinging packets clear its wires and each other', () => {
  const scene = new T.Scene(), show = threadLineView(scene, H)
  const s = look(centres[1])
  show(s)
  scene.updateMatrixWorld()
  const line = scene.children[0]
  const wood = new T.Mesh(oldSetParts(), new T.MeshBasicMaterial({ side: T.DoubleSide }))
  wood.position.set(oldSet.x, floor, oldSet.z)
  wood.rotation.y = -oldSet.a
  wood.updateMatrixWorld()
  for (const u of [-312, 312]) {
    const pin = line.localToWorld(new T.Vector3(u, 0, 0))
    const end = line.localToWorld(new T.Vector3(u, 0, -47))
    const back = new T.Raycaster(pin, end.clone().sub(pin).normalize())
    const contact = back.intersectObject(wood)[0]
    assert.ok(contact.distance > .04 && contact.distance <= pin.distanceTo(end))
  }
  // The only wires hanging out of the case are below the packets.
  const p = wood.geometry.attributes.position
  for (let i = 0; i < p.count; i += 3) {
    if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) < .24) continue
    assert.ok(Math.max(p.getZ(i), p.getZ(i + 1), p.getZ(i + 2)) < .181)
  }
  const relative = wood.matrix.clone().invert().multiply(line.matrix)
  for (let t = 0; t < 4; t += .1) {
    show(s, t)
    let previous = -.31
    for (const mesh of line.children) {
      mesh.updateMatrix()
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const bounds = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix).applyMatrix4(relative)
      assert.ok(bounds.min.z > .181 && bounds.min.y > .24)
      assert.ok(bounds.min.x > previous && bounds.max.x < .31)
      previous = bounds.max.x
    }
  }
})

test('two walkers can see and take each component without stealing the TV, cat, board or map prompts', () => {
  const scene = new T.Scene(), s = look(centres[1])
  threadLineView(scene, H, true)(s)
  shiftReaderView(scene, H, () => {}, true)({ ...s, claimStage: 'copy', claimMark: 'moon' }, 0)
  scene.updateMatrixWorld()
  const line = scene.children[0], player = walker(town, s, false, H, H)
  const parts = [[0, -64, 10], [0, -82, 10], [7, -60, 10]]
  const [x, z] = oldSet.point(-.192, -.016)
  const board = partSpots().find(p => p.foot?.[0] === oldSet.x)
  const neighbours = [{ x, z, y: floor + .7 }, shiftAt(H),
    { ...board, y: H(...board.foot) + board.up + .035 },
    { ...mapperSpot, y: H(mapperSpot.x, mapperSpot.z) + mapperSpot.up + mapperSpot.tall }]
  const friends = [-.55, .55].map(a => oldSet.point(a, 1.17))
  assert.ok(player.start(oldSet.x, oldSet.z, 0, false).error)
  for (const from of [lane, ...friends]) {
    assert.deepEqual(player.start(...from, 0, false), { x: from[0], z: from[1] })
    for (const point of neighbours) assert.equal(target(look(point, from)), undefined)
    for (const [i, aim] of centres.entries()) {
      const packet = line.children[i]
      const { kind, at, off } = target(look(aim))
      assert.equal(kind, 'thread')
      assert.ok(off < .001)
      const top = packet.localToWorld(new T.Vector3(...parts[i]))
      const peek = hit(look(top, from), scene)
      const depth = packet.worldToLocal(peek.point).z
      assert.ok(depth > -27 && depth < 44, ids[i])
      const stamp = packet.localToWorld(new T.Vector3(0, -132, 46))
      for (const point of [top, at, stamp]) {
        const view = look(point, from)
        assert.equal(hit(view, scene).object, packet)
        assert.equal(target(view)?.what, ids[i])
      }
    }
  }
  // Even with every packet present the shared tuning dial works from either side.
  const [kx, kz] = oldSet.point(.232, -.2), knobs = { x: kx, z: kz, y: floor + .325 }
  for (const [from, at] of [[lane, shiftAt(H)], [oldSet.point(-.5, -1.22), knobs]]) {
    assert.deepEqual(player.start(...from, 0, false), { x: from[0], z: from[1] })
    const view = { ...look(at, from), claimStage: 'copy' }
    const { origin, direction } = ray(view).ray
    const off = p => direction.angleTo(new T.Vector3().copy(p).sub(origin))
    assert.equal(choose([() => target(view), () => shiftTarget(view, H, off)])?.kind, 'tune')
  }
})

test('a walker can follow the bin lane to the packets without jumping onto the TV', () => {
  const start = [1185.89, 112.987], s = look(centres[1], start)
  const player = walker(town, s, false, H, H)
  assert.deepEqual(player.start(...start, 0, false), { x: start[0], z: start[1] })
  player.reset()
  for (const [x, z] of [[1187.5, 112.96], [1189.099, 113.28], lane]) {
    const distance = () => Math.hypot(s.x - x, s.z - z)
    for (let i = 0; i < 100 && distance() > .03; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      player.step(.012, 0, -1, false)
    }
    player.stop()
    assert.ok(distance() <= .03 && !s.jump)
  }
  for (const [i, aim] of centres.entries()) {
    assert.equal(target(look(aim, [s.x, s.z]))?.what, ids[i])
  }
})

test('only deliberate looks from the lane reach the line and reduced motion keeps the paper still', () => {
  const scene = new T.Scene(), show = threadLineView(scene, H, true), s = look(centres[1])
  const flat = { ...s, x: 1210.547, z: 94.547, stairStep: 24 }
  show(flat)
  assert.equal(target(flat), undefined)
  assert.equal(scene.children.length, 0)
  for (const change of [{ target: {} }, { seat: {} }, { jump: 1 }, { binoculars: true }, { pitch: -.25 }])
    assert.equal(target({ ...s, ...change }), undefined)
  const { at } = target(s)
  for (const from of [oldSet.point(0, -1.1), oldSet.point(0, 2.1), oldSet.point(.85, .32)])
    assert.equal(target(look(at, from)), undefined)
  const still = () => scene.children[0].children.map(o => o.rotation.z)
  show(s, 0)
  const before = still()
  show(s, 31)
  assert.deepEqual(still(), before)
  for (const change of [{ mode: 'map' }, { watch: null }, flat]) {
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

test('a tab already drawn on the TV cannot invalidate the next morning’s paper', t => {
  t.after(wakeAll)
  const scene = new T.Scene(), show = threadLineView(scene, H, true)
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
