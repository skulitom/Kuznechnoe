import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { drawnRooms } from '../src/rooms.js'
import { shopPoint } from '../src/shopPlan.js'
import { halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'
import { installSunShop } from '../src/sunInterior.js'
import { clerk, freezer, rise as shopRise, sill } from '../src/sunPlan.js'
import { surfaces } from '../src/surfaces.js'
import { flight, thick } from '../src/toss.js'

test('Solnishko rays hit the clerk and stop rolling items in front of both displays', () => {
  const scene = new T.Scene(), update = installSunShop(scene, () => new T.Texture())
  update(scene.children[0].position.clone(), { mode: 'walk', sunSwing: 0, sunLift: 0 })
  scene.updateMatrixWorld(true)
  const index = surfaces(scene)
  index.prepare(Infinity)
  const { touch } = drawnRooms(index)
  const [u, d] = clerk, [left, near] = shopPoint(u - .6, -d), [right, far] = shopPoint(u + .4, -d)
  const keeper = touch({}, left, sill + 1.1, near, right - left, 0, far - near, 1)
  assert.ok(keeper && keeper.distance > .2 && keeper.distance < .6)
  for (const floor of [sill, sill + shopRise]) for (const u of [3.1, 4.8, 5.48]) {
    const [x, z] = shopPoint(u, -2), [a, b] = shopPoint(u, -1)
    const hit = touch({}, x, floor + thick, z, a - x, 0, b - z, 1)
    assert.ok(hit && 2 - hit.distance + thick > freezer[3] + .03, 'leave room to reach the item')
  }
})

test('throwing glass and placing an item in the lounge leave the rest of the flat alone', () => {
  const scene = new T.Scene(), update = stairwell(scene, () => new T.Texture())
  const floor = stairBay.sill + flatStep * rise, y = floor + 1.5
  const [x, z] = stairPoint(halfWidth + 1.5, -flatDepth - 4.5)
  const dx = Math.cos(stairBay.angle), dz = Math.sin(stairBay.angle)
  update(new T.Vector3(x, y, z), { season: 3, timeOfDay: 'night' }, 0)
  const index = surfaces(scene)
  index.prepare(Infinity)
  let faces = 0
  const { touch } = drawnRooms({ ready: index.ready, contact(...args) {
    const nearby = index.contact(...args)
    faces += nearby.count
    return nearby
  } })
  const result = flight({ x, y, z, vx: dx * 13.9, vy: 1.3, vz: dz * 13.9 }, {
    surface: () => floor, wallAt: () => false, roofTop: () => -Infinity,
    room: () => ({ floor, ceiling: floor + 2.68 }), touch, brittle: { wall: 7.3, floor: () => 10 },
  })
  assert.equal(result.broken, 1)
  assert.ok(result.y > floor + .4 && result.y < floor + .6, 'the pieces land on the chair')
  assert.ok(faces < 5000, `the flight and fall gathered ${faces} faces`)
  faces = 0
  const hit = touch({}, x, y, z, dx, 0, dz, 2.1)
  assert.ok(Math.abs(hit.distance - 1.67) < .01, 'the same partition')
  assert.ok(faces < 1000, `placing an item gathered ${faces} faces`)
})

test('a diagonal probe skips off-line stock and only reuses its own path', t => {
  const scene = new T.Scene()
  const shelf = new T.InstancedMesh(new T.BoxGeometry(.06, .04, .1), new T.MeshLambertMaterial(), 21 * 21)
  for (let x = 0; x <= 20; x++) for (let y = 0; y <= 20; y++)
    shelf.setMatrixAt(x * 21 + y, new T.Matrix4().makeTranslation(x / 10, y / 10, 0))
  scene.add(shelf)
  const index = surfaces(scene)
  index.prepare(Infinity)
  t.mock.method(performance, 'now', () => 0)
  t.mock.method(index, 'contact')
  const { touch } = drawnRooms(index), item = {}
  const hit = touch(item, -.5, -.5, 0, 1, 1, 0, 3)
  assert.ok(Math.abs(hit.y + .02) < 1e-5)
  const reverse = touch(item, 2.4, 2.4, 0, -1, -1, 0, 2)
  assert.ok(Math.abs(reverse.y - 2.02) < 1e-5)
  assert.equal(index.contact.mock.callCount(), 1)
  const faces = index.contact.mock.calls[0].result.count
  assert.ok(faces <= 21 * 12, `one diagonal gathered ${faces} faces`)
  // Same enclosing box, opposite diagonal. Both endpoints have to be checked.
  const other = touch(item, -.5, 2.5, 0, 1, -1, 0, 3)
  assert.ok(Math.abs(other.x + .02) < 1e-5)
  assert.equal(index.contact.mock.callCount(), 2)
})

test('the same throw sees a new shelf and loses it when its room leaves', () => {
  const scene = new T.Scene(), room = new T.Group()
  const shelf = new T.Mesh(new T.BoxGeometry(2, .2, 1), new T.MeshBasicMaterial())
  shelf.position.y = 1
  room.add(shelf)
  const index = surfaces(scene), item = {}
  index.prepare(Infinity)
  const { touch, columns } = drawnRooms(index), area = columns(0, 2)
  const height = () => [touch(item, 0, 2, 0, 0, -1, 0, 2)?.y, area.down(0, 2, 0)]
  assert.deepEqual(height(), [undefined, undefined])
  scene.add(room)
  index.refresh()
  index.prepare(Infinity)
  for (const h of height()) assert.ok(Math.abs(h - 1.1) < 1e-5)
  scene.remove(room)
  index.refresh()
  index.prepare(Infinity)
  assert.deepEqual(height(), [undefined, undefined])
})

test('reuse covers both ends of a probe and expires as doors move', t => {
  const scene = new T.Scene(), shape = new T.BoxGeometry(.2, 1, 1)
  const door = new T.Mesh(shape, new T.MeshLambertMaterial())
  door.position.x = -1
  scene.add(door)
  const index = surfaces(scene)
  const item = {}, { touch } = drawnRooms(index)
  const ray = (x, dx, far) => touch(item, x, 0, 0, dx, 0, 0, far)
  let now = 0
  t.mock.method(performance, 'now', () => now)
  t.mock.method(index, 'contact')
  assert.equal(ray(0, 1, 2), undefined)
  index.prepare(Infinity)
  assert.equal(ray(0, 1, 2), null)
  assert.equal(ray(1.9, -1, 1.6), null)
  assert.equal(index.contact.mock.callCount(), 1, 'a shorter reverse probe stays inside')
  assert.ok(Math.abs(ray(0, -1, 2).distance - .9) < 1e-5, 'the end went outside')
  assert.ok(Math.abs(ray(-3, 1, 3).distance - 1.9) < 1e-5, 'the start went outside')
  assert.equal(index.contact.mock.callCount(), 3)
  door.position.z = 2
  scene.updateMatrixWorld()
  now += 401
  assert.equal(ray(-3, 1, 3), null)
})
