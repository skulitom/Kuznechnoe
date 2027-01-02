import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { atOnce, breathe } from '../src/frameBudget.js'
import { groundCrew, groundWorker } from '../src/groundCrew.js'
import { outcropSurface } from '../src/outcropShape.js'
import { bankShapes, cliffTop, cragFaces, highShapes, highSites, openHeath, rockBuffers, rootGround, schoolSide, shoreShapes, wholeHeath } from '../src/rockWork.js'
import { hillPaths, hillRock } from '../src/lookout.js'
import { yardTracks } from '../src/novYards.js'
import { shopWalks } from '../src/shopApproaches.js'
import { schoolSite } from '../src/schoolLedges.js'
import { ruinsZone } from '../src/forestPlan.js'
import { browSite } from '../src/churchScarp.js'
import { cragField } from '../src/cragField.js'
import { cragPlan } from '../src/cragPlan.js'
import { cragMeshes, cragShapes } from '../src/crags.js'
import { heath } from '../src/heath.js'
import { loversSites } from '../src/loversRockPlan.js'
import { shoreClearing, shoreRock, shoreSites } from '../src/shoreRockPlan.js'
import * as T from 'three'
import { drawLater, queueRoomAtStart, roomAtStart, stockAtStart, surfacesOf } from '../src/warmUp.js'
import { paintLater } from '../src/latePaint.js'
import { shopRoom } from '../src/shopKit.js'
import { classicPrint } from '../src/classicPrint.js'
import { installSunShop } from '../src/sunInterior.js'
import { coarseIndex, distantDetail } from '../src/cellMeshes.js'
import { keepOnCard } from '../src/onCard.js'
import { buffersOf, groundTiles } from '../src/groundTiles.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { discard, quickSheets, sendSheet, upend } from '../src/sheetUpload.js'
import { gridFaces, roomsAlong } from '../src/stretches.js'
import { channels } from '../src/streams.js'
import { drawn, meanwhile, measureStreet, waitForOpening } from '../src/warmUp.js'
import { outcropStones } from '../src/outcropStones.js'
import { oldGroves } from '../src/oldTrees.js'
import { ridgeDetails } from '../src/ridges.js'
import { landscapeTextures } from '../src/sceneAssets.js'
import { ridgeDice, wallBlocks } from '../src/ridgeShapes.js'
import { graniteBust } from '../src/graniteBust.js'
import { lateShapes } from '../src/lateShapes.js'
import { littleShapes } from '../src/littleShapes.js'
import { clearing, cutGrass } from '../src/cutGrass.js'
import { footpaths } from '../src/footpaths.js'
import { wornEdges } from '../src/wornEdges.js'
import { forageView } from '../src/forageView.js'
import { insectView } from '../src/insectView.js'
import { birdView } from '../src/birdView.js'
import { bring, settle } from '../src/unshaped.js'
import { slabs } from '../src/beachStone.js'
import { roadsideGrass } from '../src/roadsideGrass.js'
import { pavedYards } from '../src/litterPlan.js'
import { landCover } from '../src/fieldPlan.js'
import { closeness, greenness, within } from '../src/greenness.js'
import { besideGrid, groveGround, groves } from '../src/groveGround.js'
import { surveyedTrees } from '../src/surveyedTrees.js'
import { noRoom, openGround } from '../src/treeRoom.js'
import { treeHeight } from '../src/treeKinds.js'
import { woodlandRoad } from '../src/eastRidge.js'
import { buffersIn, sow, strewStones, waterline, waterside } from '../src/waterside.js'

const read = path => readFileSync(new URL('../public/' + path, import.meta.url))

test('a pause lets waiting messages in, and pauses end in the order they began', async t => {
  // The page keeps its channel for good. Here an open one would keep the test running.
  const { MessageChannel } = globalThis, open = []
  globalThis.MessageChannel = class extends MessageChannel { constructor() { super(); open.push(this) } }
  t.after(() => {
    globalThis.MessageChannel = MessageChannel
    for (const { port1 } of open) port1.close()
  })
  const seen = [], { port1, port2 } = new globalThis.MessageChannel()
  port1.onmessage = () => seen.push('message')
  port2.postMessage(0)
  await Promise.all([1, 2, 3].map(async n => { await breathe(); seen.push(n) }))
  await breathe()
  assert.deepEqual(seen.filter(n => n !== 'message'), [1, 2, 3])
  assert.ok(seen.includes('message'))
  assert.equal(open.length, 2, 'all pauses share one channel')
})

test('a sheet turned upside down keeps every pixel, for odd and even heights', () => {
  for (const [width, height] of [[3, 4], [5, 5], [1, 1], [7, 2]]) {
    const data = Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => (i * 37 + 11) % 256)
    const before = data.slice()
    upend({ data, width, height })
    for (let y = 0; y < height; y++) assert.deepEqual(data.slice(y * width * 4, (y + 1) * width * 4),
      before.slice((height - 1 - y) * width * 4, (height - y) * width * 4))
  }
})

// A graphics card that keeps its textures as plain rows, from the bottom up.
function card() {
  const state = { flip: true, premultiply: false, bound: null }
  return { UNPACK_FLIP_Y_WEBGL: 'flip', UNPACK_PREMULTIPLY_ALPHA_WEBGL: 'premultiply', TEXTURE_BINDING_2D: 'bound', TEXTURE_2D: '2d', RGBA: 'rgba', UNSIGNED_BYTE: 'byte',
    state, whole: [], log: [],
    getParameter: name => state[name], pixelStorei(name, value) { state[name] = value },
    bindTexture(_, texture) { state.bound = texture }, deleteTexture(texture) { this.log.push('delete ' + texture.name) },
    generateMipmap() { this.log.push('blur ' + state.bound.name) },
    texSubImage2D(...args) {
      if (args.length === 7) return this.whole.push(args.at(-1))
      const [, , , from, width, count, , , bytes] = args
      assert.deepEqual([bytes.length, state.flip, state.premultiply], [width * count * 4, false, false])
      state.bound.rows ??= []
      for (let y = 0; y < count; y++) state.bound.rows[from + y] = [...bytes.subarray(y * width * 4, (y + 1) * width * 4)]
      this.log.push(`${state.bound.name} ${from}+${count}`)
    } }
}
class Sheet {
  constructor(kept, width = 1, height = 2) { Object.assign(this, { kept, width, height }) }
  getContext() {
    return { getContextAttributes: () => ({ willReadFrequently: this.kept }),
      getImageData: (_, top, width, height) => ({ width, height, data: Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => (top + 1 + Math.floor(i / width / 4)) % 256) }) }
  }
}
const send = (gl, sheet, format = 'rgba') => gl.texSubImage2D('2d', 0, 0, 0, format, 'byte', sheet)

test('only a painted sheet in memory is read, and only where the browser reads true', t => {
  globalThis.HTMLCanvasElement = Sheet
  t.after(() => { delete globalThis.HTMLCanvasElement })
  const kept = new Sheet(true), onCard = new Sheet(false), gl = card(), texture = { name: 'a' }
  quickSheets(gl, () => true)
  gl.bindTexture('2d', texture)
  send(gl, kept)
  assert.deepEqual(texture.rows, [[2, 2, 2, 2], [1, 1, 1, 1]])
  assert.equal(gl.state.flip, true, 'the setting has to be back for the next picture')
  // Everything else goes the ordinary way.
  send(gl, onCard)
  send(gl, kept, 'red')
  gl.state.premultiply = true
  send(gl, kept)
  gl.state.premultiply = false
  gl.state.flip = false
  send(gl, kept)
  assert.deepEqual(gl.whole, [onCard, kept, kept, kept])
  const noisy = card()
  quickSheets(noisy, () => false)
  send(noisy, kept)
  assert.equal(noisy.whole[0], kept)
})

test('a shop and a street sharing a sheet wait for the last strip before drawing', async t => {
  globalThis.ImageBitmap = class extends Sheet {}
  t.after(() => { delete globalThis.ImageBitmap })
  for (const sharedMaterial of [true, false]) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(), gl = card()
    const picture = new ImageBitmap(true, 1024, 2048), map = new T.Texture(picture)
    map.needsUpdate = true
    const street = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map }))
    const shop = new T.Mesh(street.geometry, sharedMaterial ? street.material : street.material.clone())
    scene.add(street, shop)
    const strips = [], draws = []
    gl.texSubImage2D = (...args) => strips.push(args[5])
    quickSheets(gl, () => true)
    const renderer = {
      getContext: () => gl, shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
      initTexture() {
        gl.bindTexture('2d', map)
        send(gl, picture)
        gl.bindTexture('2d', null)
      },
      render() {
        draws.push(strips.length)
        gl.bindTexture('2d', map)
      },
    }
    const queue = { there: () => true, add() {} }
    let clock = 0
    await drawLater(renderer, scene, camera, queue, () => [street], [{ surfaces: [shop] }], undefined, () => new Promise(setImmediate), () => clock += 5)
    assert.deepEqual(strips, Array(8).fill(256))
    assert.deepEqual(draws, [8, 8])
  }
})

test('street and shop share a strip limit even when WebGL queues copies instantly', async t => {
  globalThis.ImageBitmap = class extends Sheet {}
  t.after(() => { delete globalThis.ImageBitmap })
  const scene = new T.Scene(), gl = card(), counts = [], rows = new Map()
  gl.texSubImage2D = (...args) => {
    counts[counts.length - 1]++
    const map = gl.state.bound
    rows.set(map, (rows.get(map) ?? 0) + args[5])
  }
  quickSheets(gl, () => true)
  function mesh(height) {
    const map = new T.Texture(new ImageBitmap(true, 1024, height))
    map.needsUpdate = true
    const item = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map }))
    scene.add(item)
    return item
  }
  const street = mesh(768), shop = mesh(1792), draws = []
  const renderer = {
    getContext: () => gl, shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    initTexture(map) {
      gl.bindTexture('2d', map)
      send(gl, map.image)
      gl.bindTexture('2d', null)
    },
    render(view) {
      const { map } = view.children[0].material
      assert.equal(rows.get(map), map.image.height)
      draws.push(map)
    },
  }
  const frame = () => new Promise(done => setImmediate(() => { counts.push(0); done() }))
  await drawLater(renderer, scene, new T.Camera(), { add() {}, there: () => true }, () => [street], [{ surfaces: [shop] }], undefined, frame, () => 0)
  assert.equal(counts.reduce((a, b) => a + b, 0), 10)
  assert.equal(Math.max(...counts), 4)
  assert.equal(draws.length, 2)
})

test('desktop asks for distant programs after the opening view without revealing an unpainted room', () => {
  const requests = [], room = { surfaces: [new T.Mesh(), new T.Mesh()], make() {}, sent: () => assert.fail('not uploaded') }
  const queue = { add: (mesh, when) => requests.push([mesh, when(mesh)]) }
  queueRoomAtStart(room, queue, { near: false, mode: 'walk', small: true })
  assert.deepEqual(requests, [])
  queueRoomAtStart(room, queue, { near: false, mode: 'walk', small: false })
  assert.deepEqual(requests, room.surfaces.map(mesh => [mesh, 1]))
  requests.length = 0
  queueRoomAtStart(room, queue, { near: true, mode: 'walk', small: false })
  assert.deepEqual(requests, room.surfaces.map(mesh => [mesh, 0]))
})

test('a walk at a shop door can enter on its first frame without rushing a single strip', t => {
  globalThis.ImageBitmap = class extends Sheet {}
  t.after(() => { delete globalThis.ImageBitmap })
  const gl = card(), strips = [], root = new T.Group()
  const map = new T.Texture(new ImageBitmap(true, 1024, 2048))
  map.needsUpdate = true
  const { furnish, show } = shopRoom(root, inside => {
    inside.add(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map })))
  }, 55)
  const inside = furnish(), room = { make: furnish, sent: furnish.sent, surfaces: surfacesOf([inside]) }
  gl.texSubImage2D = (...args) => strips.push(args[5])
  quickSheets(gl, () => true)
  const renderer = {
    getContext: () => gl,
    initTexture(texture) {
      gl.bindTexture('2d', texture)
      send(gl, texture.image)
      gl.bindTexture('2d', null)
    },
  }
  for (const _ of stockAtStart(renderer, [room], null, { mode: 'walk', x: 1, z: 2 })) {
    assert.equal(show(5, false), false, 'uploading does not reveal the shelves')
  }
  assert.deepEqual(strips, Array(8).fill(256))
  assert.equal(show(5, true), true)
  gl.bindTexture('2d', map)
  assert.equal(strips.length, 8)
})

test('opening stock covers nearby shops and finishes deferred paint once even across town', () => {
  const make = { at: new T.Group(), reach: 60 }, start = { mode: 'walk', x: 0, z: 59 }
  const sent = () => assert.fail('too early to show the shelves')
  const home = { make, sent, get surfaces() { assert.fail('flat') } }
  const visitor = { make, get surfaces() { assert.fail('no stock') } }
  const sheet = () => {
    const map = new T.Texture(new Sheet(true))
    map.needsUpdate = true
    return map
  }
  const map = sheet(), ready = sheet(), extra = sheet(), material = { map, emissiveMap: ready }
  const distant = sheet()
  const away = { make: { ...make, reach: 58 }, sent, surfaces: [
    { material: { map: sheet(), emissiveMap: distant } }, { material: { map: extra } },
  ] }
  const order = []
  paintLater(map, (function* () { order.push('begin'); yield; order.push('dry') })())
  paintLater(distant, (function* () { order.push('far'); yield; order.push('finished') })())
  const properties = { get(item) {
    if (item === ready) return { __version: ready.version }
    if (item === material) return { uniforms: { extra: { value: extra } } }
    return {}
  } }
  const renderer = { properties, initTexture(texture) { order.push(texture); assert.ok(texture.image) } }
  const skip = [new T.Texture(), Object.assign(sheet(), { isVideoTexture: true }), Object.assign(sheet(), { isRenderTargetTexture: true })]
  const shop = { make, sent, surfaces: [{ material: [material, ...skip.map(map => ({ map }))] }, { material: { map } }] }
  for (const mode of ['map', 'aerial']) assert.deepEqual([...stockAtStart(renderer, [home], null, { ...start, mode })], [])
  const steps = stockAtStart(renderer, [home, away, visitor, shop, away, shop], home, start)
  steps.next()
  assert.deepEqual(order, ['far'])
  steps.next()
  assert.deepEqual(order, ['far', 'finished', distant])
  for (const _ of steps);
  assert.deepEqual(order, ['far', 'finished', distant, 'begin', 'dry', map, extra])
})

test('a turn from the flat never interrupts the nearby shop’s stock upload', async t => {
  globalThis.HTMLCanvasElement = Sheet
  t.after(() => { delete globalThis.HTMLCanvasElement })
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), gl = card()
  const surface = (w, h) => new T.Texture(new Sheet(true, w, h))
  const update = installSunShop(scene, surface), make = update.furnish
  const start = { mode: 'walk', x: 1203.2, z: 88.2, sunSwing: 0, sunLift: 0 }
  assert.ok(roomAtStart(make, start))
  const inside = make(), { map, width, height } = classicPrint(surface)
  // Blank pixels suffice here, only the dimensions of each transfer matter.
  map.image.getContext = () => ({ getContextAttributes: () => ({ willReadFrequently: true }),
    getImageData: (_, __, width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }) })
  map.needsUpdate = true
  const stock = surfacesOf([inside]).filter(object => object.material.map === map)
  assert.ok(stock.length)
  const room = { make, at: make.at, surfaces: stock, sent: make.sent }
  const queued = new Set(), queue = { there: object => queued.has(object), add: object => queued.add(object) }
  queueRoomAtStart(room, queue, { near: true, mode: start.mode, small: false })
  assert.equal(queued.size, stock.length)
  const strips = []
  gl.texSubImage2D = (...args) => strips.push(args[5])
  quickSheets(gl, () => true)
  const renderer = {
    getContext: () => gl, shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    initTexture(texture) {
      gl.bindTexture('2d', texture)
      send(gl, texture.image)
      gl.bindTexture('2d', null)
    },
    render() { gl.bindTexture('2d', map) },
  }
  camera.position.set(1218, 25, 97.175)
  let clock = 0
  await drawLater(renderer, scene, camera, queue, () => [], [room], undefined, async () => {
    update(camera.position, start)
    assert.equal(inside.visible, false, 'the street view must wait for the last strip')
  }, () => clock += 5)
  assert.ok(strips.length > 1 && strips.every(rows => rows * width <= 256 * 1024))
  assert.equal(strips.reduce((sum, rows) => sum + rows, 0), height)
  update(camera.position, start)
  assert.equal(inside.visible, true)
})

test('a large sheet goes over a few rows at a time, or at once when something draws with it', t => {
  globalThis.HTMLCanvasElement = Sheet
  t.after(() => { delete globalThis.HTMLCanvasElement })
  const gl = card(), texture = name => ({ name })
  quickSheets(gl, () => true)
  // Three binds the new texture, sends its picture, asks for the smaller copies and lets go of it.
  const renderer = { getContext: () => gl, initTexture({ texture, sheet }) {
    gl.bindTexture('2d', texture)
    send(gl, sheet)
    gl.generateMipmap('2d')
    gl.bindTexture('2d', null)
  } }
  const large = new Sheet(true, 1024, 704), all = Array.from({ length: 704 }, (_, y) => (704 - y) % 256)
  const other = texture('other'), slow = texture('slow')
  const steps = sendSheet(renderer, { texture: slow, sheet: large })
  let pauses = 0
  for (const _ of steps) {
    if (pauses++) assert.equal(gl.state.bound, other, 'the walk goes on with its own textures')
    gl.state.bound = other
  }
  assert.deepEqual(gl.log, ['slow 0+256', 'slow 256+256', 'slow 512+192', 'blur slow'])
  assert.equal(pauses, 3)
  assert.deepEqual(slow.rows.map(row => row[0]), all)
  // Needed after the first part.
  gl.log.length = 0
  const needed = texture('needed'), rest = sendSheet(renderer, { texture: needed, sheet: large })
  rest.next()
  gl.bindTexture('2d', needed)
  assert.deepEqual(gl.log, ['needed 0+256', 'needed 256+448', 'blur needed'])
  assert.equal(gl.state.bound, needed)
  assert.deepEqual(needed.rows.map(row => row[0]), all)
  assert.ok(rest.next().done)
  // Thrown away after the first part.
  gl.log.length = 0
  const gone = texture('gone'), last = sendSheet(renderer, { texture: gone, sheet: large })
  last.next()
  gl.deleteTexture(gone)
  assert.ok(last.next().done)
  assert.deepEqual(gl.log, ['gone 0+256', 'delete gone'])
  // A bitmap keeps its rows as they are, and its memory until the last one is on the card.
  gl.log.length = 0
  globalThis.ImageBitmap = class extends Sheet { close() { this.closed = gl.log.length } }
  t.after(() => { delete globalThis.ImageBitmap })
  const bitmap = new ImageBitmap(true, 1024, 600), parts = []
  const slowBitmap = card()
  Object.assign(slowBitmap, { UNPACK_SKIP_ROWS: 'skip', texSubImage2D(...args) { parts.push([args.length, this.state.skip, args[3], args[5], args.at(-1) === bitmap]) } })
  quickSheets(slowBitmap, () => true)
  const sending = sendSheet({ getContext: () => slowBitmap, initTexture({ texture }) {
    slowBitmap.bindTexture('2d', texture)
    send(slowBitmap, bitmap)
    slowBitmap.generateMipmap('2d')
    slowBitmap.bindTexture('2d', null)
    discard(bitmap)
  } }, { texture: texture('bitmap') })
  sending.next()
  assert.equal(bitmap.closed, undefined)
  for (const _ of sending);
  assert.notEqual(bitmap.closed, undefined)
  assert.deepEqual(parts, [[9, 0, 0, 256, true], [9, 256, 256, 256, true], [9, 512, 512, 88, true]])
  assert.deepEqual([slowBitmap.state.skip, slowBitmap.log], [0, ['blur bitmap']])
  // Outside a walk it goes over whole, just as three sends it.
  const whole = new ImageBitmap(true, 1024, 600)
  slowBitmap.bindTexture('2d', texture('whole'))
  slowBitmap.texSubImage2D('2d', 0, 0, 0, 'rgba', 'byte', whole)
  assert.equal(parts.at(-1)[0], 7)
  // The smaller copies of one with an odd size would be rounded in another way.
  gl.log.length = 0
  assert.equal([...sendSheet(renderer, { texture: texture('odd'), sheet: new Sheet(true, 1024, 999) })].length, 0)
  assert.deepEqual(gl.log, ['odd 0+999', 'blur odd'])
  // A small one is not worth it.
  gl.log.length = 0
  assert.equal([...sendSheet(renderer, { texture: texture('small'), sheet: new Sheet(true, 512, 512) })].length, 0)
  assert.deepEqual(gl.log, ['small 0+512', 'blur small'])
})

test('a lost canvas or a deleted texture releases only its own unfinished bitmap upload', t => {
  globalThis.ImageBitmap = class extends Sheet { close() { this.closed = true } }
  t.after(() => { delete globalThis.ImageBitmap })
  const gl = Object.assign(card(), {
    canvas: new EventTarget(), UNPACK_SKIP_ROWS: 'skip',
    texSubImage2D(...args) { assert.ok(!args.at(-1).closed) },
  })
  quickSheets(gl)
  const renderer = { getContext: () => gl, initTexture({ texture, sheet }) {
    gl.bindTexture('2d', texture)
    send(gl, sheet)
    gl.bindTexture('2d', null)
  } }
  const start = (sheet, texture) => {
    const rows = sendSheet(renderer, { texture, sheet })
    assert.equal(rows.next().done, false)
    return rows
  }
  const abandoned = new ImageBitmap(true, 1024, 704), stale = {}
  const lost = start(abandoned, stale)
  discard(abandoned)
  gl.canvas.dispatchEvent(new Event('webglcontextlost'))
  gl.canvas.dispatchEvent(new Event('webglcontextrestored'))
  assert.ok(lost.next().done)
  assert.equal(abandoned.closed, true)
  gl.isTexture = texture => texture !== stale
  gl.deleteTexture(stale)
  assert.deepEqual(gl.log, [])
  const shared = new ImageBitmap(true, 1024, 704), first = {}, other = {}
  const cancelled = start(shared, first), kept = start(shared, other)
  discard(shared)
  gl.deleteTexture(first)
  assert.ok(cancelled.next().done)
  assert.ok(!shared.closed)
  assert.equal([...kept].length, 2)
  assert.equal(shared.closed, true)
  const single = new ImageBitmap(true, 1024, 704), last = start(single, other)
  discard(single)
  gl.deleteTexture(other)
  assert.ok(last.next().done)
  assert.equal(single.closed, true)
  // Another picture starts using the same texture during the pause.
  const old = new ImageBitmap(true, 1024, 704), next = new ImageBitmap(true, 1024, 704)
  const target = {}, previous = start(old, target)
  discard(old)
  const replacement = start(next, target)
  assert.ok(previous.next().done)
  assert.equal(old.closed, true)
  assert.equal([...replacement].length, 2)
  assert.ok(!next.closed)
})

test('the loading screen waits for the first picture, but not for ever', async () => {
  const gl = left => ({ TIMEOUT_EXPIRED: 'later', fenceSync: () => 'mark', flush() {}, clientWaitSync: () => --left < 0 ? 'done' : 'later', deleteSync(mark) { this.gone = mark } })
  const quick = gl(3), stuck = gl(Infinity), lost = { fenceSync: () => null }
  await drawn(quick)
  assert.equal(quick.gone, 'mark')
  await drawn(stuck, 50)
  assert.equal(stuck.gone, 'mark')
  await drawn(lost)
  const interrupted = gl(1)
  await assert.rejects(drawn(interrupted, 3000, () => { throw Error('surface failed') }), /surface failed/)
  assert.equal(interrupted.gone, 'mark')
})

test('only a very slow, completed desktop opening asks for another covered picture', async t => {
  let time
  t.mock.method(performance, 'now', () => time)
  const heldView = { mode: 'walk' }
  async function opening(ready, options = { heldView }, render = 0) {
    time = render
    const gl = {
      TIMEOUT_EXPIRED: 1, CONDITION_SATISFIED: 2,
      fenceSync: () => ({}), flush() {}, deleteSync() {},
      clientWaitSync() { return time - render >= ready ? this.CONDITION_SATISFIED : this.TIMEOUT_EXPIRED },
    }
    // One second per simulated poll.
    const repeat = await waitForOpening(gl, options, () => { time += 1000 })
    return [repeat, time - render]
  }
  assert.deepEqual(await opening(0), [false, 1000])
  assert.deepEqual(await opening(59000), [false, 59000])
  assert.deepEqual(await opening(60000), [true, 60000])
  // The browser may already have waited during the opening render.
  assert.deepEqual(await opening(20000, { heldView, openingAt: 0 }, 40000), [true, 20000])
  assert.deepEqual(await opening(19000, { heldView, openingAt: 0 }, 40000), [false, 19000])
  assert.deepEqual(await opening(Infinity, { heldView, openingAt: 0 }, 40000), [false, 150000])
  assert.deepEqual(await opening(1000, { coarse: true, heldView, openingAt: 0 }, 80000), [false, 1000])
  assert.deepEqual(await opening(96000), [true, 96000])
  const waits = [], onSubmit = fence => waits.push(fence)
  assert.deepEqual(await opening(60000, { heldView, onSubmit }), [true, 60000])
  assert.deepEqual(await opening(1800, { onSubmit }), [false, 2000])
  assert.deepEqual(await opening(Infinity, { onSubmit }), [false, 60000])
  assert.deepEqual(await Promise.all(waits), [true, true, false], 'only the existing waits are observed')
  // The second draw gets no held view and cannot request a third.
  assert.deepEqual(await opening(96000, {}), [false, 60000])
  assert.deepEqual(await opening(Infinity), [false, 150000])
  assert.deepEqual(await opening(Infinity, { heldView: { mode: 'map' } }), [false, 60000])
  assert.deepEqual(await opening(Infinity, { heldView, coarse: true }), [false, 3000])
  assert.deepEqual(await opening(Infinity, { heldView, coarse: true, firstRoom: true }), [false, 60000])
})

test('a restored canvas never polls or deletes work from the lost context', async () => {
  const canvas = new EventTarget(), calls = []
  let last = 0, resume
  const wait = new Promise(resolve => { resume = resolve })
  const gl = {
    canvas, flush() {}, fenceSync: () => ++last,
    clientWaitSync(mark) { calls.push(['wait', mark]); return 'done' },
    deleteSync(mark) { calls.push(['delete', mark]) },
  }
  const pending = [drawn(gl, 1000, () => wait), drawn(gl, 1000, () => wait)]
  canvas.dispatchEvent(new Event('webglcontextlost'))
  canvas.dispatchEvent(new Event('webglcontextrestored'))
  await drawn(gl, 1000, async () => {})
  resume()
  await Promise.all(pending)
  assert.deepEqual(calls, [['wait', 3], ['delete', 3]])
})

test('a frame started during a context loss still yields without creating an invalid fence', async () => {
  const calls = [], canvas = new EventTarget()
  let lost = true
  const gl = {
    canvas, isContextLost: () => lost,
    // Chromium can return a non-null placeholder even while the context is lost.
    fenceSync() { calls.push('mark'); return {} },
    flush() {}, clientWaitSync() { calls.push('wait'); return 'done' },
    deleteSync() { calls.push('delete') },
  }
  canvas.dispatchEvent(new Event('webglcontextlost'))
  await drawn(gl, 1000, () => {
    calls.push('yield')
    lost = false
    canvas.dispatchEvent(new Event('webglcontextrestored'))
  })
  assert.deepEqual(calls, ['yield'])
  await drawn(gl, 1000, () => calls.push('fresh'))
  assert.deepEqual(calls, ['yield', 'mark', 'fresh', 'wait', 'delete'])
})

test('the ground gets spare loading time after the rooms, and resumes at the next wait', async t => {
  let time = 0
  t.mock.method(performance, 'now', () => time)
  const events = []
  const room = { *ahead() { events.push('room'); yield } }
  function* plots() {
    for (let i = 0; i < 10; i++) {
      events.push(i)
      time += 2
      yield
    }
  }
  const ground = plots(), rest = async () => { events.push('rest') }
  for (const result of [true, false]) {
    const wait = Promise.withResolvers()
    const ready = await meanwhile(wait.promise, result ? [room] : [], rest, ground, async () => wait.resolve(result))
    assert.equal(ready, result)
    assert.deepEqual(events.splice(0), result ? ['room', 'rest', 0, 1] : [2, 3])
  }
  await meanwhile(Promise.resolve(), [], rest, ground)
  await assert.rejects(meanwhile(Promise.reject(new Error('lost')), [], rest, ground), /lost/)
  assert.deepEqual(events, [])
  assert.equal(ground.next().done, false)
  assert.deepEqual(events, [4])
})

test('the opening walk measures nearby ground only while waiting for the graphics card', async () => {
  for (const polls of [1, 5]) {
    const events = []
    let checked = 0, slices = 0
    const gl = {
      TIMEOUT_EXPIRED: 1,
      fenceSync: () => ({}),
      flush() {},
      clientWaitSync: () => ++checked < polls ? 1 : 0,
      deleteSync() { events.push('released') },
    }
    const surfaces = {
      prepareNear(x, z) {
        assert.deepEqual([x, z], [21, -4])
        assert.equal(events.at(-1), 'timer', 'use time already set aside for the next graphics check')
        events.push('measure')
        return ++slices === 2
      },
    }
    await drawn(gl, 3000, measureStreet(surfaces, { x: 21, z: -4 }, async () => { events.push('timer') }))
    assert.equal(slices, Math.min(2, polls))
    assert.equal(checked, polls)
    assert.equal(events.at(-1), 'released')
  }
})

const terrain = read('geo/height.bin')
const town = JSON.parse(read('geo/town.json'))
const heights = new Int16Array(terrain.buffer.slice(terrain.byteOffset, terrain.byteOffset + terrain.byteLength))
const plan = channels(town, sampler(heights), roadIndex(town.roads))
const shaped = groundTiles(heights, plan, town.infill, true)

test('the ground is whole: tiles meet at their edges and every list of faces stays inside its tile', () => {
  assert.equal(shaped.length, 14 * 14)
  // A carved tile can give the scratch buffers back. No finished tile
  // should then be overwritten by the one that follows.
  for (const name of ['position', 'normal'])
    assert.equal(new Set(shaped.map(tile => tile[name].buffer)).size, shaped.length, name)
  const side = (Math.sqrt(heights.length) - 1) / 14 + 1
  const corner = (tile, row, col) => [...tile.position.slice((row * side + col) * 3, (row * side + col) * 3 + 3)]
  for (let i = 0; i < shaped.length; i++) {
    const tile = shaped[i], points = tile.position.length / 3
    assert.equal(tile.uv, undefined)
    assert.ok(tile.normal.length === points * 3 && (!tile.fill || tile.fill.length === points * 4))
    assert.ok(!tile.index || tile.wet.length === points, 'a tile with its own faces knows where it is wet')
    let first = tile.banks.length ? side * side : points
    if (tile.index) assert.ok(tile.index.every(k => k < first))
    for (const bank of tile.banks) {
      assert.equal(bank.first, first)
      assert.ok(bank.index.every(k => k < bank.count))
      assert.equal(bank.index.BYTES_PER_ELEMENT, bank.count > 65535 ? 4 : 2)
      first += bank.count
    }
    assert.equal(first, points)
    if (i % 14 < 13 && !tile.index && !shaped[i + 1].index) for (const row of [0, side >> 1, side - 1])
      assert.deepEqual(corner(tile, row, side - 1), corner(shaped[i + 1], row, 0))
  }
  assert.ok(shaped.some(tile => tile.index) && shaped.some(tile => !tile.index))
  assert.ok(shaped.some(tile => tile.banks.length === 1), 'a smaller cut keeps its banks in one piece')
  assert.equal(shaped.filter(tile => tile.fill).length, 6)
})

test('neighbouring bank squares sample a shared edge once and keep their own normals', () => {
  const line = [[-1880, 122], [-1710, 122]]
  for (const path of [line, line.toReversed()]) {
    // The stream crosses x = -1800 halfway along a shared edge in tile (7, 2).
    let visits = 0
    const level = (x, z) => {
      if (x === -1800 && z === 122) visits++
      return 12
    }
    const plan = channels({ streams: [path], waterways: [['stream']], lakes: [] }, level, { blocked: () => false })
    const g = new T.PlaneGeometry(400, 400, 100, 100)
    const first = g.attributes.position.count
    visits = 0
    plan.carve(7, 2, g, g.index)
    const { position, wet, normal } = g.attributes, edge = []
    for (let i = first; i < position.count; i++)
      if (position.getX(i) === -1800 && position.getZ(i) === 122) edge.push(i)
    assert.equal(visits, 1)
    assert.equal(edge.length, 2)
    const [a, b] = edge
    assert.equal(position.getY(a), position.getY(b))
    assert.equal(wet.getX(a), wet.getX(b))
    assert.notEqual(normal.getX(a), normal.getX(b))
  }
})

test('tile bounds match Three after stream banks add their vertices', () => {
  for (const { position, box, sphere } of [shaped.find(t => !t.index), shaped.find(t => t.banks.length)]) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(position, 3))
    g.computeBoundingBox()
    g.computeBoundingSphere()
    assert.deepEqual(box, [...g.boundingBox.min, ...g.boundingBox.max])
    assert.deepEqual(sphere, [...g.boundingSphere.center, g.boundingSphere.radius])
  }
})

test('the worker also tells how much room each stretch of the ground takes up', () => {
  const plain = new Uint16Array(gridFaces((Math.sqrt(heights.length) - 1) / 14))
  for (const { position, index, rooms, box, banks } of shaped) {
    const points = new T.BufferAttribute(position, 3)
    assert.deepEqual(rooms, roomsAlong(index ?? plain, points))
    for (const bank of banks) {
      const local = position.subarray(3 * bank.first, 3 * (bank.first + bank.count))
      assert.deepEqual(bank.rooms, roomsAlong(bank.index, new T.BufferAttribute(local, 3)))
    }
    if (!index) assert.deepEqual([...rooms.slice(-6)], box)
  }
  assert.ok(groundTiles(heights.slice(0, 29 * 29), { carve: () => null }, town.infill).every(tile => !tile.rooms), 'the page has no time for it now')
})

test('tiles go over without a copy, each piece of memory once', () => {
  const buffers = buffersOf(shaped)
  assert.equal(new Set(buffers).size, buffers.length)
  const [copy] = [structuredClone(shaped.slice(0, 2), { transfer: [] })]
  const moved = structuredClone(copy, { transfer: buffersOf(copy) })
  assert.equal(copy[0].position.length, 0)
  assert.deepEqual(moved[0].position, shaped[0].position)
})

test('the page shapes the ground itself when no worker answers', async t => {
  globalThis.Worker ??= class {}
  const data = { lakes: [], streams: [], waterways: [], infill: town.infill, crags: [], outcrops: [], doorways: ['door'], roads: ['street'], trails: { keys: [214], steps: [4], mm: new Int16Array(25) } }
  const plain = { carve: () => null }, small = heights.slice(0, 29 * 29)
  const own = groundTiles(small, plain, town.infill)
  const crew = act => {
    const worker = { postMessage(message) { this.sent = message; act?.(this) }, terminate() { this.gone = true } }
    return { worker, work: groundCrew(data, ['road'], small, () => plain, () => worker) }
  }
  const good = crew(worker => queueMicrotask(() => worker.onmessage({ data: ['tiles', 'tiles'] })))
  assert.equal(await good.work.now(), 'tiles')
  good.worker.onmessage({ data: ['grass', 'grass'] })
  assert.equal(await good.work.grass(() => 'own'), 'grass')
  assert.ok(!good.worker.gone, 'the ground under the trees is still to come')
  good.worker.onmessage({ data: ['groves', 'groves'] })
  assert.equal(await good.work.groves(), 'groves')
  assert.ok(good.worker.gone)
  assert.equal(await good.work.heath(() => 'own', 1e9), 'own', 'nobody waits for a worker that has gone')
  assert.deepEqual(good.worker.sent, [{ ...data, roads: ['road'], streets: ['street'] }, small])
  assert.equal(small.length, 29 * 29, 'the page still needs the heights')
  const broken = crew(worker => queueMicrotask(() => worker.onerror(new Error('blocked'))))
  assert.deepEqual(await broken.work.now(), own)
  const silent = crew()
  assert.deepEqual(await silent.work.now(5), own)
  assert.ok(broken.worker.gone && silent.worker.gone)
  for (const { worker, work } of [broken, silent, good]) {
    const last = worker.sent
    work.mow({ get grass() { assert.fail('no copying grass for a stopped worker') } }, [], [])
    work.survey([])
    work.planted([])
    assert.equal(worker.sent, last)
  }
  assert.deepEqual(await groundCrew(data, [], small, () => plain, () => { throw new Error('not allowed') }).now(), own)
  assert.deepEqual(await groundCrew(data, [], small, () => plain, null).now(), own)
})

test('the page does not wait for a worker whose script could not be fetched', async () => {
  globalThis.Worker ??= class {}
  const lost = { postMessage() { this.asked = true }, terminate() { this.gone = true } }, hired = groundWorker(() => lost)
  // The browser tells this once, while the page is still waiting for the heights of the land.
  lost.onerror?.(new Error('not found'))
  const crew = groundCrew(town, [], heights, () => plan, () => hired), soon = new Promise(resolve => setTimeout(resolve, 30, 'still waiting'))
  for (const part of [crew.heath, crew.trees, crew.cliffs]) assert.equal(await Promise.race([part(() => 'own', 900), soon]), 'own')
  assert.ok(lost.gone && !lost.asked)
  // One that is well gets its work, and anything that goes wrong later still sends it home.
  const well = { postMessage() { this.asked = true }, terminate() { this.gone = true } }, other = groundCrew(town, [], heights, () => plan, () => groundWorker(() => well))
  assert.ok(well.asked && !well.gone)
  well.onerror(new Error('blocked'))
  assert.ok(well.gone)
  assert.equal(await other.heath(() => 'own', 900), 'own')
  assert.equal(groundWorker(() => { throw new Error('not allowed') }), null)
})

test('only the page holds a part that it has taken, so a phone can let go of the numbers', async () => {
  globalThis.Worker ??= class {}
  setFlagsFromString('--expose-gc')
  const collect = runInNewContext('gc'), refs = []
  let worker
  const crew = groundCrew(town, [], heights, () => plan, () => worker = { postMessage() {}, terminate() {} })
  const send = name => {
    const part = { numbers: new Float32Array(9000) }
    refs.push(new WeakRef(part))
    worker.onmessage({ data: [name, part] })
  }
  for (const [name, take] of [['growth', crew.growth], ['stones', crew.stones], ['tiles', crew.now]]) {
    send(name)
    assert.equal((await take()).numbers.length, 9000)
  }
  // This one is late, and the page has made its own.
  assert.equal(await crew.heath(() => 'own', 1), 'own')
  send('heath')
  await new Promise(resolve => setTimeout(resolve, 20))
  collect()
  assert.deepEqual(refs.map(ref => !ref.deref()), [true, true, true, true])
  assert.ok(crew.now, 'the crew itself is still there')
})

test('open rock and heath are the same from the worker and from the page', async () => {
  globalThis.Worker ??= class {}
  const { lakes } = town, data = { lakes, streams: [], waterways: [], infill: town.infill, crags: town.crags }, H = sampler(heights)
  // What the worker does, one part after the other.
  const banks = bankShapes(H), low = shoreShapes(H, lakes), top = cliffTop(cragPlan(cragFaces(town.crags, H), H), H), high = highShapes(H, top), whole = wholeHeath(H, top, banks, low, high, lakes)
  assert.ok([...banks, ...low, ...high].every(({ index, position }) => index.length > 3000 && index.every(k => k < position.length / 3)))
  let worker
  const crew = groundCrew(data, [], heights, () => plan, () => worker = { postMessage(message) { this.sent = message }, terminate() {} })
  assert.equal(worker.sent[0].crags, town.crags)
  // The page can use each part as soon as it is here.
  const sent = structuredClone(banks), moved = structuredClone(sent, { transfer: rockBuffers(sent) })
  assert.equal(sent[0].height.length, 0)
  worker.onmessage({ data: ['banks', moved] })
  assert.equal(await crew.banks(), moved)
  worker.onmessage({ data: ['shore', low] })
  assert.equal(await crew.shore(), low)
  assert.deepEqual(await crew.high(5), [], 'late, so the page makes them')
  worker.onmessage({ data: ['heath', whole] })
  assert.equal(await crew.heath(() => 'own'), whole)
  for (const hire of [null, () => { throw new Error('not allowed') }]) {
    const nobody = groundCrew(data, [], heights, () => plan, hire)
    assert.deepEqual([await nobody.banks(), await nobody.shore(), await nobody.high(), await nobody.heath(() => 'own')], [[], [], [], 'own'])
  }
  // The page itself takes the cliffs from the plan with the fallen blocks, which lie beside them.
  const crags = cragPlan(cragFaces(town.crags, H), H, roadIndex(town.roads).blocked)
  const cliff = (x, z) => crags.level(x, z, H(x, z))
  const shore = shoreSites(H, lakes), { shoreHeight } = plan
  const pairs = [[hillRock, H, moved[0]], [schoolSite, H, moved[1]], ...shore.map((site, i) => [site, shoreHeight, low[i]]), ...highSites(H).map((site, i) => [site, cliff, high[i]])]
  const levels = pairs.map(([site, ground, shape]) => {
    const there = outcropSurface(site, ground, shape), here = outcropSurface(site, ground)
    assert.deepEqual(there.geo.attributes, here.geo.attributes)
    assert.deepEqual([there.geo.index, there.sparse], [here.geo.index, here.sparse])
    const [west, north, east, south] = site.box
    for (let i = 0; i < 400; i++) {
      const x = west - 1 + (east - west + 2) * (i / 400), z = north - 1 + (south - north + 2) * (i * .618 % 1), base = ground(x, z)
      assert.equal(there.level(x, z, base), here.level(x, z, base))
    }
    return here.level
  })
  const [hill, school, ledges, lowest, brow, ...lovers] = levels
  // On the page `ridgeLevel` tells the two banks apart in this way, and the hill lies away from its other parts.
  assert.match(read('../src/rockWork.js').toString(), /if \(z < schoolSide\) return school\(x, z, base\)\s+if \(ruinsZone\(x, z\)\) .*\s+if \(z < -7\) return hill\(/)
  assert.ok(hillRock.box[1] > schoolSide && hillRock.box[3] < -7.8 && !ruinsZone(1087, -34) && schoolSite.box[3] < -460)
  const own = [
    ...heath([hillRock, schoolSite], (x, z, y) => (z < schoolSide ? school : hill)(x, z, y), H), ...heath([browSite], brow, cliff),
    ...openHeath(H), ...heath(loversSites(H), (x, z, y) => lovers.reduce((up, level) => level(x, z, up), y), cliff),
    ...heath(shore, (x, z, y) => lowest(x, z, ledges(x, z, y)), shoreHeight),
  ]
  assert.ok(own.length > 50000 && own.length % 5 === 0 && own.every(Number.isFinite))
  assert.deepEqual([...whole], own)
})

test('the cliffs are the same from the worker and from the page', async () => {
  globalThis.Worker ??= class {}
  // The worker's plan has no fallen blocks. They change nothing about the faces.
  const H = sampler(heights), crags = cragPlan(cragFaces(town.crags, H), H, roadIndex(town.roads).blocked), here = cragShapes(crags)
  const there = cragShapes(cragPlan(cragFaces(town.crags, H), H)), { count } = here.blocks
  assert.deepEqual(there, here)
  const drawn = here.batches.reduce((n, { matrix }) => n + matrix.length / 16, 0), filed = here.squares.flatMap(({ blocks }) => blocks)
  assert.ok(count > 30000 && drawn === count && filed.length === count && new Set(filed).size === count, 'each block once in a batch and once in a square')
  const moved = structuredClone(there, { transfer: [there, ...there.batches].flatMap(buffersIn) })
  assert.ok(!there.blocks.matrix.length && !there.batches[0].cap.index.length, 'nothing is copied')
  const crew = groundCrew(town, [], heights, () => plan, () => ({ postMessage() { queueMicrotask(() => this.onmessage({ data: ['cliffs', moved] })) }, terminate() {} }))
  assert.equal(await crew.cliffs(() => 'own'), moved)
  assert.equal(await groundCrew(town, [], heights, () => plan, null).cliffs(() => 'own'), 'own')
  // What the page makes of them.
  const build = shapes => {
    const scene = new T.Group(), { focus, close, blocks } = cragMeshes(scene, crags, { value: new T.Vector3() }, {}, shapes)
    focus({ x: 1780, y: 40, z: 440 })
    return { meshes: scene.children, close, field: cragField(crags, blocks) }
  }
  const mine = build(), other = build(moved)
  assert.ok(mine.close.count > 100)
  assert.equal(mine.meshes.length, 2 * here.batches.length + 1)
  assert.ok(here.batches.length < 100, 'limit the number of block and brow draws across the map')
  for (const [i, mesh] of mine.meshes.entries()) {
    const twin = other.meshes[i]
    assert.deepEqual([twin.count, twin.instanceMatrix?.array, twin.instanceColor?.array], [mesh.count, mesh.instanceMatrix?.array, mesh.instanceColor?.array])
    assert.deepEqual([twin.geometry.attributes, twin.geometry.index], [mesh.geometry.attributes, mesh.geometry.index])
    if (mesh === mine.close) continue
    // Three's own sums for the box and the sphere, from the finished mesh.
    const own = mesh.isInstancedMesh ? mesh : mesh.geometry, box = own.boundingBox.clone(), sphere = own.boundingSphere.clone()
    const size = box.getSize(new T.Vector3())
    assert.ok(Math.max(size.x, size.z) < 400, 'cliff bounds stay local for ridge culling')
    own.computeBoundingBox()
    assert.deepEqual([own.boundingBox.min, own.boundingBox.max], [box.min, box.max])
    if (mesh.isInstancedMesh) own.boundingBox.getBoundingSphere(own.boundingSphere)
    else own.computeBoundingSphere()
    assert.deepEqual(own.boundingSphere, sphere)
    const same = twin.isInstancedMesh ? twin : twin.geometry
    assert.ok(same.boundingBox.equals(box) && same.boundingSphere.equals(sphere))
  }
  let rock = 0
  for (let n = 0; n < crags.columns.length; n += 9) {
    const { x, z, nx, nz, out } = crags.columns[n], u = x + nx * out, v = z + nz * out, y = mine.field.top(u, v)
    assert.equal(other.field.top(u, v), y)
    if (y > 0) rock++
  }
  assert.ok(rock > 500, `${rock}`)
})

test('what grows by the water is the same from the worker and from the page', async () => {
  const H = sampler(heights), make = () => waterside(town.lakes, plan, H, roadIndex(town.roads)), here = make(), sent = make()
  const buffers = buffersIn(sent), moved = structuredClone(sent, { transfer: buffers })
  assert.equal(new Set(buffers).size, buffers.length)
  assert.ok(buffers.length >= 16 && buffers.every(buffer => !buffer.byteLength), 'nothing is copied')
  assert.deepEqual(moved, here)
  const { brooks, marsh, ponds } = moved
  for (const { position, colour, bend, index } of [marsh.stand, marsh.fringe]) {
    const points = position.length / 3
    assert.ok(points > 20000 && colour.length === 3 * points && bend.length === 2 * points && index.every(k => k < points))
  }
  for (const [rows, stride] of [[brooks.grass, 4], [marsh.grass, 4], [marsh.shrubs, 8], [ponds.shrubs, 8], [ponds.grass, 4], [ponds.tufts, 6], [brooks.stones, 7], [marsh.stones, 7]])
    assert.ok(rows.length && rows.length % stride === 0 && rows.every(Number.isFinite))
  // A stone keeps its turn, its size and its place.
  const rocks = [], grass = [1, 2, 3, 4]
  strewStones([Math.PI / 2, 2, 3, 4, 10, 20, 30], rocks)
  assert.deepEqual([[0, 0, 0], [1, 1, 1]].map(p => new T.Vector3(...p).applyMatrix4(rocks[0][0]).toArray().map(v => +v.toFixed(6))), [[10, 20, 30], [14, 23, 28]])
  sow(brooks.grass, grass)
  assert.deepEqual(grass.slice(0, 8), [1, 2, 3, 4, ...brooks.grass.slice(0, 4)])
  globalThis.Worker ??= class {}
  assert.equal(await groundCrew({}, [], heights, () => plan, null).growth(() => 'own'), 'own')
  let worker
  const crew = groundCrew({}, [], heights, () => plan, () => worker = { postMessage() {}, terminate() {} })
  worker.onmessage({ data: ['growth', moved] })
  assert.equal(await crew.growth(() => 'own'), moved)
})

test('the grass along the roads is the same from the worker and from the page', async () => {
  const H = sampler(heights), paths = [...hillPaths, ...yardTracks, ...shopWalks], paved = [...town.roads, ...paths], ground = plan.pondGround
  const here = roadsideGrass(town.roads, ground, roadIndex(paved))
  // In the worker the streets are copies. Each must still be known as one of the roads, or its own edge would keep its grass away.
  let worker
  const crew = groundCrew(town, paved, heights, () => plan, () => worker = { postMessage(message) { this.sent = structuredClone(message) }, terminate() {} })
  const [data] = worker.sent, there = roadsideGrass(data.streets, ground, roadIndex(data.roads))
  assert.deepEqual(there, here)
  assert.ok(here.tufts.length > 200000 && here.tufts.length % 4 === 0 && here.tufts.every(Number.isFinite) && here.sown !== roadsideGrass([], H, roadIndex([])).sown)
  const moved = structuredClone(there, { transfer: buffersIn(there) })
  assert.ok(!there.tufts.length && moved.sown === here.sown, 'nothing is copied')
  worker.onmessage({ data: ['grass', moved] })
  assert.equal(await crew.grass(() => 'own'), moved)
  assert.deepEqual(await groundCrew(town, paved, heights, () => plan, null).grass(() => 'own'), 'own')
})

test('the worker goes through the trees of the survey as the page does, and finds the same ground under the others', async t => {
  const H = sampler(heights), paved = [...town.roads, ...hillPaths, ...yardTracks, ...shopWalks], doorways = pavedYards(town), trees = read('geo/trees.bin')
  const survey = new Uint16Array(trees.buffer.slice(trees.byteOffset, trees.byteOffset + trees.length)), parts = {}
  // The script of the worker itself, which answers with one part after the other.
  t.after(() => { delete globalThis.onmessage; delete globalThis.postMessage })
  globalThis.onmessage = null
  globalThis.postMessage = ([name, part]) => { parts[name] = part }
  await import('../src/groundWorker.js')
  const desk = { postMessage: message => globalThis.onmessage({ data: structuredClone(message) }), terminate() {} }
  const crew = groundCrew({ ...town, doorways }, paved, heights, () => plan, () => desk)
  crew.survey(survey.buffer)
  for (const [name, part] of Object.entries(parts)) desk.onmessage({ data: [name, part] })
  const stands = await crew.stands()
  // The page looks at its own cliffs, streams and roads.
  const streams = channels(town, H, roadIndex(paved)), crags = cragPlan(cragFaces(town.crags, H), H, roadIndex(paved).blocked), rock = shoreRock(town.lakes)
  const open = openGround(town, roadIndex(town.roads.filter(([line]) => woodlandRoad(line))), crags, (x, z, margin) => shoreClearing(rock, x, z, margin), streams)
  const trodden = roadIndex([...paved, ...doorways]), full = noRoom(trodden, streams.shoreHeight, open), field = cragField(crags), shapes = [bankShapes(H), highShapes(H, cliffTop(crags, H)), shoreShapes(H, town.lakes)]
  const { rows: places, kinds, glades } = atOnce(surveyedTrees(survey, {
    crowded: full, H: streams.shoreHeight, roads: trodden, drowned: streams.inPond,
    ground: rootGround(H, streams, crags, field, town.lakes, ...shapes), foothold: (x, z) => field.foothold(x, z, H),
    clear: (x, z, r) => !trodden.blocked(x, z, null, r) && !open(x, z) && !streams.inside(x, z, .1),
  }))
  assert.deepEqual(stands, { rows: places, kinds, glades })
  let crowded = 0, openings = 0, high = 0
  for (let n = 0, i = 0; i < survey.length; n++, i += 3) {
    const h = treeHeight(survey[i + 2]), own = full(survey[i] / 10 - 2800, survey[i + 1] / 10 - 2800, h)
    if (own) crowded++
    else if (!h) openings++
    if (kinds[n] && (own || !h)) assert.fail(`tree ${n} stands where there is no room`)
    if (kinds[n] && places[4 * n + 1] > H(places[4 * n], places[4 * n + 2]) + .5) high++
  }
  assert.ok(crowded > 8000 && crowded < 40000 && openings > 10000 && high > 100, `${crowded} without room, ${openings} openings, ${high} on the rocks`)
  // While it plants the trees, the page sends the rest of the grass, its paths and its paved yards.
  const sown = (step, high) => {
    const list = []
    for (let i = 0; i < survey.length; i += 3 * step) list.push(survey[i] / 10 - 2800, i / 1e4, survey[i + 1] / 10 - 2800, high)
    return list
  }
  const lists = { grass: sown(7, .5), flowers: sown(40, .6), meadow: sown(9, .3) }, walks = footpaths()
  for (const [line, width, dirt] of town.roads) dirt ? walks.add(line.map(([x, z]) => ({ x, z })), width, true) : walks.keepClear(line, width)
  const yard = [[-700, -900], [700, -900], [700, -300], [-700, -300]], edges = wornEdges([['house', [[0, 0], [9, 0], [9, 9]]]]), batch = {}
  edges.collect(batch, H, 'asphalt')
  batch.outline(yard, .05, { g: .2 }, H)
  edges.strip([{ x: 900, z: -400 }, { x: 1400, z: 200 }], 40, .05, 'asphalt')
  edges.strip([{ x: 900, z: 400 }, { x: 1400, z: 900 }], 40, .05, 'gravel')
  assert.equal(edges.laid().length, 2, 'neither the house nor the gravel is sent')
  crew.mow(lists, walks.ways, edges.laid())
  desk.onmessage({ data: ['grass', parts.grass] })
  const cut = await crew.grass(), along = roadsideGrass(town.roads, streams.pondGround, roadIndex(paved)), fresh = cutGrass(lists, along, clearing(walks, streams.inPond, edges.paved, H, streams.pondGround))
  assert.deepEqual(cut, fresh)
  const inYard = rows => { let n = 0; for (let i = 0; i < rows.length; i += 4) if (Math.abs(rows[i]) < 699 && Math.abs(rows[i + 2] + 600) < 299 && rows[i + 1] < H(rows[i], rows[i + 2])) n++; return n }
  assert.ok(inYard(lists.meadow) > 300 && !inYard(cut.meadow) && !inYard(cut.grass), 'nothing comes up through the middle of a yard')
  assert.ok(cut.meadow.length > 60000 && cut.meadow.length < lists.meadow.length - 60 && cut.grass.length > along.tufts.length && cut.tiles.length > 200, `${cut.meadow.length} numbers for the meadows, ${cut.grass.length} for the tall grass in ${cut.tiles.length} tiles`)
  // Then it tells where its trees stand. Woods and meadows reach every corner of the ground, those by the brooks too.
  const { cover } = landCover(town.areas), rows = Float32Array.from({ length: 80000 }, (_, n) => n % 4 === 3 ? 9 : survey[3 * (3 * (n >> 2)) + (n % 4 >> 1)] / 10 - 2800)
  const species = Float32Array.from(rows, (_, n) => [0, 1, 5, 8][(n >> 2) % 4]), stand = [rows, 16000, .5, species, 20000]
  const greens = new Uint8Array(read('geo/greens.bin')), { green } = greenness(greens)
  crew.planted(...stand, cover, greens)
  desk.onmessage({ data: ['groves', parts.groves] })
  const near = await crew.groves(), { thick, leafy, spruce } = groveGround(rows, 16000, 1401, .5, species, 20000), kind = landCover(town.areas)
  let woods = 0, meadows = 0, birches = 0, spruces = 0, bends = 0
  for (const [tile, { position }] of parts.tiles.entries()) for (let k = 0; k < position.length / 3; k++) {
    const x = position[3 * k], z = position[3 * k + 2], n = Math.round((z + 2800) / 4) * 1401 + Math.round((x + 2800) / 4)
    const [wood, meadow, leaves, others] = near[tile]?.subarray(4 * k, 4 * k + 4) ?? [0, 0, 0, 255]
    // The corners by the brooks take the turf from the one to the north-west and the rest from the nearest.
    const own = kind(4 * Math.round(x / 4), 4 * Math.round(z / 4)), u = 4 * Math.floor(x / 4), v = 4 * Math.floor(z / 4)
    const turf = Math.max(kind(x, z) === 8 ? .85 : 0, within(u, v) ? closeness(green(u, v)) : .45)
    if (wood !== Math.floor((own === 7 || own === 9 ? .4 : 1) * thick[n]) || meadow !== Math.floor(255 * turf) || leaves !== leafy[n] || others !== 255 - spruce[n]) assert.fail(`corner ${k} of tile ${tile}: ${wood} ${meadow} ${leaves} ${others}`)
    if (wood) woods++
    if (meadow > 200) meadows++
    if (leaves) birches++
    if (others < 255) spruces++
    if (k > 10200 && (wood || meadow)) bends++
  }
  assert.ok(woods > 100000 && meadows > 50000 && birches > 100000 && spruces > 100000 && bends > 50000, `${[woods, meadows, birches, spruces, bends]}`)
  const beside = parts.tiles.map(({ position }, tile) => besideGrid(position, tile, 1401))
  assert.deepEqual(near, groves(...stand, cover, beside, 1401, greens))
  assert.ok(near.length === 196 && groves(...stand, cover, beside, 1401).some(four => !four), 'nothing at all for a bare tile')
  assert.deepEqual(Object.keys(parts), ['banks', 'shore', 'high', 'heath', 'trees', 'growth', 'cliffs', 'stones', 'late', 'tiles', 'stands', 'little', 'grass', 'groves'], 'each as soon as there is all that it takes')
  assert.deepEqual(parts.cliffs, cragShapes(crags))
  const nobody = groundCrew(town, paved, heights, () => plan, null)
  assert.equal(await nobody.stands(), null, 'the page goes through the survey itself')
  nobody.survey(survey.buffer)
  nobody.planted(...stand, cover, greens)
  assert.equal(await nobody.groves(), null, 'and spreads the woods itself')
})

test('the old trees come from the worker whole, with the dice for their needles and hedges', async () => {
  const H = sampler(heights), here = oldGroves(H), sent = oldGroves(H), buffers = sent.flatMap(buffersIn), moved = structuredClone(sent, { transfer: buffers })
  assert.ok(buffers.length === 3 * 8 && buffers.every(buffer => !buffer.byteLength), 'nothing is copied')
  assert.deepEqual(moved, here)
  for (const { wood, shoots, shrubs, seed } of moved) {
    const points = wood.positions.length / 3
    assert.ok(points > 1000 && wood.normals.length === 3 * points && wood.colours.length === 3 * points && wood.uv.length === 2 * points && wood.indices.every(k => k < points))
    assert.ok(shoots.length > 6000 && shoots.length % 6 === 0 && shoots.every(Number.isFinite))
    assert.ok(shrubs.length && shrubs.length % 8 === 0 && shrubs.every(Number.isFinite) && seed > 0)
  }
  assert.ok(moved[0].cards.length && moved[0].canes.length && moved[1].needles.length)
  let worker
  const crew = groundCrew({}, [], heights, () => plan, () => worker = { postMessage() {}, terminate() {} })
  worker.onmessage({ data: ['trees', moved] })
  assert.equal(await crew.trees(() => 'own'), moved)
})

test('small plants and animals have the same shapes from the worker as from the page', () => {
  const sent = littleShapes(), buffers = buffersIn(sent), moved = structuredClone(sent, { transfer: buffers })
  assert.ok(new Set(buffers).size === buffers.length && buffers.every(buffer => !buffer.byteLength), 'nothing is copied')
  const shapes = () => {
    const scene = new T.Scene(), found = []
    forageView(scene, new T.PerspectiveCamera(), [], () => 0, { value: new T.Vector3() }, { value: 0 }, false)
    insectView(scene)
    birdView(scene)
    scene.traverse(({ geometry }) => { if (geometry) found.push(geometry) })
    return found
  }
  const own = shapes()
  bring(moved)
  const brought = shapes()
  for (const [i, { attributes, index, userData }] of own.entries()) {
    const other = brought[i], lists = Object.keys(attributes).sort()
    assert.deepEqual(Object.keys(other.attributes).sort(), lists)
    for (const name of lists) for (const key of ['array', 'itemSize', 'normalized']) assert.deepEqual(other.attributes[name][key], attributes[name][key], name)
    assert.deepEqual([other.index?.array, other.userData], [index?.array, userData])
  }
  const used = new Set(brought.flatMap(({ attributes, index }) => [...Object.values(attributes), index].map(list => list?.array)))
  assert.ok(Object.values(moved).every(({ userData, ...lists }) => Object.values(lists).every(list => used.has(list))), 'nothing is made in vain')
})

test('some meshes stand in the scene from the start and take their shapes from the worker later', async t => {
  const H = sampler(heights), here = lateShapes(H, plan.shoreHeight), sent = lateShapes(H, plan.shoreHeight), buffers = buffersIn(sent), moved = structuredClone(sent, { transfer: buffers })
  assert.equal(new Set(buffers).size, buffers.length)
  assert.equal(buffers.length, 6 + 6 + 6 + 6 + 5)
  assert.ok(buffers.every(buffer => !buffer.byteLength), 'nothing is copied')
  assert.deepEqual(moved, here)
  for (const { index, sparse, ...lists } of Object.values(moved)) {
    const points = lists.position.length / 3
    assert.ok(points > 5000 && lists.normal.length === 3 * points && Object.values(lists).every(list => list.every(Number.isFinite)))
    if (index) assert.ok(index.length > 20000 && index.every(k => k < points))
    if (sparse) {
      if (sparse !== moved.bust.sparse) assert.ok(sparse.length > 20000)
      assert.ok(sparse.length && sparse.length < index.length && sparse.every(k => k < points))
    }
  }
  // The slabs lie on the bank that is drawn at the shore, not on the bare ground.
  const shore = plan.shoreHeight, start = shore(...slabs[0].at), corners = moved.slabs.position.length / 3 / slabs.length
  for (const [i, { at }] of slabs.entries()) {
    const heights = Array.from({ length: corners }, (_, k) => moved.slabs.position[3 * (i * corners + k) + 1])
    assert.ok(Math.abs(start + Math.min(...heights) + .16 - shore(...at)) < .001)
  }
  assert.ok(slabs.some(({ at }) => shore(...at) !== H(...at)))
  globalThis.Worker ??= class {}
  let worker
  const crew = groundCrew({}, [], heights, () => plan, () => worker = { postMessage() {}, terminate() {} })
  worker.onmessage({ data: ['late', moved] })
  assert.equal(await crew.late(() => 'own'), moved)

  const before = globalThis.document, paint = new Proxy(() => paint, { get: (_, name) => name === Symbol.toPrimitive ? () => 0 : paint, set: () => true })
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
  const scene = new T.Scene(), season = { value: new T.Vector3() }, assets = new Proxy({}, { get: (all, name) => all[name] ??= new T.Texture() }), plants = { meadow: [], shrubs: [], trees: [], grass: [], posts: [] }
  ridgeDetails(scene, H, season, assets, plants, roadIndex(town.roads), false, { value: 0 }, bankShapes(H))
  // The texture stand-in supplies any name, even a map the game never loads.
  for (const name of Object.keys(assets)) if (name.endsWith('_n')) assert.ok(landscapeTextures.includes(name), name)
  graniteBust({ scene, H, season, assets })
  const empty = scene.children.filter(({ geometry }) => !geometry.attributes.position.count)
  // The programs are chosen before the shapes arrive, by the names and the widths of the lists.
  const lists = () => empty.map(({ geometry: { attributes } }) => Object.keys(attributes).map(name => name + attributes[name].itemSize).sort().join()), names = lists()
  settle(moved)
  assert.deepEqual(lists(), names)
  assert.deepEqual(empty.map(({ geometry }) => geometry.attributes.position.array), [moved.rock, moved.gravel, moved.walls, moved.bust].map(({ position }) => position))
  assert.ok(empty.every(({ geometry }) => geometry.index.count && geometry.boundingSphere.radius > 1))
  // The first distant view must already use the same list that used to
  // take many frames to build. A shadow or a close look needs every face.
  for (const [mesh, data, size] of [[empty[2], moved.walls, 0.35], [empty[3], moved.bust, 0.05]]) {
    const { geometry } = mesh, camera = new T.PerspectiveCamera(56, 2)
    const renderer = { domElement: { height: 911 }, info: { render: { frame: 1 } } }
    assert.deepEqual(data.sparse, new data.index.constructor(coarseIndex(geometry, size)))
    assert.equal(geometry.userData.full.array, data.index)
    mesh.updateMatrixWorld()
    const here = geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld)
    camera.position.copy(here)
    camera.position.x += 1000
    mesh.onBeforeRender(renderer, scene, camera)
    assert.equal(geometry.index.array, data.sparse)
    mesh.onBeforeShadow()
    assert.equal(geometry.index.array, data.index)
    mesh.onBeforeRender(renderer, scene, camera)
    camera.position.copy(here)
    mesh.onBeforeRender(renderer, scene, camera)
    assert.equal(geometry.index.array, data.index)
  }
  // The grit and the plants of the ruins go on from the dice that the blocks of the walls leave.
  let thrown = 0
  const dice = ridgeDice(), blocks = wallBlocks(() => (thrown++, dice()))
  assert.ok(blocks.length > 300 && thrown > 2 * blocks.length)
})

test('every outcrop deals its own stones, so that the worker can set them out without the page', async () => {
  const H = sampler(heights), roads = roadIndex(town.roads), water = waterline(town.lakes, plan)
  const stones = outcrops => outcropStones(outcrops, H, roads, water)
  const all = stones(town.outcrops), before = stones(town.outcrops.slice(0, 700)), some = stones(town.outcrops.slice(700, 800))
  assert.ok(all.length > 20 * 20000 && all.length % 20 === 0 && some.length > 20 * 200)
  assert.deepEqual(some, all.slice(before.length, before.length + some.length))
  for (let i = 0; i < all.length; i += 20) {
    const [cut, shape, tone, depth] = all.subarray(i + 16, i + 20)
    assert.ok((cut === 0 || cut === 1) && [0, 1, 2, 3].includes(shape) && tone > .6 && tone < 1.3 && !(depth > 20))
    assert.ok(all.subarray(i, i + 16).every(Number.isFinite) && all[i + 15] === 1)
    assert.ok(!roads.blocked(all[i + 12], all[i + 14], null, .2))
  }
  let worker
  const crew = groundCrew({}, [], heights, () => plan, () => worker = { postMessage() {}, terminate() {} })
  worker.onmessage({ data: ['stones', some] })
  assert.equal(await crew.stones(() => 'own'), some)
})

test('shapes leave the memory once they are on the graphics card, and come back byte for byte', () => {
  const buffers = [], bound = {}
  const gl = {
    ARRAY_BUFFER_BINDING: 'array', ELEMENT_ARRAY_BUFFER_BINDING: 'index', COPY_READ_BUFFER: 'copy', reads: 0,
    getParameter: name => bound[name],
    bindBuffer(target, buffer) { bound[target] = buffer },
    getBufferSubData(target, offset, into) { this.reads++; into.set(bound[target].slice()) },
  }
  // What three does when it sends an attribute.
  const upload = (holder, target) => { buffers.push(bound[target] = holder.array.slice()); holder.onUploadCallback() }
  const numbers = (Type, size) => Type.from({ length: size }, (_, i) => i * 7 % 251)
  const mesh = new T.InstancedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial(), 1000), { geometry } = mesh
  geometry.setAttribute('position', new T.BufferAttribute(numbers(Float32Array, 12000), 3))
  geometry.setAttribute('moving', new T.BufferAttribute(numbers(Float32Array, 12000), 3).setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('few', new T.BufferAttribute(numbers(Float32Array, 30), 3))
  // Only a small bank of a large terrain tile is in this mesh.
  const tile = numbers(Float32Array, 20000), bank = new T.BufferAttribute(tile.subarray(1065, 1095), 3)
  geometry.setAttribute('wet', bank)
  geometry.setAttribute('uv', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(numbers(Int16Array, 24000), 3), 2, 0))
  geometry.setIndex(new T.BufferAttribute(numbers(Uint32Array, 12000), 1))
  const { position, moving, few, uv } = geometry.attributes, { index } = geometry
  const original = position.array, matrices = mesh.instanceMatrix.array
  const distant = Object.assign(geometry.clone(), { userData: {} })
  distantDetail(new T.Mesh(distant))
  keepOnCard(gl, new T.Group().add(mesh, new T.Mesh(geometry), new T.Mesh(distant)))
  assert.ok(!Object.hasOwn(distant.attributes.position, 'onUploadCallback'), 'its outline is made during the walk')
  for (const holder of [position, moving, few, uv.data, mesh.instanceMatrix]) upload(holder, 'array')
  upload(bank, 'array')
  upload(index, 'index')
  const gone = holder => !!Object.getOwnPropertyDescriptor(holder, 'array').get
  assert.deepEqual([position, moving, few, uv.data, index, mesh.instanceMatrix].map(gone), [true, false, false, true, true, true])
  assert.deepEqual([position.count, index.count, gl.reads], [4000, 12000, 0])
  assert.ok(geometry.boundingSphere && mesh.boundingSphere, 'three will not ask for the numbers again')
  assert.notEqual(position.array, original)
  assert.deepEqual(position.array, original)
  assert.equal(position.getX(1), original[3])
  assert.equal(gl.reads, 1, 'it is read once and then kept')
  assert.ok(uv.data.array instanceof Int16Array && index.array instanceof Uint32Array)
  assert.equal(gone(bank), false)
  assert.notEqual(bank.array.buffer, tile.buffer)
  assert.deepEqual(bank.array, tile.subarray(1065, 1095))
  // A change after that goes the ordinary way.
  position.setX(1, 5)
  upload(position, 'array')
  assert.equal(position.array[3], 5)
  assert.ok(!gone(position))
  // Thrown away, and used again later.
  assert.ok(gone(mesh.instanceMatrix))
  mesh.dispose()
  for (const buffer of buffers) buffer.fill(0)
  assert.deepEqual(mesh.instanceMatrix.array, matrices)
})
