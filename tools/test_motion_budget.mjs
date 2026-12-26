import assert from 'node:assert/strict'
import test from 'node:test'
import { frameBudget } from '../src/frameBudget.js'
import { frameSizing } from '../src/worldRenderer.js'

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

function display(t, software = false) {
  let callback, now = 0
  const sizes = []
  const globals = { innerWidth: 800, innerHeight: 600, requestAnimationFrame: fn => { callback = fn } }
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key)
    globalThis[key] = value
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before)
      else delete globalThis[key]
    })
  }
  const renderer = { setDrawingBufferSize(width, height, ratio) { sizes.push(ratio) } }
  const camera = { updateProjectionMatrix() {} }
  const sizing = frameSizing({ renderer, camera, software, sharpest: () => 1.5 }, { refresh() {} })
  return {
    sizes,
    draw(state, ms = 33.34) {
      callback?.(now += ms)
      sizing.beginFrame(state)
    },
    resize: sizing.resize,
    get counting() { return !!callback },
  }
}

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

test('software rendering keeps its fixed pixel ratio without a frame counter', t => {
  const view = display(t, true)
  view.resize()
  for (let i = 0; i < 120; i++) view.draw({ mode: 'walk', x: i / 4, z: 0, yaw: i, pitch: 0 })
  assert.equal(view.counting, false)
  assert.deepEqual(view.sizes, [.55])
})
