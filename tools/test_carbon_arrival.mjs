import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carbonArrivalView } from '../src/carbonArrival.js'
import { play } from '../src/gameMode.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function arrival(reduced = false, yaw = 0, aspect = 16 / 9, fov = 73) {
  const camera = new T.PerspectiveCamera(fov, aspect, .12, 6300), scene = new T.Scene()
  const x = 1188, z = 114
  const s = { mode: 'walk', x, z, target: null, passenger: { id: 'carbon', x, z, yaw, left: 4 } }
  camera.position.set(x, 21.77, z)
  camera.rotation.set(-.018, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  const update = carbonArrivalView(scene, camera, reduced)
  function show(time) {
    update(s, time)
    scene.updateMatrixWorld()
    return scene.getObjectByName('carbon arrival')
  }
  return { s, show, camera }
}

test('the sheets fit below the sightline through the whole peel, including on upright phones', () => {
  const point = new T.Vector3()
  for (const args of [[0, 16 / 9, 73], [1.7, .45, 73], [-2.1, .52, 55]]) {
    const { show, camera } = arrival(false, ...args)
    for (let frame = 0; frame < 39; frame++) {
      const pair = show(frame / 20)
      pair.traverse(mesh => {
        if (!mesh.isMesh) return
        const p = mesh.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).project(camera)
          assert.ok(Math.abs(point.x) < 1 && point.y < 0 && point.y > -1 && Math.abs(point.z) < 1)
        }
      })
    }
  }
})

test('a clipped original and a copy peel apart, close along both creases and never catch a ray', () => {
  const { show, camera } = arrival()
  const root = show(0), [original, copy] = root.children
  assert.ok(original.position.z > copy.position.z && copy.position.x - original.position.x < 12)
  const spread = age => new T.Box3().setFromObject(show(age), true).getSize(new T.Vector3()).x
  const folded = spread(0)
  show(.3)
  assert.ok(copy.position.y < original.position.y && copy.children[1].rotation.y > .4)
  assert.ok(spread(.94) > 1.9 * folded)
  for (const sheet of [original, copy]) {
    const direction = sheet.getWorldPosition(new T.Vector3()).sub(camera.position).normalize()
    assert.deepEqual(new T.Raycaster(camera.position, direction).intersectObject(root), [])
    const wing = sheet.children[1], proxy = new T.Mesh(wing.geometry, wing.material)
    proxy.matrixWorld.copy(wing.matrixWorld)
    const ray = x => new T.Raycaster(new T.Vector3(x, 0, 10).applyMatrix4(wing.matrixWorld),
      new T.Vector3(0, 0, -1).transformDirection(wing.matrixWorld)).intersectObject(proxy)
    assert.equal(ray(37).length, 0)
    assert.ok(ray(33).length)
  }
  assert.ok(spread(1.76) < folded * 1.3)
  root.traverse(m => {
    assert.ok(!m.castShadow && !m.receiveShadow)
    if (m.isMesh && m.parent !== root) assert.ok(Math.abs(m.rotation.y) > 2.9)
  })
  assert.ok(show(1.96) === undefined)
  assert.ok(show(2.5) === undefined)
})

test('reduced motion holds an open pair still, and cancelled rides cannot replay it', () => {
  const { s, show } = arrival(true)
  const ride = s.passenger
  const matrices = root => {
    const positions = []
    root.traverse(m => positions.push(m.matrixWorld.toArray()))
    return positions
  }
  const item = show(0), first = matrices(item)
  assert.ok(item.children[1].position.x - item.children[0].position.x > 170)
  for (const age of [.14, .6, 1.15, 1.9]) assert.deepEqual(matrices(show(age)), first)
  assert.ok(show(2) === undefined)
  for (const patch of [{ id: 'bench' }, { id: 'freight' }, { left: 0 }, { yaw: NaN }, { x: NaN }]) {
    s.passenger = { ...ride, ...patch }
    assert.ok(show(3) === undefined)
  }
  for (const patch of [{ x: s.x + .3 }, { target: {} }, { mode: 'map' }, { passenger: null }]) {
    s.passenger = { ...ride }
    const before = { ...s }
    assert.ok(show(4) === item)
    Object.assign(s, patch)
    assert.ok(show(4.2) === undefined)
    Object.assign(s, before)
  }
  s.passenger = { ...ride }
  assert.ok(show(5) === item)
  s.mode = 'map'
  assert.ok(show(5.1) === undefined)
  s.mode = 'walk'
  assert.ok(show(5.2) === undefined)
  play('explore')
  s.passenger = { ...ride }
  assert.ok(show(6) === undefined)
})
