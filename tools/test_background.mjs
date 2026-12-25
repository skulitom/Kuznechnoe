import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { breathe } from '../src/frameBudget.js'
import { groundCrew } from '../src/groundCrew.js'
import { outcropSurface } from '../src/outcropShape.js'
import { bankShapes, cliffTop, cragFaces, highShapes, highSites, openHeath, rockBuffers, schoolSide, shoreShapes, wholeHeath } from '../src/rockWork.js'
import { hillRock } from '../src/lookout.js'
import { schoolSite } from '../src/schoolLedges.js'
import { ruinsZone } from '../src/forestPlan.js'
import { browSite } from '../src/churchScarp.js'
import { cragPlan } from '../src/cragPlan.js'
import { heath } from '../src/heath.js'
import { loversSites } from '../src/loversRockPlan.js'
import { shoreSites } from '../src/shoreRockPlan.js'
import * as T from 'three'
import { distantDetail } from '../src/cellMeshes.js'
import { keepOnCard } from '../src/onCard.js'
import { buffersOf, groundTiles } from '../src/groundTiles.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { discard, quickSheets, sendSheet, upend } from '../src/sheetUpload.js'
import { channels } from '../src/streams.js'
import { drawn } from '../src/warmUp.js'
import { outcropStones } from '../src/outcropStones.js'
import { oldGroves } from '../src/oldTrees.js'
import { ridgeDetails } from '../src/ridges.js'
import { ridgeDice, wallBlocks } from '../src/ridgeShapes.js'
import { graniteBust } from '../src/graniteBust.js'
import { lateShapes } from '../src/lateShapes.js'
import { settle } from '../src/unshaped.js'
import { slabs } from '../src/beachStone.js'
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

test('the loading screen waits for the first picture, but not for ever', async () => {
  const gl = left => ({ TIMEOUT_EXPIRED: 'later', fenceSync: () => 'mark', flush() {}, clientWaitSync: () => --left < 0 ? 'done' : 'later', deleteSync(mark) { this.gone = mark } })
  const quick = gl(3), stuck = gl(Infinity), lost = { fenceSync: () => null }
  await drawn(quick)
  assert.equal(quick.gone, 'mark')
  await drawn(stuck, 50)
  assert.equal(stuck.gone, 'mark')
  await drawn(lost)
})

const terrain = read('geo/height.bin')
const town = JSON.parse(read('geo/town.json'))
const heights = new Int16Array(terrain.buffer.slice(terrain.byteOffset, terrain.byteOffset + terrain.byteLength))
const plan = channels(town, sampler(heights), roadIndex(town.roads))
const shaped = groundTiles(heights, plan, town.infill)

test('the ground is whole: tiles meet at their edges and every list of faces stays inside its tile', () => {
  assert.equal(shaped.length, 14 * 14)
  const side = (Math.sqrt(heights.length) - 1) / 14 + 1
  const corner = (tile, row, col) => [...tile.position.slice((row * side + col) * 3, (row * side + col) * 3 + 3)]
  for (let i = 0; i < shaped.length; i++) {
    const tile = shaped[i], points = tile.position.length / 3
    assert.ok(tile.normal.length === points * 3 && tile.uv.length === points * 2 && (!tile.fill || tile.fill.length === points * 4))
    assert.ok(!tile.index || tile.wet.length === points, 'a tile with its own faces knows where it is wet')
    for (const list of [tile.index, ...tile.banks.map(bank => bank.index)]) if (list) assert.ok(list.every(k => k < points))
    if (i % 14 < 13 && !tile.index && !shaped[i + 1].index) for (const row of [0, side >> 1, side - 1])
      assert.deepEqual(corner(tile, row, side - 1), corner(shaped[i + 1], row, 0))
  }
  assert.ok(shaped.some(tile => tile.index) && shaped.some(tile => !tile.index))
  assert.equal(shaped.filter(tile => tile.fill).length, 6)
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
  const data = { lakes: [], streams: [], waterways: [], infill: town.infill, crags: [], outcrops: [] }
  const plain = { carve: () => null }, small = heights.slice(0, 29 * 29)
  const own = groundTiles(small, plain, town.infill)
  const crew = act => {
    const worker = { postMessage(message) { this.sent = message; act?.(this) }, terminate() { this.gone = true } }
    return { worker, work: groundCrew(data, ['road'], small, () => plain, () => worker) }
  }
  const good = crew(worker => queueMicrotask(() => worker.onmessage({ data: ['tiles', 'tiles'] })))
  assert.equal(await good.work.now(), 'tiles')
  assert.ok(good.worker.gone)
  assert.deepEqual(good.worker.sent, [{ ...data, roads: ['road'] }, small])
  assert.equal(small.length, 29 * 29, 'the page still needs the heights')
  const broken = crew(worker => queueMicrotask(() => worker.onerror(new Error('blocked'))))
  assert.deepEqual(await broken.work.now(), own)
  const silent = crew()
  assert.deepEqual(await silent.work.now(5), own)
  assert.ok(broken.worker.gone && silent.worker.gone)
  assert.deepEqual(await groundCrew(data, [], small, () => plain, () => { throw new Error('not allowed') }).now(), own)
  assert.deepEqual(await groundCrew(data, [], small, () => plain, null).now(), own)
})

test('open rock and heath are the same from the worker and from the page', async () => {
  globalThis.Worker ??= class {}
  const { lakes } = town, data = { lakes, streams: [], waterways: [], infill: town.infill, crags: town.crags }, H = sampler(heights)
  // What the worker does, one part after the other.
  const banks = bankShapes(H), low = shoreShapes(H, lakes), top = cliffTop(town.crags, H), high = highShapes(H, top), whole = wholeHeath(H, top, banks, low, high, lakes)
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
  assert.equal(await crew.heath(() => 'own', 5), 'own')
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
  // On the page `ridges` tells the two banks apart in this way, and the hill lies away from its other parts.
  assert.match(read('../src/ridges.js').toString(), /if \(z < schoolSide\) return schoolLevel\(x, z, base\)\s+if \(ruinsZone\(x, z\)\) .*\s+if \(z < -7\) return hillLevel/)
  assert.ok(hillRock.box[1] > schoolSide && hillRock.box[3] < -7.8 && !ruinsZone(1087, -34) && schoolSite.box[3] < -460)
  const own = [
    ...heath([hillRock, schoolSite], (x, z, y) => (z < schoolSide ? school : hill)(x, z, y), H), ...heath([browSite], brow, cliff),
    ...openHeath(H), ...heath(loversSites(H), (x, z, y) => lovers.reduce((up, level) => level(x, z, up), y), cliff),
    ...heath(shore, (x, z, y) => lowest(x, z, ledges(x, z, y)), shoreHeight),
  ]
  assert.ok(own.length > 50000 && own.length % 5 === 0 && own.every(Number.isFinite))
  assert.deepEqual([...whole], own)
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

test('some meshes stand in the scene from the start and take their shapes from the worker later', async t => {
  const H = sampler(heights), here = lateShapes(H, plan.shoreHeight), sent = lateShapes(H, plan.shoreHeight), buffers = buffersIn(sent), moved = structuredClone(sent, { transfer: buffers })
  assert.equal(new Set(buffers).size, buffers.length)
  assert.ok(buffers.length === 6 + 6 + 5 + 6 + 4 && buffers.every(buffer => !buffer.byteLength), 'nothing is copied')
  assert.deepEqual(moved, here)
  for (const { index, sparse, ...lists } of Object.values(moved)) {
    const points = lists.position.length / 3
    assert.ok(points > 5000 && lists.normal.length === 3 * points && Object.values(lists).every(list => list.every(Number.isFinite)))
    assert.ok([index, sparse].every(faces => !faces || faces.length > 20000 && faces.every(k => k < points)))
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
  const scene = new T.Scene(), season = { value: new T.Vector3() }, assets = new Proxy({}, { get: (all, name) => all[name] ??= new T.Texture() }), plants = { meadow: [], shrubs: [], trees: [], grass: [] }
  ridgeDetails(scene, H, season, assets, plants, roadIndex(town.roads), false, { value: 0 }, bankShapes(H))
  graniteBust({ scene, H, season, assets })
  const empty = scene.children.filter(({ geometry }) => !geometry.attributes.position.count)
  // The programs are chosen before the shapes arrive, by the names and the widths of the lists.
  const lists = () => empty.map(({ geometry: { attributes } }) => Object.keys(attributes).map(name => name + attributes[name].itemSize).sort().join()), names = lists()
  settle(moved)
  assert.deepEqual(lists(), names)
  assert.deepEqual(empty.map(({ geometry }) => geometry.attributes.position.array), [moved.rock, moved.gravel, moved.walls, moved.bust].map(({ position }) => position))
  assert.ok(empty.every(({ geometry }) => geometry.index.count && geometry.boundingSphere.radius > 1))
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
  geometry.setAttribute('uv', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(numbers(Int16Array, 24000), 3), 2, 0))
  geometry.setIndex(new T.BufferAttribute(numbers(Uint32Array, 12000), 1))
  const { position, moving, few, uv } = geometry.attributes, { index } = geometry
  const original = position.array, matrices = mesh.instanceMatrix.array
  const distant = Object.assign(geometry.clone(), { userData: {} })
  distantDetail(new T.Mesh(distant))
  keepOnCard(gl, new T.Group().add(mesh, new T.Mesh(geometry), new T.Mesh(distant)))
  assert.ok(!Object.hasOwn(distant.attributes.position, 'onUploadCallback'), 'its outline is made during the walk')
  for (const holder of [position, moving, few, uv.data, mesh.instanceMatrix]) upload(holder, 'array')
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
