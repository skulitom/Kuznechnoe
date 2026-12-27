import assert from 'node:assert/strict'
import test from 'node:test'
import { daylightAt, lightLevel, skyClock } from '../src/daylight.js'
import { drawTiming } from '../src/drawTiming.js'
import { unlit } from '../src/powerCut.js'
import { lamplight } from '../src/shopKit.js'

const story = (hour, season = 1) => ({ mode: 'walk', season, watch: { day: 1, minutes: hour * 60 } })

test('the light follows fractional story minutes, even before a period packet arrives', () => {
  const state = story(8.5)
  state.timeOfDay = 'night'
  assert.equal(daylightAt(state).day, .5)
  const light = daylightAt(state)
  assert.equal(light, daylightAt(state))
  state.watch.minutes += .03
  assert.ok(daylightAt(state).day > light.day)
  for (const [hour, name] of [[6, 'morning'], [11, 'daytime'], [13, 'daytime'], [17, 'evening'], [21, 'whiteNight'], [24, 'whiteNight']]) {
    const sample = daylightAt(story(hour))
    assert.equal(sample.from, name)
    assert.equal(sample.to, name)
  }
  assert.equal(daylightAt(story(21, 3)).from, 'night')
  assert.equal(daylightAt({ season: 1, timeOfDay: 'evening' }).from, 'evening')
  assert.equal(daylightAt({ season: 1, timeOfDay: 'night' }).white, 1)
})

test('shop window light, signs and power overrides use the same twilight', () => {
  const s = story(19.625)
  assert.equal(daylightAt(s).night, .5)
  assert.equal(daylightAt(s).white, .5)
  assert.equal(lightLevel(s, { evening: 0, night: 1 }), .5)
  assert.ok(Math.abs(unlit(s) - .16) < 1e-8)
  assert.ok(Math.abs(lamplight(s) - .71) < 1e-8)
  s.mains = 0
  assert.equal(lamplight(s), 0)
})

test('guests ease between whole ticks without changing the clock or drifting when it stops', () => {
  const s = story(10), follow = skyClock()
  follow(s, .1, true)
  s.watch.minutes += 1.2
  follow(s, .5, true)
  assert.equal(s.skyMinutes, 600.6)
  assert.equal(s.watch.minutes, 601.2)
  follow(s, .5, true)
  assert.equal(s.skyMinutes, 601.2)
  follow(s, 9, true)
  assert.equal(s.skyMinutes, 601.2)
  s.watch.minutes += .1
  follow(s, .1, false)
  assert.equal(s.skyMinutes, s.watch.minutes)
})

test('a turn of the dial eases but sleep, reduced motion and a new day restore the right light immediately', () => {
  const s = story(7), follow = skyClock()
  follow(s, .1, false)
  s.watch.minutes = 1260
  follow(s, 1.5, false)
  assert.equal(s.skyMinutes, 840)
  assert.ok(s.skyShift)
  follow(s, 1.5, false)
  assert.equal(s.skyMinutes, 1260)
  assert.ok(!s.skyShift)
  s.watch.minutes = 360
  s.watch.day++
  follow(s, .1, false)
  assert.equal(s.skyMinutes, 360)
  s.watch.minutes = 1020
  follow(s, .1, false, true)
  assert.equal(s.skyMinutes, 1020)
})

test('idle software views paint advancing light sparingly and pause on a steady sky', () => {
  const s = story(8), world = { software: true, movingWindows: false, tv: {}, frames: { deferBackground: () => true } }
  for (const reduced of [false, true]) {
    s.watch.minutes = 480
    const timing = drawTiming(s, world, reduced)
    timing.drawn(0)
    assert.equal(timing.animationDue(600), false)
    s.watch.minutes++
    assert.equal(timing.animationDue(400), false)
    world.frames.overloaded = true
    assert.equal(timing.animationDue(600), false)
    world.frames.overloaded = false
    assert.equal(timing.animationDue(600), true)
    s.watch.minutes = 680
    timing.drawn(700)
    s.watch.minutes++
    assert.equal(timing.animationDue(1400), false)
  }
})
