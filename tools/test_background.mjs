import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { breathe } from '../src/frameBudget.js'
import { groundCrew } from '../src/groundCrew.js'
import { buffersOf, groundTiles } from '../src/groundTiles.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { quickSheets, upend } from '../src/sheetUpload.js'
import { channels } from '../src/streams.js'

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

test('only a painted sheet in memory is read, and only where the browser reads true', t => {
  class Sheet {
    constructor(kept) { this.kept = kept; this.width = 1; this.height = 2 }
    getContext() {
      return { getContextAttributes: () => ({ willReadFrequently: this.kept }),
        getImageData: () => ({ width: 1, height: 2, data: new Uint8ClampedArray([1, 1, 1, 1, 2, 2, 2, 2]) }) }
    }
  }
  globalThis.HTMLCanvasElement = Sheet
  t.after(() => { delete globalThis.HTMLCanvasElement })
  const card = () => {
    const gl = { UNPACK_FLIP_Y_WEBGL: 'flip', UNPACK_PREMULTIPLY_ALPHA_WEBGL: 'premultiply', RGBA: 'rgba', UNSIGNED_BYTE: 'byte',
      state: { flip: true, premultiply: false }, sent: [],
      getParameter(name) { return this.state[name] }, pixelStorei(name, value) { this.state[name] = value },
      texSubImage2D(...args) { this.sent.push([args.at(-1), this.state.flip, args.length]) } }
    return gl
  }
  const kept = new Sheet(true), onCard = new Sheet(false), send = (gl, sheet, format = 'rgba') => gl.texSubImage2D(0, 0, 0, 0, format, 'byte', sheet)
  const gl = card()
  quickSheets(gl, () => true)
  send(gl, kept)
  const [[picture, flipped, count]] = gl.sent.splice(0)
  assert.deepEqual([[...picture.data], flipped, count], [[2, 2, 2, 2, 1, 1, 1, 1], false, 7])
  assert.equal(gl.state.flip, true, 'the setting has to be back for the next picture')
  // Everything else goes the ordinary way.
  send(gl, onCard)
  send(gl, kept, 'red')
  gl.state.premultiply = true
  send(gl, kept)
  gl.state.premultiply = false
  gl.state.flip = false
  send(gl, kept)
  assert.deepEqual(gl.sent.map(([sheet]) => sheet), [onCard, kept, kept, kept])
  const noisy = card()
  quickSheets(noisy, () => false)
  send(noisy, kept)
  assert.equal(noisy.sent[0][0], kept)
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
  const data = { lakes: [], streams: [], waterways: [], infill: town.infill }
  const plain = { carve: () => null }, small = heights.slice(0, 29 * 29)
  const own = groundTiles(small, plain, town.infill)
  const crew = act => {
    const worker = { postMessage(message) { this.sent = message; act?.(this) }, terminate() { this.gone = true } }
    return { worker, work: groundCrew(data, ['road'], small, plain, () => worker) }
  }
  const good = crew(worker => queueMicrotask(() => worker.onmessage({ data: 'tiles' })))
  assert.equal(await good.work.now(), 'tiles')
  assert.ok(good.worker.gone)
  assert.deepEqual(good.worker.sent, [{ ...data, roads: ['road'] }, small])
  assert.equal(small.length, 29 * 29, 'the page still needs the heights')
  const broken = crew(worker => queueMicrotask(() => worker.onerror(new Error('blocked'))))
  assert.deepEqual(await broken.work.now(), own)
  const silent = crew()
  assert.deepEqual(await silent.work.now(5), own)
  assert.ok(broken.worker.gone && silent.worker.gone)
  assert.deepEqual(await groundCrew(data, [], small, plain, () => { throw new Error('not allowed') }).now(), own)
  assert.deepEqual(await groundCrew(data, [], small, plain, null).now(), own)
})
