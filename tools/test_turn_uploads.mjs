import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { paintLater } from '../src/latePaint.js'
import { alreadyDrawn, drawAgain } from '../src/sameAgain.js'
import { neighbourhoodCats } from '../src/cats.js'
import { stairwell } from '../src/stairwell.js'
import { firstStep } from '../src/viewModes.js'
import { drawBehind, drawFirstRoom, drawLater, firstDraws, largeFacades, portions, roomAtStart, surfacesOf } from '../src/warmUp.js'

test('large painted walls get separate loading pauses within the pixel limit', () => {
  const scene = new T.Scene(), sent = []
  function wall(width) {
    const map = new T.Texture({ nodeName: 'CANVAS', width, height: 1000 })
    map.needsUpdate = true
    scene.add(new T.Mesh(undefined, new T.MeshBasicMaterial({ map })))
    return map
  }
  const small = wall(1000), end = wall(2000), front = wall(4000), back = wall(3000)
  scene.add(new T.Mesh(undefined, new T.MeshBasicMaterial({ map: front })))
  const room = wall(5000)
  let painted = false
  paintLater(room, (function* () { painted = true })())
  const steps = largeFacades({ initTexture(map) { sent.push(map) } }, scene, 6500000)
  steps.next()
  assert.deepEqual(sent, [front])
  steps.next()
  assert.deepEqual(sent, [front, end])
  assert.ok(steps.next().done)
  assert.ok(!painted && !sent.includes(small) && !sent.includes(back))
  assert.equal(room.image.width, 5000) // finish this fixture before the next walk
})

test('software gives each linked program one small draw, skipping mirrors and empty meshes', () => {
  const scene = new T.Scene(), properties = new Map()
  const linked = {}, other = {}
  function shape(program, count, parent = scene) {
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(), count)
    parent.add(mesh)
    properties.set(mesh.material, { currentProgram: program })
    return mesh
  }
  const big = shape(linked, 14), small = shape(linked, 3)
  const rain = shape(other, 12), mirror = shape(other, 1)
  const room = new T.Group()
  scene.add(room)
  room.visible = false
  shape(other, 2, room)
  shape(linked, 0)
  shape(other, 1).geometry.setDrawRange(0, 0)
  shape(undefined, 1)
  const skip = new Set([mirror])
  assert.deepEqual(firstDraws({ properties }, scene, skip), [small, rain])
  assert.equal(big.count, 14)
  assert.equal(rain.count, 12)
  assert.deepEqual([...skip], [mirror])
})

test('the software first draw warms only the hidden flat and restores the canvas between batches', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), light = new T.DirectionalLight()
  scene.add(light)
  const { furnish } = stairwell(scene, () => new T.Texture())
  for (const step of [firstStep, { x: 1203.2, z: 88.2 }, { x: 1218, z: 97.175 }]) {
    assert.ok(roomAtStart(furnish, { ...step, mode: 'walk' }))
  }
  assert.ok(!roomAtStart(furnish, { ...firstStep, mode: 'map' }))
  assert.ok(!roomAtStart(furnish, { mode: 'walk', x: 0, z: 0 }))
  const home = furnish(), cats = neighbourhoodCats(scene, () => 26.8, { blocked: () => false })
  const pet = cats.prepareHome(), surfaces = surfacesOf([home, pet]), seen = new Set(), children = scene.children
  assert.equal(cats.prepareHome(), pet)
  assert.equal(scene.children.filter(child => child.userData.alive).length, 1)
  assert.equal(new Set(surfacesOf([pet]).map(o => o.material)).size, 2, 'fur and contact shadow')
  const canvas = new T.Vector4(0, 0, 1280, 720), clip = new T.Vector4(1, 2, 350, 120)
  const viewport = canvas.clone(), scissor = clip.clone(), previous = {}
  let clipped = false, target = previous, ratio = .55
  const renderer = {
    shadowMap: { needsUpdate: true },
    getPixelRatio: () => ratio, getRenderTarget: () => target, setRenderTarget(value) { target = value },
    getViewport: value => value.copy(viewport), getScissor: value => value.copy(scissor),
    setViewport: (x, ...rest) => x.isVector4 ? viewport.copy(x) : viewport.set(x, ...rest),
    setScissor: (x, ...rest) => x.isVector4 ? scissor.copy(x) : scissor.set(x, ...rest),
    getScissorTest: () => clipped, setScissorTest(value) { clipped = value },
    render(view, lens) {
      assert.equal(target, null)
      assert.equal(lens, camera)
      assert.ok(clipped && !this.shadowMap.needsUpdate)
      assert.ok(viewport.equals(scissor))
      assert.deepEqual(scissor.clone().multiplyScalar(ratio).floor().toArray(), [0, 0, 1, 1])
      assert.ok(view.children.includes(light))
      for (const object of view.children) if (!object.isLight) seen.add(object)
    },
  }
  function restored() {
    assert.equal(scene.children, children)
    assert.equal(target, previous)
    assert.ok(!home.visible && !pet.visible && renderer.shadowMap.needsUpdate && !clipped)
    assert.ok(viewport.equals(canvas) && scissor.equals(clip))
  }
  let batches = 0
  for (const _ of drawFirstRoom(renderer, scene, camera, surfaces)) {
    restored()
    batches++
    ratio = 1.75
    viewport.copy(canvas.set(0, 0, 960, 540))
  }
  assert.ok(batches > 1)
  assert.deepEqual(seen, new Set(surfaces))
  renderer.render = () => { throw Error('interrupted') }
  assert.throws(() => drawFirstRoom(renderer, scene, camera, surfaces).next(), /interrupted/)
  restored()
})

test('small shapes with large instance or index buffers get their own upload budget', () => {
  const shape = new T.BoxGeometry(), first = new T.InstancedMesh(shape, undefined, 6000)
  const second = new T.InstancedMesh(shape, undefined, 6000)
  const many = new T.Mesh(new T.BoxGeometry())
  many.geometry.setIndex(new T.Uint32BufferAttribute(90000, 1))
  assert.deepEqual(portions([first, second, many]), [[first], [second], [many]])
})

test('neighbouring cells pay once for shared interleaved data and never read arrays back', () => {
  const shared = new T.InterleavedBuffer(new Float32Array(8000 * 6), 6)
  function cell() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.InterleavedBufferAttribute(shared, 3, 0))
    geometry.setAttribute('normal', new T.InterleavedBufferAttribute(shared, 3, 3))
    geometry.setIndex([0, 1, 2])
    return new T.Mesh(geometry)
  }
  const a = cell(), b = cell(), c = cell()
  c.geometry.index.numberSize = 2
  Object.defineProperty(c.geometry.index, 'array', { get() { assert.fail('read back') } })
  assert.deepEqual(portions([a, b, c], 24, 12000, shared.array.byteLength + 12), [[a, b, c]])
  assert.deepEqual(portions([a, b, c], 24, 12000, shared.array.byteLength + 6), [[a], [b, c]])
})

test('a first view and a quick turn free their upload slots for the unseen street', async () => {
  const scene = new T.Scene(), camera = new T.Camera(), visits = []
  let bound
  const program = { getUniforms: () => ({ map: {} }) }
  const renderer = {
    domElement: new EventTarget(), shadowMap: {}, properties: { get: () => ({ currentProgram: program }) },
    getContext: () => ({ getParameter: () => bound }), getRenderTarget() {}, setRenderTarget() {},
    renderBufferDirect() { bound = {} },
    render(scene) { visits.push(scene.children.map(object => object.name)) },
  }
  drawAgain(renderer)
  const street = ['front', 'left', 'right', 'far'].map(name => {
    const position = new T.Float32BufferAttribute(7000 * 3, 3)
    const mesh = new T.Mesh(new T.BufferGeometry().setAttribute('position', position))
    mesh.name = name
    scene.add(mesh)
    return mesh
  })
  const see = o => renderer.renderBufferDirect(camera, scene, o.geometry, o.material, o, null)
  const [front, , right, far] = street
  see(front)
  assert.ok(alreadyDrawn(renderer, front))
  let frames = 0
  await drawLater(renderer, scene, camera, { there: () => true }, () => street, [], undefined, async () => {
    if (++frames === 2) see(right)
  }, () => 0)
  assert.deepEqual(visits, [['left'], ['far']])
  assert.equal(frames, 3)
  assert.ok(!alreadyDrawn(renderer, far))
  right.material.needsUpdate = true
  assert.ok(!alreadyDrawn(renderer, right))
  front.geometry.setIndex([0, 1, 2])
  assert.ok(!alreadyDrawn(renderer, front))
  see(front)
  assert.ok(alreadyDrawn(renderer, front))
  front.onBeforeShadow = () => {}
  assert.ok(!alreadyDrawn(renderer, front))
  renderer.domElement.dispatchEvent(new Event('webglcontextrestored'))
  delete front.onBeforeShadow
  assert.ok(!alreadyDrawn(renderer, front))
})

test('the first turn samples behind the eye and restores the viewport, hands and water', () => {
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(60, 1, .1, 90)
  const mirror = new T.Object3D(), hidden = new T.Object3D()
  hidden.visible = false
  scene.add(eye, mirror, hidden)
  eye.layers.enable(1)
  eye.position.set(6, 3, 11)
  eye.rotation.set(.4, 2, 0, 'YXZ')
  const ahead = eye.getWorldDirection(new T.Vector3()).setY(0).normalize()
  const original = new T.Vector4(1, 2, 900, 500), viewport = original.clone()
  const renderer = {
    getViewport: target => target.copy(viewport),
    setViewport(a, ...args) { if (a.isVector4) viewport.copy(a); else viewport.set(a, ...args) },
    render(town, lens) {
      assert.equal(town, scene)
      assert.ok(lens.layers.isEnabled(1))
      assert.deepEqual(lens.position, eye.position)
      assert.ok(lens.getWorldDirection(new T.Vector3()).dot(ahead) < -.999)
      assert.ok(viewport.z < original.z && viewport.w < original.w)
      assert.ok(!eye.visible && !mirror.visible && !hidden.visible)
      throw Error('lost context')
    },
  }
  assert.throws(() => drawBehind(renderer, scene, eye, [mirror, hidden]), /lost context/)
  assert.deepEqual(viewport, original)
  assert.ok(eye.visible && mirror.visible && !hidden.visible)
})

test('the two study previews cover the back and both sides without turning the player', () => {
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(74, 16 / 9, .12, 900)
  const water = new T.Object3D(), view = new T.Vector4(3, 4, 1280, 720), viewport = view.clone()
  eye.rotation.set(-.5, 1.9, 0, 'YXZ')
  eye.position.set(8, 2, 1)
  scene.add(eye, water)
  const opening = eye.quaternion.clone()
  const forward = eye.getWorldDirection(new T.Vector3()).setY(0).normalize()
  const sides = []
  drawBehind({
    getViewport: target => target.copy(viewport),
    setViewport(v, ...args) { if (v.isVector4) viewport.copy(v); else viewport.set(v, ...args) },
    render(town, lens) {
      assert.ok(!water.visible && !eye.visible)
      assert.deepEqual(lens.position, eye.position)
      assert.ok(viewport.z < view.z && viewport.w < view.w)
      const dir = lens.getWorldDirection(new T.Vector3())
      assert.ok(Math.abs(dir.dot(forward) + .5) < 1e-6)
      assert.ok(lens.projectionMatrix.elements[0] < 1 / Math.sqrt(3)) // half-width over 60 degrees
      sides.push(Math.sign(dir.cross(forward).y))
    },
  }, scene, eye, [water], true)
  assert.deepEqual(sides.sort(), [-1, 1])
  assert.ok(eye.quaternion.equals(opening))
  assert.deepEqual(viewport, view)
  assert.ok(water.visible && eye.visible)
})
