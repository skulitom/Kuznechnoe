import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { afterStorm, sky } from '../src/sky.js'
import { atmosphere, skyUpdates } from '../src/atmosphere.js'

test('a summer storm, then the sun through the last droplets and a soft fade', () => {
  const s = { season: 1, timeOfDay: 'morning', weather: 'clear' }
  assert.equal(afterStorm(s, 5), false)
  s.weather = 'thunderstorm'
  assert.equal(afterStorm(s, 5), false)
  s.weather = 'rain'
  assert.equal(afterStorm(s, 10), false)
  s.weather = 'clear'
  assert.ok(afterStorm(s, 1))
  assert.ok(s.rainbow > 0 && s.rainbow < 1)
  afterStorm(s, 4)
  assert.equal(s.rainbow, 1)
  afterStorm(s, 87)
  assert.equal(s.rainbow, .5)
  assert.ok(afterStorm(s, 19))
  assert.equal(s.rainbow, 0)
  assert.ok(!afterStorm(s, 1))
})

test('night, snow and a season change close the window for a bow', () => {
  for (const change of [{ timeOfDay: 'night' }, { season: 3 }, { weather: 'snow' }]) {
    const s = { season: 1, timeOfDay: 'evening', weather: 'thunderstorm' }
    afterStorm(s, .2)
    Object.assign(s, change)
    afterStorm(s, .2)
    Object.assign(s, { season: 1, timeOfDay: 'daytime', weather: 'clear' })
    afterStorm(s, 5)
    assert.equal(s.rainbow, 0)
  }
})

test('the sky and lake both follow the bow, without continuously redrawing still reflections', () => {
  const climate = atmosphere()
  const dome = sky(new T.Scene(), { value: 0 }, { value: new T.Vector3() }, climate)
  assert.equal(dome.material.uniforms.rainbow, climate.rainbow)
  assert.equal(dome.material.uniforms.sunDisk, climate.sunDisk)
  assert.match(dome.material.fragmentShader, /dot\(d,-sunDisk\)/)
  assert.match(dome.material.fragmentShader, /rainbow\*\(1\.-twilight\.x\)/)
  let changes = 0
  const update = skyUpdates({ refresh() {}, relight() { changes++ } }, {})
  const state = { season: 1, weather: 'clear', timeOfDay: 'evening', rainbow: 0 }
  update(state, 0)
  state.rainbow = .75
  update(state, 0)
  update(state, 0)
  assert.equal(changes, 1)
})
