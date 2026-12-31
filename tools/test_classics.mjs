import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { cards, classicDisplays, classics, packs } from '../src/classicRange.js'
import { paintLater, paintOnDemand } from '../src/latePaint.js'
import { classicPrint, prepareClassics } from '../src/classicPrint.js'
import { classicStock } from '../src/classicShelves.js'
import { groceryShelves } from '../src/marketShelves.js'
import { installMarket } from '../src/marketInterior.js'
import { marketSight } from '../src/marketSight.js'
import { drawAgain } from '../src/sameAgain.js'
import { endBay, shopPosition } from '../src/marketPlan.js'
import { batch } from '../src/shopBatch.js'
import { installSunShop } from '../src/sunInterior.js'
import { paintRoom, roomAtStart, roomsAhead } from '../src/warmUp.js'
import { allStalls } from '../src/wares.js'
import * as aptekaStock from '../src/aptekaStock.js'
import * as krasnoeStock from '../src/krasnoeStock.js'
import * as sweetShopStock from '../src/sweetShopStock.js'

const products = Object.values(classics).flatMap(items => Object.entries(items))
const surface = () => new THREE.Texture()
const id = ([x, y]) => Math.fround(x) + ',' + Math.fround(y)

function openShop(install, ...args) {
  const scene = new THREE.Scene()
  const update = install(scene, ...args)
  update(scene.children[0].position.clone(), { x: 0, z: 0, mode: 'walk', sunSwing: 0, sunLift: 0 }, 0)
  const meshes = []
  let triangles = 0
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    meshes.push(mesh)
    const { index, attributes } = mesh.geometry
    triangles += (index ?? attributes.position).count / 3 * (mesh.isInstancedMesh ? mesh.count : 1)
  })
  const printed = new Set()
  for (const { name, geometry } of meshes) {
    if (!/^(Классика|Солнышко)/.test(name)) continue
    const uv = geometry.getAttribute('printRect')
    for (let i = 0; i < uv.count; i++) printed.add(uv.getX(i) + ',' + uv.getY(i))
  }
  return { scene, meshes, triangles, printed }
}
const photos = { lemonade: new THREE.Texture(), korochki: new THREE.Texture() }
const market = openShop(installMarket, surface, new THREE.Texture(), photos)
const sun = openShop(installSunShop, surface)
const { slots, width, height } = classicPrint(surface)

test('starting a walk by a shop prepares the nearby room, but browsing the map leaves it alone', () => {
  const street = new THREE.Group(), at = new THREE.Group()
  street.position.set(1300, 20, 300)
  street.rotation.y = Math.PI / 2
  street.add(at)
  at.position.set(0, 15, 10)
  const room = { at, reach: 48 }, start = { mode: 'walk', x: 1357, z: 300 }
  assert.ok(roomAtStart(room, start), 'use the actual street position, regardless of floor')
  assert.ok(!roomAtStart(room, { ...start, x: 1359 }))
  for (const mode of ['map', 'aerial']) assert.ok(!roomAtStart(room, { ...start, mode }))
  assert.ok(!roomAtStart({}, start))
  assert.ok(roomAtStart(room, { ...start, x: 1381 }, 24))
  assert.ok(!roomAtStart(room, { ...start, x: 1383 }, 24))
  assert.ok(!roomAtStart(room, { ...start, mode: 'map' }, 24))
})

for (const build of [installSunShop, installMarket]) test(`${build.name} waits for uploads from the street and opens immediately inside`, () => {
  const update = build(new THREE.Scene(), surface, new THREE.Texture(), photos)
  const state = { mode: 'walk', sunSwing: 0, sunLift: 0 }
  const outside = update.furnish.at.position.clone()
  outside.x += 32
  const steps = update.furnish.ahead()
  update(outside, state)
  assert.equal(steps.next().done, false)
  const inside = update.furnish()
  update(outside, state)
  assert.equal(inside.visible, false)
  update.furnish.sent()
  update(outside, state)
  assert.equal(inside.visible, true)
  const early = build(new THREE.Scene(), surface, new THREE.Texture(), photos)
  const eye = early.furnish.at.position.clone()
  if (build === installMarket) {
    const [x, z] = shopPosition(21.5, 13)
    eye.set(x, eye.y + 1.77, z)
  }
  early(eye, state, 0)
  assert.equal(early.furnish.ahead().next().done, true)
  assert.equal(early.furnish().visible, true)
})

test('software approaches paint shared market sheets in slices and tolerate entering mid-paint', () => {
  const marks = []
  function sheet(letter) {
    const map = new THREE.Texture({})
    paintLater(map, (function* () {
      marks.push(letter)
      yield
      marks.push(letter)
    })())
    return map
  }
  const map = sheet('a'), other = sheet('b'), elsewhere = sheet('c')
  const pending = paintRoom([{ material: { map } }, { material: [{ emissiveMap: map }, { map: other }] }])
  assert.equal(pending.next().done, false)
  assert.deepEqual(marks, ['a'])
  assert.ok(map.image)
  assert.deepEqual(marks, ['a', 'a'])
  assert.equal(pending.next().done, false)
  assert.equal(pending.next().done, true)
  assert.ok(other.image)
  assert.deepEqual(marks, ['a', 'a', 'b', 'b'])
  assert.ok(elsewhere.image)
  assert.deepEqual(marks.slice(4), ['c', 'c'])
})

test('late room uploads wait for paint and leave released and already visible sheets alone', () => {
  const events = []
  function paint() {
    const map = new THREE.Texture({})
    map.needsUpdate = true
    paintLater(map, (function* () {
      events.push('start')
      yield
      events.push('end')
    })())
    return map
  }
  const map = paint(), early = paint(), released = new THREE.Texture()
  paintOnDemand(released, () => assert.fail('released sheet repainted'))
  const renderer = { initTexture(sheet) {
    assert.equal(sheet, map)
    assert.ok(sheet.image)
    events.push('upload')
  } }
  const steps = paintRoom([{ material: [{ map }, { emissiveMap: map }, { map: released }, { map: early }] }], renderer)
  steps.next()
  assert.deepEqual(events, ['start'])
  steps.next()
  assert.deepEqual(events, ['start', 'end', 'upload'])
  steps.next()
  assert.ok(early.image, 'the player entered during paint')
  assert.ok(steps.next().done)
  assert.deepEqual(events, ['start', 'end', 'upload', 'start', 'end'])
})

test('a jump to the closed supermarket door does not build the whole shop on arrival', () => {
  const update = installMarket(new THREE.Scene(), surface, new THREE.Texture(), photos)
  const [x, z] = shopPosition(1.7, -5)
  const eye = new THREE.Vector3(x, update.furnish.at.position.y + 1.77, z)
  const state = { mode: 'walk', doorOpen: false, doorSlide: 0 }
  update(eye, state, 0)
  const rest = update.furnish.ahead()
  assert.equal(rest.next().done, false)
  update(eye, { ...state, doorOpen: true }, 1)
  assert.ok(rest.next().done && update.furnish().visible)
})

test('a map pick prepares only the closest doorway and walking takes up the same queue', async () => {
  const asked = [], rooms = [60, 18, 36].map(x => {
    const at = new THREE.Group()
    at.position.x = x
    return { at }
  })
  const ahead = roomsAhead(rooms, async room => { asked.push(room.at.position.x) })
  ahead({ x: -50, z: 0 }, 48)
  assert.deepEqual(asked, [])
  ahead({ x: 16, z: 0 }, 48)
  await new Promise(setImmediate)
  assert.deepEqual(asked, [18])
  ahead({ x: 16, z: 0 })
  assert.deepEqual(asked, [18, 36])
})

test('the first walk opens a room drawn during loading without preparing its surfaces again', async () => {
  const visits = []
  const warm = { at: new THREE.Group(), sent: () => visits.push('open') }
  const next = { at: new THREE.Group() }
  next.at.position.x = 30
  const ahead = roomsAhead([warm, next], async room => {
    visits.push(room === warm ? 'repeat' : 'prepare')
  })
  // The list of rooms already exists while the opening view is being built.
  warm.warmed = true
  const here = { x: 0, z: 0 }
  ahead(here, 12)
  await new Promise(setImmediate)
  ahead(here, 12)
  assert.deepEqual(visits, ['open'])
  ahead(here)
  await new Promise(setImmediate)
  ahead(here)
  assert.deepEqual(visits, ['open', 'prepare'])
})

test('approaching the supermarket fits one shelf at a time and entering finishes the same stock', () => {
  const scene = new THREE.Scene(), update = installMarket(scene, surface, new THREE.Texture(), photos)
  const root = scene.children[0], outside = root.children.length
  const before = allStalls().length, ahead = update.furnish.ahead()
  let goods = 0, largest = 0
  while (goods <= 8000 && !ahead.next().done) {
    const count = allStalls()[before]?.goods.length ?? 0
    largest = Math.max(largest, count - goods)
    goods = count
  }
  assert.ok(goods > 8000 && largest < 750, `up to ${largest} items at once`)
  assert.equal(root.children.length, outside, 'no half-filled room in view')
  update(root.position, { x: 0, z: 0, mode: 'walk' }, 0)
  assert.ok(ahead.next().done)
  const meshes = []
  scene.traverse(mesh => { if (mesh.isMesh) meshes.push(mesh) })
  assert.equal(meshes.length, market.meshes.length)
  for (const [i, mesh] of meshes.entries()) {
    const expected = market.meshes[i]
    assert.deepEqual(mesh.instanceMatrix?.array, expected.instanceMatrix?.array)
    assert.deepEqual(mesh.instanceColor?.array, expected.instanceColor?.array)
    for (const key of ['printRect', 'span', 'gloss'])
      assert.deepEqual(mesh.geometry.attributes[key]?.array, expected.geometry.attributes[key]?.array)
  }
})

test('card, chocolate paper, crimped film and foil catch different amounts of aisle light in a single batch', () => {
  const parent = new THREE.Group()
  const stock = classicStock(parent, surface, {}, 'Wrapping')
  for (const [i, key] of ['slon', 'alenka', 'syrok', 'volna'].entries())
    stock.place(key, i, 1, 2, 0, { gain: 1 })
  stock.finish()
  assert.equal(parent.children.length, 1)
  const gloss = parent.children[0].geometry.attributes.gloss.array
  assert.equal(gloss.length, 4)
  assert.ok(gloss[0] > 0 && gloss[3] < 1)
  for (let i = 1; i < gloss.length; i++) assert.ok(gloss[i] > gloss[i - 1])
})

test('copies of a tin keep their own lighting, pose and removable parts in each layer', () => {
  const parent = new THREE.Group()
  const stock = classicStock(parent, surface, {}, 'Tins')
  stock.place('sgush', 1, 1, 2, 0, { gain: 1 })
  stock.place('sgush', 2, 1, 2, Math.PI / 2, { gain: 0.5, flat: true })
  stock.place('sgush', 3, 1, 2, 0, { under: true })
  stock.place('sgush', 4, 1, 2, 0, { back: true })
  stock.place('sgush', 5, 1, 2, 0, { back: true, under: true })
  stock.finish()
  const mesh = shape => parent.getObjectByName('Tins · ' + shape)
  const front = [mesh('sleeve'), mesh('rim'), mesh('top')]
  const positions = part => Array.from({ length: part.count }, (_, i) => part.instanceMatrix.getComponent(i, 12))
  const flat = Math.fround(2 + packs.tin.size[1] / 2)
  assert.deepEqual(front.map(positions), [[1, flat, 3], [1, flat, 3], [1, flat, 4]])
  assert.deepEqual(positions(mesh('sleeve, back')), [4, 5])
  const { instanceColor } = front[0]
  assert.deepEqual([instanceColor.getX(0), instanceColor.getX(1)], [1, 0.5])
  const { goods } = allStalls().find(shop => shop.parent === parent)
  assert.equal(goods[1].open, true)
  assert.equal(goods[1].h, packs.tin.size[2] / 2)
  const original = parent.children.map(part => part.instanceMatrix.array.slice())
  goods[1].take(true)
  assert.deepEqual(front.map(positions), [[1, 0, 3], [1, 0, 3], [1, 0, 4]])
  goods[1].take(false)
  assert.deepEqual(parent.children.map(part => part.instanceMatrix.array), original)
})

test('a tin keeps all its pieces when packed in order from the shop entrance', () => {
  const parent = new THREE.Group(), stock = classicStock(parent, surface, {}, 'Sorted')
  for (const x of [13, 3, 8]) stock.place('sgush', x, 1, 2, 0)
  for (const _ of stock.steps({ fromLeft: true }));
  const { goods } = allStalls().find(shop => shop.parent === parent)
  const positions = () => parent.children.map(m => Array.from({ length: m.count }, (_, i) => m.instanceMatrix.getComponent(i, 12)))
  const before = positions()
  assert.ok(before.length > 1)
  for (const xs of before) assert.deepEqual(xs, [3, 8, 13])
  goods[0].take(true)
  for (const xs of positions()) assert.deepEqual(xs, [3, 8, 0])
  goods[0].take(false)
  assert.deepEqual(positions(), before)
})

test('every classic has its own packet and price card on one sheet', () => {
  assert.equal(new Set(products.map(([key]) => key)).size, products.length)
  assert.ok(products.length >= 150)
  assert.ok(width <= 4096 && height <= 4096, 'phones limit the size of a texture')
  const rects = []
  for (const [key, [name, , price, pack]] of products) {
    assert.ok(name && price > 0 && packs[pack], key)
    rects.push(slots.get(key).wrap, slots.get(key).ticket)
  }
  for (const key of Object.keys(cards)) rects.push(slots.get(key).ticket)
  for (const [i, [x, y, w, h]] of rects.entries()) {
    assert.ok(x > 0 && y > 0 && x + w < 1 && y + h < 1)
    for (const [u, v, l, t] of rects.slice(i + 1)) assert.ok(x + w <= u || u + l <= x || y + h <= v || v + t <= y)
  }
})

test('the shop leaves its two photographs as they are, since the graphics card has them long before it is furnished', () => {
  assert.ok(market.meshes.some(({ material }) => material.map === photos.lemonade) && market.meshes.some(({ material }) => material.map === photos.korochki))
  const { colorSpace, anisotropy, version } = new THREE.Texture()
  for (const photo of Object.values(photos)) assert.deepEqual([photo.colorSpace, photo.anisotropy, photo.version], [colorSpace, anisotropy, version])
})

test('every packet is drawn once, whether on the approach or on sight', async () => {
  let faces = 0
  const gradient = { addColorStop() {} }
  const context = new Proxy({}, {
    get: (c, key) => c[key] ?? ((...args) => {
      if (key === 'clip' && args.length === 0) faces++
      return key === 'measureText' ? { width: 50 } : /Gradient$/.test(key) ? gradient : undefined
    }),
  })
  globalThis.Path2D ??= class { rect() {} ellipse() {} moveTo() {} }
  const sheet = () => (w, h, draw) => {
    const map = new THREE.Texture({ width: w, height: h })
    paintLater(map, draw(context, w, h))
    return map
  }
  // Nothing is drawn until the graphics card asks for the picture.
  const now = sheet(), { map } = classicPrint(now)
  assert.equal(faces, 0)
  assert.ok(map.image.width)
  const all = faces
  assert.ok(all >= products.length * 2 + Object.keys(cards).length)
  assert.ok(classicPrint(now).map.image)
  assert.equal(faces, all)
  // Two shops ahead, then a sudden arrival with most of the sheet to draw.
  const soon = sheet()
  prepareClassics(soon)
  prepareClassics(soon)
  assert.equal(faces, all)
  assert.ok(classicPrint(soon).map.image)
  await new Promise(resolve => setTimeout(resolve, 40))
  assert.equal(faces, all * 2)
})

// Everything named on the shelves of a shop.
const named = ({ fitOut, ...lists }) => new Set(JSON.stringify(lists).match(/[a-z]+\d*/g))
const atPharmacy = named(aptekaStock), atCorner = named(krasnoeStock), atSweets = named(sweetShopStock)

test('each classic is on show and the family favourites are in both shops', () => {
  for (const key of Object.keys(classics.remedy)) assert.ok(atPharmacy.has(key), key)
  for (const key of Object.keys(classics.wine)) assert.ok(atCorner.has(key), key)
  for (const key of Object.keys(classics.treats)) assert.ok(atSweets.has(key), key)
  for (const [key] of products) {
    if (key in classics.remedy || key in classics.wine || key in classics.treats) continue
    const place = id(slots.get(key).wrap)
    assert.ok(market.printed.has(place) || sun.printed.has(place), key)
  }
  for (const key of ['lasunka', 'vafli', 'sovcup', 'stakan', 'sgush', 'varenka'])
    for (const shop of [market, sun]) assert.ok(shop.printed.has(id(slots.get(key).wrap)), key)
})

test('classic packages fit under the shelf above and stay inside the rack', () => {
  for (const [type, levels] of Object.entries(classicDisplays)) {
    for (const [i, [y, keys]] of levels.entries()) for (const key of keys.split(' ')) {
      const { size: [, tall] } = slots.get(key).pack
      if (levels[i + 1]) assert.ok(y + tall < levels[i + 1][0], `${key} on ${type}`)
    }
    const group = new THREE.Group()
    const parts = { box() {}, cylinder() {}, panel() {}, label() {} }
    const shelves = groceryShelves(group, surface, parts)
    const length = 3.6
    shelves.fill(type, 0, 0, 1, 0, length, 0.48)
    shelves.finish()
    const matrix = new THREE.Matrix4()
    assert.ok(group.children.length)
    for (const mesh of group.children) {
      const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const { min, max } = box.clone().applyMatrix4(matrix)
        assert.ok(min.x > -0.02 && max.x < 0.52, `${type}, ${mesh.name}: ${min.x} ${max.x}`)
        assert.ok(min.y > 0.4 && max.y < 2.25, `${type}, ${mesh.name}: ${min.y} ${max.y}`)
        assert.ok(min.z > -length / 2 - 0.03 && max.z < length / 2 + 0.03, `${type}, ${mesh.name}: ${min.z} ${max.z}`)
      }
    }
  }
})

test('the uprights at either end of an aisle clear the corner packs on the shallow shelves', () => {
  for (const [type, side] of [['juice', -1], ['sweet', 1]]) {
    const group = new THREE.Group(), posts = []
    const shelves = groceryShelves(group, surface, {
      ...batch(group),
      box(x, y, d, w, h, l) {
        if (h > 1) posts.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, y, -d), new THREE.Vector3(w, h, l)))
      },
    })
    shelves.fill(type, 0, 0, 0, side, .92, endBay.reach)
    shelves.finish()
    const { goods } = allStalls().find(shop => shop.parent === group)
    assert.equal(posts.length, 2)
    assert.ok(goods.length > 0)
    for (const pack of goods) assert.ok(!posts.some(post => post.intersectsBox(pack.bounds)), pack.id)
  }
})

test('the full shops stay light enough for a phone', () => {
  assert.ok(market.triangles < 2.1e6, market.triangles)
  assert.ok(market.meshes.length < 100, market.meshes.length)
  assert.ok(sun.triangles < 3e5, sun.triangles)
  assert.ok(sun.meshes.length < 50, sun.meshes.length)
})

test('the street can see Solnyshko stock through the door but not through a wall or the upstairs floor', () => {
  const scene = new THREE.Scene(), inside = installSunShop(scene, surface).furnish()
  scene.updateMatrixWorld()
  const stores = inside.children.filter(group => group.children.some(mesh => mesh.geometry?.type === 'BoxGeometry' && mesh.count > 100))
  assert.equal(stores.length, 2)
  const lower = stores[0], upper = stores[1]
  const fixtures = store => store.children.find(mesh => mesh.geometry?.type === 'BoxGeometry')
  const camera = new THREE.PerspectiveCamera(74, 16 / 9, .12, 1200)
  let target = null
  const renderer = { software: false, getRenderTarget: () => target }
  function skipped(x, z, yaw = 0, y = 1.7) {
    camera.position.set(x, y, z)
    camera.rotation.set(0, yaw, 0)
    camera.updateMatrix()
    camera.matrixWorld.multiplyMatrices(lower.matrixWorld, camera.matrix)
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
    return stores.map(store => {
      let total = 0
      for (const mesh of store.children) {
        if (!mesh.isMesh) continue
        const g = mesh.geometry, count = mesh.count, range = g.drawRange.count
        mesh.onBeforeRender(renderer, scene, camera)
        if (!mesh.count || !g.drawRange.count) {
          assert.notEqual(mesh, fixtures(store))
          total += (g.index ?? g.attributes.position).count / 3 * count
        }
        mesh.onAfterRender()
        assert.equal(mesh.count, count)
        assert.equal(g.drawRange.count, range)
      }
      return total
    })
  }
  const full = [0, 0]
  assert.deepEqual(skipped(4, 6), full) // walls still waiting for their programs
  renderer.software = true
  const [below, above] = skipped(4, 6)
  assert.ok(below > 140000 && above > 75000)
  // A shallow view across the join between the upper slab and wall.
  assert.ok(skipped(24.75, 17.78, .71, 1.71)[1] < above)
  assert.ok(skipped(9.92, .4, .7)[0] < below - 100000)
  assert.deepEqual(skipped(9.92, .1), full) // near plane inside the doorway
  assert.deepEqual(skipped(9.92, -1), full)
  assert.deepEqual(skipped(9.92, -4, .7, 4.4), full)
  target = {}
  assert.deepEqual(skipped(4, 6), full)
  target = null
  fixtures(upper).visible = false
  assert.deepEqual(skipped(4, 6), [below, 0])
  fixtures(lower).visible = false
  assert.deepEqual(skipped(4, 6), full)
})

test('detailed packages trim to the last visible pair and come back on the next turn', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .1, 100)
  const renderer = { software: true, getRenderTarget: () => null }
  const fixtures = new THREE.Mesh(), shape = new THREE.CylinderGeometry(.08, .08, .23, 16)
  for (const geometry of [shape, shape.toNonIndexed()]) {
    const stock = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 18)
    for (let i = 0; i < stock.count; i++)
      stock.setMatrixAt(i, new THREE.Matrix4().makeTranslation(.45 * i / 4, 0, -1))
    for (const _ of marketSight([stock], fixtures, [], []));
    const before = stock.instanceMatrix.array.slice()
    function visible(x) {
      camera.lookAt(x, 0, -1)
      camera.updateMatrixWorld()
      stock.onBeforeRender(renderer, scene, camera)
      const count = stock.count
      stock.onAfterRender()
      assert.equal(stock.count, 18)
      assert.deepEqual(stock.instanceMatrix.array, before)
      return count
    }
    assert.equal(visible(0), 6)
    assert.equal(visible(-.25), 4)
    assert.equal(visible(2), 18)
  }
})

test('turns in the supermarket skip only stock outside the view or behind solid shelf backs', () => {
  // Inspect every piece at its real position, before the checkout animation
  // collapses the unlit scanner indicators to zero size at the origin.
  const scene = new THREE.Scene()
  const inside = installMarket(scene, surface, surface(), photos).furnish()
  scene.updateMatrixWorld()
  const stock = inside.children.filter(m => m.isInstancedMesh && !m.children.length && Object.hasOwn(m, 'onBeforeRender'))
  const frame = stock.find(m => !m.name && m.geometry.type === 'BoxGeometry')
  const matrix = new THREE.Matrix4(), box = new THREE.Box3(), walls = [], lining = []
  // Find the opaque boards in the actual rendered fixtures, independently
  // of the shelf visibility calculation.
  for (let i = 0; i < frame.count; i++) {
    frame.getMatrixAt(i, matrix)
    if (Math.abs(matrix.elements[0] - .073) < 1e-5 && matrix.elements[10] > 6)
      walls.push(frame.geometry.boundingBox.clone().applyMatrix4(matrix))
    if (matrix.elements[5] > 4.8 && Math.max(matrix.elements[0], matrix.elements[10]) > 15)
      lining.push(frame.geometry.boundingBox.clone().applyMatrix4(matrix))
  }
  assert.ok(walls.length >= 7)
  assert.equal(lining.length, 4)
  const camera = new THREE.PerspectiveCamera(74, 16 / 9, .12, 1200)
  const eye = new THREE.Vector3(), ray = new THREE.Ray(eye), hit = new THREE.Vector3()
  function covers(wall) {
    for (const { x } of [box.min, box.max]) for (const { y } of [box.min, box.max]) for (const { z } of [box.min, box.max]) {
      const length = ray.direction.set(x, y, z).sub(eye).length()
      ray.direction.normalize()
      if (!ray.intersectBox(wall, hit) || hit.distanceTo(eye) >= length || hit.distanceTo(eye) <= camera.near) return false
    }
    return true
  }
  let target = null
  const renderer = {
    getRenderTarget: () => target, renderBufferDirect() {}, getContext: () => ({ getParameter: () => ({}) }),
    properties: { get: () => ({ currentProgram: { getUniforms: () => ({ map: {} }) } }) },
    domElement: { addEventListener() {} },
  }
  drawAgain(renderer)
  const frustum = new THREE.Frustum()
  function check(x, y, d, yaw, pitch = 0, zoom = 1, occlusion = true) {
    camera.position.copy(eye.set(x, y, -d))
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    camera.updateMatrix()
    camera.matrixWorld.multiplyMatrices(frame.matrixWorld, camera.matrix)
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(frame.matrixWorld))
    let skipped = 0
    for (const mesh of stock) {
      const { count, geometry } = mesh, version = mesh.instanceMatrix.version
      mesh.onBeforeRender(renderer, scene, camera)
      skipped += (count - mesh.count) * (geometry.index ?? geometry.attributes.position).count / 3
      for (let i = mesh.count; i < count; i++) {
        mesh.getMatrixAt(i, matrix)
        box.copy(geometry.boundingBox).applyMatrix4(matrix)
        if (!frustum.intersectsBox(box)) continue
        assert.ok(occlusion && (walls.some(covers) || lining.some(covers)), 'visible ' + mesh.name + ' ' + i)
      }
      mesh.onAfterRender()
      assert.equal(mesh.count, count)
      assert.equal(mesh.instanceMatrix.version, version)
    }
    return skipped
  }
  const cold = check(1.7, 1.77, .3, 0, 0, 1, false)
  const rear = [10, 1.77, 22, Math.PI]
  const coldStreet = check(...rear, 0, 1, false)
  renderer.software = true
  const firstStreet = check(...rear)
  assert.ok(firstStreet - coldStreet > 1.4e6)
  renderer.software = false
  renderer.renderBufferDirect(camera, scene, frame.geometry, frame.material, frame, null)
  const ready = check(1.7, 1.77, .3, 0)
  // A few visible packs by the door should not keep a long row behind
  // the wall. The checks above trace all eight corners of each omission.
  assert.ok(ready > cold && ready > 1400000)
  assert.ok(check(1.7, 1.77, -1, 0) > 1250000)
  assert.ok(check(1.7, 1.77, 1, 0) > 1450000)
  assert.ok(check(12.9, 1.77, 10, -Math.PI / 2) > 900000)
  check(12.9, 1.12, 10, Math.PI / 2, -.32, 3)
  check(8, 2.55, 10, -.7, -.22, 1, false)
  assert.equal(check(...rear), firstStreet)
  assert.ok(check(-6, 1.77, 8, -Math.PI / 2) > 1.4e6)
  assert.ok(check(33, 1.77, 8, Math.PI / 2) > 1.4e6)
  assert.ok(check(19, 1.77, -5, 0) > 1.4e6)
  // Look through the actual doorway, then move so close that the near
  // plane can cut the wall. No corner of a visible pack may disappear.
  assert.ok(check(1.7, 1.77, -5, 0) > 1.3e6)
  check(1.7, 1.12, -3.2, -.36, .13, 2)
  check(1.7, 1.77, -.16, -.45)
  scene.matrixWorldAutoUpdate = false
  assert.equal(check(...rear), 0, 'one-pixel canvas preparation')
  scene.matrixWorldAutoUpdate = true
  target = {}
  assert.equal(check(1.7, 1.77, .3, 0), 0, 'warm-up and reflected views keep every instance')
})

test('cashiers, including moving arms and eyes, disappear only behind the market walls', () => {
  const { scene } = market
  scene.updateMatrixWorld()
  const bodies = market.meshes.filter(mesh => mesh.isInstancedMesh && !mesh.parent.isInstancedMesh &&
    mesh.geometry.type === 'SphereGeometry' && mesh.children.length)
  assert.equal(bodies.length, 3)
  const camera = new THREE.PerspectiveCamera(74, 16 / 9, .12, 1200)
  const renderer = { software: true, getRenderTarget: () => null }
  const room = bodies[0].parent
  function triangles(x, d, yaw) {
    camera.position.set(x, 1.77, -d)
    camera.rotation.y = yaw
    camera.updateMatrix()
    camera.matrixWorld.multiplyMatrices(room.matrixWorld, camera.matrix)
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
    let total = 0
    for (const body of bodies) body.traverse(mesh => {
      const full = mesh.count
      mesh.onBeforeRender(renderer, scene, camera)
      total += mesh.geometry.index.count / 3 * mesh.count
      mesh.onAfterRender()
      assert.equal(mesh.count, full)
    })
    return total
  }
  const full = triangles(1.7, 1, 0)
  assert.ok(full > 80000)
  assert.equal(triangles(-6, 8, -Math.PI / 2), 0)
  assert.equal(triangles(10, 22, Math.PI), 0)
  assert.equal(triangles(15, -8.6, .6), 0)
  assert.equal(triangles(1.7, -8.6, 0), full, 'the whole checkout is visible through the glazed entrance')
  assert.equal(triangles(1.7, -.05, -.5), full)
  renderer.software = false
  assert.equal(triangles(-6, 8, -Math.PI / 2), full, 'wait for the wall shader')
  renderer.software = true
  renderer.getRenderTarget = () => ({})
  assert.equal(triangles(-6, 8, -Math.PI / 2), full, 'keep reflections')
})
