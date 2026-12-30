import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { paintLater } from '../src/latePaint.js'
import { alreadyDrawn, drawAgain } from '../src/sameAgain.js'
import { neighbourhoodCats } from '../src/cats.js'
import { stairwell } from '../src/stairwell.js'
import { breakfastDishes, fresh } from '../src/teaPlan.js'
import { firstStep } from '../src/viewModes.js'
import { drawBehind, drawFirstRoom, drawLater, drawPart, firstDraws, flatAtStart, largeFacades, portions, roomAtStart, roomUploads, sendBuffers, surfacesOf } from '../src/warmUp.js'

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
  const rocks = {}, grass = {}
  const hidden = shape(rocks, 4, room), dormant = shape(grass, 32)
  dormant.count = 0
  shape(rocks, 6, room)
  shape({}, 0)
  shape({}, 8).geometry.setDrawRange(0, 0)
  // The active street still wins over a smaller, dormant group.
  shape(linked, 1).count = 0
  const skip = new Set([mirror])
  const chosen = firstDraws({ properties }, scene, skip)
  assert.deepEqual(chosen.map(o => o.id), [small, rain, hidden, dormant].map(o => o.id))
  assert.equal(dormant.count, 0)
  assert.equal(room.visible, false)
  assert.equal(big.count, 14)
  assert.equal(rain.count, 12)
  assert.deepEqual([...skip], [mirror])
})

test('a dormant group lends one copy to the loading screen without keeping its bounds', () => {
  const scene = new T.Scene(), camera = new T.Camera()
  const grass = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(), 8)
  const empty = new T.InstancedMesh(grass.geometry, grass.material, 0)
  grass.count = 0
  grass.visible = false
  scene.add(grass, empty)
  let target = null
  const renderer = {
    shadowMap: {}, getRenderTarget: () => target, setRenderTarget(value) { target = value },
    render() {
      assert.ok(grass.visible)
      assert.equal(empty.count, 0)
      assert.equal(grass.count, target ? 0 : 1)
      if (!target && !grass.boundingSphere) grass.computeBoundingSphere()
      throw Error('draw interrupted')
    },
  }
  for (const view of [null, {}]) {
    assert.throws(() => drawPart(renderer, scene, camera, [grass, empty], view), /draw interrupted/)
    assert.equal(grass.visible, false)
    assert.equal(grass.count, 0)
    assert.equal(grass.boundingSphere, null)
    assert.equal(target, null)
  }
})

test('only a startup that furnishes the flat needs the landing for posters and notes', () => {
  const stairs = new T.Group(), entrance = new T.Group()
  const flat = { make() {}, at: stairs }
  entrance.position.set(1200, 0, 80)
  entrance.add(stairs)
  stairs.position.set(3, 5, 8)
  const away = { make() {}, get at() { throw Error('unexpected room lookup') } }
  assert.deepEqual(flatAtStart([away], away.make, false), {})
  assert.deepEqual(flatAtStart([away], flat.make, true), {})
  const { home, here } = flatAtStart([away, flat], flat.make, true)
  assert.equal(home, flat)
  assert.deepEqual(here, { mode: 'walk', x: 1203, z: 88 })
})

test('the hidden flat includes breakfast and steam before the first climb without changing the saved meal', () => {
  const scene = new T.Scene(), { furnish } = stairwell(scene, () => new T.Texture()), home = furnish()
  const tea = { ...fresh(), placemat: true, breakfast: 3, dish: breakfastDishes[1], day: 1, poured: 0 }
  const state = { tea, season: 1, timeOfDay: 'morning' }, before = structuredClone(state)
  const visible = home.visible
  furnish.arrange(state)
  const things = surfacesOf([home])
  assert.ok(things.some(o => o.name === 'tea rings'))
  assert.ok(things.some(o => o.isSprite && o.visible), 'hot tea')
  const dish = things.find(o => o.parent.userData.dish === tea.dish)
  assert.ok(dish?.isInstancedMesh)
  assert.ok(dish.parent.visible)
  assert.deepEqual(state, before)
  assert.equal(home.visible, visible)
  furnish.arrange(state)
  assert.equal(surfacesOf([home]).length, things.length)
  tea.breakfast = 0
  furnish.arrange(state)
  assert.equal(dish.parent.visible, false)
})

test('the software first draw warms only the hidden flat and restores the canvas between batches', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), light = new T.DirectionalLight()
  scene.add(light)
  const { furnish } = stairwell(scene, () => new T.Texture())
  for (const step of [firstStep, { x: 1203.2, z: 88.2 }, { x: 1218, z: 97.175 }]) {
    assert.ok(roomAtStart(furnish, { ...step, mode: 'walk' }))
  }
  assert.ok(!roomAtStart(furnish, { ...firstStep, mode: 'map' }))
  const acrossTown = { mode: 'walk', x: 0, z: 0 }
  assert.ok(!roomAtStart(furnish, acrossTown))
  assert.ok(roomAtStart(furnish, acrossTown, Infinity))
  for (const mode of ['aerial', 'map']) assert.ok(!roomAtStart(furnish, { ...acrossTown, mode }, Infinity))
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

test('late software rooms share spare time without touching the walk picture or compiling new variants', async () => {
  const scene = new T.Scene(), camera = new T.Camera(), room = new T.Group()
  room.visible = false
  scene.add(room)
  const children = scene.children, linked = new Map(), previous = {}, draws = []
  let target = previous, dot, pending, slots = 0, release
  const gl = { isContextLost: () => false }
  const renderer = {
    properties: linked, shadowMap: { needsUpdate: true },
    getContext: () => gl, getRenderTarget: () => target, setRenderTarget(t) { target = t },
    render(view) {
      dot ??= target
      assert.equal(target, dot)
      assert.deepEqual([target.width, target.height], [1, 1])
      assert.ok(!pending && !this.shadowMap.needsUpdate)
      assert.ok(view.children.every(o => o.visible && o.geometry.drawRange.count === 3))
      draws.push(view.children.map(o => o.name))
    },
  }
  function mesh(name, properties = {}) {
    const item = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial())
    item.name = name
    item.visible = false
    room.add(item)
    linked.set(item.material, { currentProgram: {}, outputColorSpace: T.LinearSRGBColorSpace, toneMapping: T.NoToneMapping, ...properties })
    return item
  }
  const items = Array.from({ length: 9 }, (_, i) => mesh(i))
  const unready = mesh('sheet')
  const sheet = unready.material.map = new T.Texture()
  sheet.needsUpdate = true
  linked.set(sheet, { __version: 0 })
  Object.defineProperty(sheet.source, 'data', { get() { assert.fail('forced paint') } })
  const changing = mesh('changed')
  mesh('tone', { toneMapping: T.ACESFilmicToneMapping })
  mesh('screen', { outputColorSpace: T.SRGBColorSpace })
  mesh('unlinked', { currentProgram: null })
  const idle = async () => {
    slots++
    if (slots === 2) {
      room.remove(items[8])
      changing.material.needsUpdate = true
    }
    return { timeRemaining: () => 8 }
  }
  const frames = { shown: () => pending }
  let finish
  pending = new Promise(resolve => { release = resolve })
  const upload = roomUploads(renderer, scene, camera, frames, idle,
    () => new Promise(resolve => { finish = resolve }))
  const first = upload(room.children.slice())
  const second = upload([mesh('next')])
  await new Promise(setImmediate)
  assert.equal(slots, 0)
  release()
  pending = null
  await new Promise(setImmediate)
  assert.deepEqual(draws, [[0, 1, 2, 3, 4, 5, 6, 7]])
  assert.equal(slots, 1)
  assert.equal(target, previous)
  assert.equal(scene.children, children)
  assert.ok(items.every(o => !o.visible && o.geometry.drawRange.count === Infinity))
  assert.ok(renderer.shadowMap.needsUpdate)
  finish()
  await first
  await new Promise(setImmediate)
  assert.deepEqual(draws[1], ['next'])
  finish()
  await second
  dot = undefined
  let attempts = 0
  const send = roomUploads(renderer, scene, camera, frames, async () => {
    if (!attempts++) throw Error('interrupted')
    return { timeRemaining: () => attempts === 2 ? 1 : 8 }
  }, async () => {})
  const interrupted = send([mesh('bad')])
  const later = send([mesh('retry')])
  await assert.rejects(interrupted, /interrupted/)
  await later
  assert.equal(attempts, 3)
  assert.deepEqual(draws[2], ['retry'])
})

test('late room uploads yield to new frames, short idle deadlines and context loss', async () => {
  const scene = new T.Scene(), mesh = new T.Mesh(new T.PlaneGeometry())
  scene.add(mesh)
  const linked = { currentProgram: {}, outputColorSpace: T.LinearSRGBColorSpace, toneMapping: T.NoToneMapping }
  let busy = false, lost = false, time = 10, attempts = 0
  const renderer = {
    properties: { get: () => linked }, getContext: () => ({ isContextLost: () => lost }),
    render() { assert.fail('no spare GPU or CPU slot') },
  }
  const send = roomUploads(renderer, scene, new T.Camera(), { shown: () => busy }, async () => {
    attempts++
    busy = time === 10
    return { timeRemaining: () => time }
  })
  await send([mesh])
  time = 1
  await send([mesh])
  time = 9
  lost = true
  await send([mesh])
  assert.equal(attempts, 5)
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

test('desktop sends terrain and large street buffers once without waking their materials or view hooks', () => {
  const road = new T.Mesh(new T.PlaneGeometry(1, 1, 120, 120))
  const empty = new T.Mesh(road.geometry.clone())
  empty.geometry.setDrawRange(0, 0)
  const tile = new T.Mesh(new T.PlaneGeometry())
  tile.material.userData.terrain = true
  const small = new T.Mesh(new T.BoxGeometry())
  const trees = new T.InstancedMesh(small.geometry, small.material, 5000)
  trees.visible = false
  const hook = road.onBeforeRender = road.onAfterRender = road.onBeforeShadow = () => assert.fail('street hook')
  const surface = road.material, range = road.geometry.drawRange, view = new T.Camera()
  const before = {}, streets = [empty, road, road.clone(), tile, tile.clone(), small, trees]
  let target = before, cleaned = 0, calls = 0
  const renderer = {
    shadowMap: { needsUpdate: true },
    getRenderTarget: () => target,
    setRenderTarget(next) { target = next },
    render(scene, camera) {
      calls++
      assert.equal(camera, view)
      assert.equal(target.width, 1)
      assert.equal(renderer.shadowMap.needsUpdate, false)
      assert.deepEqual(scene.children, [road, tile, trees])
      assert.notEqual(road.material, surface)
      assert.ok(road.material.isMeshBasicMaterial)
      assert.equal(road.material, tile.material)
      assert.equal(trees.material, road.material)
      assert.equal(trees.count, 1)
      assert.deepEqual(road.geometry.drawRange, { start: 0, count: 3 })
      road.onBeforeRender()
      road.onAfterRender()
      target.addEventListener('dispose', () => cleaned++)
      road.material.addEventListener('dispose', () => cleaned++)
      if (calls === 2) throw Error('lost context')
    },
  }
  for (const failure of [false, true]) {
    const send = () => [...sendBuffers(renderer, view, streets)]
    if (failure) assert.throws(send, /lost context/)
    else assert.equal(send().length, 1)
    assert.equal(road.material, surface)
    assert.equal(road.geometry.drawRange, range)
    assert.equal(road.onBeforeRender, hook)
    assert.equal(road.onAfterRender, hook)
    assert.equal(trees.visible, false)
    assert.equal(trees.count, 5000)
    assert.equal(trees.material, small.material)
    assert.equal(target, before)
    assert.equal(renderer.shadowMap.needsUpdate, true)
    assert.equal(cleaned, 2 * calls)
  }
  trees.boundingSphere = null
  trees.computeBoundingSphere = () => { throw Error('measurement failed') }
  assert.throws(() => sendBuffers(renderer, view, streets).next(), /measurement failed/)
  assert.equal(road.material, surface)
  assert.equal(road.geometry.drawRange, range)
  assert.equal(trees.material, small.material)
})

test('small street meshes share a background turn until a second new program needs its first draw', async () => {
  const scene = new T.Scene(), camera = new T.Camera(), visits = []
  const programs = new Map(), geometry = new T.BoxGeometry()
  const add = (name, program) => {
    const mesh = new T.Mesh(geometry)
    mesh.name = name
    scene.add(mesh)
    programs.set(mesh.material, { currentProgram: program })
    return mesh
  }
  const green = {}, stone = {}, roof = {}
  const street = [add('leaves', green), add('clover', green), add('wall', stone), add('roof', roof),
    add('stairs', stone), add('grass', green), add('slates', roof)]
  const renderer = {
    properties: programs, shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    render(scene) { visits.push(scene.children.map(mesh => mesh.name)) },
  }
  let turns = 0
  await drawLater(renderer, scene, camera, { there: () => true }, () => street, [], undefined, async () => {
    if (++turns === 3) scene.remove(street[2])
  }, () => 0)
  assert.deepEqual(visits, [['leaves', 'clover'], ['roof'], ['stairs', 'grass', 'slates']])
  assert.equal(turns, 4, 'skip a removed mesh and leave its program for the steps')
})

test('a jump between background draws keeps the remaining meshes and sends the new neighbours first', async () => {
  const scene = new T.Scene(), camera = new T.Camera(), sent = []
  const programs = new Map(), geometry = new T.BoxGeometry()
  geometry.computeBoundingSphere()
  const street = [0, 1, 100, 95].map(x => {
    const mesh = new T.Mesh(geometry)
    mesh.position.x = x
    scene.add(mesh)
    programs.set(mesh.material, { currentProgram: {} })
    return mesh
  })
  scene.updateMatrixWorld()
  const renderer = {
    properties: programs, shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    render(scene) {
      for (const mesh of scene.children) sent.push(mesh.position.x)
      camera.position.x = 100
    },
  }
  await drawLater(renderer, scene, camera, { there: () => true }, () => street, [], undefined, async () => {}, () => 0)
  assert.deepEqual(sent, [0, 100, 95, 1])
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
  const left = street[1]
  visits.length = 0
  await drawLater(renderer, scene, camera, { there: () => true }, () => [left, far], [], undefined, async () => {
    if (++frames === 5) see(left)
  }, () => 0)
  assert.deepEqual(visits, [['far']])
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

test('portrait previews also cover the street revealed as the first steps widen the lens', () => {
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(56, 390 / 844, .12, 900)
  const water = new T.Object3D(), original = new T.Vector4(0, 0, 390, 844), viewport = original.clone()
  eye.rotation.set(.07, 2.4, 0, 'YXZ')
  scene.add(eye, water)
  const orientation = eye.quaternion.clone(), previews = []
  drawBehind({
    getViewport: target => target.copy(viewport),
    setViewport(v, ...args) { if (v.isVector4) viewport.copy(v); else viewport.set(v, ...args) },
    render(town, lens) {
      assert.ok(!water.visible && !eye.visible)
      assert.ok(viewport.z < original.z && viewport.w < original.w)
      assert.ok(lens.projectionMatrix.elements[0] < 1 / Math.sqrt(3))
      previews.push(lens.getWorldDirection(new T.Vector3()))
    },
  }, scene, eye, [water], true)
  assert.equal(previews.length, 3)
  for (let i = 0; i < 360; i++) {
    const angle = i * Math.PI / 180, direction = new T.Vector3(Math.sin(angle), 0, Math.cos(angle))
    assert.ok(previews.some(forward => forward.dot(direction) >= .5))
  }
  assert.deepEqual(viewport, original)
  assert.ok(water.visible && eye.visible && eye.quaternion.equals(orientation))
})
