import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import * as T from 'three'
import { paintShop } from '../src/paintShop.js'
import { painters } from '../src/paintWorker.js'
import { granite, leafMat, numbers, planterPaint } from '../src/fountainPaint.js'
import { pictures } from '../src/pictures.js'

// A canvas that accepts everything.
const canvas = new Proxy(function () {}, { get: () => canvas, set: () => true, apply: () => canvas })
const turn = () => new Promise(resolve => setImmediate(resolve))

test('every painter that may work away from the page is known to the worker', () => {
  const marked = new Set()
  for (const file of readdirSync('src')) {
    const text = readFileSync('src/' + file, 'utf8')
    for (const [, name] of text.matchAll(/\baway\(surface, '(\w+)'/g)) {
      assert.ok(!marked.has(name), name + ' is marked twice')
      marked.add(name)
      assert.match(text, new RegExp(`export (function|const) ${name}\\b`), name + ' has to be exported from ' + file)
    }
  }
  assert.deepEqual([...marked].sort(), Object.keys(painters).sort())
})

test('a painter asks for the same sheet on the page and in the worker', () => {
  // These need nothing but the surface, as in most calls from the town.
  for (const name of ['wallPaint', 'stairPaint', 'groceryPrint', 'shopPrint', 'pharmacyPrint', 'driveMask', 'hallFloor', 'floorShade', 'yardShadows', 'stopArtwork']) {
    const tags = []
    painters[name]((width, height, draw, options) => {
      if (options?.away) tags.push([options.away[0], width > 0 && height > 0])
      return {}
    })
    assert.deepEqual(tags, [[name, true]], name)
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
    assert.equal(work.order(map, [name, 1, 2], () => { painted.push(name); return { name } }), true)
    assert.equal(map.version, 0, 'an unfinished texture must not be uploaded')
    return map
  })
  assert.deepEqual(workers.map(w => w.sent.length).sort(), [1, 2])
  let finished = false
  const done = work.done().then(() => { finished = true })
  for (const worker of workers) for (const [id, name, args] of worker.sent) {
    await turn()
    assert.equal(finished, false)
    assert.deepEqual(args, [1, 2])
    worker.onmessage({ data: [id, { from: name }] })
  }
  await done
  assert.deepEqual(maps.map(m => m.image.from), ['a', 'b', 'c'])
  assert.ok(maps.every(m => m.version === 1 && !m.flipY))
  assert.deepEqual(painted, [])
  assert.ok(workers.every(w => w.gone))
  assert.equal(work.order(new T.Texture(), ['late'], () => 0), false, 'the page paints whatever comes later')
})

test('the page paints everything itself when a worker fails or is not allowed', async () => {
  const { work, workers } = shop()
  const map = new T.Texture(), other = new T.Texture()
  work.order(map, ['a'], () => 'by hand')
  work.order(other, ['b'], () => 'by hand')
  // One painter came back without a picture.
  const [worker] = workers.filter(w => w.sent[0][1] === 'a')
  worker.onmessage({ data: [worker.sent[0][0]] })
  assert.deepEqual([map.image, map.flipY, map.version, other.version], ['by hand', true, 1, 0])
  worker.onerror()
  assert.deepEqual([other.image, other.flipY, other.version], ['by hand', true, 1])
  await work.ready()
  await work.done()
  const none = paintShop(() => { throw new Error('blocked') })
  assert.equal(none.order(new T.Texture(), ['a'], () => 0), false)
  await none.ready()
  await none.done()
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
  await work.done()
  await slow.done()
})

// Stand-ins for the browser: every file is `sizes[url]` megapixels.
function browser(t, sizes) {
  const decoding = [], bitmaps = new Map()
  const before = {}
  const fake = {
    fetch: async url => ({ ok: true, blob: async () => ({ url }) }),
    Image: class { set src(url) { this.naturalWidth = sizes[url] * 1000; this.naturalHeight = 1000; queueMicrotask(() => this.onload()) } },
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
  return { decoding, bitmaps, sent, renderer, settle }
}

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
