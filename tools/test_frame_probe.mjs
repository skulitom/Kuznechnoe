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

test('station weather timings follow the first submitted draw through skipped frames and a pending fence', async () => {
  const run = Function('window', 'document', 'performance', 'requestAnimationFrame', 'setTimeout', 'KeyboardEvent',
    'render_game_to_text', 'return (' + readFileSync(new URL('hitchProbe.js', import.meta.url), 'utf8') + ')')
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
