import test from 'node:test'
import assert from 'node:assert/strict'
import { breathe } from '../src/frameBudget.js'
import { quickSheets, upend } from '../src/sheetUpload.js'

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
