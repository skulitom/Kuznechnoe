import assert from 'node:assert/strict'
import test from 'node:test'
import { gameLoop, catchUp } from '../src/gameLoop.js'

function setup(beforeStart, paused) {
  const s = { climb: true, arms: 8 }
  const friends = { others: [{}], schedulesBlasts: true }
  const events = []
  const browser = {
    now: 500,
    performance: { now: () => browser.now },
    document: { hidden: false },
    requestAnimationFrame(frame) { this.frame = frame },
    setInterval(background, ms) {
      assert.equal(ms, 1000)
      this.background = background
    },
  }
  const loop = gameLoop({
    s, friends, paused,
    update(dt, time, stamp) {
      events.push(['step', dt, time, stamp])
      s.arms -= dt
    },
    skipDraw: stamp => stamp === 510,
    draw: (time, force = false) => events.push(['draw', time, force]),
  }, browser)
  beforeStart?.(loop)
  loop.start()
  return { browser, events, s, friends, loop }
}

test('the main menu freezes a solo game without advancing the clock on resume', () => {
  let paused = false
  const { browser, events, loop } = setup(null, () => paused)
  paused = true
  browser.frame(1234)
  loop.advance(1000)
  browser.document.hidden = true
  browser.now = 2300
  browser.background()
  browser.document.hidden = false
  browser.frame(2440)
  paused = false
  browser.frame(2450)
  assert.deepEqual(events, [
    ['step', 0, 500, undefined], ['draw', 500, false],
    ['step', .01, 510, undefined], ['draw', 510, false],
  ])
})

test('covered frames still update, slow and early frames use bounded deltas', () => {
  const { browser, events, loop } = setup()
  browser.frame(510)
  browser.frame(800)
  browser.frame(790)
  loop.draw()
  assert.deepEqual(events, [
    ['step', 0, 500, undefined], ['draw', 500, false],
    ['step', .01, 510, undefined],
    ['step', .1, 610, undefined], ['draw', 610, false],
    ['step', 0, 610, undefined], ['draw', 610, false], ['draw', 610, false],
  ])
})

test('advancing uses equal small steps and one forced paint, then resumes on the wall clock', () => {
  const { browser, events, loop } = setup()
  browser.now = 800
  loop.advance(48)
  loop.advance(0)
  browser.frame(810)
  assert.deepEqual(events.slice(2), [
    ['step', .016, 516, undefined], ['step', .016, 532, undefined], ['step', .016, 548, undefined],
    ['draw', 548, true], ['step', 0, 548, undefined], ['draw', 548, true],
    ['step', .01, 558, undefined], ['draw', 558, false],
  ])
})

test('only a hidden host with guests catches up, preserving the climber’s grip', () => {
  const { browser, s, friends, events } = setup()
  browser.now = 700
  browser.background()
  browser.document.hidden = true
  friends.schedulesBlasts = false
  browser.background()
  friends.schedulesBlasts = true
  friends.others = []
  browser.now = 1000
  browser.background()
  friends.others = [{}]
  browser.now = 1234
  browser.background()
  assert.equal(s.arms, 8)
  assert.deepEqual(events.slice(2), [
    ['step', .1, 600, 1100], ['step', .1, 700, 1200], ['step', .034, 734, 1234],
  ])
  browser.document.hidden = false
  browser.frame(1240)
  assert.deepEqual(events.slice(-2), [['step', .006, 740, undefined], ['draw', 740, false]])
})

test('catch-up takes ten steps per second and skips all but the latest minute', () => {
  for (const [gap, count] of [[1000, 10], [90000, 600]]) {
    const stamps = []
    catchUp(0, gap, (dt, stamp) => {
      assert.equal(dt, .1)
      stamps.push(stamp)
    })
    assert.equal(stamps.length, count)
    assert.equal(stamps[0], gap - count * 100 + 100)
    assert.equal(stamps.at(-1), gap)
  }
})

test('the first live tick adds no time after a manual step during loading', () => {
  const { events } = setup(loop => loop.advance(160))
  assert.deepEqual(events.slice(-3), [
    ['draw', 660, true], ['step', 0, 660, undefined], ['draw', 660, false],
  ])
})

test('a primed bedroom waits for control before making another frame or advancing time', () => {
  let now = 200, next, watch
  const events = []
  const loop = gameLoop({
    s: {}, friends: { others: [] },
    update: (dt, time) => events.push(['step', dt, time]),
    draw: time => events.push(['draw', time]),
    skipDraw: () => false,
  }, {
    performance: { now: () => now },
    requestAnimationFrame(callback) { next = callback },
    setInterval(callback) { watch = callback },
  })
  loop.prime()
  assert.deepEqual(events, [['step', 0, 200], ['draw', 200]])
  assert.equal(next, undefined)
  assert.equal(watch, undefined)
  now = 17400
  loop.draw()
  // The last loading picture can trigger a change of resolution.
  now = 18200
  loop.draw()
  loop.start()
  assert.deepEqual(events.slice(2), [['draw', 200], ['draw', 200]])
  assert.ok(watch)
  next(18216)
  assert.deepEqual(events.slice(4), [['step', .016, 216], ['draw', 216]])
})
