import assert from 'node:assert/strict'
import test from 'node:test'
import { frameBudget } from '../src/frameBudget.js'
import { frameSizing, worldContext } from '../src/worldRenderer.js'

function replay(fast, count, cost) {
  const budget = frameBudget(1.5), changes = []
  let time = 0, misses = 0
  for (let i = 0; i <= count; i++) {
    const ms = cost(i, budget.ratio)
    if (i && ms > 24) misses++
    if (budget.frame(true, time += ms, fast)) changes.push([i, budget.ratio])
  }
  return { misses, changes }
}

test('repeated misses during motion get a smaller, earlier trial than an ordinary slow view', () => {
  const street = (i, ratio) => i % 4 === 0 && ratio > 1.4 ? 33.34 : 16.67
  const normal = replay(false, 48, street), moving = replay(true, 48, street)
  assert.deepEqual(moving.changes, [[16, 1.35]])
  assert.equal(normal.changes[0][0], 28)
  assert.ok(normal.changes[0][1] < 1.35)
  assert.deepEqual([normal.misses, moving.misses], [7, 4])
  assert.deepEqual(replay(true, 240, i => i % 6 ? 16.67 : 50).changes, [])
})

test('a fixed cap restores full detail, then waits before another trial', () => {
  for (const ms of [33.34, 50]) {
    assert.deepEqual(replay(true, 480, () => ms).changes, [[16, 1.35], [28, 1.5]])
  }
  const { changes } = replay(true, 400, (i, ratio) => ratio > 1.4 ? 33.34 : 16.67)
  assert.deepEqual(changes.map(([, ratio]) => ratio), [1.35, 1.5, 1.35])
})

test('smooth movement restores sharpness and pauses do not join unrelated samples', () => {
  const { changes } = replay(true, 200, i => i <= 16 ? 33.34 : 16.67)
  assert.deepEqual(changes.map(([, ratio]) => ratio), [1.35, 1.5])
  assert.ok(changes[1][0] < 90)
  const budget = frameBudget(1.5)
  let now = 0
  for (let i = 0; i < 100; i++) {
    assert.equal(budget.frame(i % 14 !== 0, now += 33.34, true), false)
  }
  for (let i = 0; i < 100; i++) {
    assert.equal(budget.frame(true, now += i % 14 === 0 ? 500 : 33.34, true), false)
  }
})

test('short bursts separated by stops do not repeatedly resize before a trial can finish', () => {
  for (const [frames, fast] of [[18, () => true], [31, () => false], [31, i => i % 5 !== 0]]) {
    const budget = frameBudget(1.5), changes = []
    let now = 0
    budget.frame(false, now)
    for (let i = 0; i < 6; i++) {
      for (let frame = 0; frame < frames; frame++) {
        if (budget.frame(true, now += 33.34, fast(frame))) changes.push(budget.ratio)
      }
      if (budget.frame(false, now += 500)) changes.push(budget.ratio)
    }
    assert.equal(changes.length, 2)
    assert.ok(changes[0] < 1.5)
    assert.equal(changes[1], 1.5)
  }
})

test('a stationary view restores even an ordinary slow-walk adjustment only once', () => {
  const budget = frameBudget(1.5)
  let now = 0
  for (let i = 0; i <= 28; i++) budget.frame(true, now += 33.34)
  assert.ok(budget.ratio < 1.5)
  assert.equal(budget.frame(false, now += 400), true)
  assert.equal(budget.ratio, 1.5)
  assert.equal(budget.frame(false, now += 400), false)
})

function display(t, { software = false, small = false, ratio = 1.5, resolution = 1, afterDraw } = {}) {
  let callback, now = 0
  const sizes = [], buffers = []
  let refreshes = 0
  const globals = { innerWidth: 800, innerHeight: 600, requestAnimationFrame: fn => { callback = fn } }
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key)
    globalThis[key] = value
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before)
      else delete globalThis[key]
    })
  }
  let logicalWidth = innerWidth, logicalHeight = innerHeight, scaleOnCard = (software ? .55 : ratio) * resolution
  const canvas = { width: Math.floor(innerWidth * scaleOnCard), height: Math.floor(innerHeight * scaleOnCard), style: {} }
  const renderer = {
    domElement: canvas,
    getSize: target => target.set(logicalWidth, logicalHeight),
    getPixelRatio: () => scaleOnCard,
    setDrawingBufferSize(width, height, scale) {
      buffers.push(scale)
      logicalWidth = width
      logicalHeight = height
      scaleOnCard = scale
      canvas.width = Math.floor(width * scale)
      canvas.height = Math.floor(height * scale)
      if (small || software) sizes.push(scale)
    },
    setViewport(x, y, w, h) {
      assert.deepEqual([x, y], [0, 0])
      assert.equal(Math.round(w * scaleOnCard), Math.floor(w * scaleOnCard))
      assert.equal(Math.round(h * scaleOnCard), Math.floor(h * scaleOnCard))
      sizes.push(Math.floor(w * scaleOnCard) / innerWidth)
    },
  }
  const camera = { updateProjectionMatrix() {} }
  const sizing = frameSizing({ renderer, camera, software, small, resolution, sharpest: () => ratio }, { refresh({ scaleOnly } = {}) { if (!scaleOnly) refreshes++ } }, afterDraw)
  return {
    sizes, buffers, canvas, pixels: sizing.pixels,
    get refreshes() { return refreshes },
    draw(state, ms = 33.34, overloaded = false) {
      callback?.(now += ms)
      sizing.beginFrame(state, overloaded)
    },
    resize: sizing.resize,
    requestResolution: sizing.requestResolution,
    get resizing() { return sizing.resizing },
    willShrink: sizing.willShrink,
    get slow() { return sizing.slow },
    get slowAtRest() { return sizing.slowAtRest },
    get keepLimit() { return sizing.keepLimit },
    idle(ms) { callback?.(now += ms) },
    get counting() { return !!callback },
  }
}

test('two consecutive slow desktop redraws at rest limit the queue only until a step, turn or recovery', t => {
  const view = display(t)
  const state = { mode: 'walk', x: 2, z: 3, yaw: .1, pitch: -.2 }
  function stall() {
    view.draw(state, 600)
    assert.equal(view.slowAtRest, false)
    view.draw(state, 250)
    assert.equal(view.slowAtRest, true)
    assert.equal(view.slow, false)
  }
  view.draw(state)
  for (const key of ['yaw', 'pitch', 'x', 'z']) {
    stall()
    state[key] += .02
    view.draw(state, 600)
    assert.equal(view.slowAtRest, false)
  }
  stall()
  for (let i = 0; i < 7; i++) view.draw(state)
  assert.equal(view.slowAtRest, true)
  view.draw(state, 250)
  for (let i = 0; i < 8; i++) view.draw(state)
  assert.equal(view.slowAtRest, false)
  stall()
  view.draw(state, 10000)
  assert.equal(view.slowAtRest, false)
  stall()
  view.draw({ ...state, target: true })
  assert.equal(view.slowAtRest, false)
  assert.deepEqual(view.sizes, [])
})

test('desktop queue ignores idle tabs, ordinary frames, non-walking views and small displays', t => {
  const state = { mode: 'walk', x: 2, z: 3, yaw: .1, pitch: -.2 }
  for (const options of [{}, { small: true }, { software: true }]) {
    const view = display(t, options)
    for (let i = 0; i < 8; i++) {
      view.draw(state, 249)
      view.draw(state, 600)
      view.idle(40)
      view.draw(state, 600)
      view.draw(state, 10000)
      view.draw(state, 600)
      assert.equal(view.slowAtRest, false)
    }
    if (options.small || options.software) {
      for (let i = 0; i < 5; i++) view.draw(state, 1000)
      assert.equal(view.slowAtRest, false)
    }
    for (const other of [{ target: true }, { mode: 'aerial' }, { mode: 'map' }]) {
      for (let i = 0; i < 5; i++) view.draw({ ...state, ...other }, 500)
      assert.equal(view.slowAtRest, false)
    }
    assert.deepEqual(view.sizes, [])
  }
})

test('a sustained desktop stall can spare the second town draw until the walk recovers', t => {
  const view = display(t)
  const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
  view.draw(state)
  for (let i = 1; i <= 5; i++) {
    state.z -= .2
    view.draw(state, 740)
    assert.equal(view.slow, i === 5)
  }
  assert.deepEqual(view.buffers, [])
  for (let i = 0; i < 100; i++) view.draw(state, 16)
  assert.ok(view.slow, 'still pictures give no evidence of a faster walk')
  for (let i = 0; i < 100; i++) {
    state.yaw += .04
    view.draw(state, i === 70 ? 280 : 16)
  }
  assert.ok(view.slow, 'a short recovery does not bring the reflection back')
  for (let i = 0; i < 61; i++) {
    state.yaw += .04
    view.draw(state, 16)
  }
  assert.equal(view.slow, false)
})

test('two successive one-second steps spare the second town draw, including on a turn', t => {
  const view = display(t)
  const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
  view.draw(state)
  function turn(ms) {
    state.yaw += .1
    view.draw(state, ms)
  }
  for (const ms of [1300, 999, 1000, 16, 6486, 30000, 2100]) {
    turn(ms)
    assert.equal(view.slow, false)
  }
  state.x += .1
  view.draw(state, 1000)
  assert.ok(view.slow)
  assert.deepEqual(view.sizes, [], 'keep the full viewport while testing the lighter water')
  for (let i = 0; i < 90; i++) turn(16)
  assert.equal(view.slow, false)
  turn(3000)
  assert.equal(view.slow, false, 'the old stalls do not count again after recovery')
  turn(3000)
  assert.ok(view.slow)
})

test('only confirmed overload in a slow stationary queue keeps the lighter water into the walk', t => {
  const state = { mode: 'walk', x: 3, z: 4, yaw: 0, pitch: 0 }
  const view = display(t)
  view.draw(state)
  view.draw(state, 600, true)
  assert.equal(view.slow, false, 'one stationary wait does not limit water')
  for (let i = 0; i < 5; i++) view.draw(state, 1200)
  assert.ok(view.slowAtRest)
  assert.equal(view.slow, false, 'callback gaps alone do not confirm slow draws')
  view.draw(state, 500, true)
  assert.ok(view.slow)
  assert.deepEqual(view.sizes, [])
  state.x += .1
  view.draw(state, 34)
  assert.equal(view.slowAtRest, false, 'a step releases the queue')
  assert.ok(view.slow, 'keep the second view out of the first step')
  for (let i = 0; i < 89; i++) {
    state.yaw += .01
    view.draw(state, 34)
  }
  assert.equal(view.slow, false)

  for (const options of [{}, { small: true }]) {
    const other = display(t, options)
    for (let i = 0; i < 4; i++) other.draw(state, 500)
    other.draw(state, options.small ? 600 : 10000, true)
    assert.equal(other.slow, false, 'a tab interruption or a small display keeps full water')
  }
})

test('long steps separated by an idle frame or a jump keep full water', t => {
  const view = display(t)
  const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
  view.draw(state)
  for (const step of [.1, 0, .1, 15, .1, 0, .1]) {
    state.z += step
    view.draw(state, 2200)
    assert.equal(view.slow, false)
  }
  assert.deepEqual(view.sizes, [])
})

test('isolated delays, jumps and idle intervals leave desktop water alone', t => {
  const view = display(t)
  const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
  for (let i = 0; i < 100; i++) {
    if (i % 5) state.x += .1
    view.draw(state, 600)
    assert.equal(view.slow, false)
  }
  for (const mode of ['map', 'aerial', 'walk']) {
    for (let i = 0; i < 10; i++) {
      state.x += .1
      view.draw({ ...state, mode, target: mode === 'walk' }, 500)
      assert.equal(view.slow, false)
    }
  }
  for (let i = 0; i < 20; i++) {
    state.pitch += .03
    view.draw(state, i % 5 ? 600 : 30000)
    assert.equal(view.slow, false, 'a long suspended tab interrupts the run')
  }
  for (let i = 0; i < 60; i++) {
    state.z += 100
    view.draw(state, 1700)
    assert.equal(view.slow, false)
  }
  for (let i = 0; i < 100; i++) {
    state.yaw += .06
    view.draw(state, i % 12 ? 34 : 6486)
    assert.equal(view.slow, false)
  }
  assert.deepEqual(view.sizes, [])
})

test('try fewer pixels sooner only when every measured step takes at least a second', t => {
  // The step that limits water starts the sample (step two for a
  // severe stall, five otherwise). One shorter wait keeps it at five.
  for (const [gaps, first] of [[[1000], 4], [[999], 9], [[1000, 1000, 999], 6]]) {
    const view = display(t, { ratio: 1 })
    const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
    view.draw(state, 32)
    function step(i) {
      state.x += .2
      view.draw(state, gaps[i % gaps.length])
    }
    for (let i = 0; i < first - 1; i++) {
      step(i)
      assert.deepEqual(view.sizes, [])
    }
    step(first - 1)
    assert.deepEqual(view.sizes, [.7])
    for (let i = 0; i < 11; i++) step(i)
    assert.deepEqual(view.sizes, [.7])
    step(11)
    assert.deepEqual(view.sizes, [.7, 1], 'an unsuccessful trial still ends after twelve')
    assert.deepEqual(view.buffers, [])
  }
})

test('when every step stalls, try the existing minimum and restore full detail at rest', t => {
  for (const [ratio, floor] of [[1, .7], [1.5, .75]]) {
    const view = display(t, { ratio })
    const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
    for (const [step, quicker] of [[.2, 1600], [-.2, 170], [.2, 999], [-.2, 1600]]) {
      const start = view.sizes.length
      let at = 0
      for (let i = 0; i < 24; i++) {
        state.x += step
        // The first two full-size frames are still queued. One more
        // expensive frame should not outweigh nine faster ones.
        if (view.sizes.length > start) at++
        view.draw(state, at <= 2 ? 2200 : at === 8 ? 2500 : quicker)
      }
      const trials = quicker >= 1000 ? [floor, .5] : [floor]
      assert.deepEqual(view.sizes.slice(start), trials)
      view.draw(state, 500)
      assert.deepEqual(view.sizes.slice(start), [...trials, ratio])
      assert.equal(view.canvas.style.transform, '')
    }
    assert.deepEqual(view.buffers, [])
  }
})

test('a second trial needs a useful first reduction and continued one-second steps', t => {
  for (const [ratio, floor] of [[1, .7], [1.5, .75]]) {
    for (const [normal, smaller] of [[1600, 800], [1000, 970], [2180, 1600]]) {
      const view = display(t, { ratio })
      const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
      function turn(ms) {
        state.yaw += .1
        view.draw(state, ms)
      }
      for (let i = 0; i < 12 && !view.sizes.length; i++) turn(2200)
      assert.deepEqual(view.sizes, [floor])
      for (let i = 0; i < 11; i++) turn(normal)
      assert.deepEqual(view.sizes, [floor])
      turn(normal)
      if (normal === 2180) {
        assert.deepEqual(view.sizes, [floor, ratio], 'no further reduction if the first one failed')
      } else {
        assert.deepEqual(view.sizes, [floor, .5])
        for (let i = 0; i < 12; i++) turn(smaller)
        const stayed = smaller === 800
        assert.deepEqual(view.sizes, stayed ? [floor, .5] : [floor, .5, floor])
        for (let i = 0; i < 40; i++) turn(stayed ? smaller : normal)
        assert.equal(view.sizes.at(-1), stayed ? .5 : floor, 'no repeated trials during the same turn')
        view.draw(state, 500)
        assert.equal(view.sizes.at(-1), ratio, 'standing still restores the chosen resolution')
        if (!stayed) {
          const start = view.sizes.length
          for (let i = 0; i < 4; i++) turn(2200)
          for (let i = 0; i < 12; i++) turn(1300)
          assert.deepEqual(view.sizes.slice(start), [floor], 'retain the useful first reduction on a later turn')
        }
      }
      assert.deepEqual(view.buffers, [])
    }
  }
})

test('restore sharpness if a smaller view does not speed up the turn', t => {
  for (const ratio of [1, .6]) {
    const view = display(t, { ratio })
    const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
    for (let i = 0; i < 80; i++) {
      state.yaw += .1
      view.draw(state, i === 5 ? 3200 : 800)
    }
    assert.deepEqual(view.sizes, ratio === 1 ? [.7, 1] : [])
    assert.deepEqual(view.buffers, [])
  }
})

test('touch and software keep their own rendering policies', t => {
  for (const software of [true, false]) {
    const view = display(t, { small: true, software })
    const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
    for (let i = 0; i < 20; i++) {
      state.yaw += .07
      view.draw(state, 300)
    }
    assert.equal(view.slow, false)
    assert.deepEqual(view.sizes, [])
  }
})

test('idle walking frames and jumps across the map do not count as sustained motion', t => {
  const view = display(t), state = { mode: 'walk', x: 0, z: 0, yaw: 3, pitch: 0 }
  for (let i = 0; i < 60; i++) view.draw(state)
  for (let i = 0; i < 60; i++) {
    state.x += 100
    view.draw(state)
  }
  assert.deepEqual(view.sizes, [])
})

for (const [motion, move] of [
  ['turning through the yaw wrap', s => { s.yaw += .1; if (s.yaw > Math.PI) s.yaw -= Math.PI * 2 }],
  ['running', s => { s.x += .24 }],
  ['looking up', s => { s.pitch += .06 }],
]) test(motion + ' gets an early trial and returns to full quality at rest', t => {
  const view = display(t), state = { mode: 'walk', x: 0, z: 0, yaw: 3, pitch: 0 }
  view.draw(state)
  for (let n = 0; n < 16; n++) {
    move(state)
    view.draw(state)
  }
  assert.deepEqual(view.sizes, [1.35])
  for (let n = 0; n < 4; n++) view.draw(state, 65)
  assert.deepEqual(view.sizes, [1.35], 'a brief stop does not resize')
  for (let n = 0; n < 12; n++) view.draw(state, 65)
  assert.deepEqual(view.sizes, [1.35, 1.5], 'the resting view returns to full detail')
})

test('the desktop distinguishes a pure scale change from opening or resizing a window', t => {
  const view = display(t)
  view.resize()
  assert.equal(view.refreshes, 1)
  view.resize(.75)
  view.resize(1)
  assert.equal(view.buffers.length, 2)
  assert.equal(view.refreshes, 1)
  globalThis.innerHeight += 20
  view.resize(.75)
  assert.equal(view.refreshes, 2)
  globalThis.innerWidth += 10
  view.resize()
  assert.equal(view.refreshes, 3)
})

test('resolution scales the landscape and survives a resize on each kind of display', t => {
  for (const options of [{}, { small: true }, { software: true }]) {
    const view = display(t, options)
    view.resize(.8)
    view.resize()
    globalThis.innerWidth += 4
    view.resize()
    view.resize(1)
    const full = options.software ? .55 : 1.5
    assert.deepEqual(view.buffers, [full * .8, full * .8, full])
  }
})

test('finishing a desktop draw lets the next picture use the latest slider value', async t => {
  const view = display(t, { afterDraw: () => Promise.resolve(true) })
  view.resize()
  view.requestResolution(.75)
  view.requestResolution(.8)
  assert.equal(view.resizing, true)
  await Promise.resolve()
  assert.equal(view.resizing, false)
  assert.deepEqual(view.buffers, [], 'the previous picture is still visible')
  view.draw({ mode: 'walk' })
  view.draw({ mode: 'walk' })
  assert.deepEqual(view.buffers, [1.5 * .8])
})

test('a resolution change shares a window resize while the desktop driver is busy', async t => {
  let done
  const view = display(t, { afterDraw: () => new Promise(resolve => { done = resolve }) })
  view.resize()
  view.requestResolution(.65)
  view.requestResolution(.75)
  assert.equal(view.resizing, true)
  assert.deepEqual(view.buffers, [])
  globalThis.innerWidth += 8
  view.resize()
  assert.equal(view.resizing, false)
  assert.equal(view.canvas.width, Math.floor(innerWidth * 1.5 * .75))
  done(true)
  await Promise.resolve()
  view.draw({ mode: 'walk' })
  assert.deepEqual(view.buffers, [1.5 * .75])
})

test('the last slider change waits for earlier graphics work and survives stale completions', async t => {
  const pending = []
  const view = display(t, { afterDraw: () => new Promise(resolve => pending.push(resolve)) })
  view.resize()
  view.requestResolution(1)
  assert.equal(view.resizing, false)
  view.requestResolution(.7)
  view.requestResolution(.8)
  assert.equal(view.resizing, true)
  assert.equal(pending.length, 1)
  view.requestResolution(1)
  assert.equal(view.resizing, false)
  view.requestResolution(.6)
  pending.shift()(true)
  await Promise.resolve()
  assert.equal(view.resizing, true)
  assert.deepEqual(view.buffers, [])
  pending.shift()(false) // A timeout or context loss must also release the walk.
  await Promise.resolve()
  assert.equal(view.resizing, false)
  view.draw({ mode: 'walk' })
  assert.deepEqual(view.buffers, [1.5 * .6])
})

test('a device without a desktop completion check keeps the immediate slider change', t => {
  for (const options of [{ small: true }, { software: true }]) {
    const view = display(t, options)
    view.resize()
    view.requestResolution(.75)
    assert.equal(view.resizing, false)
    assert.deepEqual(view.buffers, [(options.software ? .55 : 1.5) * .75])
  }
})

test('the opening lens uses the saved scale without clearing the canvas a second time', t => {
  for (const options of [{}, { small: true }, { software: true }]) {
    const view = display(t, { ...options, resolution: .8 })
    const scale = (options.software ? .55 : 1.5) * .8
    view.resize()
    view.resize(.8)
    assert.deepEqual(view.buffers, [])
    assert.deepEqual(view.pixels, { width: Math.floor(800 * scale), height: Math.floor(600 * scale) })
    globalThis.innerHeight = 640
    view.resize()
    view.resize()
    assert.deepEqual(view.buffers, [scale])
    assert.equal(view.pixels.height, Math.floor(640 * scale))
  }
})

test('software rendering keeps its fixed pixel ratio without a frame counter', t => {
  const view = display(t, { software: true })
  view.resize()
  for (let i = 0; i < 120; i++) view.draw({ mode: 'walk', x: i / 4, z: 0, yaw: i, pitch: 0 })
  assert.equal(view.counting, false)
  assert.deepEqual(view.sizes, [])
  assert.deepEqual(view.pixels, { width: 440, height: 330 })
})

test('repeated turns change the desktop viewport without reallocating the canvas', t => {
  const view = display(t, { ratio: 1.25 })
  globalThis.innerWidth = 853
  globalThis.innerHeight = 479
  view.resize()
  const state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
  view.draw(state)
  const { width, height, style } = view.canvas
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 16; j++) {
      state.yaw += .1
      view.draw(state)
    }
    assert.deepEqual(view.pixels, { width: 959, height: 538 })
    assert.equal(style.transformOrigin, 'bottom left')
    assert.equal(style.transform, `scale(${width / 959}, ${height / 538})`)
    // A successful trial allows another one on the very next turn.
    for (let j = 0; j < 19; j++) {
      state.yaw += .1
      view.draw(state, 24)
    }
    view.draw(state, 500)
    assert.deepEqual(view.pixels, { width, height })
    assert.equal(style.transform, '')
  }
  assert.deepEqual(view.buffers, [1.25])
  globalThis.innerWidth = 1024
  view.resize()
  assert.equal(view.canvas.width, 1280)
  assert.equal(view.pixels.width, 1280)
})

test('small touch screens continue to save memory by shrinking the drawing buffer', t => {
  const view = display(t, { small: true })
  for (let i = 0; i <= 16; i++) view.draw({ mode: 'walk', x: i / 4, z: 0, yaw: 0, pitch: 0 })
  assert.deepEqual(view.buffers, [1.35])
  assert.deepEqual(view.pixels, { width: 1080, height: 810 })
})

test('only known software renderers drop multisampling and the probe is released first', () => {
  for (const [name, antialias] of [
    ['ANGLE (Mesa, llvmpipe)', false], ['SwiftShader', false],
    ['ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)', false],
    ['softpipe', false], ['Mesa Lavapipe', false], ['Software Rasterizer', false],
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 Direct3D11, D3D11)', true],
    ['ANGLE (Intel, Intel Iris Xe Graphics, D3D11)', true], ['AMD Radeon', true],
    ['', true], [null, true],
  ]) {
    let released = false
    const probe = { getContext(type, options) {
      assert.deepEqual([this.width, this.height, type, options.powerPreference], [1, 1, 'webgl2', 'high-performance'])
      return name === null ? null : {
        getExtension(key) {
          if (key === 'WEBGL_lose_context') return { loseContext() { released = true } }
          return name && { UNMASKED_RENDERER_WEBGL: 1 }
        },
        getParameter: () => name,
      }
    } }
    const context = {}
    const canvas = {
      ownerDocument: { createElement: () => probe },
      getContext(type, options) {
        assert.equal(released, name !== null)
        assert.equal(type, 'webgl2')
        assert.deepEqual(options, { powerPreference: 'high-performance', antialias })
        return context
      },
    }
    assert.equal(worldContext(canvas), context)
  }
})

test('a brief slowdown when reversing still counts as one fast turn', t => {
  for (const [ticks, gap, trial] of [[1, 33.34, true], [2, 33.34, false], [1, 110, false]]) {
    const view = display(t), state = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
    view.draw(state)
    let direction = 1
    for (let i = 1; i <= 28; i++) {
      if (i % 12 === 8) direction *= -1
      const slow = i % 12 >= 8 && i % 12 < 8 + ticks
      state.yaw += direction * (slow ? .005 : .1)
      view.draw(state, slow ? gap : 33.34)
      if (i === 16) assert.deepEqual(view.sizes, trial ? [1.35] : [])
    }
    if (trial) assert.deepEqual(view.sizes, [1.35, 1.5], 'a fixed frame cap still restores sharpness')
  }
})

test('only an overloaded software walk caps the drawing buffer and respects a lower user setting', t => {
  const view = display(t, { software: true, small: true })
  view.resize()
  const walk = { mode: 'walk' }
  for (let i = 0; i < 20; i++) view.draw({ ...walk, yaw: i }, 70, true)
  assert.deepEqual(view.buffers, [.42])
  assert.deepEqual(view.pixels, { width: 336, height: 252 })
  view.draw({ mode: 'aerial' }, 70, true)
  view.draw(walk, 70, true)
  view.draw(walk)
  assert.deepEqual(view.buffers, [.42, .55, .42, .55])
  view.resize(.6)
  view.draw(walk, 70, true)
  view.draw(walk)
  assert.deepEqual(view.buffers.slice(4), [.55 * .6])
})

test('only a pending change in walk resolution needs another loading picture', t => {
  const walk = { mode: 'walk' }
  const view = display(t, { software: true, small: true })
  view.resize()
  assert.equal(view.willShrink(walk, false), false)
  assert.equal(view.willShrink({ mode: 'map' }, true), false)
  assert.equal(view.willShrink({ mode: 'aerial' }, true), false)
  assert.equal(view.willShrink({ ...walk, target: {} }, true), false)
  assert.equal(view.willShrink(walk, true), true)
  assert.deepEqual(view.buffers, [], 'asking must not clear the loading picture')
  view.draw(walk, 700, true)
  assert.equal(view.willShrink(walk, true), false)
  view.draw(walk, 700, true)
  assert.deepEqual(view.buffers, [.42], 'the first key can use the same canvas')
  view.draw(walk)
  view.resize(.75)
  assert.equal(view.willShrink(walk, true), false, 'respect a lower display setting')
  assert.equal(display(t).willShrink(walk, true), false, 'desktop graphics')
  assert.equal(display(t, { small: true }).willShrink(walk, true), false, 'touch graphics')
})

test('confirmed overload keeps one picture in flight through a small first step or turn', t => {
  for (const [change, ms, expected] of [
    [{ x: 2.1 }, 400, true], [{ pitch: .1 }, 34, true], [{ yaw: .2 }, 1200, true],
    [{ x: 4 }, 400, false], [{ z: 3.2 }, 10000, false], [{ mode: 'map' }, 600, false],
    [{ target: { x: 2, z: 3 } }, 600, false],
  ]) {
    const view = display(t)
    const s = { mode: 'walk', x: 2, z: 3, yaw: 0, pitch: 0 }
    view.draw(s)
    for (let i = 0; i < 3; i++) view.draw(s, 600)
    assert.ok(view.slowAtRest)
    assert.equal(view.slow, false)
    view.idle(16)
    view.draw({ ...s, ...change }, ms, true)
    assert.equal(view.slowAtRest, false)
    assert.equal(view.slow, expected)
    assert.equal(view.keepLimit, expected)
    view.draw({ ...s, ...change }, 16, false)
    assert.equal(view.keepLimit, false, 'release the limit as soon as the draw times recover')
  }
})

test('a confirmed desktop backlog counts time waiting for a picture during turns', t => {
  for (const gap of [999, 1000]) {
    const view = display(t, { ratio: 1 })
    const s = { mode: 'walk', x: 1, z: 0, yaw: 0, pitch: 0 }
    view.draw(s)
    for (let i = 0; i < 3; i++) view.draw(s, 700)
    assert.equal(view.slowAtRest, true)
    view.draw(s, 1200, true)
    assert.deepEqual(view.sizes, [], 'full detail at rest')
    const first = gap >= 1000 ? 1 : 5
    for (let i = 0; i < first; i++) {
      view.idle(16)
      s.yaw += i % 2 ? -.1 : .1
      view.draw(s, gap - 16, true)
      assert.ok(view.keepLimit)
      assert.deepEqual(view.sizes, i + 1 === first ? [.7] : [])
    }
    view.draw(s, 900, true)
    assert.equal(view.keepLimit, true)
    assert.deepEqual(view.sizes, [.7, 1], 'restore full detail on stopping')
    assert.deepEqual(view.buffers, [])
  }
})

test('keep a confirmed queue limit across a pause and a reversal only until recovery', t => {
  const s = { mode: 'walk', x: 1, z: 0, yaw: 0, pitch: 0 }
  for (const [change, gap, heavy] of [
    [{ x: 2 }, 33, false], [{ z: 2 }, 400, true], [{ mode: 'map' }, 300, true], [{}, 10000, true],
  ]) {
    const view = display(t)
    for (let i = 0; i < 4; i++) view.draw(s, 700)
    for (const x of [1.2, 1.5, 1.5, 1.3]) {
      view.draw({ ...s, x }, 600, true)
      assert.equal(view.keepLimit, true)
    }
    view.draw({ ...s, ...change }, gap, heavy)
    assert.equal(view.keepLimit, false)
  }
})
