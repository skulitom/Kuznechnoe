import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { freezeLog } from '../src/freezeLog.js'
import { gameLoop } from '../src/gameLoop.js'
import { quickSheets, sendSheet } from '../src/sheetUpload.js'

function setup(inSettings) {
  let time = 0
  const state = { mode: 'walk', x: 10, z: 6, yaw: 0, season: 2, weather: 'clear', name: 'private' }
  const log = freezeLog(state, () => time, undefined, inSettings)
  const advance = ms => { time += ms }
  function paint(done, pixels = { width: 200, height: 150 }, limited = false) {
    const p = log.active
    p.begin()
    advance(10)
    p.updated()
    advance(5)
    p.submit({ wrist: true })
    advance(20)
    p.submitted({ triangles: 700, calls: 20 }, pixels)
    if (limited) p.pendingDesktop(done)
    else if (done) p.pending(done)
    p.end()
  }
  return { state, log, paint, advance }
}

test('a desktop queue wait stays with the original draw even across short callbacks', async () => {
  const { state, log, paint, advance } = setup()
  log.ready(false)
  log.set(true)
  const done = Promise.resolve(true)
  paint(done, undefined, true)
  state.x = 15
  for (let i = 0; i < 6; i++) {
    advance(150)
    paint()
  }
  await done
  advance(300)
  paint()
  const { renderer, total, events: [wait, gap] } = log.report()
  assert.equal(renderer, 'standard')
  assert.equal(total, 2)
  assert.equal(wait.kind, 'draw completion')
  assert.equal(wait.x, 10)
  assert.equal(wait.durationMs, 1110)
  assert.ok(wait.queueLimited && !wait.completionUnknown)
  assert.equal(gap.kind, 'callback')
  assert.equal(gap.x, 15)
  assert.equal(gap.queueLimited, undefined)
})

test('a fence timeout marks only the wait and a stopped recorder ignores late desktop replies', async () => {
  const { log, paint, advance } = setup()
  log.ready(false)
  log.set(true)
  const timeout = Promise.resolve(false)
  paint(timeout, undefined, true)
  advance(5000)
  await timeout
  const late = Promise.resolve(true)
  paint(late, undefined, true)
  advance(1000)
  log.set(false)
  await late
  const { total, events: [wait, gap] } = log.report()
  assert.equal(total, 2)
  assert.equal(wait.frame, gap.frame)
  assert.ok(wait.queueLimited && gap.queueLimited)
  assert.equal(wait.durationMs, 5000)
  assert.equal(wait.completionUnknown, true)
  assert.equal(gap.completionUnknown, undefined)
})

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
  assert.equal(e.renderWidth, 200)
  assert.equal(e.renderHeight, 150)
  assert.equal(JSON.stringify(events).includes('private'), false)
})

test('the report identifies the game and the loaded Pages build without invitation details', t => {
  const { log } = setup()
  assert.equal(log.report().game, 'explore')
  assert.equal('build' in log.report(), false)
  t.after(() => play('explore'))
  play('tuesday', 'a1245cf719d2')
  const report = log.report('9532b43')
  assert.equal(report.game, 'tuesday')
  assert.equal(report.build, '9532b43')
  assert.equal(JSON.stringify(report).includes('a1245cf719d2'), false)
  for (const value of ['abc123', '9532b43x', '1234567\n', 'private', ['1234567'], 1234567])
    assert.equal('build' in log.report(value), false)
})

test('slow interactions can overlap two recorded frames without logging any key or target', t => {
  const old = globalThis.PerformanceObserver
  t.after(() => {
    if (old) globalThis.PerformanceObserver = old
    else delete globalThis.PerformanceObserver
  })
  let deliver, options, stops = 0
  globalThis.PerformanceObserver = class {
    static supportedEntryTypes = ['event']
    constructor(fn) { deliver = (...entries) => fn({ getEntries: () => entries }) }
    observe(value) { options = value }
    disconnect() { stops++ }
  }
  const { log, paint, advance } = setup()
  log.set(true)
  log.ready(false)
  assert.equal(options, undefined)
  paint()
  assert.deepEqual(options, { type: 'event', durationThreshold: 250 })
  advance(465)
  paint()
  advance(465)
  const timing = {
    interactionId: 1345, startTime: 120, duration: 840, processingStart: 145, processingEnd: 160,
    get name() { assert.fail('never read the event type') },
    get target() { assert.fail('never read the element') },
  }
  const before = log.report()
  // The release ends slightly later due to rounding but spent
  // almost no time in a handler. Keep the full press on both frames.
  const release = { interactionId: 1345, startTime: 161, duration: 800, processingStart: 161, processingEnd: 162 }
  deliver(release, timing, release)
  paint()
  const { events } = log.report()
  assert.equal(events.length, 2)
  assert.equal(before.events[0].response, undefined)
  assert.deepEqual(events.map(e => e.response), [
    { durationMs: 840, overlapMs: 380, queueMs: 25, handlerMs: 15 },
    { durationMs: 840, overlapMs: 460, queueMs: 25, handlerMs: 15 },
  ])
  const stale = deliver
  log.reset()
  assert.equal(stops, 1)
  paint()
  advance(600)
  const later = { interactionId: 7, startTime: 1040, duration: 560, processingStart: 1041, processingEnd: 1043 }
  stale(later)
  deliver(timing, { ...later, interactionId: 0 }, { ...later, duration: 248 }, { ...later, processingStart: 0 })
  paint()
  log.set(false)
  assert.equal(stops, 2)
  deliver(later)
  assert.equal(log.report().events[2].response, undefined)
})

test('a late completion keeps the size at submission even after the display rotates', async () => {
  const { log, paint, advance } = setup()
  log.ready(true)
  log.set(true)
  const view = { width: 1920, height: 911, label: 'private' }
  const done = Promise.resolve()
  paint(done, view)
  Object.assign(view, { width: 911, height: 1920 })
  advance(310)
  paint(undefined, view)
  await done
  advance(310)
  paint()
  const { events } = log.report()
  assert.deepEqual(events.map(e => [e.kind, e.renderWidth, e.renderHeight, e.pixels]), [
    ['callback', 1920, 911, 1749120],
    ['draw completion', 1920, 911, 1749120],
    ['callback', 911, 1920, 1749120],
  ])
  assert.ok(!JSON.stringify(events).includes('private'))
})

test('a pause is dated from the first frame back from Settings, including a late completion', async () => {
  let open = true
  const { log, paint, advance } = setup(() => open)
  log.set(true)
  log.ready(false)
  paint()
  advance(300)
  open = false
  const done = Promise.resolve()
  paint(done)
  advance(400)
  paint()
  advance(500)
  paint()
  await done
  const [menu, first, walking, finished] = log.report().events
  assert.ok(menu.settingsOpen)
  assert.equal(menu.sinceSettingsMs, undefined)
  assert.equal(first.settingsOpen, undefined)
  assert.equal(first.sinceSettingsMs, 0)
  assert.equal(walking.sinceSettingsMs, 435)
  assert.equal(finished.kind, 'draw completion')
  assert.equal(finished.sinceSettingsMs, 0)
  advance(10000)
  paint()
  advance(300)
  paint()
  assert.equal(log.report().events.at(-1).sinceSettingsMs, undefined)
  open = true
  paint()
  open = false
  paint()
  log.reset()
  paint()
  advance(300)
  paint()
  assert.equal(log.report().events.at(-1).sinceSettingsMs, undefined)
})

test('closing Settings before the recorder sees its first frame still dates the return', () => {
  let open = true
  const { log, paint, advance } = setup(() => open)
  log.ready(false)
  log.set(true)
  advance(400)
  open = false
  paint()
  advance(300)
  paint()
  advance(300)
  paint()
  const [first, next] = log.report().events
  assert.equal(first.durationMs, 335)
  assert.equal(first.sinceSettingsMs, 0)
  assert.equal(first.settingsOpen, undefined)
  assert.equal(first.settingsViaPause, undefined)
  assert.equal(next.sinceSettingsMs, 335)
})

test('neither recording on the title screen nor a hidden tab creates a Settings return', () => {
  for (const title of [true, false]) {
    let open = true
    const { log, paint, advance } = setup(() => open)
    if (!title) log.ready(true)
    log.set(true)
    if (title) log.ready(true)
    else log.reset()
    open = false
    paint()
    advance(300)
    paint()
    assert.equal(log.report().events[0].sinceSettingsMs, undefined)
  }
})

test('Settings under Escape marks the first frame back without charging for time in the menu', () => {
  let open = false
  const { log, paint, advance } = setup(() => open)
  log.ready(false)
  log.set(true)
  paint()
  advance(30000)
  log.resumeFromSettings()
  advance(100)
  paint()
  advance(300)
  paint()
  advance(300)
  open = true
  paint()
  open = false
  paint()
  advance(300)
  paint()
  const { events } = log.report()
  assert.equal(events.length, 3)
  assert.equal(events[0].durationMs, 335)
  assert.equal(events[0].sinceSettingsMs, 0)
  assert.ok(events[0].settingsViaPause && events[1].settingsViaPause)
  assert.equal(events[1].sinceSettingsMs, 335)
  assert.equal(events[2].sinceSettingsMs, 0)
  assert.equal(events[2].settingsViaPause, undefined)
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

test('the longest gameplay pause stays in the tab alongside the latest 99 events', () => {
  const { log, paint, advance } = setup()
  log.ready(false)
  log.set(true)
  assert.equal(log.longestMs, 0)
  for (let i = 0; i < 110; i++) {
    paint()
    if (i === 100) assert.equal(log.longestMs, 4035)
    advance(i === 0 ? 4000 : 500)
  }
  log.set(false)
  assert.equal(log.longestMs, 4035)
  const { total, events } = log.report()
  assert.equal(total, 109)
  assert.equal(events.length, 100)
  assert.equal(events[0].frame, 1)
  assert.equal(events[0].durationMs, 4035)
  assert.deepEqual(events.slice(1).map(e => e.frame), Array.from({ length: 99 }, (_, i) => i + 11))
  log.set(true)
  paint()
  advance(4000)
  paint()
  const newer = log.report().events
  assert.equal(newer.length, 100)
  assert.equal(newer[0].frame, 11)
  assert.equal(newer.at(-1).durationMs, 4035, 'the newest equal pause wins')
  advance(6000)
  paint()
  assert.equal(log.longestMs, 6035)
  assert.equal(log.report().events[0].frame, 12)
})

test('a late draw can be the worst gameplay event even after longer waits in Settings', async () => {
  let settings = false
  const { log, paint, advance } = setup(() => settings)
  log.ready(true)
  log.set(true)
  const done = Promise.resolve()
  paint(done)
  for (let i = 0; i < 40; i++) paint()
  settings = true
  paint()
  await done
  for (let i = 0; i < 105; i++) {
    advance(2000)
    paint()
  }
  const { total, events } = log.report()
  assert.equal(total, 106)
  assert.equal(events.length, 100)
  assert.equal(events[0].kind, 'draw completion')
  assert.equal(events[0].durationMs, 1435)
  assert.ok(!events[0].settingsOpen)
  assert.ok(events.slice(1).every(e => e.settingsOpen && e.durationMs === 2035))
  assert.equal(log.longestMs, 2035, 'the display still includes the retained Settings intervals')
})

test('the recorder distinguishes a stall within a draw and keeps only anonymous counts', () => {
  const { log, state, paint, advance } = setup()
  const info = { programs: [], memory: { textures: 0 } }
  const renderer = {
    info, shadowMap: { enabled: true, needsUpdate: true },
    getRenderTarget: () => null,
    renderBufferDirect(camera, scene, geometry, material, object, group) {
      assert.equal(this, renderer)
      assert.equal(group, 2)
      if (material.userData.held) {
        info.programs.push({ name: 'private' })
        info.memory.textures++
        advance(6430)
      } else advance(12)
    },
  }
  const original = renderer.renderBufferDirect
  log.ready(false)
  log.set(true)
  Object.assign(state, { food: 'private', mealAge: -.1, pitch: Math.PI / 6 })
  const p = log.active
  p.begin()
  p.updated()
  p.submit()
  const restore = p.trace(renderer)
  for (const held of [false, true, false]) {
    renderer.renderBufferDirect({}, {}, {}, { userData: { held } }, { name: 'private' }, 2)
  }
  restore()
  assert.equal(renderer.renderBufferDirect, original)
  p.submitted({ calls: 3, triangles: 6 }, { width: 1920, height: 911 })
  p.end()
  paint()
  const [row] = log.report().events
  assert.equal(row.renderMs, 6454)
  assert.ok(row.food && row.eating && !row.tearing && row.shadows)
  assert.equal(row.pitch, 30)
  assert.equal(row.programDelta, 1)
  assert.equal(row.textureDelta, 1)
  assert.deepEqual(row.slowDraw, {
    ms: 6430, pass: 'screen', held: true, instanced: false, newProgram: true, newTexture: true,
  })
  assert.ok(!JSON.stringify(row).includes('private'))
})

test('the recorder isolates the nested reflection before the screen counters resume', () => {
  const { log, advance, paint } = setup()
  const mirror = { name: 'private' }, info = { programs: [], memory: { textures: 0 }, render: {} }
  let target = null
  const renderer = {
    info, shadowMap: {}, getRenderTarget: () => target,
    render() {
      if (target) {
        advance(346)
        Object.assign(info.render, { calls: 800, triangles: 2500000 })
        return 42
      }
      target = mirror
      assert.equal(this.render(), 42)
      target = null
      advance(15)
      info.render.calls += 63
    },
  }
  const original = renderer.render
  log.ready(false)
  log.set(true)
  const p = log.active
  p.begin()
  p.updated()
  p.submit()
  const restore = p.trace(renderer, mirror)
  renderer.render()
  restore()
  p.submitted(info.render, { width: 640, height: 304 })
  p.end()
  paint()
  const [frame] = log.report().events
  assert.equal(renderer.render, original)
  assert.equal(frame.calls, 863)
  assert.equal(frame.renderMs, 361)
  assert.deepEqual(frame.reflection, { ms: 346, calls: 800, triangles: 2500000 })
})

test('the first picture after Settings records canvas waits before submitting a draw', () => {
  let open = true
  const { log, advance, paint } = setup(() => open)
  const renderer = {
    setDrawingBufferSize(w, h, scale) {
      assert.equal(this, renderer)
      advance(646)
      return w * h * scale
    },
  }
  const resize = renderer.setDrawingBufferSize
  log.ready(true)
  log.set(true)
  open = false
  const p = log.active
  p.begin()
  p.updated()
  p.preparing(renderer)
  assert.equal(renderer.setDrawingBufferSize(800, 600, .5), 240000)
  p.submit()
  p.submitted({ calls: 1, triangles: 20 }, { width: 400, height: 300 })
  p.end()
  paint()
  const [e] = log.report().events
  assert.equal(e.sinceSettingsMs, 0)
  assert.equal(e.prepareMs, 646)
  assert.equal(e.renderMs, 0)
  assert.deepEqual(e.slowCall, { call: 'setDrawingBufferSize', phase: 'prepare', ms: 646 })
  log.set(false)
  assert.equal(renderer.setDrawingBufferSize, resize)
})

test('slow WebGL calls are timed only while recording, including a sheet sent between frames', t => {
  const { log, advance, paint } = setup()
  const oldBitmap = globalThis.ImageBitmap
  globalThis.ImageBitmap = class { width = 1024; height = 768 }
  t.after(() => {
    if (oldBitmap) globalThis.ImageBitmap = oldBitmap
    else delete globalThis.ImageBitmap
  })
  const texture = {}, sheet = new ImageBitmap()
  const inherited = {
    getProgramParameter(program, key) {
      assert.equal(this, gl)
      advance(310)
      return key
    },
  }
  const gl = Object.assign(Object.create(inherited), {
    TEXTURE_2D: 1, RGBA: 2, UNSIGNED_BYTE: 3, getParameter: () => texture,
    pixelStorei() {}, bindTexture() {}, deleteTexture() {}, generateMipmap() {},
    texSubImage2D() { advance(13000) },
    getQueryParameter() { advance(411); return true },
    bufferData() { advance(15) },
    getBufferSubData() { advance(5690) },
  })
  quickSheets(gl)
  const renderer = {
    info: { programs: [], memory: { textures: 0 } }, shadowMap: {}, getContext: () => gl,
    initTexture(image) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, image) },
  }
  const buffer = gl.bufferData, read = gl.getBufferSubData, sheets = gl.texSubImage2D
  function draw(f) {
    const p = log.active
    p.begin()
    p.updated()
    p.preparing(renderer)
    p.submit()
    const restore = p.trace(renderer)
    f?.()
    restore()
    p.submitted({ calls: 1, triangles: 1 }, { width: 1, height: 1 })
    p.end()
  }
  log.ready(false)
  log.set(true)
  draw(() => {
    assert.equal(gl.getProgramParameter({ name: 'private' }, 123), 123)
    gl.bufferData(1, new Float32Array(100))
    gl.bufferData(1, 500)
  })
  draw()
  const steps = sendSheet(renderer, sheet)
  assert.equal(steps.next().done, false)
  paint()
  const [compile, strip] = log.report().events
  assert.deepEqual(compile.slowCall, { call: 'getProgramParameter', phase: 'render', ms: 310 })
  assert.equal(compile.bufferBytes, 900)
  assert.equal(strip.bufferBytes, undefined)
  assert.deepEqual(strip.slowCall, {
    call: 'texSubImage2D', phase: 'outside', ms: 13000, columns: 1024, rows: 256, firstRow: 0,
  })
  draw(() => gl.bindTexture(gl.TEXTURE_2D, texture))
  paint()
  assert.equal(steps.next().done, true)
  assert.deepEqual(log.report().events.at(-1).slowCall, {
    call: 'texSubImage2D', phase: 'render', ms: 13000, columns: 1024, rows: 512, firstRow: 256,
  })
  draw(() => renderer.initTexture({ width: 10, height: 5, naturalWidth: 4096, naturalHeight: 1984, src: 'private' }))
  paint()
  assert.deepEqual(log.report().events.at(-1).slowCall, {
    call: 'texSubImage2D', phase: 'render', ms: 13000, columns: 4096, rows: 1984, firstRow: 0,
  })
  draw(() => assert.equal(gl.getQueryParameter(), true))
  paint()
  assert.deepEqual(log.report().events.at(-1).slowCall, { call: 'getQueryParameter', phase: 'render', ms: 411 })
  Object.assign(gl, { ACTIVE_UNIFORMS: 0x8b86, ACTIVE_ATTRIBUTES: 0x8b89, LINK_STATUS: 0x8b82 })
  for (const [query, key] of [['ACTIVE_UNIFORMS', gl.ACTIVE_UNIFORMS], ['ACTIVE_ATTRIBUTES', gl.ACTIVE_ATTRIBUTES],
    ['LINK_STATUS', gl.LINK_STATUS], ['COMPLETION_STATUS_KHR', 0x91b1]]) {
    draw(() => assert.equal(gl.getProgramParameter({ name: 'private' }, key), key))
    paint()
    assert.deepEqual(log.report().events.at(-1).slowCall, { call: 'getProgramParameter', phase: 'render', ms: 310, query })
  }
  draw(() => {
    gl.bufferData(1, new Uint16Array(100))
    gl.bufferData(1, 700)
    advance(260)
  })
  paint()
  const allocation = log.report().events.at(-1)
  assert.deepEqual(allocation.slowCall, { call: 'bufferData', phase: 'render', ms: 15, bytes: 200 })
  assert.equal(allocation.bufferBytes, 900)
  const into = new Uint16Array(100)
  draw(() => gl.getBufferSubData(1, 0, into))
  paint()
  const fetched = log.report().events.at(-1)
  assert.deepEqual(fetched.slowCall, { call: 'getBufferSubData', phase: 'render', ms: 5690, bytes: 200 })
  assert.equal(fetched.bufferBytes, undefined, 'a read is not an upload')
  draw(() => gl.getBufferSubData(1, 0, into, 10, 20))
  paint()
  assert.deepEqual(log.report().events.at(-1).slowCall, { call: 'getBufferSubData', phase: 'render', ms: 5690 })
  assert.ok(!JSON.stringify(log.report()).includes('private'))
  log.reset()
  assert.equal(gl.bufferData, buffer)
  assert.equal(gl.getBufferSubData, read)
  assert.equal(gl.texSubImage2D, sheets)
  assert.ok(!Object.hasOwn(gl, 'getProgramParameter'))
  draw()
  assert.notEqual(gl.bufferData, buffer)
  log.set(false)
  assert.equal(gl.bufferData, buffer)
  assert.equal(gl.getProgramParameter, inherited.getProgramParameter)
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

test('a delayed callback includes recent water and shadow passes without adding separate freezes', () => {
  const { log, paint, advance, state } = setup()
  const mirror = {}, info = { programs: [], memory: {}, render: { calls: 100, triangles: 5000 } }
  const renderer = {
    info, shadowMap: { enabled: true, needsUpdate: false }, render() {},
    getRenderTarget: () => mirror,
  }
  log.ready(false)
  log.set(true)
  function draw(x, water, shadows) {
    state.x = x
    state.yaw = -Math.PI / 2
    const p = log.active
    p.begin()
    p.updated()
    p.submit()
    renderer.shadowMap.needsUpdate = shadows
    const stop = p.trace(renderer, mirror)
    if (water) renderer.render()
    stop()
    advance(13)
    p.submitted(info.render, { width: 640, height: 304 })
    p.end()
  }
  draw(1, true, true)
  draw(2, true, false)
  paint()
  draw(4, false, true)
  // Input can keep ticking while the last picture is still in flight.
  for (let i = 0; i < 3; i++) {
    log.active.begin()
    log.active.updated()
    advance(7)
    log.active.end()
  }
  draw(5, false, false)
  draw(6, true, true)
  advance(1200)
  paint()
  const { events, total } = log.report()
  assert.equal(total, 1)
  assert.equal(events[0].frame, 9)
  assert.deepEqual(events[0].priorPasses, [
    { frame: 2, ageMs: 95, x: 2, z: 6, heading: 90, renderMs: 13, shadows: false, reflection: true },
    { frame: 4, ageMs: 47, x: 4, z: 6, heading: 90, renderMs: 13, shadows: true, reflection: false },
  ])
  assert.ok(!JSON.stringify(events).includes('private'))
  advance(11000)
  paint()
  advance(300)
  paint()
  assert.equal(log.report().events.at(-1).priorPasses, undefined, 'old passes expire')
  draw(8, true, true)
  paint()
  log.resumeFromSettings()
  paint()
  advance(300)
  paint()
  assert.equal(log.report().events.at(-1).priorPasses, undefined, 'a new session starts with a clear history')
})
