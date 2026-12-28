import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { pocket } = await import('../src/pocket.js')
const { previewWalker } = await import('../src/previewWalker.js')

test('a remounted portrait reuses a pending frame and yields the worker during item inspection', async t => {
  // Use the actual frame mailbox, with a worker that finishes on demand.
  const hooks = registerHooks({
    resolve(name, from, next) {
      return name.endsWith('previewWorker.js?worker&inline')
        ? { url: 'data:text/javascript,export default globalThis.Worker', shortCircuit: true }
        : next(name, from)
    },
  })
  let worker, resize, spin, shown = 0, closed = 0, reads = 0
  const jobs = [], canvas = {
    style: {}, isConnected: true, clientHeight: 300, get clientWidth() { reads++; return 150 },
    getContext: () => ({ transferFromImageBitmap() { shown++ } }),
    matches: () => false,
    setAttribute(name, value) { this[name] = value },
    setPointerCapture(id) { this.captured = id },
    hasPointerCapture(id) { return this.captured === id },
  }
  const svg = { isConnected: true, clientWidth: 150, clientHeight: 300, replaceWith(node) {
    assert.equal(node, canvas)
    canvas.isConnected = true
    this.isConnected = false
  } }
  const finish = () => worker.onmessage({ data: { width: 150, height: 300, close() { closed++ } } })
  t.mock.method(document, 'createElement', () => canvas)
  Object.assign(globalThis, {
    window: { devicePixelRatio: 1 }, OffscreenCanvas: class {},
    Worker: class {
      constructor() { worker = this }
      postMessage(job) { jobs.push(job) }
    },
    ResizeObserver: class {
      constructor(fn) { resize = fn }
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame(fn) { spin = fn; return 1 },
    cancelAnimationFrame() { spin = null },
  })
  t.after(() => {
    hooks.deregister()
    for (const key of ['window', 'Worker', 'OffscreenCanvas', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame'])
      delete globalThis[key]
  })
  const preview = previewWalker({ s: {}, bag: pocket() })
  preview.mount(svg)
  resize()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(jobs.length, 1)
  finish()
  resize()
  const step = spin
  spin = null
  step(100)
  assert.equal(jobs.length, 1, 'the first animation tick reuses the displayed frame')
  spin(151)
  assert.equal(jobs.length, 2)
  preview.mount(svg)
  resize()
  finish()
  assert.equal(jobs.length, 2, 'no duplicate queued behind the slow frame')

  const before = reads
  const pointer = { pointerId: 1, isPrimary: true, clientX: 0 }
  const initial = canvas['aria-valuenow']
  canvas.onpointerdown(pointer)
  canvas.captured = undefined
  canvas.onpointermove({ ...pointer, clientX: 60 })
  assert.equal(canvas['aria-valuenow'], initial, 'hover cannot turn the walker after losing a press')
  assert.equal(canvas.style.cursor, 'grab')
  canvas.onpointerdown(pointer)
  canvas.onpointermove({ ...pointer, clientX: 75 })
  canvas.onpointerup(pointer)
  assert.equal(reads, before, 'dragging uses the last observed width')
  assert.ok(Math.abs(jobs[2].yaw - jobs[1].yaw - Math.PI / 2) < .0001)
  const turned = canvas['aria-valuenow']
  canvas.onpointerdown(pointer)
  canvas.clientHeight = 0
  resize()
  canvas.onpointermove({ ...pointer, clientX: 20 })
  assert.equal(canvas['aria-valuenow'], turned, 'a hidden portrait keeps its last valid angle')
  assert.equal(canvas.style.cursor, 'grab')
  finish()
  assert.equal(closed, 1)
  assert.equal(shown, 2)
  assert.equal(spin, null, 'the late bitmap cannot restart the hidden portrait')
  canvas.clientHeight = 300
  resize()
  finish()
  assert.equal(shown, 3)
  assert.equal(typeof spin, 'function')
  preview.dispose()
  assert.equal(spin, null)

  // Game startup can finish the first frame before there's a dialog to size.
  canvas.isConnected = false
  const state = {}, warm = previewWalker({ s: state, bag: pocket() })
  warm.prepare()
  assert.equal(warm.ready, false)
  assert.equal(jobs.length, 5)
  assert.equal(jobs.at(-1).kind, 'player')
  finish()
  assert.equal(shown, 4)
  assert.equal(warm.ready, true)
  warm.prepare()
  assert.equal(spin, null, 'a preloaded portrait stays still until visible')
  for (let i = 0; i < 3; i++) {
    warm.mount({ ...svg, isConnected: true })
    assert.ok(canvas.isConnected, 'the saved canvas is displayed synchronously')
    resize()
    assert.equal(typeof spin, 'function')
    warm.hide()
    canvas.isConnected = false
    assert.equal(spin, null)
    assert.equal(jobs.length, 5, 'opening a bag with unchanged equipment needs no render')
  }
  state.flashlight = true
  warm.refresh()
  assert.equal(jobs.length, 5, 'hidden panels cannot claim the renderer')
  warm.mount({ ...svg, isConnected: true })
  resize()
  assert.equal(jobs.length, 6)
  assert.ok(jobs.at(-1).subject.pose.torch)
  finish()
  state.snowball = true
  warm.refresh()
  assert.equal(jobs.at(-1).subject.held, 'snowball')
  finish()
  warm.dispose()
  assert.equal(warm.ready, false)
})
