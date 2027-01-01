import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { inspect } from 'node:util'
import * as T from 'three'
import sharp from 'sharp'
import { barkTexture, branchAtlas } from '../src/branchAtlas.js'
import { awayWith } from '../src/sheet.js'
import { paintShop, stagePaint } from '../src/paintShop.js'
import { painters, picture } from '../src/paintWorker.js'
import { granite, leafMat, numbers, planterPaint } from '../src/fountainPaint.js'
import { pendingPaint } from '../src/latePaint.js'
import { newYear } from '../src/newYear.js'
import { meanwhile, programKind } from '../src/warmUp.js'
import { boardNumbers, frontNumbers, houseFronts, iceNumbers, iceTexture, rinkBoards, sandNumbers, vergeSand } from '../src/streetPaint.js'
import { picturePlan, pictures } from '../src/pictures.js'
import { surface } from '../src/townSurface.js'
import { landscapeTextures, paints, photographs, sizes, texturePath, townTextures } from '../src/sceneAssets.js'
import { trails, yard } from '../src/milkaPlan.js'

// A canvas that accepts everything.
const canvas = new Proxy(function () {}, {
  get: (target, key) => key === Symbol.toPrimitive ? () => 0 : canvas,
  set: () => true,
  apply: () => canvas,
})
const turn = () => new Promise(resolve => setImmediate(resolve))
const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647

test('every painter that may work away from the page is known to the worker', () => {
  const marked = new Set()
  for (const file of readdirSync('src')) {
    const text = readFileSync('src/' + file, 'utf8')
    for (const [, name] of text.matchAll(/\baway(?:With)?\(surface, '(\w+)'/g)) {
      assert.ok(!marked.has(name), name + ' is marked twice')
      marked.add(name)
      assert.match(text, new RegExp(`export (function|const) ${name}\\b`), name + ' has to be exported from ' + file)
    }
  }
  assert.deepEqual([...marked].sort(), Object.keys(painters).sort())
})

test('every painter draws its own sheet without a page', async t => {
  // A worker has these, and no document.
  globalThis.Path2D ??= class { constructor() { return canvas } }
  globalThis.OffscreenCanvas = class { constructor(width, height) { Object.assign(this, { width, height }) } getContext() { return canvas } }
  t.after(() => { delete globalThis.OffscreenCanvas })
  assert.equal(typeof document, 'undefined')
  const room = { left: 0, front: 0, width: 5, depth: 4 }
  const args = { granite: [7], planterPaint: [7], leafMat: [7], clothesFloorPrint: [{ left: 0, right: 6, front: 0, back: 8 }], terrazzo: [{ wide: 9, deep: 6, fine: 1 }], sandMap: [yard, trails], grocerFloorPrint: [room, { door: 1, joint: 2, aisle: 3 }],
    aptekaFloor: [{ wide: 6, deep: 5, paths: [[[1, 1], [3, 2]]] }], krasnoeFloor: [{ wide: 6, deep: 7, paths: [[[1, 1], [3, 2]]] }] }
  // Photographs travel as files, each only to a painter that asks for it.
  const assets = Object.fromEntries(['eastwork', 'concrete_wall_004', 'concrete_moss', 'foliage', 'school', 'courtwork', 'town', 'geology'].map(name =>
    [name, { image: canvas, userData: { file: 'file of ' + name } }]))
  const plates = [['улица Гагарина', '3'], ['Приозерское шоссе', '51/1']]
  const photos = { renderFinish: ['eastwork', 'concrete_wall_004'], fittingsPaint: ['school', 'courtwork', 'concrete_wall_004', 'town'],
    redBrick: ['concrete_wall_004', 'concrete_moss'], shopGlass: ['foliage'] }
  Object.assign(args, { renderFinish: [assets], fittingsPaint: [assets, plates], redBrick: [assets], shopGlass: [assets] })
  Object.assign(photos, { houseFronts: ['concrete_wall_004'], rinkBoards: ['concrete_moss'], birchBark: ['concrete_moss'] })
  Object.assign(args, { houseFronts: [assets, frontNumbers(dice(3))], rinkBoards: [assets, boardNumbers(dice(4))], birchBark: [assets, 1837],
    iceTexture: [iceNumbers(dice(5))], vergeSand: [sandNumbers(dice(6))] })
  for (const name in painters) {
    let drawn = 0
    const files = photos[name] && Object.fromEntries(photos[name].map(photo => [photo, 'file of ' + photo]))
    const needs = files ? [{ files }, ...args[name].slice(1)] : args[name] ?? []
    // What the page works with, when only the worker draws.
    const plain = inspect(painters[name](() => ({}), ...args[name] ?? []), { depth: 8 })
    const full = painters[name]((width, height, draw, options) => {
      if (options?.away?.[0] !== name) return {}
      assert.ok(width > 0 && height > 0, name)
      assert.deepEqual(options.away.slice(1), needs, name + ' has to send all that it needs')
      const strokes = draw(canvas, width, height)
      if (strokes?.next) for (const _ of strokes);
      drawn++
      return {}
    }, ...args[name] ?? [])
    if (drawn) assert.equal(inspect(full, { depth: 8 }), plain, name)
    // The sheets of some shops are painted once and kept.
    else assert.match(readFileSync('src/' + name + '.js', 'utf8'), /sheet \?\?= paint/, name)
  }
  // The worker opens the files and knows nothing else about a photograph.
  let open = 0
  globalThis.createImageBitmap = async file => {
    if (typeof file !== 'string') return 'sheet'
    open++
    return { of: file, close() { open-- } }
  }
  t.after(() => { delete globalThis.createImageBitmap })
  for (const name in photos) {
    const files = Object.fromEntries(photos[name].map(photo => [photo, 'file of ' + photo]))
    assert.equal(await picture(name, [{ files }, ...args[name].slice(1)]), 'sheet', name)
    assert.equal(open, 0, name)
  }
})

test('a painter away from the page uses exactly the numbers that the page drew for it', () => {
  const image = {}, assets = { concrete_wall_004: { image }, concrete_moss: { image } }
  for (const [painter, foresee, ...first] of [[houseFronts, frontNumbers, assets], [rinkBoards, boardNumbers, assets], [iceTexture, iceNumbers], [vergeSand, sandNumbers]]) {
    const numbers = foresee(dice(11)), asked = []
    // Reading past the end would give undefined, and one too few would leave some over.
    const counted = new Proxy(numbers, { get: (target, key) => { if (typeof key === 'string' && /^\d+$/.test(key)) asked.push(+key); return target[key] } })
    painter((width, height, draw) => { draw(canvas, width, height); return {} }, ...first, counted)
    assert.equal(asked.length, numbers.length, painter.name)
    assert.ok(numbers.length > 1000 && asked.every((n, i) => n === i) && numbers.every(n => n >= 0 && n < 1), painter.name)
    const random = dice(11)
    for (const number of numbers) assert.equal(number, random(), painter.name + ' draws them in the old order')
  }
})

test('the fountain court skips exactly the random numbers its painters use', () => {
  for (const painter of [granite, leafMat, planterPaint]) {
    const imul = Math.imul
    let used = 0
    Math.imul = (a, b) => { used++; return imul(a, b) }
    globalThis.Path2D ??= class {}
    try {
      painter((width, height, draw) => { draw(canvas, width, height); return {} }, 7)
    } finally {
      Math.imul = imul
    }
    assert.equal(used, numbers.get(painter), painter.name)
  }
})

function shop({ hands = 2 } = {}) {
  const workers = []
  const work = paintShop(() => {
    const worker = { sent: [], postMessage(m) { this.sent.push(m) }, terminate() { this.gone = true } }
    workers.push(worker)
    return worker
  }, hands)
  return { work, workers }
}

test('painting workers share the sheets and hand over finished pictures', async () => {
  const { work, workers } = shop()
  const painted = []
  const maps = ['a', 'b', 'c'].map(name => {
    const map = new T.Texture()
    assert.equal(work.order(map, [name, 1, 2], () => { painted.push(name); map.image = { name } }), true)
    assert.ok(pendingPaint(map), 'an unfinished texture must not be uploaded')
    return map
  })
  assert.deepEqual(workers.map(w => w.sent.length).sort(), [1, 2])
  let finished = false
  const done = work.dry().then(() => { finished = true })
  for (const worker of workers) for (const [id, name, args] of worker.sent) {
    await turn()
    assert.equal(finished, false)
    assert.deepEqual(args, [1, 2])
    worker.onmessage({ data: [id, { from: name }] })
  }
  await done
  assert.ok(maps.every(m => m.version && !m.flipY && !pendingPaint(m)))
  assert.deepEqual(maps.map(m => m.image.from), ['a', 'b', 'c'])
  assert.deepEqual(painted, [])
  work.close()
  assert.ok(workers.every(w => w.gone))
  assert.equal(work.order(new T.Texture(), ['late'], () => 0), false, 'the page paints whatever comes later')
})

test('the next sheet goes to the worker with the least to do', async () => {
  const { work, workers } = shop(), order = name => work.order(new T.Texture(), [name], () => 0), has = i => workers[i].sent.map(m => m[1]).join('')
  const dry = (i, n) => workers[i].onmessage({ data: [workers[i].sent[n][0], { close() {} }] })
  order('a')
  order('b')
  // The first one is slow.
  dry(1, 0)
  order('c')
  dry(1, 1)
  order('d')
  order('e')
  assert.deepEqual([has(0), has(1)], ['ae', 'bcd'])
  for (const [i, n] of [[0, 0], [0, 1], [1, 2]]) dry(i, n)
  await work.dry()
})

test('the first picture does not wait for the sheets of the rooms, and nobody waits in a room', async () => {
  const { work, workers } = shop({ hands: 1 }), painted = [], [worker] = workers
  const order = name => {
    const map = new T.Texture()
    work.order(map, [name], () => { painted.push(name); map.image = { name, by: 'page' }; map.needsUpdate = true })
    return map
  }
  const deliver = n => {
    const picture = { by: 'worker', close() { this.closed = true } }
    worker.onmessage({ data: [worker.sent[n][0], picture] })
    return picture
  }
  const street = order('street'), first = work.dry(), shelves = order('shelves'), floor = order('floor'), rooms = work.dry()
  let ready = 0
  rooms.then(() => { ready++ })
  deliver(0)
  await first
  assert.deepEqual([street.image.by, ready], ['worker', 0])
  // Somebody is in the shop already. Three looks for the picture of whatever has a version.
  const { version } = shelves
  assert.ok(version && pendingPaint(shelves))
  assert.equal(shelves.image.by, 'page')
  assert.ok(shelves.version > version && !pendingPaint(shelves))
  assert.ok(deliver(1).closed, 'the picture of the worker comes too late')
  assert.equal(shelves.image.by, 'page')
  assert.equal(ready, 0)
  deliver(2)
  await rooms
  assert.deepEqual([floor.image.by, painted], ['worker', ['shelves']])
})

test('finished sheets are handed on once, a few at a time, and never painted again', async () => {
  const { work, workers } = shop({ hands: 1 }), painted = []
  const maps = [1000, 3000, 500, 400].map((width, i) => {
    const map = new T.Texture()
    work.order(map, ['sheet', i], () => { painted.push(i) })
    return map
  })
  assert.deepEqual(work.collect(), [], 'nothing is dry yet')
  const [{ onmessage, sent }] = workers
  sent.forEach(([id], i) => onmessage({ data: [id, { width: [1000, 3000, 500, 400][i], height: 1000, close() {} }] }))
  // The third one gets drawn before its turn. Only the way to paint it is left then.
  maps[2].onUpdate()
  assert.deepEqual(work.collect(2e6), [maps[0], maps[1]])
  assert.deepEqual(work.collect(2e6), [maps[3]])
  assert.deepEqual(work.collect(2e6), [])
  assert.deepEqual(painted, [])
})

test('a software desktop can still stage one sheet per pause after the painter stops', async () => {
  const { work, workers: [worker] } = shop({ hands: 1 }), sent = [], closed = []
  const maps = [new T.Texture(), new T.Texture(), new T.Texture(), new T.Texture()]
  const next = stagePaint({ initTexture(map) { sent.push(map); map.onUpdate() } }, work, 3e6)
  for (const map of maps) work.order(map, ['sheet'], () => assert.fail('painted twice'))
  next()
  assert.deepEqual(sent, [])
  worker.sent.forEach(([id], i) => worker.onmessage({ data: [id, {
    width: [2000, 3000, 1000, 500][i], height: 1000, close() { closed.push(i) },
  }] }))
  await work.dry()
  work.close()
  assert.ok(worker.gone)
  assert.deepEqual(closed, [])
  next()
  assert.deepEqual(sent, [maps[0]])
  next()
  assert.equal(maps[1].image.width, 3000, 'an oversize sheet remains usable on demand')
  next()
  next()
  assert.deepEqual(sent, [maps[0], maps[2]])
  assert.deepEqual(closed, [0, 2])
  assert.equal(maps[3].image.width, 500)
})

test('a painter waits for its photographs, in a worker and on the page', async () => {
  const order = act => {
    const { work, workers } = shop({ hands: 1 }), map = new T.Texture()
    let arrive
    const wall = new Promise(resolve => { arrive = resolve }), painted = []
    work.order(map, ['a', { files: { wall, town: 'town file' } }, 7], () => painted.push(map))
    return { work, worker: workers[0], arrive, painted, map, act }
  }
  const quick = order()
  await turn()
  assert.deepEqual(quick.worker.sent, [])
  quick.arrive('wall file')
  await turn()
  const [[id, name, args]] = quick.worker.sent
  assert.deepEqual([name, args], ['a', [{ files: { wall: 'wall file', town: 'town file' } }, 7]])
  quick.worker.onmessage({ data: [id, 'picture'] })
  await quick.work.dry()
  assert.deepEqual([quick.map.image, quick.painted.length], ['picture', 0])
  // The worker breaks before the photograph is here. The page has to wait for it too.
  const broken = order()
  broken.worker.onerror()
  let finished = false
  const done = broken.work.dry().then(() => { finished = true })
  await turn()
  assert.deepEqual([broken.painted.length, finished], [0, false])
  broken.arrive('wall file')
  await done
  assert.equal(broken.painted.length, 1)
})

test('a failed worker leaves both pending and new wall paintings waiting for their photo', async () => {
  const { work, workers: [worker] } = shop({ hands: 1 })
  const wall = new T.Texture(), file = Promise.withResolvers(), painted = []
  wall.userData.file = file.promise
  function picture(name) {
    const page = (w, h, paint, { away }) => {
      if (!work.order(new T.Texture(), away, paint)) paint()
    }
    awayWith(page, name, { wall }, ['wall'])(2, 2, () => painted.push([name, wall.image]))
  }
  picture('first')
  worker.onerror()
  picture('second')
  work.close()
  let dry = false
  const done = work.dry().then(() => { dry = true })
  await turn()
  assert.deepEqual(painted, [])
  assert.ok(!dry)
  wall.image = 'wall'
  file.resolve('bytes')
  await done
  assert.deepEqual(worker.sent, [])
  assert.deepEqual(painted, [['first', 'wall'], ['second', 'wall']])
  picture('later')
  assert.deepEqual(painted.at(-1), ['later', 'wall'], 'a loaded photo can be used synchronously')
})

test('an unavailable photo leaves its error to the loading stage', async () => {
  const { work, workers: [worker] } = shop({ hands: 1 })
  const source = Promise.resolve(undefined)
  work.order(new T.Texture(), ['glass', { files: { wall: source } }], () => assert.fail('painted a missing photo'))
  await work.dry()
  assert.deepEqual(worker.sent, [])
})

test('the walls know the size of every photograph before it arrives', async () => {
  for (const name in sizes) {
    const { width, height } = await sharp('public/' + texturePath(name, false)).metadata()
    assert.deepEqual(sizes[name], [width, height], name)
  }
  // Every photograph that panels() puts on a wall.
  for (const file of readdirSync('src')) for (const [, name] of readFileSync('src/' + file, 'utf8').matchAll(/\bpanels\(scene, assets\.(\w+)\)/g)) assert.ok(sizes[name], name)
  for (const name of townTextures) if (name.startsWith('pioner')) assert.ok(sizes[name], name)
  // What the page paints from has to be loaded first, or a worker gets it as a file.
  for (const file of readdirSync('src')) if (!['photoPaint.js', 'world.js'].includes(file))
    for (const [, name] of readFileSync('src/' + file, 'utf8').matchAll(/\bassets\.(\w+)\.image\b/g)) assert.ok(paints.includes(name), file + ' ' + name)
})

test('a sheet leaves the memory once the graphics card has it, and the page can paint it again', async () => {
  const { work, workers } = shop({ hands: 1 }), map = new T.Texture()
  let painted = 0
  work.order(map, ['a'], () => { painted++; map.image = 'by hand'; map.needsUpdate = true })
  const bitmap = { close() { this.closed = true } }
  workers[0].onmessage({ data: [workers[0].sent[0][0], bitmap] })
  await work.dry()
  assert.deepEqual([map.image === bitmap, map.flipY, pendingPaint(map), bitmap.closed], [true, false, false, undefined])
  // What three does at the end of every upload.
  map.onUpdate(map)
  assert.ok(bitmap.closed)
  assert.ok(pendingPaint(map), 'nobody may read it by accident')
  assert.equal(painted, 0)
  // The browser has lost the graphics card.
  const { version } = map
  assert.equal(map.image, 'by hand')
  assert.deepEqual([painted, map.flipY, map.version > version, pendingPaint(map)], [1, true, true, false])
  assert.equal(map.image, 'by hand')
  assert.equal(painted, 1)
  map.onUpdate(map)
  map.image = 'another'
  assert.deepEqual([map.image, pendingPaint(map), painted], ['another', false, 1])
})

test('a sheet that the page has painted leaves the memory too, if it can be painted again', t => {
  let sheets = 0
  globalThis.document = { createElement: () => ({ number: ++sheets, getContext: () => canvas }) }
  t.after(() => { delete globalThis.document })
  // Nobody is there to paint it elsewhere, as on a phone after the first picture.
  const [floor, kept] = [{ away: ['terrazzo'] }, {}].map(options => surface(8, 4, () => {}, options))
  assert.deepEqual([floor.image.number, floor.image.width, kept.image.number], [1, 8, 2])
  floor.onUpdate(floor)
  assert.ok(pendingPaint(floor))
  assert.equal(kept.onUpdate, null, 'this one needs something from the page')
  assert.equal(floor.image.number, 3, 'painted once more for whoever asks')
  floor.onUpdate(floor)
  assert.ok(pendingPaint(floor), 'and let go again')
})

test('the page paints everything itself when a worker fails or is not allowed', async () => {
  const { work, workers } = shop()
  const map = new T.Texture(), other = new T.Texture()
  work.order(map, ['a'], () => { map.image = 'by hand'; map.needsUpdate = true })
  work.order(other, ['b'], () => { other.image = 'by hand'; other.needsUpdate = true })
  // One painter came back without a picture.
  const [worker] = workers.filter(w => w.sent[0][1] === 'a')
  worker.onmessage({ data: [worker.sent[0][0]] })
  assert.deepEqual([pendingPaint(map), pendingPaint(other)], [false, true])
  assert.deepEqual([map.image, map.flipY, work.open], ['by hand', true, true])
  worker.onerror()
  assert.deepEqual([work.open, pendingPaint(other)], [false, false])
  assert.deepEqual([other.image, other.flipY], ['by hand', true])
  await work.ready()
  await work.dry()
  const none = paintShop(() => { throw new Error('blocked') })
  assert.deepEqual([none.open, none.order(new T.Texture(), ['a'], () => 0)], [false, false])
  await none.ready()
  await none.dry()
})

test('the bark and the twigs are made once, by the paint shop if there is one', () => {
  const orders = [], shop = { order: (...order) => orders.push(order) }
  for (const [make, name] of [[barkTexture, 'barkMarks'], [branchAtlas, 'branchPaint']]) {
    const texture = make(shop)
    assert.equal(texture.version, 0, 'an unfinished texture must not be uploaded')
    assert.deepEqual(orders.at(-1).slice(0, 2), [texture, [name]])
    assert.equal(make(), texture)
  }
  assert.equal(orders.length, 2)
  // The page can do it too, and does not turn plain numbers over.
  const [[bark, , paint]] = orders
  bark.flipY = true
  paint()
  assert.deepEqual([bark.image.width, bark.image.height, bark.image.data.length, bark.flipY, bark.version], [512, 1024, 4 * 512 * 1024, false, 1])
})

test('New Year decorations are built in small steps and reuse the prepared winter branches', t => {
  globalThis.document = { createElement: () => ({ getContext: () => canvas }) }
  t.after(() => { delete globalThis.document })
  const scene = new T.Scene(), show = newYear(scene, () => 20, false)
  const samples = show.samples()
  assert.ok(samples.reduce((n, m) => n + m.geometry.attributes.position.count, 0) < 500)
  assert.equal(scene.children.length, 0)
  show({ season: 3, event: 'none' }, 0)
  const steps = show.furnish.ahead()
  // There is a pause for each of the 22 tiers and nine rows of ornaments.
  for (let i = 0; i < 31; i++) assert.equal(steps.next().done, false)
  assert.equal(scene.children.length, 0, 'no partial tree')
  const display = show.furnish()
  assert.ok(steps.next().done && scene.children.length === 1 && !display.visible)
  // The small garland must cover the same programs as the full branches,
  // painted and shiny ornaments and glowing points at all four sites.
  const kind = object => {
    const m = object.material
    return JSON.stringify([programKind(object), m.type, m.vertexColors, m.map?.colorSpace,
      m.alphaTest, m.side, m.vertexShader, m.fragmentShader])
  }
  const ready = new Set(samples.map(kind))
  const needed = new Set()
  display.traverse(o => {
    if (o.isInstancedMesh || o.isPoints || o.material?.alphaTest) needed.add(kind(o))
  })
  assert.deepEqual(ready, needed)
  const branches = []
  display.traverse(({ material }) => { if (material?.alphaTest) branches.push(material) })
  assert.equal(branches.length, 4, 'the square, both station fronts and the shop')
  const [leaves] = branches, winter = leaves.map
  assert.ok(pendingPaint(winter))
  assert.equal(winter.image.height, 512)
  show({ season: 3, event: 'new-year' }, 1)
  assert.ok(display.visible && branches.every(m => m.map === winter) && !pendingPaint(winter))
  show({ season: 1, event: 'new-year' }, 2)
  assert.notEqual(leaves.map, winter)
  assert.equal(leaves.map.image.height, winter.image.height)
  show({ season: 3, event: 'new-year' }, 3)
  assert.equal(leaves.map, winter)
})

test('summer loading can leave the decorations partly or fully built before a winter switch', async t => {
  globalThis.document = { createElement: () => ({ getContext: () => canvas }) }
  t.after(() => { delete globalThis.document })
  for (const finish of [false, true]) {
    const scene = new T.Scene(), show = newYear(scene, () => 20, false)
    const summer = { season: 1, event: 'none' }
    show(summer, 0)
    let steps = 0
    await meanwhile(Promise.resolve(), [show.furnish], () => steps++)
    assert.equal(steps, 1)
    if (finish) assert.ok([...show.furnish.ahead()].length > 0)
    assert.equal(scene.children.length, finish ? 1 : 0)
    const [early] = scene.children
    if (finish) assert.equal(early.visible, false)
    show({ season: 3, event: 'new-year' }, 1)
    const [tree] = scene.children
    if (finish) assert.equal(tree, early)
    assert.ok(tree.visible && show.furnish.ahead().next().done)
    const branches = []
    tree.traverse(({ material }) => { if (material?.alphaTest) branches.push(material) })
    assert.equal(branches.length, 4)
    const snowy = branches[0].map
    assert.equal(snowy.image.height, 512)
    assert.ok(!pendingPaint(snowy) && branches.every(m => m.map === snowy))
    show({ season: 1, event: 'new-year' }, 2)
    assert.notEqual(branches[0].map, snowy)
    assert.equal(branches[0].map.image.height, snowy.image.height)
    show(summer, 3)
    assert.ok(!tree.visible && scene.children.length === 1)
  }
})

test('a New Year switch can finish the snowy needles without repainting them', t => {
  let lines = 0
  const pen = { beginPath() {}, moveTo() {}, lineTo() {}, stroke() { lines++ } }
  globalThis.document = { createElement: () => ({ getContext() { return this.width === 384 ? pen : canvas } }) }
  t.after(() => { delete globalThis.document })
  const scene = new T.Scene(), show = newYear(scene, () => 20, false)
  const paint = show.snowyNeedles()
  assert.equal(paint.next().done, false)
  assert.equal(scene.children.length, 0, 'no tree for the weather menu')
  const first = lines
  assert.ok(first > 0)
  show({ season: 3, event: 'new-year' }, 1)
  let map
  scene.traverse(o => { if (o.material?.alphaTest) map = o.material.map })
  assert.equal(map.image.height, 512)
  const total = lines
  assert.ok(total > first && paint.next().done)
  show({ season: 1, event: 'new-year' }, 2)
  show({ season: 3, event: 'new-year' }, 3)
  assert.ok(show.snowyNeedles().next().done)
  assert.equal(lines, total)
})

test('building waits for warm workers, though never for long', async () => {
  const { work, workers } = shop()
  let ready = 0
  work.ready(60000).then(() => { ready++ })
  workers[0].onmessage({ data: ['ready'] })
  await turn()
  assert.equal(ready, 0)
  workers[1].onmessage({ data: ['ready'] })
  await turn()
  assert.equal(ready, 1)
  const slow = shop().work, begun = performance.now()
  await slow.ready(20)
  assert.ok(performance.now() - begun < 2000)
})

test('a worker that never answers does not hold up the town', async () => {
  const { work, workers: [worker] } = shop({ hands: 1 }), map = new T.Texture(), later = new T.Texture(), painted = []
  work.order(map, ['a'], () => { painted.push('a'); map.image = 'by hand'; map.needsUpdate = true })
  const waited = work.dry(20)
  work.order(later, ['b'], () => { painted.push('b') })
  await waited
  assert.ok(!pendingPaint(map))
  assert.equal(map.image, 'by hand')
  // It was only slow. The page has not touched the sheet that nobody waited for.
  const [late, good] = [0, 1].map(() => ({ close() { this.closed = true } }))
  worker.onmessage({ data: [worker.sent[0][0], late] })
  worker.onmessage({ data: [worker.sent[1][0], good] })
  await work.dry()
  assert.deepEqual([map.image, late.closed, later.image === good, good.closed, painted], ['by hand', true, true, undefined, ['a']])
  assert.deepEqual([work.open, worker.gone], [true, undefined])
  work.close()
  assert.ok(worker.gone)
})

// Stand-ins for the browser: every file is `sizes[url]` megapixels.
function browser(t, sizes) {
  const decoding = [], bitmaps = new Map(), asked = []
  const before = {}
  const fake = {
    fetch: async url => (asked.push(url), { ok: true, blob: async () => ({ url }) }),
    Image: class { set src(url) { this.naturalWidth = sizes[url] * 1000; this.naturalHeight = 1000; queueMicrotask(() => sizes[url] ? this.onload() : this.onerror(new Error('unreadable'))) } },
    ImageData: class {},
    document: { createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData: () => ({ data: [0] }) }) }) },
    createImageBitmap: async blob => blob.url ? new Promise(resolve => decoding.push({ url: blob.url, finish: () => {
      const bitmap = { url: blob.url, close() { this.closed = true } }
      bitmaps.set(blob.url, bitmap)
      resolve(bitmap)
    } })) : { close() {} },
  }
  for (const key in fake) { before[key] = Object.getOwnPropertyDescriptor(globalThis, key); Object.defineProperty(globalThis, key, { value: fake[key], configurable: true, writable: true }) }
  const { createObjectURL, revokeObjectURL } = URL
  URL.createObjectURL = blob => blob.url
  URL.revokeObjectURL = () => {}
  t.after(() => {
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    for (const key in fake) before[key] ? Object.defineProperty(globalThis, key, before[key]) : delete globalThis[key]
  })
  const sent = []
  const renderer = { initTexture: texture => sent.push(texture.image.url) }
  const settle = async () => { for (let i = 0; i < 30; i++) await turn() }
  return { asked, decoding, bitmaps, sent, renderer, settle }
}

test('roomy software desktops send terrain and large wall textures through one bounded queue', () => {
  const desktop = picturePlan(true, false, 8)
  assert.equal(desktop.limit, 17)
  assert.ok(landscapeTextures.every(desktop.decoded))
  const walls = photographs.filter(desktop.decoded)
  assert.ok(walls.includes('eastwork') && walls.includes('schoolwork'))
  const pixels = walls.map(name => sizes[name][0] * sizes[name][1])
  assert.ok(pixels.every(size => size >= 8e6 && size <= desktop.limit * 1e6))
  assert.ok(pixels.reduce((n, size) => n + size, 0) <= 54e6)
  for (const plan of [picturePlan(true, false, 4), picturePlan(true, false), picturePlan(true, true, 16)]) {
    assert.equal(plan.limit, 0)
    assert.ok(!photographs.some(plan.decoded) && !landscapeTextures.some(plan.decoded))
  }
  const phone = picturePlan(false, true, 8), card = picturePlan(false, false)
  assert.equal(phone.limit, 17)
  assert.ok(phone.decoded('grass_ground') && !phone.decoded('brickwork'))
  assert.equal(card.limit, 72)
  assert.ok(card.decoded('brickwork') && !card.decoded('school'))
})

test('decoded pictures keep to the memory allowance and cannot block each other', async t => {
  const sizes = { a: 40, big: 50, b: 20, c: 20, d: 20, e: 20 }
  const { decoding, sent, renderer, settle } = browser(t, sizes)
  const images = pictures(72), batch = images.batch()
  for (const name in sizes) batch.load(name)
  await batch.ready()
  await settle()
  // The big one waits for room, and nothing overtakes it.
  assert.deepEqual(decoding.map(d => d.url), ['a'])
  const upload = images.upload(renderer)
  for (let i = 0; i < 10; i++) {
    for (const each of decoding.splice(0)) each.finish()
    await settle()
  }
  await upload
  assert.deepEqual(sent, Object.keys(sizes))
})

test('an oversized picture can start after two fractional megapixel uploads', async t => {
  const { decoding, sent, renderer, settle } = browser(t, { a: 1.4, b: 1.3, big: 18 })
  const images = pictures(17), batch = images.batch()
  for (const name of ['a', 'b', 'big']) batch.load(name)
  await batch.ready()
  await settle()
  assert.deepEqual(decoding.map(d => d.url), ['a', 'b'])
  for (const each of decoding.splice(0)) each.finish()
  await settle()
  images.uploadSome(renderer)
  await settle()
  assert.deepEqual(decoding.map(d => d.url), ['big'])
  decoding[0].finish()
  await images.upload(renderer)
  assert.deepEqual(sent, ['a', 'b', 'big'])
})

test('early uploads make room, and a texture whose settings change is sent again', async t => {
  const { decoding, bitmaps, sent, renderer, settle } = browser(t, { a: 30, b: 30, later: 5, c: 30 })
  const images = pictures(72), batch = images.batch()
  const [a, b, later, c] = ['a', 'b', 'later', 'c'].map(name => batch.load(name))
  await batch.ready()
  await settle()
  assert.deepEqual(decoding.map(d => d.url), ['a', 'b', 'later'])
  const [first, late, shelf] = decoding.splice(0)
  first.finish()
  shelf.finish()
  await settle()
  images.uploadSome(renderer, [later])
  assert.deepEqual(sent, ['a'])
  assert.ok(bitmaps.get('a').closed && a.flipY && a.image.naturalWidth, 'the page gets its own picture back')
  await settle()
  assert.deepEqual(decoding.map(d => d.url), ['c'], 'the next picture is decoded in the space that is free')
  const versions = [a, b, later, c].map(x => x.version)
  a.colorSpace = T.SRGBColorSpace
  for (const each of [late, ...decoding.splice(0)]) each.finish()
  await images.upload(renderer)
  assert.deepEqual(sent, ['a', 'b', 'later', 'c'])
  assert.deepEqual([a, b, later, c].map((x, i) => x.version - versions[i]), [1, 0, 0, 0])
})

test('a browser that cannot read an AVIF gets the WebP', async t => {
  const { decoding, settle } = browser(t, { 'old.webp': 5, 'new.avif': 5 })
  const images = pictures(72), batch = images.batch()
  const [old] = [batch.load('old.avif'), batch.load('new.avif')]
  await batch.ready()
  await settle()
  assert.equal(old.image.naturalWidth, 5000)
  assert.deepEqual(decoding.map(d => d.url).sort(), ['new.avif', 'old.webp'])
  assert.deepEqual(await old.userData.file, { url: 'old.webp' }, 'the workers get the readable one as well')
  const broken = images.batch()
  broken.load('neither.avif')
  await assert.rejects(broken.ready(), /neither/)
})

test('pictures that only one shop needs come after all others, and nobody counts them', async t => {
  const { asked, settle } = browser(t, { a: 5, b: 5, shelf: 5 }), counted = []
  const images = pictures(72, file => (counted.push(file), file)), town = images.batch(), land = images.batch()
  town.load('a')
  land.load('missing')
  land.load('b')
  const goods = images.batch(Promise.allSettled([town, land].map(group => group.ready()))), shelf = goods.load('shelf')
  assert.deepEqual(asked, ['a', 'missing', 'b'])
  await goods.ready()
  await settle()
  assert.deepEqual(asked, ['a', 'missing', 'b', 'shelf'], 'one that is missing does not hold them back')
  assert.deepEqual([shelf.image.naturalWidth, shelf.version, counted.length], [5000, 1, 3])
})

test('one picture goes over in a pause, and one that is only cut out is never sent', async t => {
  const { decoding, sent, renderer, settle } = browser(t, { a: 5, cut: 5, b: 5 })
  const images = pictures(72), batch = images.batch()
  const [, cut] = [batch.load('a'), batch.load('cut', false), batch.load('b')]
  await batch.ready()
  await settle()
  assert.deepEqual(decoding.map(d => d.url), ['a', 'b'])
  for (const each of decoding.splice(0)) each.finish()
  await settle()
  images.uploadSome(renderer, [], 1)
  assert.deepEqual(sent, ['a'])
  images.uploadSome(renderer, [], 1)
  assert.deepEqual(sent, ['a', 'b'])
  await images.upload(renderer)
  assert.deepEqual(sent, ['a', 'b'])
  assert.ok(cut.image.naturalWidth && cut.userData.file, 'the page and the workers can still draw from it')
})
