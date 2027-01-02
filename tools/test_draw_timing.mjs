import assert from 'node:assert/strict'
import test from 'node:test'
import { drawTiming, openingView, softwareFrames } from '../src/drawTiming.js'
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

test('software draws coalesce until the latest fence clears, without holding the map or photos', async () => {
  const frames = softwareFrames()
  assert.equal(frames.busy('walk'), false)
  let signal, finish
  const first = new Promise(resolve => { signal = resolve })
  const last = new Promise(resolve => { finish = resolve })
  frames.sent(first)
  assert.equal(frames.busy('walk'), true)
  assert.equal(frames.busy('aerial'), true)
  assert.equal(frames.busy('map'), false)
  assert.equal(frames.busy('photo'), false)
  frames.sent(last)
  signal()
  await first
  assert.equal(frames.busy('walk'), true)
  assert.equal(frames.shown(), last)
  finish()
  await last
  assert.equal(frames.busy('walk'), false)
  frames.sent(Promise.reject(new Error('context lost')))
  await Promise.resolve()
  assert.equal(frames.busy('walk'), false)
})

test('lightweight reflections require sustained slow software draws and stay steady on recovery', async () => {
  let time = 0
  const frames = softwareFrames(() => time)
  async function draw(ms) {
    const done = Promise.resolve()
    frames.sent(done)
    time += ms
    await done
    return frames.slow
  }
  assert.equal(await draw(750), false)
  assert.equal(await draw(20), false)
  assert.equal(await draw(125), false)
  assert.equal(await draw(150), true)
  assert.equal(await draw(20), true)
})

test('software startup follows new uploads only while the camera settles', async () => {
  const memory = { geometries: 1, textures: 1 }
  const frames = softwareFrames()
  let ticks = 0, drawing = true, loading = true
  const browser = {
    document: { hidden: false },
    requestAnimationFrame(callback) {
      if (drawing) {
        const upload = Promise.resolve().then(() => { if (loading) memory.textures++ })
        frames.sent(upload)
      }
      callback(++ticks)
    },
  }
  await openingView(frames, memory, browser)
  assert.equal(ticks, 4, 'bounded even with a fresh texture every frame')
  assert.equal(memory.textures, 5)
  loading = false
  await openingView(frames, memory, browser)
  assert.equal(ticks, 5, 'one stable picture is enough')
  drawing = false
  await openingView(frames, memory, browser)
  assert.equal(ticks, 6, 'no forced picture while resting')
  browser.document.hidden = true
  await openingView(frames, memory, browser)
  assert.equal(ticks, 6, 'background tab')
})

test('one sky change can follow a pending view while rapid switches coalesce', async () => {
  const frames = softwareFrames()
  let first, second, last
  const day = new Promise(resolve => { first = resolve })
  const storm = new Promise(resolve => { second = resolve })
  const clear = new Promise(resolve => { last = resolve })
  frames.sent(day, 'clear')
  assert.ok(frames.busy('walk', 'clear'))
  assert.equal(frames.busy('walk', 'thunderstorm'), false)
  frames.sent(storm, 'thunderstorm')
  assert.ok(frames.busy('walk', 'clear'))
  assert.ok(frames.busy('aerial', 'rain'))
  first()
  await day
  assert.ok(frames.busy('walk', 'thunderstorm'))
  assert.equal(frames.busy('walk', 'clear'), false)
  frames.sent(clear, 'clear')
  assert.ok(frames.busy('walk', 'thunderstorm'))
  second()
  await storm
  assert.equal(frames.shown(), clear)
  last()
  await clear
  assert.equal(frames.busy('walk', 'clear'), false)
})

test('a jump may follow a pending street view, sharing one slot with a change of sky', async () => {
  const frames = softwareFrames(), here = { x: 20, z: -10 }
  let first, second
  const street = new Promise(resolve => { first = resolve })
  const station = new Promise(resolve => { second = resolve })
  const busy = (weather = 'clear') => frames.busy('walk', weather, here)
  frames.sent(street, 'clear', 100000, here)
  for (let i = 0; i <= 24; i++) {
    here.z = -10 + i
    assert.ok(busy())
  }
  here.x += 1
  assert.equal(busy(), false)
  assert.ok(frames.busy('aerial', 'clear', here))
  frames.sent(station, 'clear', 100000, here)
  here.x -= 250
  assert.ok(busy() && busy('thunderstorm'))
  first()
  await street
  assert.equal(busy(), false)
  here.x += 250
  assert.ok(busy())
  assert.equal(frames.shown(), station)
  second()
  await station
  assert.equal(busy(), false)
})

test('an idle software view paints the double only during a visible pass', () => {
  const s = { mode: 'walk', x: 0, z: 0, splintered: 30 }
  const world = { tv: {}, software: true, movingWindows: false }
  const view = drawTiming(s, world, false)
  assert.equal(view.animationDue(100), true)
  assert.equal(drawTiming(s, world, true).animationDue(100), false)
  s.splintered = 27
  assert.equal(view.animationDue(200), false)
  s.splintered = 18
  assert.equal(view.animationDue(300), true)
  s.seat = {}
  assert.equal(view.animationDue(400), false)
})

test('gesture frames stop after the last visible movement on a quiet walk', () => {
  const s = { mode: 'walk', weather: 'clear', x: 0, z: 0 }
  const world = { software: true, tv: {} }
  const view = drawTiming(s, world, false)
  for (const key of ['restGrip', 'friendMotion']) {
    view.drawn(100, false)
    assert.ok(!view.animationDue(2000))
    s[key] = true
    assert.ok(view.animationDue(2000))
    view.drawn(2000, false)
    assert.ok(!view.animationDue(2050) && view.animationDue(2105))
    s[key] = null
    assert.ok(view.animationDue(2050))
    view.drawn(2050, false)
    assert.ok(!view.animationDue(10000))
  }
  s.friendMotion = true
  assert.ok(!drawTiming(s, world, true).animationDue(10000))
})

test('software pressure ignores one stall, foreground passes and brief recoveries', async () => {
  let now = 0
  const frames = softwareFrames(() => now)
  async function submit(ms, triangles) {
    const done = Promise.resolve()
    frames.sent(done, 'clear', triangles)
    now += ms
    await done
    return frames.overloaded
  }
  assert.equal(await submit(1300), false)
  assert.equal(await submit(250), false)
  assert.equal(await submit(500), false)
  assert.equal(await submit(10, 6000), false)
  assert.equal(await submit(700), true)
  for (let i = 0; i < 15; i++) assert.equal(await submit(8, 6000), true)
  for (let i = 0; i < 7; i++) assert.equal(await submit(100), true)
  assert.equal(await submit(210), true)
  for (let i = 0; i < 7; i++) assert.equal(await submit(125), true)
  assert.equal(await submit(125), false)
})

test('on a slow street only the first window animation yields longer after a move or turn', async () => {
  let now = 0
  const frames = softwareFrames(() => now)
  const s = { mode: 'walk', weather: 'clear', x: 0, z: 0, yaw: 0, pitch: 0 }
  const world = { frames, software: true, tv: {}, movingWindows: true }
  const timing = drawTiming(s, world, false)
  async function draw() {
    timing.drawn(now, true)
    const done = Promise.resolve()
    frames.sent(done, s.weather, 100000, s)
    now += 600
    await done
  }
  await draw()
  for (const key of ['x', 'yaw', 'pitch']) {
    s[key]++
    await draw()
    now += 121
    assert.equal(timing.animationDue(now), false)
    assert.equal(frames.busy('walk', s.weather, s), false, 'input can draw now')
    now += 378
    assert.equal(frames.backgroundDue, false)
    now++
    assert.equal(frames.backgroundDue, true)
    await draw()
    now += 121
    assert.equal(timing.animationDue(now), true, 'idle animation keeps its normal interval')
  }
  s.z++
  await draw()
  now += 121
  world.movingStreet = true
  assert.equal(timing.animationDue(now), true, 'nearby movement gets the usual priority')
  world.movingStreet = false
  s.weather = 'rain'
  assert.equal(timing.animationDue(now), true)
})

test('after an overloaded draw the next tick is free for input before rain or the shop repaints', async () => {
  let now = 0
  const frames = softwareFrames(() => now)
  const [x, z] = shopPosition(5, 8)
  const state = { mode: 'walk', weather: 'thunderstorm', x, z }
  const world = { frames, tv: {}, software: true }
  const timing = drawTiming(state, world, false)
  async function draw(elapsed = 700) {
    timing.drawn(now, true)
    const done = Promise.resolve()
    frames.sent(done, state.weather)
    now += elapsed
    await done
  }
  await draw()
  assert.equal(timing.animationDue(now), true)
  for (const [weather, elapsed, gap] of [['thunderstorm', 700, 140], ['clear', 2200, 250]]) {
    state.weather = weather
    await draw(elapsed)
    assert.equal(timing.animationDue(now), false)
    assert.equal(frames.busy('walk', weather), false)
    world.tv.needsFrame = true
    assert.equal(timing.animationDue(now), true)
    world.tv.needsFrame = false
    now += gap - 1
    assert.equal(frames.deferBackground(62), true)
    assert.equal(frames.backgroundDue, false)
    now++
    assert.equal(frames.backgroundDue, true)
    assert.equal(timing.animationDue(now), true)
  }
})

test('a slow opening walk lets the player move before the first window animation', async () => {
  let now = 0
  const frames = softwareFrames(() => now)
  const state = { mode: 'walk', weather: 'clear', x: 0, z: 0 }
  const view = drawTiming(state, { frames, software: true, movingWindows: true, tv: {} }, false)
  async function draw(ms) {
    const done = Promise.resolve()
    frames.sent(done, 'clear')
    now += ms
    await done
  }
  await draw(650)
  frames.startWalk()
  assert.equal(view.animationDue(now), true, 'one long draw is not enough')
  await draw(700)
  now += 80
  frames.startWalk()
  now += 649
  assert.equal(view.animationDue(now), false)
  assert.equal(frames.backgroundDue, false)
  assert.equal(frames.busy('walk', 'clear'), false, 'the player can move')
  now++
  assert.equal(frames.backgroundDue, true, 'an idle window still animates')
  frames.startWalk()
  await draw(650)
  now += 130
  assert.equal(view.animationDue(now), true, 'the next draw restores normal timing')
})

test('only the first idle desktop animation yields to an overloaded opening', async () => {
  let now = 0
  const frames = softwareFrames(() => now), state = { mode: 'walk', weather: 'clear' }
  const view = drawTiming(state, { frames, software: false, tv: {} }, false)
  async function picture(ms, triangles) {
    const done = Promise.resolve(true)
    frames.sent(done, null, triangles)
    now += ms
    await done
  }
  await picture(1000, 100)
  await picture(900, 350000)
  frames.startWalk()
  assert.equal(view.animationDue(now), true, 'a small sample is not a second street')
  await picture(500, 350000)
  now += 50
  frames.startWalk()
  now += 649
  assert.equal(view.animationDue(now), false)
  assert.equal(frames.busy('walk', 'clear'), false)
  assert.equal(view.animationDue(++now), true)
  frames.startWalk()
  assert.equal(view.animationDue(now), false)
  const firstInput = picture(900, 350000)
  assert.equal(frames.opening, false, 'a player action used this slot')
  await firstInput
  assert.equal(view.animationDue(now), true, 'two slow gameplay pictures do not start it again')
})
