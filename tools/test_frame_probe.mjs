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
