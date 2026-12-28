import assert from 'node:assert/strict'
import test from 'node:test'
import { dragMap, openingMap, openMapFirst, pinGestures, wheelZoom } from '../src/openingMap.js'

test('only direct Explore map links can show the town before the usual startup checks', () => {
  assert.equal(openMapFirst('#map', false, null, false), true)
  for (const hash of ['', '#walk=1,2', '#together=x', '#view=church', '#map-other'])
    assert.equal(openMapFirst(hash, false, null, false), false)
  assert.equal(openMapFirst('#map', true, null, false), false)
  assert.equal(openMapFirst('#map', false, { x: 10, z: 20 }, false), false)
  assert.equal(openMapFirst('#map', false, null, true), false)
})

test('the early and full maps drag by screen pixels and share a pinch midpoint', () => {
  const view = { x: 15, z: 60, scale: 2 }
  const chart = { view, zoom(factor, x, y) {
    assert.deepEqual([x, y], [33, 41])
    view.scale *= factor
  } }
  dragMap(chart, { dx: 8, dy: -20 })
  assert.deepEqual(view, { x: 11, z: 70, scale: 2 })
  dragMap(chart, { dx: -8, dy: 40, cx: 33, cy: 41, factor: 2 })
  assert.deepEqual(view, { x: 12, z: 65, scale: 4 })
  assert.equal(wheelZoom({ deltaY: 400 }), wheelZoom({ deltaY: 150 }))
  assert.ok(wheelZoom({ deltaY: -10 }) > 1)
})

test('a pin forwards pointer releases to the map and lets only the chosen tap or keyboard click through', () => {
  const pins = new EventTarget(), controls = new AbortController(), events = []
  let map = true
  const record = e => events.push(e.type)
  pinGestures(pins, { move: record, up: record, cancel: record, active: () => map, signal: controls.signal })
  const click = detail => {
    const e = Object.assign(new Event('click'), { detail, stopPropagation: () => events.push('blocked') })
    pins.dispatchEvent(e)
  }
  const touch = () => pins.dispatchEvent(new Event('touchstart', { cancelable: true }))
  assert.equal(touch(), false, 'the gallery backdrop must not receive a new click')
  for (const type of ['pointermove', 'pointerup', 'pointercancel']) pins.dispatchEvent(new Event(type))
  click(0) // keyboard or map's tap
  click(1) // the browser's second click
  assert.deepEqual(events, ['pointermove', 'pointerup', 'pointercancel', 'blocked'])
  map = false // aerial view still uses native clicks
  assert.equal(touch(), true)
  click(1)
  pins.dispatchEvent(new Event('pointerup'))
  controls.abort()
  map = true
  assert.equal(touch(), true)
  click(1)
  pins.dispatchEvent(new Event('pointermove'))
  assert.equal(events.length, 4)
})

test('only one draw per frame, and no extra listeners or late draws after handoff', t => {
  const layer = new EventTarget(), pins = new EventTarget(), app = { dataset: {}, classList: { add() {}, remove() {} } }
  const frames = new Map(), original = { ...Object.getOwnPropertyDescriptors(globalThis) }
  let next = 0, draws = 0, zooms = 0
  const temporary = {
    window: new EventTarget(),
    document: { getElementById: () => ({ classList: app.classList }) },
    requestAnimationFrame(fn) { frames.set(++next, fn); return next },
    cancelAnimationFrame(id) { frames.delete(id) },
  }
  Object.assign(globalThis, temporary)
  t.after(() => {
    for (const name in temporary) {
      if (original[name]) Object.defineProperty(globalThis, name, original[name])
      else delete globalThis[name]
    }
  })
  const chart = { view: { x: 300, z: 450, scale: .2 }, resize() {}, constrain() {}, zoom() { zooms++ } }
  const guide = {
    mount() {}, searching: false,
    dismiss() { this.searching = false },
    reset() { this.selected = null },
  }
  const early = openingMap({ app, pins, map: layer, chart, guide, draw: () => draws++, sync() {} })
  assert.equal(early.depth(), 1)
  guide.selected = { pose: [50, 80] }
  guide.searching = true
  assert.equal(early.depth(), 3)
  early.back()
  assert.equal(early.depth(), 2)
  early.back()
  assert.equal(early.depth(), 1)
  guide.selected = { pose: [50, 80] }
  chart.point = () => [-100, 80]
  layer.dispatchEvent(new Event('wheel'))
  pins.dispatchEvent(new Event('wheel'))
  assert.equal(zooms, 2)
  assert.equal(guide.selected, null)
  // While the town loads an interrupted drag cannot pan the map on hover,
  // or turn the next finger into the second half of a pinch.
  const captured = new Set()
  layer.setPointerCapture = id => captured.add(id)
  layer.hasPointerCapture = id => captured.has(id)
  layer.closest = () => null
  const pointer = (type, pointerId, clientX) => layer.dispatchEvent(Object.assign(new Event(type),
    { button: 0, pointerId, clientX, clientY: 200 }))
  pointer('pointerdown', 0, 120)
  captured.clear()
  pointer('pointermove', 0, 360)
  assert.equal(chart.view.x, 300)
  pointer('pointerdown', 1, 120)
  captured.clear()
  pointer('pointerdown', 2, 120)
  pointer('pointermove', 2, 200)
  pointer('pointerup', 2, 200)
  assert.equal(chart.view.x, -100)
  assert.equal(zooms, 2)
  assert.equal(frames.size, 1)
  frames.get(next)()
  frames.clear()
  assert.equal(draws, 1)
  window.dispatchEvent(new Event('resize'))
  assert.equal(frames.size, 1)
  early.stop()
  layer.dispatchEvent(new Event('wheel'))
  early.redraw()
  assert.equal(zooms, 2)
  assert.equal(early.active, false)
  assert.equal(frames.size, 0)
})
