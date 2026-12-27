import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { atmosphere, lightScene, skyUpdates } from '../src/atmosphere.js'
import { skies } from '../src/conditions.js'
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

function outdoor() {
  const sky = atmosphere(), scene = { fog: new T.FogExp2() }
  const sun = new T.DirectionalLight(), ambient = new T.HemisphereLight()
  const camera = { position: new T.Vector3(0, 1.77, 0) }
  return s => {
    lightScene(sky, scene, sun, ambient, {}, s, camera, () => 0)
    const { sunRay, sunDisk, zenith, horizon, daylight, air, dusk, twilight, roomlight } = sky
    const channels = [sunRay, sunDisk, zenith, horizon, daylight, air, twilight, roomlight].flatMap(u => u.value.toArray())
    return [...channels, dusk.value, scene.fog.density, ...sun.color.toArray(), sun.intensity, ...ambient.color.toArray(), ambient.intensity]
  }
}

test('every weather and season meets its original four skies without a step at a story boundary', () => {
  const render = outdoor()
  for (let season = 0; season < 4; season++) for (const weather of skies) {
    let before = 'morning'
    for (const [hour, timeOfDay] of [[6, 'morning'], [11, 'daytime'], [17, 'evening'], [21, 'night']]) {
      const preset = { season, weather, timeOfDay, mode: 'walk' }
      const target = render(preset)
      const at = h => render({ ...story(h, season), weather, timeOfDay: h < hour ? before : timeOfDay })
      for (const h of [hour - .0001, hour, hour + .0001]) {
        const actual = at(h)
        assert.ok(target.every((v, i) => Math.abs(v - actual[i]) < 1e-6), [h, season, weather].join())
      }
      before = timeOfDay
    }
  }
})

test('the sun sinks in the west while the moon lights the ground and summer stays brighter', () => {
  const sky = atmosphere(), scene = { fog: new T.FogExp2() }, camera = { position: new T.Vector3(0, 1.77, 0) }
  const show = (hour, season) => {
    lightScene(sky, scene, new T.DirectionalLight(), new T.HemisphereLight(), {}, story(hour, season), camera, () => 0)
    assert.ok(Math.abs(sky.sunRay.value.length() - 1) < 1e-8)
    return sky.sunDisk.value.clone()
  }
  for (const season of [1, 3]) {
    const dawn = show(6, season), high = show(8.5, season), sunset = show(17, season)
    assert.ok(dawn.x > .8 && high.y > dawn.y && sunset.x < -.9)
    assert.ok(show(19.625, season).y < 0)
    assert.deepEqual(sky.twilight.value.toArray(), [.5, season === 1 ? .5 : 0])
    assert.ok(show(21, season).x < -.8 && sky.sunRay.value.y > .4)
  }
  const dark = sky.zenith.value.b
  show(21, 1)
  assert.ok(sky.zenith.value.b > 5 * dark)
})

test('a moving sky reuses shadow depths and reflections between small changes', () => {
  let mirrors = 0, fresh = 0, shadows = 0
  const update = skyUpdates({ relight: () => mirrors++, refresh: () => fresh++ }, {})
  const s = story(8)
  for (let i = 0; i < 600; i++) {
    s.watch.minutes += .02
    if (update(s, 0)) shadows++
  }
  assert.equal(fresh, 1)
  assert.ok(mirrors > 2 && mirrors < shadows && shadows < 40)
  assert.equal(update(s, 0), false)
})
