import assert from 'node:assert/strict'
import test from 'node:test'
import { dragMap, openingMap, openMapFirst, wheelZoom } from '../src/openingMap.js'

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
  const chart = { resize() {}, constrain() {}, zoom() { zooms++ } }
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
