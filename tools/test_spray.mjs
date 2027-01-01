import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import * as T from 'three'
import { aimedAt, canIds, cans, canTall, dabRadius, isCan, nozzles, packetDabs, paintLog, pickReach, rattleBeat, readPaint, sprayReach, writePaint } from '../src/sprayPlan.js'
import { canModel, capTurn, nozzle } from '../src/sprayTin.js'
import { unused } from '../src/shaderText.js'
import { capSound, canRattle, sprayHiss } from '../src/ambience.js'
import { workshops, workshopSlab } from '../src/garages.js'
import { cast, groundSheets, stamp, surfaces, within } from '../src/surfaces.js'
import { sprayPaint } from '../src/spray.js'
import { batch } from '../src/shopBatch.js'
import { sprayView, maxFaces } from '../src/sprayView.js'
import { carryView } from '../src/carryHand.js'
import { snowPlay } from '../src/snowPlay.js'
import { heldItem, pocket } from '../src/pocket.js'
import { carried } from '../src/items.js'
import { invitation, position, readPosition, walkParty } from '../src/walkParty.js'
import { bounds } from '../src/walk.js'
import { preparedDetail } from '../src/cellMeshes.js'
import { propMesh } from '../src/spatialBatches.js'

const solid = () => new T.MeshLambertMaterial()
function townOf(...meshes) {
  const scene = new T.Scene()
  scene.add(...meshes)
  scene.updateMatrixWorld()
  const index = surfaces(scene)
  while (!index.prepare(20));
  return { scene, index }
}
// A wall 2 m ahead of the origin, facing the walker, on level ground.
const wall = (w = 8, h = 4) => new T.Mesh(new T.PlaneGeometry(w, h).translate(0, h / 2, -2), solid())
const ground = () => new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), solid())
const everything = index => index.collect(-9, -9, -9, 9, 9, 9)

function painter(meshes = [wall(), ground()], level = -1) {
  const { scene, index } = townOf(...meshes)
  const camera = new T.PerspectiveCamera()
  scene.add(camera)
  const view = sprayView(scene, camera, () => 0, 3)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, jump: 0, bob: 0, season: 1 }
  const player = { surface: () => 0, waterAt: () => ({ level }), climbing: false }
  const found = new Set()
  const spray = sprayPaint({ s, player, view, surfaces: index, found })
  return { s, player, view, found, spray, scene, camera }
}

test('three cans in three colours hide far apart, each within the walkable town', () => {
  assert.equal(cans.length, 3)
  assert.equal(new Set(cans.map(c => c.paint)).size, 3)
  for (const [i, { spot: [x, z], name }] of cans.entries()) {
    assert.ok(x > bounds.west && x < bounds.east && z > bounds.north && z < bounds.south)
    assert.ok(name.length === 2 && name[0] !== name[1])
    for (const other of cans.slice(i + 1)) assert.ok(Math.hypot(x - other.spot[0], z - other.spot[1]) > 400)
  }
})

test('a can is offered only up close and near the centre of view', () => {
  const can = { x: 0, y: 0, z: -1.2 }, eye = 1.77
  const pitch = Math.atan2(eye - canTall / 2, 1.2)
  const s = { x: 0, z: 0, yaw: 0, pitch }
  assert.ok(aimedAt(s, eye, can))
  assert.ok(!aimedAt({ ...s, yaw: .5 }, eye, can))
  assert.ok(!aimedAt({ ...s, yaw: Math.PI }, eye, can))
  assert.ok(!aimedAt({ ...s, pitch: 0 }, eye, can))
  const far = pickReach + 1
  assert.ok(!aimedAt({ ...s, pitch: Math.atan2(eye, far) }, eye, { ...can, z: -far }))
})

test('found cans take the first free number and are still there on the next visit', () => {
  let data = null
  const storage = () => ({ getItem: () => data, setItem: (_, value) => { data = value } })
  const bag = pocket(undefined, storage)
  const s = { planted: [] }
  bag.cans.add('sprayBlue')
  carried(s, bag)
  assert.deepEqual(Array.from('123', bag.itemAt), ['sprayBlue', undefined, undefined])
  assert.ok(bag.clip('neck', null))
  carried(s, bag)
  assert.equal(bag.itemAt('2'), 'lens')
  bag.assignSlot('lens', '5')
  assert.deepEqual(Array.from('125', bag.itemAt), ['sprayBlue', undefined, 'lens'])
  bag.step()
  const after = pocket(undefined, storage)
  assert.deepEqual([...after.cans], ['sprayBlue'])
  assert.deepEqual(Array.from('15', after.itemAt), ['sprayBlue', 'lens'])
  after.cans.delete('sprayBlue')
  assert.equal(pocket(undefined, storage).cans.size, 0)
  canIds.forEach(id => after.cans.add(id))
  carried(s, after)
  assert.deepEqual(canIds.map(after.slotFor), ['2', '1', '3'], 'the blue one has its old number')
  assert.equal(heldItem({ can: 'sprayGreen' }), 'sprayGreen')
  assert.ok(isCan('sprayRed') && !isCan('lens') && !isCan(undefined))
})

test('a can replaces whatever was in hand, and stops snowballs until it is put away', () => {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: 1, jump: 0, bob: 0, crouch: 0 }
  const player = { surface: () => 0, snowGround: () => 0, snowTop: () => .15, snowBlocked: () => false }
  const snow = snowPlay(s, player)
  snow.takeInHand('rocket')
  snow.takeInHand('sprayRed')
  assert.ok(s.can === 'sprayRed' && !s.rocket && !s.lens && !s.sparkler && !s.snowball)
  assert.equal(snow.action(), undefined)
  snow.takeInHand('lens')
  assert.ok(!s.can && s.lens)
  snow.takeInHand(null)
  assert.equal(snow.action(), 'scoop')
})

test('surface search finds plain, instanced and mirrored walls, and respects visibility', () => {
  const plain = wall()
  const { index } = townOf(plain)
  const hit = cast(everything(index), 0, 1.7, 0, 0, 0, -1, 5)
  assert.ok(Math.abs(hit.distance - 2) < 1e-6 && hit.nz === 1 && hit.holds)
  // The back of a one-sided wall is not drawn, so it does not stop a ray.
  assert.equal(cast(everything(index), 0, 1.7, -4, 0, 0, 1, 5), undefined)
  plain.visible = false
  assert.equal(cast(everything(index), 0, 1.7, 0, 0, 0, -1, 5), undefined)

  for (const mirror of [1, -1]) {
    const boxes = new T.InstancedMesh(new T.BoxGeometry(), solid(), 2)
    boxes.setMatrixAt(0, new T.Matrix4().makeScale(2 * mirror, 4, .5).setPosition(0, 1, -3))
    boxes.setMatrixAt(1, new T.Matrix4().makeTranslation(500, 0, 0))
    // Distant batches draw a shorter prefix.
    boxes.count = 0
    const set = everything(townOf(boxes).index)
    const front = cast(set, 0, 1.7, 0, 0, 0, -1, 5)
    assert.ok(Math.abs(front.distance - 2.75) < 1e-6, 'mirror ' + mirror)
    assert.ok(Math.abs(front.nz - 1) < 1e-6)
  }
})

test('a post stops paint and snowballs from every side, also after it was drawn from close by', () => {
  for (const shape of [new T.BoxGeometry(), new T.CylinderGeometry(1, 1, 1, 6)]) {
    const post = propMesh(shape, solid(), [[new T.Matrix4().makeScale(.2, 2, .2).setPosition(0, 1, -3), 0xffffff]])
    const { index } = townOf(post), aims = [[0, 1, 0], [0, -1, 0]]
    for (let a = .1; a < 6.2; a += .5) aims.push([Math.sin(a), 0, Math.cos(a)])
    post.onBeforeRender({ domElement: { height: 1080 } }, null, new T.PerspectiveCamera())
    for (const [x, y, z] of aims) assert.ok(cast(everything(index), -2 * x, 1 - 2 * y, -3 - 2 * z, x, y, z, 2), `${shape.type} from ${[x, y, z]}`)
  }
})

test('furnishings arriving mid-search are included and detached rows stop catching throws', () => {
  const scene = new T.Scene(), index = surfaces(scene)
  const group = new T.Group()
  group.add(wall())
  const front = () => cast(everything(index), 0, 1, 0, 0, 0, -1, 5)
  assert.equal(index.prepare(0), false)
  scene.add(group)
  index.refresh()
  while (!index.prepare(20));
  assert.ok(front())
  scene.remove(group)
  assert.equal(front(), undefined)
  index.refresh()
  while (!index.prepare(20));
  assert.equal(index.size, 0)
})

test('a scene refresh yields between groups, keeping the last complete list until the new one is ready', () => {
  const scene = new T.Scene(), index = surfaces(scene), room = new T.Group()
  const panel = wall(1)
  panel.matrixAutoUpdate = false
  room.add(panel)
  scene.add(room)
  for (let i = 0; i < 600; i++) scene.add(new T.Group())
  const door = wall(1)
  door.position.x = 2
  scene.add(door)
  const front = x => cast(everything(index), x, 1, 0, 0, 0, -1, 5)
  assert.equal(index.prepare(0), false)
  assert.equal(door.matrixWorld.elements[12], 0, 'later groups have not been visited yet')
  index.prepare(Infinity)
  assert.ok(front(0) && front(2))
  room.position.x = 4
  index.refresh()
  index.prepare(0)
  assert.equal(front(0), undefined, 'no stale wall at the old origin')
  assert.ok(front(2), 'a moving door near the end of the list stays solid')
  // Another room arrives before the list finishes. Restart with the whole scene.
  scene.remove(door)
  scene.add(wall(1))
  index.refresh()
  index.prepare(Infinity)
  assert.ok(front(0) && front(4))
  assert.equal(front(2), undefined)
})

test('changing streets between slices prepares the new street before calling it ready', () => {
  const scene = new T.Scene(), index = surfaces(scene), far = wall()
  far.geometry.translate(300, 0, 0)
  scene.add(wall(), far)
  assert.equal(index.prepareNear(0, 0, 32, 0), false)
  assert.ok(index.prepareNear(300, 0, 32, Infinity))
  assert.ok(index.measured(300, 0))
  assert.ok(cast(index.collect(299, 0, -3, 301, 2, 0), 300, 1, 0, 0, 0, -1, 5))
  assert.equal(index.size, 1, 'the old street can wait')
})

test('a wider search includes walls beyond the first circle even after a small move', () => {
  const scene = new T.Scene(), index = surfaces(scene), far = wall()
  far.geometry.translate(11, 0, 0)
  scene.add(wall(), far)
  assert.ok(index.prepareNear(0, 0, 4, Infinity))
  assert.equal(index.size, 1)
  assert.ok(index.prepareNear(11, 0, 32, Infinity))
  assert.ok(index.measured(11, 0))
  assert.ok(cast(index.collect(10, 0, -3, 12, 2, 0), 11, 1, 0, 0, 0, -1, 5))
})

test('changing streets repeatedly keeps the shared work on a long row of trees', () => {
  const scene = new T.Scene(), index = surfaces(scene)
  const row = new T.InstancedMesh(new T.BoxGeometry(), solid(), 2048)
  scene.add(row)
  for (let i = 0; i < 16 && !row.boundingSphere; i++) index.prepareNear(i % 2 ? 300 : 0, 0, 32, 0)
  assert.ok(row.boundingSphere)
  assert.ok(index.prepareNear(300, 0, 32, Infinity))
  assert.ok(index.measured(300, 0))
})

test('paws and feet can use the same ground boxes after a phone releases the corners', () => {
  const scene = new T.Scene(), boxes = new WeakMap(), index = surfaces(scene, scene, boxes)
  const path = new T.PlaneGeometry(48, 48, 60, 60).rotateX(-Math.PI / 2).translate(600, 0, 0)
  const road = new T.Mesh(path, solid())
  road.userData.ground = true
  path.computeBoundingSphere()
  scene.add(road)
  Array.from(index.ahead())
  assert.equal(index.size, 1)
  assert.equal(index.ready, false)
  const { position } = path.attributes, { array } = position
  position.arrayType = Float32Array // keepOnCard records the type when releasing the data.
  let reads = 0
  Object.defineProperty(position, 'array', { get() { reads++; return array } })
  scene.add(wall())
  index.refresh()
  assert.ok(index.prepareNear(0, 0, 32, Infinity))
  assert.equal(index.size, 2, 'a later wall is included too')
  let time = 0
  const paws = groundSheets(scene, () => time += 16, boxes)
  // In range of the bounding sphere, but outside every triangle.
  let y
  for (let i = 0; i < 10 && y == null; i++) y = paws(640, 0, 1)
  assert.equal(y, 0)
  assert.equal(reads, 0, 'neither search requests the positions from the card')
  assert.ok(Math.abs(paws(600, -.1, 1)) < 1e-7)
  assert.ok(reads > 0, 'actual contact still looks at the corners')
})

test('unused loading time can measure a distant street without holding up the next step', () => {
  const scene = new T.Scene(), index = surfaces(scene)
  const distant = wall(200), more = new T.Mesh(new T.PlaneGeometry(200, 10, 150, 100), solid())
  distant.geometry.translate(300, 0, 0)
  more.geometry.translate(600, 0, 0)
  scene.add(wall(), distant, more)
  assert.equal(index.prepareNear(0, 0, 32, Infinity), true)
  assert.equal(index.size, 1)
  const spare = index.ahead()
  assert.equal(spare.next().done, false)
  assert.equal(index.size, 2, 'the second street is ready, the large one is unfinished')
  assert.equal(index.prepareNear(300, 0, 32, 0), true)
  assert.ok(cast(index.collect(299, 0, -3, 301, 2, 0), 300, 1, 0, 0, 0, -1, 5))
  scene.remove(distant, more)
  index.refresh()
  assert.equal(spare.next().done, true)
  assert.equal(index.prepareNear(300, 0, 32, Infinity), true)
  assert.equal(index.size, 1)
  assert.ok(!index.ready)
  assert.ok(index.prepare(Infinity))
})

test('finishing early leaves the feet free to search before distant furnishings', () => {
  const scene = new T.Scene(), index = surfaces(scene), far = wall(200)
  far.geometry.translate(300, 0, 0)
  scene.add(wall(), far)
  assert.ok(index.prepareNear(0, 0, 32, Infinity))
  Array.from(index.ahead())
  assert.equal(index.size, 2)
  assert.equal(index.ready, false)
  const room = wall(4)
  room.geometry.translate(500, 0, 0)
  scene.add(room)
  index.refresh()
  assert.ok(index.prepareNear(300, 0, 32, Infinity))
  assert.equal(index.size, 2)
  assert.ok(index.prepare(Infinity))
  assert.equal(index.size, 3)
})

test('big instance rows yield before publishing either their sphere or their collision boxes', () => {
  const scene = new T.Scene()
  const row = new T.InstancedMesh(new T.BoxGeometry(), solid(), 4500)
  const m = new T.Matrix4()
  for (let i = 0; i < row.count; i++) row.setMatrixAt(i, m.makeTranslation(i - row.count + 1, 1, -2))
  scene.add(row)
  const index = surfaces(scene)
  const step = () => index.prepareNear(0, 0, 32, 0)
  assert.equal(step(), false) // list
  assert.equal(step(), false)
  assert.equal(row.boundingSphere, null, 'no partial sphere for the renderer')
  for (let i = 0; i < 32 && !row.boundingSphere; i++) assert.equal(step(), false)
  assert.ok(row.boundingSphere)
  assert.equal(step(), false)
  assert.equal(index.size, 0, 'no partial boxes for hands and throws')
  // Starting a throw in the middle must finish, not discard, this work.
  for (let i = 0; i < 32 && !index.measured(0, 0); i++) assert.equal(index.prepare(0), false)
  assert.ok(index.measured(0, 0))
  assert.ok(!index.ready)
  assert.ok(cast(everything(index), 0, 1, 0, 0, 0, -1, 3), 'the last copy is included')
  while (!index.prepare(0));
  assert.equal(index.size, 1)
  const sphere = row.boundingSphere.clone()
  row.computeBoundingSphere()
  assert.ok(row.boundingSphere.equals(sphere))
})

test('hands and throws share one preparation budget per update', t => {
  const row = new T.InstancedMesh(new T.BoxGeometry(), solid(), 3072)
  const index = surfaces(new T.Scene().add(row))
  const read = t.mock.method(row, 'getMatrixAt')
  let other = 0
  // Each batch of 512 copies costs a millisecond.
  t.mock.method(performance, 'now', () => other + read.mock.callCount() / 512)
  const tick = index.limitPreparation(() => {
    const start = read.mock.callCount()
    assert.equal(index.prepareNear(0, 0), false)
    assert.equal(read.mock.callCount() - start, 1024)
    other += 7 // Unrelated simulation work doesn't consume the search budget.
    assert.equal(index.prepare(), false)
    assert.equal(read.mock.callCount() - start, 1536)
    index.prepareNear(0, 0)
    assert.equal(read.mock.callCount() - start, 1536)
  })
  tick()
  tick()
  assert.equal(index.prepareNear(0, 0, 32, Infinity), true, 'standalone calls keep their own budget')
  assert.equal(index.prepare(Infinity), true)
  assert.equal(index.size, 1)
})

test('tiles that share a face list keep their own bounds', () => {
  const near = new T.PlaneGeometry(4, 4).translate(300, 1, -2), far = new T.PlaneGeometry(4, 4).translate(0, 1, -2)
  far.setIndex(near.index)
  const { index } = townOf(new T.Mesh(near, solid()), new T.Mesh(far, solid()))
  assert.ok(cast(everything(index), 0, 1.7, 0, 0, 0, -1, 5))
})

test('faces that are neighbours only in the list are all found again, wherever the search begins', () => {
  // One mesh with its triangles strewn over a field, and another that is set down for good.
  const scene = new T.Scene(), points = []
  let seed = 9
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 900; i++) {
    const x = random() * 40, z = random() * 40, y = random() * 3
    points.push(x, y, z, x + random(), y + random(), z, x, y + random(), z + random())
  }
  const strewn = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const litter = new T.Mesh(strewn.clone(), new T.MeshLambertMaterial())
  litter.position.set(3, .5, -2)
  litter.updateMatrix()
  litter.matrixAutoUpdate = false
  scene.add(new T.Mesh(strewn, new T.MeshLambertMaterial()), litter)
  const index = surfaces(scene), offsets = [[0, 0, 0], [3, .5, -2]]
  while (!index.prepare(20));
  for (let n = 0; n < 60; n++) {
    const x = random() * 40, z = random() * 40, r = n % 3 ? .9 : 6
    let count = 0
    for (const [a, b, c] of offsets) for (let i = 0; i < points.length; i += 9) {
      const out = (axis, off, low, high) => Math.min(points[i + axis], points[i + 3 + axis], points[i + 6 + axis]) + off > high || Math.max(points[i + axis], points[i + 3 + axis], points[i + 6 + axis]) + off < low
      if (!out(0, a, x - r, x + r) && !out(1, b, .4, 2) && !out(2, c, z - r, z + r)) count++
    }
    assert.equal(index.collect(x - r, .4, z - r, x + r, 2, z + r).count, count, `${n}`)
  }
})

test('a mirrored wall keeps its front across blocks and a moving one checks its orientation once per search', () => {
  for (const moving of [false, true]) {
    const mesh = new T.Mesh(new T.PlaneGeometry(4, 3, 25, 17), solid())
    mesh.position.set(1, 1.5, -2)
    mesh.scale.x = -1
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = moving
    const { scene, index } = townOf(mesh)
    const original = mesh.matrixWorld.determinant
    let checks = 0
    mesh.matrixWorld.determinant = function () { checks++; return original.call(this) }
    function front(x, y) {
      const faces = index.collect(x - .02, y - .02, -2.1, x + .02, y + .02, -1.9)
      const hit = cast(faces, x, y, 0, 0, 0, -1, 3)
      assert.ok(hit && hit.distance === 2 && hit.nz > .99)
    }
    front(-.96, .04)
    front(2.96, 2.96)
    if (moving) {
      assert.equal(checks, 2)
      mesh.scale.x = 1
      scene.updateMatrixWorld()
      front(1, 1.5)
      assert.equal(checks, 3)
    }
  }
})

test('doors and people stop the spray without taking paint, foliage, glass and wire let it through', () => {
  const door = new T.Mesh(new T.PlaneGeometry(2, 4), solid())
  door.position.z = -1
  const leaves = new T.Mesh(new T.PlaneGeometry(4, 4).translate(0, 1, -.5), new T.MeshLambertMaterial({ alphaTest: .3 }))
  const glass = new T.Mesh(new T.PlaneGeometry(4, 4).translate(0, 1, -.6), new T.MeshLambertMaterial({ transparent: true }))
  const wire = new T.Mesh(new T.PlaneGeometry(4, 4).translate(0, 1, -.4), new T.MeshLambertMaterial({ transparent: true, userData: { net: true } }))
  const { index } = townOf(wall(), door, leaves, glass, wire)
  const set = everything(index)
  const hit = cast(set, 0, 1.7, 0, 0, 0, -1, 5)
  assert.ok(Math.abs(hit.distance - 1) < 1e-6 && !hit.holds)
  assert.equal(stamp(set, { x: 0, y: 1.7, z: -1, nx: 0, ny: 0, nz: 1, r: .1 }, 0, () => assert.fail('painted a door')), 0)
  // A ball does not get through the wire of a fence.
  assert.ok(Math.abs(cast(index.collect(-9, -9, -9, 9, 9, 9, true), 0, 1.7, 0, 0, 0, -1, 5).distance - .4) < 1e-6)
})

test('the full faces are searched after a distant view has simplified them', () => {
  const sheet = new T.PlaneGeometry(8, 8, 8, 8).translate(0, 1, -2)
  const mesh = preparedDetail(new T.Mesh(sheet, solid()), .1, new T.Uint16BufferAttribute([], 1))
  const full = sheet.index
  sheet.setIndex(new T.Uint16BufferAttribute([], 1))
  assert.ok(cast(everything(townOf(mesh).index), 0, 1.7, 0, 0, 0, -1, 5))
  assert.equal(sheet.userData.full, full)
})

test('dabs are trimmed at an edge, bend over a corner and keep their winding', () => {
  // A wall that ends at x = 0, and a full one.
  const half = new T.Mesh(new T.PlaneGeometry(4, 4).translate(-2, 1, -2), solid())
  const dab = { x: 0, y: 1, z: -2, nx: 0, ny: 0, nz: 1, r: .1 }
  const area = (set, turn) => {
    const points = []
    const count = stamp(set, dab, turn, (x, y, z, nx, ny, nz, u, v) => {
      assert.ok(Math.abs(u) < 1.0001 && Math.abs(v) < 1.0001)
      points.push(new T.Vector3(x, y, z))
    })
    assert.equal(points.length, count * 3)
    let total = 0, right = -Infinity
    for (let i = 0; i < points.length; i += 3) {
      const cross = new T.Vector3().crossVectors(points[i + 1].clone().sub(points[i]), points[i + 2].clone().sub(points[i]))
      assert.ok(cross.z > 0)
      total += cross.length() / 2
      right = Math.max(right, points[i].x, points[i + 1].x, points[i + 2].x)
    }
    return { total, right }
  }
  for (const turn of [0, .7, 3]) {
    const whole = area(everything(townOf(wall()).index), turn)
    assert.ok(Math.abs(whole.total - .04) < 1e-5)
    const cut = area(everything(townOf(half).index), turn)
    assert.ok(cut.right < 1e-6 && Math.abs(cut.total - .02) < 1e-5)
  }
})

test('a narrowed set gives the same result as the full one', () => {
  const { index } = townOf(new T.Mesh(new T.SphereGeometry(1.5, 60, 40).translate(0, 1, -3), solid()), ground())
  const all = everything(index), part = within(all, -.2, 1, -3, .2, 1.8, 0)
  assert.ok(part.count < all.count / 4)
  assert.deepEqual(cast(part, 0, 1.5, 0, 0, 0, -1, 3), cast(all, 0, 1.5, 0, 0, 0, -1, 3))
})

test('a swinging door can interrupt a held spray and a tap between frames', () => {
  const leaf = new T.Mesh(new T.BoxGeometry(1.4, 2.4, .05).translate(.7, 1.2, 0), solid())
  leaf.position.set(-.7, 0, -1)
  const { s, spray, view } = painter([wall(), leaf])
  s.can = 'sprayGreen'
  assert.equal(spray.aim().holds, false)
  const open = yes => {
    leaf.rotation.y = yes ? Math.PI / 2 : 0
    leaf.updateMatrixWorld(true)
  }
  open(true)
  spray.step(1 / 60)
  assert.equal(spray.aim().holds, true)
  spray.press()
  assert.equal(view.paint.dabs, 1)
  open(false)
  s.yaw = .12
  spray.step(1 / 60)
  assert.equal(spray.aim().holds, false)
  spray.release()
  assert.equal(view.paint.dabs, 1)
  open(true)
  spray.step(1 / 60)
  assert.equal(spray.aim().holds, true)
  open(false)
  spray.press()
  spray.release()
  assert.equal(view.paint.dabs, 1, 'a tap checks the door again before painting')
  open(true)
  spray.press()
  open(false)
  s.yaw = -.12
  spray.release()
  assert.equal(view.paint.dabs, 2, 'the end of the stroke respects a door that just closed')
})

test('a mirrored obstacle can enter the spray even when its pivot is still far away', () => {
  const leaf = new T.Mesh(new T.BoxGeometry(.4, 2.4, .15).translate(6, 1.2, 0), solid())
  leaf.position.set(40, 0, -1)
  const { s, spray } = painter([wall(), leaf])
  s.can = 'sprayRed'
  assert.equal(spray.aim().holds, true)
  leaf.position.x = 12
  leaf.scale.x = -2
  leaf.updateMatrixWorld(true)
  spray.step(1 / 60)
  assert.equal(spray.aim().holds, false)
})

test('the spray sees a purchase and a refill without waiting for the walker to move', () => {
  const room = new T.Group(), parts = batch(room)
  room.position.z = .5
  const mark = parts.mark()
  parts.box(0, 1.77, 1.5, .3, .4, .25, 0xffffff)
  const sale = parts.since(mark)
  parts.finish()
  const { s, spray, view } = painter([wall(), room])
  s.can = 'sprayBlue'
  for (const gone of [false, true, false]) {
    parts.hide(sale, gone)
    assert.equal(spray.aim().holds, gone)
    spray.press()
    spray.release()
  }
  assert.equal(view.paint.dabs, 1)
})

test('holding the button paints a solid line, a tap one dab, and letting go stops', () => {
  const { s, spray, view } = painter()
  assert.ok(!spray.press(), 'nothing in hand')
  s.can = 'sprayGreen'
  assert.ok(spray.press())
  spray.release()
  assert.equal(view.paint.dabs, 1)
  assert.equal(s.spraying, 0)
  spray.press()
  for (let i = 0; i < 60; i++) {
    s.yaw = -i * .008
    spray.step(1 / 60)
  }
  const line = view.paint.dabs
  assert.ok(line > 25 && line < 90, String(line))
  assert.ok(s.spraying > 1.9 && s.spraying < 2.4 && s.canReach > .9)
  // Holding still soaks the spot and then stops adding faces.
  for (let i = 0; i < 300; i++) spray.step(1 / 60)
  const soaked = view.paint.dabs
  assert.ok(soaked > line && soaked < line + 12)
  spray.release()
  s.yaw = 1
  for (let i = 0; i < 60; i++) spray.step(1 / 60)
  assert.equal(view.paint.dabs, soaked)
  assert.ok(s.canReach < .01)
})

// Record the dabs of a quick circle, .25 radians across, on a wall 2.2 m away.
function circle(fps, cap, pace, noise = 0) {
  const { index } = townOf(new T.Mesh(new T.PlaneGeometry(12, 8).translate(0, 2, -2.2), solid()))
  const dabs = []
  const s = { mode: 'walk', x: 0, z: 0, yaw: .25, pitch: 0, jump: 0, bob: 0, can: 'sprayBlue' }
  const spray = sprayPaint({ s, player: { surface: () => 0, waterAt: () => null }, surfaces: index, found: new Set(canIds),
    view: { paint: { lay: (_, d) => dabs.push(d) } } })
  if (cap !== 1) spray.change(cap - 1)
  assert.equal(spray.nozzle, cap)
  spray.press()
  for (let t = 1 / fps, i = 0; t < 2 * Math.PI / pace; t += 1 / fps) {
    const shake = noise * (i++ % 2 ? 1 : -1)
    s.yaw = (.25 + shake) * Math.cos(pace * t)
    s.pitch = (.25 + shake) * Math.sin(pace * t)
    spray.step(1 / fps)
  }
  spray.release()
  const off = dabs.map(d => 2.2 * Math.abs(Math.hypot(Math.atan2(-d.x, 2.2), Math.atan2(d.y - 1.77, Math.hypot(d.x, 2.2))) - .25))
  const gaps = dabs.slice(1).map((d, i) => Math.hypot(d.x - dabs[i].x, d.y - dabs[i].y, d.z - dabs[i].z) / d.r)
  // The first and last dabs mark exactly where the hand was.
  return { off: Math.max(...off.slice(1, -8)), gap: Math.max(...gaps) }
}
test('quick strokes stay round and unbroken at any frame rate and width', () => {
  for (const fps of [30, 60, 144]) for (const cap of [0, 1, 2]) {
    const { off, gap } = circle(fps, cap, 9)
    assert.ok(off < .025, `${fps} ${cap} strays ${off}`)
    assert.ok(gap < .62, `${fps} ${cap} leaves ${gap}`)
  }
  // Half a degree of tremble at every other frame is mostly evened out.
  const trembling = circle(60, 0, 2, .009).off
  assert.ok(trembling < .012, String(trembling))
})

test('three nozzles change the width, and the ring matches the line', () => {
  const { s, spray, view } = painter()
  s.can = 'sprayRed'
  const seen = []
  spray.change(-1)
  assert.ok(!spray.change(-1), 'stops at the thinnest')
  for (let i = 0; i < 3; i++) {
    seen.push(spray.spread(spray.aim()))
    spray.change()
  }
  assert.equal(spray.nozzle, 0, 'without a direction it goes round')
  assert.ok(seen[0] < .5 * seen[1] && seen[2] > 1.6 * seen[1])
  assert.ok(Math.abs(seen[1] - .5 * dabRadius(spray.aim().distance) / spray.aim().distance) < 1e-9)
  assert.ok(nozzles.every(n => n.name.length === 2))
  // Every width fits through the wire, from the closest thin dab to the widest.
  for (const r of [dabRadius(0, 0) * .7, dabRadius(sprayReach, 2)]) assert.ok(readPaint(writePaint(1, 0, [dab(0, { r })])))
  s.z = sprayReach - 2 - .1
  spray.press()
  assert.equal(view.paint.dabs, 1)
  spray.release()
  s.z += .2
  spray.press()
  assert.equal(view.paint.dabs, 1)
})

test('the tins face outwards, with the label away from view while hidden', () => {
  for (const [capped, turn] of [[true, 0], [false, .42]]) {
    const { geometry } = canModel('sprayRed', capped, turn)
    const { position, normal, uv } = geometry.attributes, { array } = geometry.index
    const [a, b, c, n] = Array.from({ length: 4 }, () => new T.Vector3())
    for (let i = 0; i < array.length; i += 3) {
      a.fromBufferAttribute(position, array[i])
      b.fromBufferAttribute(position, array[i + 1]).sub(a)
      c.fromBufferAttribute(position, array[i + 2]).sub(a)
      b.cross(c)
      if (b.length() < 1e-9) continue
      n.fromBufferAttribute(normal, array[i]).add(c.fromBufferAttribute(normal, array[i + 1])).add(c.fromBufferAttribute(normal, array[i + 2]))
      assert.ok(b.dot(n) > 0, `face ${i / 3}`)
    }
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    assert.ok(min.y >= 0 && max.y <= canTall + 1e-6 && max.x < .035)
    // The middle of the label is at the front, turned with the hand.
    let label
    for (let i = 0; i < uv.count; i++) if (Math.abs(uv.getX(i) - .5) < .012 && position.getY(i) > .05 && position.getY(i) < .1) label = i
    assert.ok(Math.abs(Math.atan2(position.getZ(label), position.getX(label)) - Math.PI / 2 - turn) < .1)
  }
  const tin = canModel('sprayBlue')
  assert.ok(tin.children.length === 2 && nozzle[2] < 0 && nozzle[1] < canTall)
  const { view } = painter()
  for (const { id, spot: [x, z], open } of cans) {
    const mesh = view.can(id), label = new T.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion)
    assert.ok(label.x * (open[0] - x) + label.z * (open[1] - z) < 0)
  }
})

// A shape that needs a branch gone from the shader text stops the program, and the can is not drawn.
test('the button moves only by what the shader text still holds', () => {
  const needs = { position: 'USE_MORPHTARGETS', normal: 'USE_MORPHNORMALS', color: 'USE_MORPHCOLORS' }
  const removed = new Set([...Object.keys(unused), ...Object.values(unused).flat()])
  const moved = Object.keys(canModel('sprayRed').geometry.morphAttributes)
  assert.ok(moved.length)
  for (const name of moved) assert.ok(!removed.has(needs[name]), name)
})

test('the red can stands on the garage concrete whatever the slope', () => {
  const [{ spot: [x, z], y }] = cans
  for (const H of [() => 20, (x, z) => 20 + .1 * (x - 1400) - .07 * (z - 100)]) {
    const row = workshops(H)[1], [u, w] = row.uv(x, z), door = row.doors[3]
    assert.ok(w > .1 && w < .3 && Math.abs(u - door.u) < door.width / 2)
    assert.ok(Math.abs(y(x, z, H) - door.height(u - door.u, w, H(x, z)) - workshopSlab) < 1e-9)
    assert.ok(y(x, z, H) > H(x, z) + workshopSlab)
  }
})

test('the spray sounds are clean, looped without a click and different each shake', () => {
  const context = { createBuffer: (_, length, sampleRate) => {
    const data = new Float32Array(length)
    return { sampleRate, duration: length / sampleRate, getChannelData: () => data }
  } }
  const sounds = { hiss: sprayHiss(context), valve: capSound(context, true), cap: capSound(context, false) }
  for (const take of [0, 1, 2]) sounds['rattle' + take] = canRattle(context, take)
  for (const [name, sound] of Object.entries(sounds)) {
    const data = sound.getChannelData(0), peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    assert.ok(peak > .1 && peak < .95, `${name} ${peak}`)
    if (name !== 'hiss') assert.ok(Math.abs(data.at(-1)) < .004, name)
  }
  const level = (data, from, to) => Math.sqrt(data.slice(from, to).reduce((sum, v) => sum + v * v, 0) / (to - from))
  const hiss = sounds.hiss.getChannelData(0), parts = Array.from({ length: 20 }, (_, i) => level(hiss, 3200 * i, 3200 * (i + 1)))
  assert.ok(Math.max(...parts) < 1.35 * Math.min(...parts), 'the loop stays level across its join')
  assert.notDeepEqual(sounds.rattle0.getChannelData(0), sounds.rattle1.getChannelData(0))
  // The ball lands as the hand turns.
  const rattle = sounds.rattle0.getChannelData(0), beat = k => (.12 + rattleBeat * k) * 32000 | 0
  for (const k of [0, 2, 5]) assert.ok(level(rattle, beat(k), beat(k) + 900) > 2 * level(rattle, beat(k) - 500, beat(k)))
})

test('paint needs a surface in reach, and stops for water, waves, menus and other views', () => {
  const far = painter()
  far.s.can = 'sprayRed'
  far.s.z = 3
  assert.ok(far.spray.press())
  assert.equal(far.view.paint.dabs, 0)
  assert.ok(far.s.spraying)
  const lake = painter([ground()], .1)
  lake.s.can = 'sprayRed'
  lake.s.pitch = 1.1
  lake.spray.press()
  assert.equal(lake.view.paint.dabs, 0)
  for (const change of [{ wave: {} }, { swimming: true }, { seat: {} }, { binoculars: {} }, { mode: 'map' }]) {
    const { s, spray, view } = painter()
    s.can = 'sprayRed'
    spray.press()
    Object.assign(s, change)
    spray.step(.016)
    assert.equal(s.spraying, 0)
    assert.ok(!spray.press())
    assert.equal(view.paint.dabs, 1)
  }
})

test('finding and using a can leaves distant geometry on the card until a throw needs it', () => {
  const [x, z] = cans[1].spot
  const scene = new T.Scene(), far = wall()
  far.geometry.translate(x + 250, 0, z)
  far.geometry.computeBoundingSphere()
  const position = far.geometry.attributes.position, array = position.array
  let reads = 0
  position.arrayType = Float32Array
  Object.defineProperty(position, 'array', { get() { reads++; return array } })
  scene.add(far, new T.Mesh(new T.PlaneGeometry(5, 5).translate(x, 1, z - 1), solid()))
  const surfacesHere = surfaces(scene)
  const { s, view, player, found } = painter()
  const spray = sprayPaint({ s, player, view, surfaces: surfacesHere, found })
  const y = cans[1].y(x, z, () => 0) + canTall / 2
  Object.assign(s, { x, z: z + 1.4, pitch: Math.atan2(1.77 - y, 1.4) })
  for (let i = 0; i < 160; i++) spray.step(1 / 60)
  assert.equal(spray.target(), 'sprayBlue')
  spray.take('sprayBlue')
  Object.assign(s, { can: 'sprayBlue', pitch: 0 })
  for (let i = 0; i < 160; i++) spray.step(1 / 60)
  assert.ok(spray.aim())
  assert.equal(reads, 0)
  assert.ok(!surfacesHere.ready)
  Object.assign(s, { can: null, cracker: true })
  for (let i = 0; i < 20 && !surfacesHere.ready; i++) spray.step(1 / 60)
  assert.ok(surfacesHere.ready && reads > 0)
})

test('a can on its way from a friend cannot also be taken from its hiding place', () => {
  const { s, view, player, found } = painter()
  const bag = pocket(undefined, () => null, null)
  const spray = sprayPaint({ s, player, view, surfaces: townOf(ground()).index, found, bag })
  const id = 'sprayBlue', { x, y, z } = view.place(id)
  Object.assign(s, { x, z: z + 1.4, pitch: Math.atan2(1.77 - y - canTall / 2, 1.4) })
  assert.equal(spray.target(), id)
  const release = bag.reserve(id, 1)
  assert.equal(spray.target(), undefined)
  assert.equal(spray.find(id), false, 'a prompt from before the request')
  assert.ok(!bag.cans.has(id) && !found.has(id))
  release()
  assert.equal(spray.target(), id)
  bag.cans.add(id)
  assert.equal(spray.target(), undefined)
  assert.equal(spray.find(id), false)
  bag.cans.delete(id)
  assert.equal(spray.find(id), true)
  assert.ok(bag.cans.has(id) && found.has(id))
  assert.equal(spray.find(id), false)
})

test('each hidden can is taken once, and not through a wall', () => {
  const [x, z] = cans[1].spot
  const board = new T.Mesh(new T.PlaneGeometry(2, 3).translate(x, 1, z + .5), solid())
  const { s, spray, found, scene } = painter([board])
  const y = cans[1].y(x, z, () => 0) + canTall / 2
  Object.assign(s, { x, z: z + 1.4, pitch: Math.atan2(1.77 - y, 1.4) })
  assert.equal(spray.target(), undefined)
  board.visible = false
  // The faces nearby are looked up again twice a second.
  for (let i = 0; i < 40; i++) spray.step(1 / 60)
  assert.equal(spray.target(), 'sprayBlue')
  spray.take('sprayBlue')
  assert.ok(found.has('sprayBlue') && spray.target() === undefined)
  assert.equal(scene.children.filter(o => o.isMesh && !o.visible && o.position.x === x).length, 1)
})

test('the oldest paint gives way when the buffer is full', () => {
  const { view, scene } = painter()
  const { index } = townOf(wall())
  const set = everything(index)
  const mesh = scene.getObjectByName('spray paint')
  for (let i = 0; view.paint.dabs * 2 < maxFaces + 400 && i < maxFaces; i++)
    view.paint.lay(set, { x: (i % 50) * .03, y: 1, z: -2, nx: 0, ny: 0, nz: 1, r: .05, color: i % 3 }, .5)
  assert.equal(view.paint.faces, maxFaces)
  assert.equal(mesh.geometry.drawRange.count, maxFaces * 3)
  assert.ok(mesh.visible && !mesh.material.depthWrite)
})

test('the fingertip presses the button without moving the spray origin away from the jet', () => {
  const camera = new T.PerspectiveCamera(73, 16 / 9, .12, 100)
  const hold = carryView(camera, new T.Mesh(new T.BufferGeometry()))
  const can = 'sprayBlue', spare = canModel(can, false, .42)
  const draw = (spraying, canReach, reduced = false) => hold({ can, spraying, canReach }, { lift: 1, release: 5 }, true, 0, reduced)
  draw(0, 0)
  let hand
  camera.traverseVisible(o => { if (o.userData.item?.geometry === spare.geometry) hand = o })
  const [glove, tin] = hand.children, [jet, lip] = tin.children
  const p = tin.geometry.attributes.position
  let top = 0
  for (let i = 1; i < p.count; i++) if (p.getY(i) > p.getY(top)) top = i
  const button = () => tin.getVertexPosition(top, new T.Vector3()).y + tin.position.y
  // Track the same contact point as the fingertip rolls across the button.
  const pad = glove.geometry.attributes.position
  let contact
  for (let i = 0; i < pad.count; i++) {
    if (pad.getY(i) <= .09 || Math.hypot(pad.getX(i), pad.getZ(i)) > .008) continue
    if (contact === undefined || pad.getY(i) < pad.getY(contact)) contact = i
  }
  assert.notEqual(contact, undefined)
  const finger = () => glove.geometry.attributes.position.getY(contact)
  const start = button(), rest = finger()
  draw(2, .3)
  const halfway = button()
  draw(2, 1)
  const pressed = button(), travel = start - pressed
  assert.ok(start > halfway && halfway > pressed && travel > .002 && travel < .004)
  assert.ok(Math.abs(rest - finger() - travel) < .0005)
  assert.ok(Math.abs(jet.position.y + travel) < 1e-6 && jet.position.y === lip.position.y)
  assert.ok(lip.localToWorld(new T.Vector3(...nozzle)).distanceTo(camera.userData.nozzle) < 1e-6)
  assert.equal(spare.getVertexPosition(top, new T.Vector3()).y, p.getY(top))
  draw(0, 1, true)
  assert.equal(button(), start)
  assert.equal(finger(), rest)
  draw(2, 0, true)
  assert.equal(button(), pressed)
})

test('a tap between frames still moves the valve and sends one fading puff, never a second dab', () => {
  const { camera, spray, view, s } = painter()
  const hold = carryView(camera, new T.Mesh())
  const draw = (reduced = false) => {
    hold(s, { lift: 1, release: 5 }, true, 0, reduced)
    view.draw(s, [], s.valveAge, reduced)
  }
  s.can = 'sprayBlue'
  spray.step(2)
  draw()
  const mist = camera.children.find(o => o.isPoints)
  let tin
  camera.traverseVisible(o => { if (o.userData.collar) tin = o.userData.item })
  const down = () => tin.morphTargetInfluences[0]
  assert.equal(down(), 0)
  assert.ok(spray.press())
  spray.release()
  spray.step(.04)
  draw()
  assert.equal(s.spraying, 0)
  assert.equal(down(), 1)
  assert.ok(mist.visible)
  const first = mist.material.opacity
  spray.step(.05)
  draw()
  assert.ok(mist.visible && mist.material.opacity < first)
  assert.ok(down() > 0 && down() < 1)
  draw(true)
  assert.equal(down(), 0)
  assert.equal(mist.visible, false)
  spray.step(.1)
  draw()
  assert.equal(down(), 0)
  assert.equal(mist.visible, false)
  assert.equal(view.paint.dabs, 1)
})

test('the fingers turn the collar, reverse mid-turn and get out of the way as soon as paint flows', () => {
  for (const aspect of [16 / 9, 390 / 844]) {
    const { camera, spray, s } = painter()
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    const hold = carryView(camera, new T.Mesh())
    const [right, left] = camera.children.filter(c => !c.isPoints)
    const draw = (reduced = false) => {
      hold(s, { lift: 1, release: 5 }, true, 0, reduced)
      camera.updateMatrixWorld(true)
      const { item, collar } = right.children.find(c => c.visible && c.userData.collar).userData
      const [jet] = item.children
      assert.ok(jet.localToWorld(new T.Vector3(...nozzle)).distanceTo(camera.userData.nozzle) < 1e-6)
      return collar
    }
    s.can = 'sprayRed'
    spray.step(2)
    const collar = draw(), neutral = collar.rotation.y
    const contact = () => collar.matrixWorld.clone().invert().multiply(left.matrixWorld)
    assert.ok(!left.visible && spray.change(1))
    assert.equal(spray.nozzle, 2)
    spray.step(.07)
    draw()
    assert.ok(left.visible)
    assert.equal(collar.rotation.y, neutral)
    spray.step(.065)
    draw()
    const grasp = contact()
    spray.step(.05)
    draw()
    assert.ok(collar.rotation.y > neutral && collar.rotation.y < neutral + capTurn)
    assert.ok(grasp.elements.every((v, i) => Math.abs(v - contact().elements[i]) < 1e-6))
    const between = s.capDial
    assert.ok(spray.change(-1))
    assert.equal(s.capDial, between)
    spray.step(.02)
    assert.ok(s.capDial < between && s.capDial > 1)
    draw(true)
    assert.equal(collar.rotation.y, neutral)
    assert.equal(left.visible, false)
    assert.ok(spray.press())
    spray.step(.12)
    draw()
    assert.ok(s.spraying && !left.visible)
    assert.ok(spray.change(-1))
    draw()
    assert.equal(collar.rotation.y, neutral - capTurn)
    assert.equal(left.visible, false)
    spray.release()
    spray.change(1)
    spray.step(.14)
    draw()
    assert.ok(left.visible)
    s.can = 'sprayGreen'
    spray.step(.01)
    assert.equal(draw().rotation.y, neutral)
    assert.ok(!left.visible && !s.sprayPuff)
  }
})

test('the nozzle leads the hand on wide and tall screens', () => {
  for (const aspect of [16 / 9, 390 / 844]) {
    const camera = new T.PerspectiveCamera(73, aspect, .12, 100)
    const hold = carryView(camera, new T.Mesh(new T.BufferGeometry()))
    const s = { can: 'sprayBlue', spraying: 2, canReach: 1 }
    hold(s, { lift: 1, release: 5 }, true, 0, false)
    const tip = camera.userData.nozzle.clone().project(camera)
    assert.ok(Math.abs(tip.x) < .85 && Math.abs(tip.y) < .85, aspect + ' ' + tip.toArray())
    s.can = null
    hold(s, { lift: 1, release: 5 }, true, 0, false)
    assert.equal(camera.userData.nozzle, null)
  }
})

const dab = (x, more) => ({ x, y: 26.2, z: -118.4, nx: 0, ny: .6, nz: .8, r: .1, color: 1, ...more })
test('strokes survive the wire to the millimetre and bad ones are dropped', () => {
  const dabs = Array.from({ length: packetDabs }, (_, i) => dab(-1902.4567 + .21 * i))
  const text = writePaint(36 ** 8 - 1, 1, dabs)
  assert.ok(('from 3 paint ' + text).length <= 440, String(text.length))
  const back = readPaint(text)
  assert.equal(back.length, packetDabs)
  back.forEach((d, i) => {
    for (const key of ['x', 'y', 'z', 'r']) assert.ok(Math.abs(d[key] - dabs[i][key]) < .0011, key)
    assert.ok(Math.abs(d.ny - .6) < .01 && Math.abs(Math.hypot(d.nx, d.ny, d.nz) - 1) < 1e-9)
    assert.equal(d.color, 1)
  })
  for (const bad of [null, 5, '', 'a,b', text + ',1', text.replace(',1,', ',7,'), text.padEnd(500, '1'),
    writePaint(1, 1, [dab(9000)]), writePaint(1, 1, [dab(0), dab(20)]), writePaint(1, 1, [dab(0, { r: 2 })]),
    writePaint(1, 1, [dab(0, { ny: 0, nz: 0 })]), '1,1,1e9,2,3,4,5,6,7,8,9,1'])
    assert.equal(readPaint(bad), undefined)
})

test('the log sends each stroke once per link, never back to its author', () => {
  const log = paintLog(3), a = {}, b = {}
  const all = (link, own) => {
    const got = []
    for (let text; (text = log.next(link, own));) got.push(text)
    return got
  }
  log.add('1,mine')
  assert.ok(log.add('2,theirs', a))
  assert.ok(!log.add('2,theirs', b))
  assert.deepEqual(all(a), ['1,mine'])
  assert.deepEqual(all(b), ['1,mine', '2,theirs'])
  assert.deepEqual(all({}, true), ['1,mine'])
  log.add('3,mine')
  log.add('4,mine')
  assert.equal(log.size, 3)
  assert.deepEqual(all(a), ['3,mine', '4,mine'])
  assert.deepEqual(all({}), ['2,theirs', '3,mine', '4,mine'])
})

test('paint from friends waits until the walk comes near', () => {
  const { s, spray, view } = painter([wall(200)])
  const text = writePaint(77, 2, [{ x: 0, y: 1, z: -2, nx: 0, ny: 0, nz: 1, r: .1, color: 2 }])
  s.x = 80
  assert.ok(spray.receive(text, {}))
  assert.ok(!spray.receive(text, {}))
  spray.step(.016)
  assert.equal(view.paint.dabs, 0)
  s.x = 20
  spray.step(.016)
  assert.equal(view.paint.dabs, 1)
  assert.equal(spray.status().waiting, 0)
})

const standing = { x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0 }
const walkerAt = { surface: () => 0, climbing: false, onRoof: false }
test('friends see which can is in hand and when it is spraying', () => {
  const p = position({ ...standing, can: 'sprayBlue', spraying: 1.4 }, walkerAt)
  const seen = readPosition(JSON.stringify(p))
  assert.ok(seen.can === 'sprayBlue' && seen.spray === 1.4 && seen.reaching)
  const idle = readPosition(JSON.stringify(position({ ...standing, can: 'sprayRed', spraying: 0 }, walkerAt)))
  assert.ok(idle.can === 'sprayRed' && !idle.spray && !idle.reaching)
  for (const bad of [{ can: 3 }, { can: -1 }, { can: 'sprayRed' }, { can: 1.5 }])
    assert.equal(readPosition(JSON.stringify({ ...p, ...bad })).can, undefined)
  assert.equal(readPosition(JSON.stringify({ ...p, spray: 50 })).spray, undefined)
})

function connection() {
  const c = new EventEmitter()
  Object.assign(c, { out: [], open: true, serialization: 'raw' })
  c.send = m => c.out.push(m)
  c.close = () => {
    if (!c.open) return
    c.open = false
    c.emit('close')
  }
  return c
}
test('the host passes paint on and brings late joiners up to date, a few packets at a time', t => {
  // A slow test worker must not simulate the hidden host's missed heartbeat.
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.open = true
  peer.destroy = () => peer.emit('close')
  const log = paintLog(), pose = position(standing, walkerAt)
  let token
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { token = key }, sample: () => pose, receive() {},
    onPaint: (text, link) => log.add(text, link), nextPaint: log.next,
  })
  t.after(() => host.leave())
  for (let i = 0; i < 5; i++) log.add('m' + i + ',solo')
  host.start()
  peer.emit('open')
  const strokes = c => c.out.filter(m => m.startsWith('paint ')).map(m => m.slice(6))
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(token).key)
    c.emit('data', 'paint z,early')
    assert.deepEqual(strokes(c), [])
    c.emit('data', JSON.stringify(pose))
    return c
  }
  const a = join()
  t.mock.timers.tick(40)
  assert.equal(strokes(a).length, 2)
  t.mock.timers.tick(40)
  assert.equal(strokes(a).length, 3)
  t.mock.timers.tick(80)
  assert.deepEqual(strokes(a), ['m0,solo', 'm1,solo', 'm2,solo', 'm3,solo', 'm4,solo'])
  const b = join()
  a.emit('data', 'paint a1,hello')
  t.mock.timers.tick(400)
  assert.deepEqual(strokes(b), ['m0,solo', 'm1,solo', 'm2,solo', 'm3,solo', 'm4,solo', 'a1,hello'])
  assert.equal(strokes(a).length, 5)
  // A slow receiver keeps its place in the queue.
  b.dataChannel = { bufferedAmount: 5000 }
  log.add('m5,solo')
  t.mock.timers.tick(160)
  assert.equal(strokes(b).length, 6)
  b.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(80)
  assert.equal(strokes(b).at(-1), 'm5,solo')
  for (let i = 0; i < 1000; i++) a.emit('data', 'paint f' + i + ',flood')
  assert.ok(log.size < 300)
})

test('a lit room stops things but takes no paint, and its doors can swing', () => {
  const scene = new T.Scene(), shop = new T.Group(), door = new T.Group(), plain = new T.MeshBasicMaterial()
  shop.position.set(100, 5, -40)
  shop.rotation.y = .4
  scene.add(shop)
  const counter = new T.Mesh(new T.BoxGeometry(2, 1, .8, 3, 2, 2), plain)
  counter.position.set(0, .5, 0)
  // Every jar is a sphere on the counter, and counts as its box.
  const jars = new T.InstancedMesh(new T.SphereGeometry(.1, 16, 12), plain, 2)
  jars.setMatrixAt(0, new T.Matrix4().makeTranslation(.5, 1.1, 0))
  jars.setMatrixAt(1, new T.Matrix4().makeScale(-1, 1, 1).setPosition(-.5, 1.1, 0))
  const leaf = new T.Mesh(new T.BoxGeometry(1, 1.6, .05), plain)
  leaf.position.x = .5
  door.position.set(0, 1, 2)
  door.add(leaf)
  shop.add(counter, jars, door)
  // A dropped loaf is no shelf.
  const loaf = new T.Group()
  loaf.userData.loose = true
  loaf.add(new T.Mesh(new T.BoxGeometry(.3, .2, .3), new T.MeshLambertMaterial()))
  loaf.position.set(0, 1.1, 0)
  shop.add(loaf)
  scene.updateMatrixWorld(true)
  const index = surfaces(scene), at = new T.Vector3()
  while (!index.prepare(50));
  const down = (x, z) => {
    at.set(x, 2, z).applyMatrix4(shop.matrixWorld)
    return cast(index.collect(at.x - .3, at.y - 2, at.z - .3, at.x + .3, at.y, at.z + .3), at.x, at.y, at.z, 0, -1, 0, 2)
  }
  assert.ok(Math.abs(down(0, .1).y - 6) < 1e-4 && down(0, .1).ny > .99 && !down(0, .1).holds)
  for (const x of [.5, -.5]) for (const z of [0, .08]) assert.ok(Math.abs(down(x, z).y - 6.2) < 1e-4, `jar at ${x}`)
  assert.equal(down(3, 0), undefined)
  // All six sides of a jar face outwards.
  for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) for (const x of [.5, -.5]) {
    at.set(x, 1.1, 0).applyMatrix4(shop.matrixWorld)
    const ray = new T.Vector3(...d).applyQuaternion(shop.quaternion), from = at.clone().addScaledVector(ray, -.3)
    const hit = cast(index.collect(at.x - .4, at.y - .4, at.z - .4, at.x + .4, at.y + .4, at.z + .4), ...from, ...ray, .4)
    assert.ok(d[1] === 1 || Math.abs(hit.distance - .2) < 1e-4, `${d} ${hit?.distance}`)
  }
  assert.ok(Math.abs(down(.6, 2).y - 6.8) < 1e-4)
  door.rotation.y = Math.PI / 2
  scene.updateMatrixWorld(true)
  assert.equal(down(.6, 2), undefined)
  index.refresh()
  while (!index.prepare(50));
  assert.equal(down(.6, 2), undefined)
  assert.ok(Math.abs(down(0, 1.4).y - 6.8) < 1e-4, 'the door is where it stands now')
})
