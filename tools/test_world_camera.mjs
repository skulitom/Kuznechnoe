import assert from 'node:assert/strict'
import test from 'node:test'
import { Euler, PerspectiveCamera, Vector3 } from 'three'
import { cycleGrip } from '../src/cycleModel.js'
import { screenQueries, worldCamera } from '../src/worldCamera.js'

const walk = { mode: 'walk', x: 3, z: 4, yaw: 0, pitch: 0, bob: 0, jump: 0 }
const ride = { speed: 13, turn: 0, bank: .2 }
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`)
function setup(options) {
  const camera = new PerspectiveCamera(48, 1.5, .5, 6300)
  const cats = { draw: (state, time, position, view, fov) => fov }
  const lens = worldCamera(camera, { H: () => 10, eye: () => 12.12, cats, ...options })
  const direction = () => camera.getWorldDirection(new Vector3())
  return { camera, lens, direction }
}

test('the walking view follows the walking surface, crouch and jump and looks along the heading', () => {
  const { camera, lens, direction } = setup()
  lens.place({ ...walk, yaw: Math.PI / 2, jump: .5, crouch: .25 }, 1, { walkSurface: () => 7 })
  close(camera.position.y, 7 + 1.77 + .5 - .25)
  close(direction().x, -1)
  assert.equal(camera.near, .12)
  lens.place(walk, 2)
  close(camera.position.y, 11.77)
})

test('a fixed view overrides the walker and updates the projection', () => {
  const { camera, lens, direction } = setup()
  const target = { from: [8, 9, 10], to: [8, 9, 11], fov: 60 }
  lens.place({ ...walk, target }, 1, { walkSurface: assert.fail })
  assert.deepEqual(camera.position.toArray(), target.from)
  close(direction().z, 1)
  close(camera.projectionMatrix.elements[5], Math.sqrt(3))
})

test('an orbit clears the ridge under the camera but still looks at the lifted centre', () => {
  const { camera, lens, direction } = setup({ eye: (x, z) => z > 20 ? 30 : 12.12 })
  lens.place({ ...walk, mode: 'aerial', r: 24, lift: 2, orbitFov: 50 }, 1)
  assert.deepEqual(camera.position.toArray(), [3, 30, 28])
  close(direction().y, -.6)
  assert.equal(camera.fov, 50)
})

test('a high orbit keeps precipitation and fireworks in front of the near plane', () => {
  const { camera, lens } = setup()
  const high = { ...walk, mode: 'aerial', r: 200, pitch: Math.PI / 6, orbitFov: 50 }
  lens.place(high, 1)
  assert.ok(camera.near > 4)
  lens.place({ ...high, weather: 'snow' }, 2)
  close(camera.near, 4)
  lens.place(high, 3, { shells: [{}] })
  close(camera.near, 1.4)
})

test('a fast ride opens the view gradually and closing it keeps drawing until it settles', () => {
  const { camera, lens } = setup()
  lens.place({ ...walk, ride }, 1)
  assert.equal(camera.fov, 76)
  assert.equal(lens.changingFov, true)
  lens.place(walk, 1.05)
  close(camera.fov, 75.25)
  for (let t = 2; t < 12; t++) lens.place(walk, t)
  assert.equal(lens.changingFov, false)
  assert.equal(camera.fov, 73)
})

test('reduced motion suppresses both the lean and recoil', () => {
  const player = { kick: () => ({ pitch: .1, roll: 0 }) }
  const normal = setup(), still = setup({ reduced: true })
  for (const { lens } of [normal, still]) lens.place({ ...walk, ride }, 1, { player })
  assert.ok(normal.direction().y > .09)
  assert.ok(normal.camera.rotation.z > .07)
  close(still.direction().y, 0)
  close(still.camera.rotation.z, 0)
  assert.equal(still.camera.fov, 73)
})

test('a climber sways with the tree without turning and lets go on leaving it', () => {
  const tree = { x: 3, z: 4, foot: 10, h: 12 }
  const { camera, lens, direction } = setup({ treeAt: () => tree })
  lens.place({ ...walk, climb: { x: 3, z: 4, limbs: [{ bark: true }] } }, 1)
  assert.equal(lens.tree, tree)
  assert.notEqual(camera.position.x, walk.x)
  close(direction().z, -1)
  lens.place(walk, 2)
  assert.ok(!lens.tree)
  assert.equal(camera.position.x, walk.x)
})

test('picking a projected ground point and sighting along its ray agree after resizing', t => {
  t.after(() => {
    delete globalThis.innerWidth
    delete globalThis.innerHeight
  })
  const { camera } = setup()
  camera.position.set(0, 12, 10)
  camera.lookAt(0, 2, 0)
  camera.updateMatrixWorld()
  const { point, project, groundAt, sight } = screenQueries(camera, () => 2, (from, to) => {
    close(from.distanceTo(to), 1)
    return 42
  })
  for (const [width, height] of [[1200, 800], [480, 800]]) {
    globalThis.innerWidth = width
    globalThis.innerHeight = height
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    const [x, y] = point(2, 1)
    assert.deepEqual(point(2, 1, 3), project(2, 5, 1))
    const [a, b] = groundAt(x, y)
    assert.ok(Math.hypot(a - 2, b - 1) < .002)
    const ray = sight({ x, y })
    assert.equal(ray.distance, 42)
    close(ray.way.distanceTo(new Vector3(2, 2, 1).sub(camera.position).normalize()), 0)
    close(sight().way.distanceTo(camera.getWorldDirection(new Vector3())), 0)
  }
})

test('the camera follows the bars up a hill and keeps free look independent of steering', () => {
  const { lens, camera, direction } = setup()
  const cycle = { yaw: .45, speed: 0, lean: 0, pitch: 0 }
  const rider = { ...walk, yaw: cycle.yaw, pitch: .31, fov: 64, seat: { cycle, eye: 1.52 } }
  for (const slope of [-.25, 0, .25]) {
    cycle.pitch = slope
    lens.place(rider, 1)
    camera.updateMatrixWorld()
    const rotation = new Euler(slope, cycle.yaw, 0, 'YXZ')
    for (const side of [-1, 1]) {
      const grip = cycleGrip(side, 0).applyEuler(rotation).add(new Vector3(walk.x, 10, walk.z)).project(camera)
      assert.ok(grip.z < 1 && grip.z > 0 && grip.y < -.42 && grip.y > -.94)
      assert.ok(grip.x * side > .15 && grip.x * side < .62)
    }
    const before = camera.position.clone()
    lens.place({ ...rider, yaw: -1 }, 2)
    close(camera.position.distanceTo(before), 0)
    close(direction().x, Math.sin(1) * Math.cos(rider.pitch))
  }
})

test('the view moves with the chains while looking around, without pitching the horizon', () => {
  const seat = { play: { key: 'hillLeft', q: .78 }, yaw: 0 }
  const s = { ...walk, seat, yaw: Math.PI / 2 }
  const { camera, lens, direction } = setup()
  lens.place(s, 1)
  close(direction().x, -1)
  close(direction().y, 0)
  close(camera.position.x, walk.x)
  assert.ok(camera.position.z > walk.z + .3)
  const calm = setup({ reduced: true })
  calm.lens.place(s, 1)
  close(calm.camera.position.z, walk.z + .08)
  close(calm.camera.position.y, 10.81)
})
