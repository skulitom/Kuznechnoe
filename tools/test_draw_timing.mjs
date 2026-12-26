import assert from 'node:assert/strict'
import test from 'node:test'
import { drawTiming } from '../src/drawTiming.js'
import { shopPosition } from '../src/marketPlan.js'

test('weather and renderer set the animation interval since the last paint', () => {
  const s = { mode: 'walk', weather: 'clear', x: 0, z: 0 }
  const world = { tv: {}, software: false, movingWindows: false }
  const timing = drawTiming(s, world, false)
  timing.drawn(500, false)
  function interval(ms) {
    assert.equal(timing.animationDue(500 + ms), false)
    assert.equal(timing.animationDue(501 + ms), true)
  }
  interval(65)
  s.mode = 'aerial'
  for (const weather of ['rain', 'thunderstorm', 'snow']) {
    s.weather = weather
    interval(28)
  }
  world.software = true
  interval(85)
  s.weather = 'clear'
  s.mode = 'walk'
  assert.equal(timing.animationDue(5000), false)
  world.movingWindows = true
  interval(100)
  s.mode = 'aerial'
  assert.equal(timing.animationDue(5000), false)
  world.movingWindows = false
  s.mode = 'walk'
  const [x, z] = shopPosition(5, 8)
  Object.assign(s, { x, z })
  interval(100)
})

test('reduced motion still allows TV frames, while weather leaves maps and photos alone', () => {
  const s = { mode: 'walk', weather: 'rain' }
  const world = { tv: {} }
  const calm = drawTiming(s, world, true)
  assert.equal(calm.animationDue(1000), false)
  world.tv.needsFrame = true
  assert.equal(calm.animationDue(20), false)
  assert.equal(calm.animationDue(21), true)
  world.software = true
  assert.equal(calm.animationDue(80), false)
  assert.equal(calm.animationDue(81), true)
  for (const mode of ['map', 'photo']) {
    s.mode = mode
    assert.equal(drawTiming(s, undefined, false).animationDue(1000), false)
  }
})

test('walk information waits for an unlocked walk and coalesces changes unless forced', () => {
  const s = { mode: 'map' }
  const timing = drawTiming(s)
  timing.drawn(10, true)
  assert.equal(timing.walkInfoDue(11, false), false)
  s.mode = 'walk'
  assert.equal(timing.walkInfoDue(12, true), false)
  assert.equal(timing.walkInfoDue(13, false), true)
  timing.drawn(100, true)
  timing.drawn(150, false)
  assert.equal(timing.walkInfoDue(263, false), false)
  assert.equal(timing.walkInfoDue(264, false), true)
  timing.forceWalkInfo()
  assert.equal(timing.walkInfoDue(264, false), true)
  timing.drawn(300, false)
  assert.equal(timing.walkInfoDue(600, false), false)
})

test('sketch ticks leave the label and wildlife clocks on the last scene paint', () => {
  const timing = drawTiming({ mode: 'map' })
  assert.equal(timing.lastFrame, 0)
  timing.drawn(200, true)
  assert.equal(timing.sketchDelta(200), .1)
  assert.equal(timing.sketchDelta(216), .016)
  assert.equal(timing.sketchDelta(215), 0)
  assert.equal(timing.lastFrame, 200)
  assert.equal(timing.labelsDue(600), false)
  assert.equal(timing.labelsDue(601), true)
})
