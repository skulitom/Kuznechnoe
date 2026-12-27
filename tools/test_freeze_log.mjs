import test from 'node:test'
import assert from 'node:assert/strict'
import { freezeLog } from '../src/freezeLog.js'
import { gameLoop } from '../src/gameLoop.js'

function setup() {
  let time = 0
  const state = { mode: 'walk', x: 10, z: 6, yaw: 0, season: 2, weather: 'clear', name: 'private' }
  const log = freezeLog(state, () => time)
  const advance = ms => { time += ms }
  function paint(done) {
    const p = log.active
    p.begin()
    advance(10)
    p.updated()
    advance(5)
    p.submit({ wrist: true })
    advance(20)
    p.submitted({ triangles: 700, calls: 20 }, { width: 200, height: 150 })
    if (done) p.pending(done)
    p.end()
  }
  return { state, log, paint, advance }
}

test('the opt-in recorder attributes a long interval to the preceding frame and excludes private state', () => {
  const { state, log, paint, advance } = setup()
  assert.equal(log.active, null)
  log.set(true)
  assert.equal(log.active, null, 'loading is excluded')
  log.ready(false)
  paint()
  advance(214)
  state.yaw += .4
  state.x += 1
  paint()
  advance(215)
  state.x += 1
  paint()
  const { events } = log.report()
  assert.equal(events.length, 1)
  const e = events[0]
  assert.equal(e.kind, 'callback')
  assert.equal(e.durationMs, 250)
  assert.equal(e.x, 11)
  assert.ok(e.turning && e.moving && e.watch)
  assert.equal(e.updateMs, 10)
  assert.equal(e.prepareMs, 5)
  assert.equal(e.renderMs, 20)
  assert.equal(e.pixels, 30000)
  assert.equal(JSON.stringify(events).includes('private'), false)
})

test('completion includes queue time even on a responsive loop, and stale fences expire', async () => {
  const { log, paint, advance } = setup()
  log.set(true)
  log.ready(true)
  const done = Promise.resolve()
  paint(done)
  for (let i = 0; i < 10; i++) paint()
  await done
  assert.equal(log.count, 1)
  const [row] = log.report().events
  assert.equal(row.kind, 'draw completion')
  assert.equal(row.durationMs, 350)
  paint(done)
  log.set(false)
  advance(9000)
  await done
  log.set(true)
  paint()
  assert.equal(log.count, 1)
})

test('only the last hundred events stay in the tab', () => {
  const { log, paint, advance } = setup()
  log.ready(false)
  log.set(true)
  for (let i = 0; i < 110; i++) {
    paint()
    advance(500)
  }
  const { total, events } = log.report()
  assert.equal(total, 109)
  assert.equal(events.length, 100)
  assert.equal(events[0].frame, 10)
})

test('a paused or hidden game and the external benchmark break the interval', () => {
  const { log, advance, state } = setup()
  let paused = false
  const browser = {
    performance: { now: () => 0 }, document: { hidden: false },
    requestAnimationFrame(step) { this.step = step }, setInterval() {},
  }
  log.ready(true)
  log.set(true)
  gameLoop({ s: state, friends: {}, update() {}, draw() {}, skipDraw: () => true,
    paused: () => paused, diagnostics: log }, browser).start()
  for (const key of ['pause', 'hidden', 'benchmark']) {
    paused = key === 'pause'
    browser.document.hidden = key === 'hidden'
    if (key === 'benchmark') browser.walkProfiler = { begin() {}, updated() {}, end() {} }
    advance(900)
    browser.step(900)
    paused = browser.document.hidden = false
    delete browser.walkProfiler
    advance(900)
    browser.step(1800)
  }
  assert.equal(log.count, 0)
  advance(255)
  browser.step(2055)
  assert.equal(log.count, 1)
})
