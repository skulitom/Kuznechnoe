import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gameLoop } from '../src/gameLoop.js'

// The probe is evaluated by Playwright without importing the site modules.
const probe = Function('return (' + readFileSync(new URL('frameProbe.js', import.meta.url), 'utf8') + ')')()

function timer() {
  const calls = []
  return {
    calls, getExtension() { return { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 } },
    getParameter() { return this.disjoint },
    QUERY_RESULT: 3, QUERY_RESULT_AVAILABLE: 4,
    createQuery() { return {} },
    beginQuery(_, query) { calls.push(['begin', query]) },
    endQuery() { calls.push(['end']) },
    getQueryParameter(query, id) {
      calls.push(['read', id])
      if (id === this.QUERY_RESULT_AVAILABLE) return this.ready
      assert.ok(this.ready && !this.disjoint)
      return 1230000
    },
    deleteQuery(query) { calls.push(['drop', query]) },
  }
}

test('the benchmark times first shader lookups only inside renders and restores the context', async () => {
  let t = 0, calls = 0
  const program = {}
  function read(p, key) {
    assert.equal(this, gl)
    assert.equal(p, program)
    calls++
    t += key === 1 ? 43 : 200
    return 7
  }
  const gl = Object.assign(Object.create({ getProgramParameter: read }), { ACTIVE_UNIFORMS: 1, getExtension: () => null })
  const profile = probe(gl, () => t)
  const lookup = (key = 1) => assert.equal(gl.getProgramParameter(program, key), 7)
  profile.begin(1)
  lookup()
  profile.updated()
  profile.submit()
  lookup(2)
  lookup()
  lookup()
  profile.submitted({ calls: 1, triangles: 1 }, { width: 1, height: 1 })
  lookup()
  profile.end()
  assert.equal(profile.sample(1).uniformReads, 2)
  assert.equal(profile.sample(1).uniformWaitMs, 43)
  profile.begin(2)
  assert.equal(profile.sample(2).uniformReads, undefined)
  await profile.close()
  assert.equal(calls, 5)
  assert.equal(gl.getProgramParameter, read)
  assert.ok(!Object.hasOwn(gl, 'getProgramParameter'))
})

test('diagnostics count reads of geometry even in an update without drawing', async () => {
  let clock = 0, calls = 0
  const bytes = new Uint8Array(8)
  function read(target, offset, into, start, count) {
    assert.equal(this, gl)
    assert.equal(into, bytes)
    assert.deepEqual([target, offset, start, count], [4, 8, 1, 3])
    clock += ++calls * 12
  }
  const gl = Object.assign(Object.create({ getBufferSubData: read }), { getExtension: () => null })
  const profile = probe(gl, () => clock)
  const fetch = () => gl.getBufferSubData(4, 8, bytes, 1, 3)
  fetch()
  profile.begin(1)
  fetch()
  profile.updated()
  fetch()
  profile.end()
  fetch()
  assert.equal(profile.sample(1).readbacks, 2)
  assert.equal(profile.sample(1).readbackWaitMs, 36)
  assert.equal(profile.sample(1).update, 24)
  profile.begin(2)
  profile.updated()
  profile.submit()
  fetch()
  profile.submitted({ calls: 1, triangles: 1 }, { width: 1, height: 1 })
  profile.end()
  assert.equal(profile.sample(2).readbacks, 1)
  assert.equal(profile.sample(2).readbackWaitMs, 60)
  await profile.close()
  assert.equal(calls, 5)
  assert.equal(gl.getBufferSubData, read)
  assert.ok(!Object.hasOwn(gl, 'getBufferSubData'))
})

test('a context that cannot be traced does not report an apparently warm walk', () => {
  const gl = Object.freeze({ getExtension: () => null, getProgramParameter() {} })
  assert.throws(() => probe(gl), /getProgramParameter/)
  const blocked = Object.create(gl)
  Object.defineProperty(blocked, 'getProgramParameter', { value: gl.getProgramParameter, writable: true })
  Object.defineProperty(blocked, 'getBufferSubData', { value() {} })
  assert.throws(() => probe(blocked), /getBufferSubData/)
  assert.equal(blocked.getProgramParameter, gl.getProgramParameter)
})

test('frame diagnostics keep update, preparation, submission and final work separate even when the picture rests', () => {
  let clock = 100
  const profile = probe({ getExtension: () => null }, () => clock)
  const browser = {
    walkProfiler: profile, performance: { now: () => clock },
    requestAnimationFrame(frame) { this.frame = frame }, setInterval() {},
  }
  gameLoop({
    update() { clock += 3 },
    draw() {
      clock += 4
      profile.submit()
      clock += 7
      profile.submitted({ calls: 20, triangles: 3200 }, { width: 300, height: 200 })
      clock += 2
    },
    skipDraw: t => t === 125,
  }, browser).start()
  assert.deepEqual(profile.sample(100), { update: 3, prepare: 4, render: 7, finish: 2, gpu: null, calls: 20, triangles: 3200, pixels: 60000 })
  browser.frame(125)
  assert.throws(() => profile.sample(100), /Missing/)
  assert.deepEqual(profile.sample(125), { update: 3, prepare: 0, render: 0, finish: 0, gpu: null, calls: 0, triangles: 0 })
  profile.close()
})

test('late software draws keep their own start time across skipped frames and the end of the route', async () => {
  let time = 20, finish
  const trace = probe({ getExtension: () => null }, () => time)
  trace.begin(1)
  trace.updated()
  trace.submit()
  time += 10
  trace.submitted({ calls: 2, triangles: 3200 }, { width: 200, height: 180 })
  trace.pending(new Promise(resolve => { finish = resolve }))
  trace.end()
  const first = trace.sample(1)
  const earlier = trace.phase()
  time += 12
  trace.begin(2)
  trace.updated()
  trace.end()
  const skipped = trace.sample(2)
  let closed = false
  const closing = trace.close().then(() => { closed = true })
  await Promise.resolve()
  assert.equal(closed, false)
  time = 1040
  finish()
  await closing
  assert.equal(first.drawMs, 1020)
  assert.equal(await earlier, 1040, 'the next input can measure the part of the wait that followed it')
  assert.equal(first.render, 10)
  assert.equal(skipped.drawMs, undefined)
})

test('GPU probes read only available times after sampling and release pending or disjoint queries', () => {
  for (const ready of [true, false]) for (const disjoint of [true, false]) {
    const gl = timer(), trace = probe(gl)
    trace.begin(1)
    trace.updated()
    trace.submit()
    trace.submitted({ calls: 1, triangles: 2 }, { width: 1, height: 1 })
    trace.end()
    const sample = trace.sample(1)
    assert.equal(sample.gpu, null)
    assert.deepEqual(gl.calls.map(c => c[0]), ['begin', 'end'])
    Object.assign(gl, { ready, disjoint })
    trace.close()
    assert.equal(sample.gpu, ready && !disjoint ? 1.23 : null)
    assert.deepEqual(gl.calls.at(-1), ['drop', gl.calls[0][1]])
  }
})

test('a timed draw keeps its own location even if the next callback has moved on', async () => {
  const gl = timer(), trace = probe(gl)
  const state = { mode: 'walk', x: 1208.396, z: 84.732, yaw: Math.PI / 6, pitch: Math.PI / 12, fov: 56 }
  trace.begin(1)
  trace.updated()
  trace.submit({}, state)
  trace.submitted({ calls: 6, triangles: 10 }, { width: 160, height: 90 })
  const original = trace.sample(1)
  state.x = 22
  trace.begin(2)
  trace.updated()
  trace.end()
  assert.equal(trace.sample(2).pose, undefined)
  await trace.close()
  assert.deepEqual(original.pose, { x: 1208.4, z: 84.73, heading: 330, pitch: 15, fov: 56 })
})

test('a second town draw is counted only for the lake and stays inside one frame timer', async () => {
  let clock = 0, target = null
  const gl = timer(), trace = probe(gl, () => clock), lake = {}
  const renderer = {
    info: { render: {} },
    getRenderTarget: () => target,
    render(scene, eye) {
      if (!target) {
        target = eye
        this.render(scene, eye)
        target = null
      }
      clock += target ? 17 : 4
      Object.assign(this.info.render, { calls: target ? 5 : 20, triangles: target ? 40 : 80 })
      return scene
    },
  }
  const original = renderer.render
  function draw(t, eye) {
    trace.begin(t)
    trace.updated()
    trace.submit()
    const stop = trace.trace(renderer, lake)
    assert.equal(renderer.render('town', eye), 'town')
    stop()
    assert.equal(renderer.render, original)
    trace.submitted(renderer.info.render, { width: 2, height: 1 })
    trace.end()
    return trace.sample(t)
  }
  const water = draw(1, lake), other = draw(2, {})
  assert.deepEqual(water.reflection, { ms: 17, calls: 5, triangles: 40 })
  assert.deepEqual([water.render, water.calls, water.triangles], [21, 20, 80])
  assert.equal(other.reflection, null)
  assert.deepEqual(gl.calls.map(c => c[0]), ['begin', 'end', 'begin', 'end'])
  gl.ready = true
  await trace.close()
  assert.equal(water.gpu, 1.23)
})

test('shadow refreshes stay on the submitted picture even without a mirror', async () => {
  const gl = timer(), trace = probe(gl), shadowMap = { enabled: true, needsUpdate: true }
  function draw(t) {
    trace.begin(t)
    trace.updated()
    trace.submit()
    trace.trace({ shadowMap })
    shadowMap.needsUpdate = false
    trace.submitted({ calls: 1, triangles: 2 }, { width: 1, height: 1 })
    trace.end()
    return trace.sample(t)
  }
  const first = draw(1)
  assert.equal(draw(2).shadows, false)
  shadowMap.enabled = false
  shadowMap.needsUpdate = true
  assert.equal(draw(3).shadows, false, 'software graphics can leave the light marked dirty')
  trace.begin(4)
  trace.updated()
  trace.end()
  assert.equal(trace.sample(4).shadows, undefined)
  assert.equal(first.shadows, true)
  assert.equal(first.reflection, undefined)
  assert.deepEqual(gl.calls.map(c => c[0]), ['begin', 'end', 'begin', 'end', 'begin', 'end'])
  gl.ready = true
  await trace.close()
})

test('a long walk leaves timers for the return and the final turn without polling during play', async () => {
  const gl = timer(), trace = probe(gl)
  function draw(n) {
    trace.begin(n)
    trace.updated()
    trace.submit()
    trace.submitted({ calls: 1, triangles: 2 }, { width: 1, height: 1 })
    trace.end()
    return trace.sample(n)
  }
  trace.phase()
  for (let i = 0; i < 2047; i++) draw(i)
  const last = draw(2047), capped = draw(2048)
  trace.phase()
  const turn = draw(2049)
  assert.ok(!gl.calls.some(([op]) => op === 'read'))
  gl.ready = true
  await trace.close()
  assert.equal(last.gpu, 1.23)
  assert.equal(capped.gpu, null)
  assert.equal(turn.gpu, 1.23)
  assert.equal(gl.calls.filter(([op]) => op === 'drop').length, 2049)
})

const run = Function('window', 'document', 'performance', 'requestAnimationFrame', 'setTimeout', 'KeyboardEvent',
  'render_game_to_text', 'PointerEvent', 'return (' + readFileSync(new URL('hitchProbe.js', import.meta.url), 'utf8') + ')')

test('inventory timing pairs trusted keys with their own presentation, including a slow first press', async () => {
  let clock = 0, listener, stopped = false
  const entries = [], keys = []
  const browser = {
    walkReady: 0,
    PerformanceObserver: class {
      static supportedEntryTypes = ['event']
      observe({type, durationThreshold}) {
        assert.equal(type, 'event')
        assert.equal(durationThreshold, 16)
      }
      takeRecords() { return entries }
      disconnect() { stopped = true }
    },
    addEventListener(type, fn) {
      assert.equal(type, 'keydown')
      listener = fn
    },
    set inputCue(number) {
      const key = 'iiiizz'[number - 1]
      keys.push(key)
      listener({key, isTrusted: true, timeStamp: clock})
      entries.push({name: 'keyup', startTime: clock, duration: 64})
      if (keys.length !== 2) entries.push({name: 'keydown', startTime: clock, processingStart: clock + 4,
        processingEnd: clock + 14, duration: keys.length === 1 ? 1152 : 24})
    },
  }
  const play = run(browser, {querySelector: () => null}, {now: () => clock},
    callback => callback(clock += 20), null, null, () => '{}')
  const {results} = await play({scenario: 'inventory-keys'})
  assert.deepEqual(keys, ['i', 'i', 'i', 'i', 'z', 'z'])
  assert.equal(results.first.keyAfterReadyMs, 20)
  assert.equal(results.first.keyEventMs, 1152)
  assert.equal(results.first.keyQueueMs, 4)
  assert.equal(results.first.keyHandlerMs, 10)
  assert.equal(results['first-close'].keyEventMs, undefined)
  assert.equal(results.repeat.keyEventMs, 24)
  assert.equal(results.phone.shortcut, 'z')
  assert.equal(stopped, true)
})

test('food actions wait for the actual key or click and count a slow release in the same interaction', async () => {
  let clock = 0, listener, send, polls = [], stopped = false
  const entries = [], names = [], now = () => clock
  let press, since, target
  const view = {}, street = {}, sleeve = {parent: {parent: view}}
  function draw(camera, scene, geometry, material) {
    if (material) this.info.render.calls++
  }
  const renderer = {info: {render: {calls: 0}}, getRenderTarget: () => target, renderBufferDirect: draw}
  const gl = {
    CONDITION_SATISFIED: 1, getExtension: () => null, isContextLost: () => false, flush() {},
    fenceSync: () => ({}), clientWaitSync: () => gl.CONDITION_SATISFIED, deleteSync() {},
  }
  const browser = {
    walkReady: 0, walkProfiler: probe(gl, now),
    PerformanceObserver: class {
      static supportedEntryTypes = ['event']
      observe() {}
      takeRecords() { return entries }
      disconnect() { stopped = true }
    },
    addEventListener(type, fn) { names.push(type); listener = fn },
    set inputCue(n) {
      send = () => {
        press = n
        since = clock
        const key = 'e1**12**2'[n - 1], type = key === '*' ? 'pointerdown' : 'keydown'
        const startTime = clock - 6, interactionId = n === 2 ? 0 : n
        listener({type, isTrusted: true, timeStamp: startTime, key, button: 0})
        if (n !== 5) entries.push({name: type, startTime, interactionId,
          processingStart: startTime + 4, processingEnd: clock, duration: 24})
        if (n === 3) entries.push({name: 'click', startTime: clock, interactionId, duration: 1200})
        entries.push({name: 'mousemove', startTime: clock, interactionId: 0, duration: 2000})
      }
    },
  }
  function frame(done) {
    clock += 20
    for (const poll of polls.splice(0)) poll()
    const trace = browser.walkProfiler
    trace.begin(clock)
    trace.updated()
    trace.submit({}, {mode: 'walk', x: 1, z: 2, yaw: 0, pitch: 0})
    const restore = trace.trace(renderer)
    // A reflection, a street object and a skipped sleeve do not count.
    target = {}
    renderer.renderBufferDirect(view, null, {}, {}, sleeve)
    target = null
    renderer.renderBufferDirect(view, null, {}, {}, street)
    renderer.renderBufferDirect(view, null, {}, null, sleeve)
    if (press !== 2 || clock - since >= 40)
      renderer.renderBufferDirect(view, null, {}, {}, sleeve)
    restore?.()
    assert.equal(renderer.renderBufferDirect, draw)
    trace.submitted({calls: 1, triangles: 1}, {width: 10, height: 10})
    trace.end()
    // A previous picture can finish during the round trip to the browser.
    if (send) { send(); send = null }
    done(clock)
  }
  const doc = {querySelector: () => ({getContext: () => gl})}
  const play = run(browser, doc, {now}, frame, fn => polls.push(fn), null,
    () => JSON.stringify({phone: {}, posters: {}, food: {}}))
  const {results} = await play({scenario: 'actions', browserInput: true})
  assert.equal(names.join(','), 'e1**12**2'.split('').map(key => key === '*' ? 'pointerdown' : 'keydown').join(','))
  const open = results['open-stakan']
  assert.equal(open.frames[0].pose.afterPress, undefined)
  assert.equal(open.frames[1].pose.afterPress, true)
  assert.equal(open.submitMs, 40)
  assert.equal(open.redrawMs, 60)
  assert.equal(open.browserEvent.leadMs, 14)
  assert.equal(open.browserEvent.responseMs, 46)
  assert.equal(open.browserEvent.longestMs, 1200)
  assert.equal(results['hold-stakan'].browserEvent.longestMs, 24)
  const cup = results['hold-stakan']
  assert.equal(cup.frames[1].pose.hand, undefined)
  assert.equal(cup.frames[2].pose.hand, true)
  assert.equal(cup.browserEvent.handSubmitMs, 46)
  assert.equal(cup.browserEvent.handDrawMs, 66)
  const bar = results['hold-lakomka'].browserEvent
  assert.equal(bar.handDrawMs, bar.responseMs)
  assert.equal(open.browserEvent.handDrawMs, undefined)
  assert.equal(results['stow-stakan'].browserEvent.longestMs, undefined)
  assert.equal(stopped, true)
})

test('returning from Settings times the first step even if the game draws the old street first', async () => {
  for (const mode of ['still', 'moving', 'keyboard', 'capture']) {
    const still = mode !== 'moving', capture = mode === 'capture', browserInput = capture || mode === 'keyboard'
    let clock = 0, speed = 0, polls = [], freed = 0
    const now = () => clock, walker = {mode: 'walk', x: 10.004, z: 5, yaw: 0, pitch: 0}
    const gl = {
      TIMEOUT_EXPIRED: 1, CONDITION_SATISFIED: 2,
      getExtension: () => null, isContextLost: () => false, flush() {},
      fenceSync: () => ({ ready: clock + 60 }),
      clientWaitSync: mark => clock < mark.ready ? gl.TIMEOUT_EXPIRED : gl.CONDITION_SATISFIED,
      deleteSync() { freed++ },
    }
    const browser = {
      walkReady: 0, walkProfiler: probe(gl, now),
      dispatchEvent(e) { speed = e.down ? (e.key === 'w' ? .1 : -.1) : 0 },
    }
    class Key {
      constructor(type, {key}) { this.down = type === 'keydown'; this.key = key }
    }
    function frame(done) {
      clock += 20
      const checking = polls
      polls = []
      for (const poll of checking) poll()
      const trace = browser.walkProfiler
      trace.begin(clock)
      walker.x += speed
      trace.updated()
      if (still || speed) {
        trace.submit({}, walker)
        trace.submitted({calls: 1, triangles: 1}, {width: 10, height: 10})
      }
      trace.end()
      done(clock)
    }
    const listeners = {}
    const button = {
      click() {}, getAttribute: () => 'true', getContext: () => gl,
      scrollIntoView() {}, contains: el => el === button, getBoundingClientRect: () => ({x: 0, y: 0, width: 6, height: 2}),
      addEventListener(type, fn) { listeners[type] = fn },
    }
    const document = {querySelector: () => button, elementFromPoint: () => button}
    let requesting = false
    if (capture) {
      document.pointerLockElement = button
      document.exitPointerLock = () => { document.pointerLockElement = null }
      document.addEventListener = button.addEventListener
      document.removeEventListener = type => { delete listeners[type] }
    }
    if (browserInput) {
      browser.PerformanceObserver = class {
        static supportedEntryTypes = ['event']
        observe() {}
        takeRecords() { return [] }
        disconnect() {}
      }
      browser.addEventListener = button.addEventListener
      Object.defineProperties(browser, {
        resumePoint: {set(point) {
          assert.deepEqual(point, [3, 1])
          polls.push(() => {
            listeners.pointerdown({isTrusted: true, button: 0, timeStamp: clock - 12})
            listeners.click({isTrusted: true})
            if (capture) {
              assert.equal(browser.captureNeeded, true)
              document.pointerLockElement = button
              requesting = true
              listeners.pointerlockchange()
              requesting = false
            }
          })
        }},
        inputCue: {configurable: true, set(n) {
          // A busy renderer may take seconds to call the next frame.
          if (capture && n === 1) assert.equal(requesting, true)
          polls.push(() => {
            const key = 'wsws'[n - 1]
            listeners.keydown({key, isTrusted: true, timeStamp: clock - 7})
            speed = key === 'w' ? .1 : -.1
          })
        }},
        releaseCue: {configurable: true, set(n) {
          polls.push(() => {
            listeners.keyup({key: 'wsws'[n - 1], isTrusted: true})
            speed = 0
          })
        }},
      })
    }
    const play = run(browser, document, {now}, frame, fn => polls.push(fn), Key, () => JSON.stringify(walker))
    const { results } = await play({scenario: 'resume', browserInput})
    if (browserInput) {
      const row = results.first
      assert.equal(row.resumeLeadMs, 8)
      assert.equal(row.controlMs, 12)
      assert.equal(listeners.pointerlockchange, undefined)
      assert.equal(row.browserEvent.leadMs, 33)
      assert.equal(row.browserEvent.responseMs, 67)
      assert.equal(row.firstStepMs, 100)
      assert.equal(row.frames[0].pose.afterPress, undefined)
      assert.equal(row.frames[1].pose.afterPress, true)
      assert.equal(row.frames[0].motionInput, undefined)
      assert.equal(row.frames[1].motionInput, true)
      assert.equal(row.frames.at(-1).motionInput, undefined)
      assert.equal(freed, 4)
      continue
    }
    assert.equal(results.first.submitMs, still ? 20 : 40)
    assert.equal(results.first.redrawMs, still ? 80 : 100)
    assert.equal(results.first.stepSubmitMs, 40)
    assert.equal(results.first.firstStepMs, 100)
    assert.equal(results.repeat.firstStepMs, undefined)
    assert.equal(freed, still ? 5 : 4, 'when the first picture moves, share its fence')
  }
})

test('an arrival ignores the old street and waits for the new view even after fourteen frames', async () => {
  for (const diagnostics of [false, true]) {
    let clock = 0, elapsed = 0, changed, poll, released = 0
    const now = () => clock, links = []
    const gl = {
      TIMEOUT_EXPIRED: 1, CONDITION_SATISFIED: 2,
      getExtension: () => null, isContextLost: () => false, flush() {},
      fenceSync: () => ({ ready: clock + 320 }),
      clientWaitSync: mark => clock < mark.ready ? gl.TIMEOUT_EXPIRED : gl.CONDITION_SATISFIED,
      deleteSync() { released++ },
    }
    const browser = {
      walkReady: 0,
      location: { set hash(link) { elapsed = 0; links.push(link) } },
      addEventListener(name, callback, options) {
        assert.equal(name, 'hashchange')
        assert.ok(options.once)
        changed = callback
      },
    }
    if (diagnostics) browser.walkProfiler = probe(gl, now)
    function frame(done) {
      clock += 20
      const check = poll
      poll = null
      check?.()
      const profile = browser.walkProfiler
      profile?.begin(clock)
      profile?.updated()
      // One last view of the old street, then a tick without a draw.
      if (++elapsed === 2) changed()
      else if (profile) {
        profile.submit()
        profile.submitted({calls: 1, triangles: 2}, {width: 20, height: 20})
      }
      profile?.end()
      done(clock)
    }
    const document = { querySelector: () => ({ getContext: () => gl }) }
    const play = run(browser, document, {now}, frame, callback => { poll = callback }, class {},
      () => JSON.stringify({ apartment: { room: null } }))
    const { results } = await play({ scenario: 'arrivals', arrivals: { station: 'a', street: 'b' } })
    assert.deepEqual(links, ['walk=a', 'walk=b', 'walk=a', 'walk=b'])
    assert.equal(released, 4)
    for (const row of Object.values(results)) {
      assert.equal(row.submitMs, 60)
      assert.equal(row.redrawMs, 380)
      assert.equal(row.gaps.length, 19)
    }
    // Shop entry keeps the same input timing with or without diagnostics.
    if (diagnostics) browser.walkProfiler = probe(gl, now)
    browser.dispatchEvent = () => {}
    const { results: shop } = await play({ scenario: 'shop', entrance: 'door' })
    assert.equal(links.at(-1), 'walk=door')
    assert.equal(shop.arrival.gaps.length, 60)
    assert.equal(shop.entry.gaps.length, 156)
    assert.equal(shop.arrival.submitMs, diagnostics ? 60 : undefined)
    assert.equal(shop.arrival.redrawMs, diagnostics ? 380 : undefined)
    assert.equal(shop.entry.submitMs, diagnostics ? 20 : undefined)
    assert.equal(shop.entry.redrawMs, diagnostics ? 340 : undefined)
    assert.equal(released, diagnostics ? 6 : 4)
  }
})

test('station weather timings follow the first submitted draw through skipped frames and a pending fence', async () => {
  for (const diagnostics of [false, true]) {
    let clock = 0, weather = 'clear', menu = false, pending, sinceClick = 0, fences = 0, released = 0
    const gl = {
      TIMEOUT_EXPIRED: 1, CONDITION_SATISFIED: 2, WAIT_FAILED: 3,
      getExtension: () => null, isContextLost: () => false, flush() {},
      fenceSync() { fences++; return {polls: 0} },
      clientWaitSync(mark, flags, timeout) {
        assert.equal(timeout, 0)
        return ++mark.polls === 1 ? this.TIMEOUT_EXPIRED : this.CONDITION_SATISFIED
      },
      deleteSync() { released++ },
    }
    const now = () => clock
    const browser = {dispatchEvent() {}, walkReady: 0}
    if (diagnostics) browser.walkProfiler = probe(gl, now)
    const document = { querySelector(selector) {
      if (selector === '#world') return { getContext: () => gl }
      if (selector === '#season') return { click() { menu = true } }
      return { closest: () => !menu, click() {
        weather = selector.match(/data-weather="(\w+)"/)[1]
        sinceClick = 0
      } }
    } }
    function frame(done) {
      clock += 100
      const poll = pending
      pending = null
      poll?.()
      const profile = browser.walkProfiler
      profile?.begin(clock)
      profile?.updated()
      if (++sinceClick >= 3) {
        profile?.submit()
        profile?.submitted({calls: 1, triangles: 4}, {width: 100, height: 100})
      }
      profile?.end()
      done(clock)
    }
    const play = run(browser, document, {now}, frame, callback => { pending = callback }, class {}, () => JSON.stringify({weather}))
    const { results } = await play({ scenario: 'station' })
    assert.deepEqual(Object.keys(results), ['outbound', 'return', 'storm', 'clear', 'storm-repeat'])
    for (const name of ['storm', 'clear', 'storm-repeat']) {
      const row = results[name]
      assert.equal(row.submitMs, 300)
      assert.equal(row.redrawMs, 500)
      assert.equal(row.end.weather, name === 'clear' ? 'clear' : 'thunderstorm')
      assert.equal(row.gaps.length, 12)
      if (diagnostics) assert.deepEqual(row.frames.slice(0, 3).map(f => f.calls), [0, 0, 1])
    }
    assert.equal(fences, 3)
    assert.equal(released, 3)
    assert.equal(browser.walkProfiler, undefined)
  }
})

test('action diagnostics observe late fences without moving the next input or counting the 2D map', async () => {
  async function visit(scenario, diagnostics, failure) {
    const inputs = [], polls = []
    let clock = 0, sinceInput = 0, fences = 0, released = 0
    const now = () => clock
    const gl = {
      TIMEOUT_EXPIRED: 1, CONDITION_SATISFIED: 2, WAIT_FAILED: 3,
      getExtension: () => null, isContextLost: () => false, flush() {},
      fenceSync() {
        if (failure === 'fence') return null
        return { ready: clock + (++fences === 1 ? 1600 : 200) }
      },
      clientWaitSync(mark, flags, timeout) {
        assert.equal(timeout, 0)
        if (failure === 'wait') return this.WAIT_FAILED
        return clock < mark.ready ? this.TIMEOUT_EXPIRED : this.CONDITION_SATISFIED
      },
      deleteSync() { released++ },
    }
    const browser = {
      walkReady: 0,
      dispatchEvent() { inputs.push(clock); sinceInput = 0 },
    }
    if (diagnostics) browser.walkProfiler = probe(gl, now)
    function frame(done) {
      clock += 100
      for (const poll of polls.splice(0)) poll()
      const profile = browser.walkProfiler
      profile?.begin(clock)
      profile?.updated()
      if (++sinceInput > 1) {
        profile?.submit()
        const calls = failure === 'empty' || sinceInput === 2 ? 0 : 1
        profile?.submitted({ calls, triangles: 4 }, { width: 100, height: 100 })
      }
      profile?.end()
      done(clock)
    }
    const document = { querySelector: () => ({ getContext: () => gl, dispatchEvent: browser.dispatchEvent }) }
    const play = run(browser, document, {now}, frame, callback => polls.push(callback), class {},
      () => JSON.stringify({phone: {}, together: {}, posters: {}, food: {}}), class {})
    const { results } = await play({scenario, finger: {id: 1, x: 120, y: 240}})
    assert.equal(released, fences)
    assert.equal(browser.walkProfiler, undefined)
    const expected = scenario === 'bridge' ? 2 : scenario.endsWith('actions') ? 9 : 4
    assert.equal(fences, diagnostics ? expected : 0)
    for (const [i, row] of Object.values(results).entries()) {
      // On the bridge, time the first WebGL view after closing the map.
      // The mock also submits pictures while the map is open.
      const start = scenario === 'bridge' ? 29 : 0
      if (start) assert.equal(row.closeAfterMs, 2900)
      if (diagnostics) {
        assert.deepEqual(row.frames.slice(start, start + 3).map(f => f.calls), [0, 0, 1])
        assert.equal(row.submitMs, 300)
        assert.equal(row.redrawMs, i === 0 ? 1900 : 500)
      } else assert.ok(!('redrawMs' in row) && !('submitMs' in row))
    }
    return { inputs, intervals: Object.values(results).map(row => row.gaps.length) }
  }
  for (const scenario of ['swim', 'quarry', 'stadium', 'bridge', 'actions', 'tuesday-actions', 'tuesday-summer-actions']) {
    const plain = await visit(scenario, false)
    assert.deepEqual(await visit(scenario, true), plain)
    if (scenario === 'quarry') assert.deepEqual(plain.intervals, [13, 13, 13, 13])
    if (scenario.endsWith('actions')) assert.deepEqual(plain.intervals, [26, 13, 26, 19, 11, 13, 26, 19, 11])
  }
  for (const failure of ['fence', 'wait', 'empty'])
    await assert.rejects(visit('quarry', true, failure), /zoom redraw/)
})

test('software spin samples keep following the eye when the compass misses a draw', async () => {
  let clock = 0, angle = 0
  const canvas = { dispatchEvent(event) { angle += Math.sign(event.movementX) * 5 } }
  const document = { querySelector: selector => selector === '#world' ? canvas : {} }
  const walkProfiler = { sample: () => ({ calls: 0 }), close() {} }
  const play = run({ walkReady: 0, walkProfiler }, document, { now: () => clock }, done => done(clock += 16),
    null, null, () => JSON.stringify({ heading: angle }), class {
      constructor(type, { movementX }) { this.movementX = movementX }
    })
  const { results: { spins } } = await play({ scenario: 'spins' })
  assert.deepEqual(spins.headings, [90, 180, 270, 360, ...Array(2).fill([270, 180, 90, 0, 90, 180, 270, 360]).flat()])
  assert.equal(spins.gaps.length, 120)
  assert.ok(spins.frames.slice(0, 96).every(f => f.motionInput))
  assert.ok(spins.frames.slice(96).every(f => !f.motionInput))
})

test('desktop shop turns take four quick readings without relying on compass updates', async () => {
  let clock = 0, angle = 0, checks = 0
  const canvas = { dispatchEvent(event) { angle += Math.sign(event.movementX) * 5 } }
  const document = { querySelector: selector => selector === '#world' ? canvas : null }
  const read = part => {
    if (part === 'heading') checks++
    return JSON.stringify({ heading: angle })
  }
  const walkProfiler = { sample: () => ({ calls: 1 }), close() {} }
  const play = run({ walkReady: 0, walkProfiler, dispatchEvent() {} }, document, { now: () => clock }, done => done(clock += 50),
    null, class {}, read, class {
      constructor(type, { movementX }) { this.movementX = movementX }
    })
  const { results: { market } } = await play({ scenario: 'market' })
  assert.deepEqual(market.headings, [90, 0, -90, 0])
  assert.equal(checks, 4)
  assert.equal(market.gaps.length, 98)
  assert.ok(market.frames.slice(0, 17).every(f => !f.motionInput))
  assert.ok(market.frames.slice(17, 86).every(f => f.motionInput))
  assert.ok(market.frames.slice(86).every(f => !f.motionInput))
})
