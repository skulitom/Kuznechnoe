import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Color as SkyColor, Scene, Vector3 as SkyPosition } from 'three'
import { market } from '../src/novostroyekPlan.js'
import { axis, inShop } from '../src/marketPlan.js'
import { layers as natureLayers, natureMap, thunderSound } from '../src/ambience.js'
import { thunderstorm } from '../src/thunderstorm.js'
import { forks, lightningView } from '../src/lightning.js'
import { culvertInlet } from '../src/shoreline.js'
import { beachReeds } from '../src/shoreAccess.js'
import { stairPoint, halfWidth } from '../src/stairPlan.js'
import { flatDepth } from '../src/flatPlan.js'
import { shopPoint } from '../src/shopPlan.js'
import { bogLake } from '../src/volkovskoye.js'
import { events, periods, skies, readConditions, shareConditions, loadPreferences, readPreference, savePreference } from '../src/conditions.js'
import { atmosphere, lightScene } from '../src/atmosphere.js'
import { rocketStand } from '../src/sunPlan.js'
import { readTown } from './townData.mjs'

const town = readTown()

test('Walk nature sounds follow the shore, open streams and forest through the seasons', () => {
  const mix = natureMap(town)
  const at = (x, z, season = 1, yaw = 0) => mix({ x, z, yaw, season, overcast: false })
  const beach = at(-823, -1520)
  assert.ok(beach.shore > 0.34 && beach.shore > at(-823, -1540).shore)
  const marsh = at(274, -102)
  assert.ok(marsh.shore > 0.1 && marsh.shore < beach.shore * 0.5)
  assert.ok(marsh.reeds > 0.23 && at(266, -128).reeds > 0.21)
  assert.equal(beach.reeds, 0)
  for (const [p] of beachReeds) {
    assert.ok(at(...p).reeds > 0.16 && at(...p).shore > 0.36)
    assert.equal(at(...p, 3).reeds, 0)
  }
  const pipe = culvertInlet(town)
  const nearPipe = at(pipe.x, pipe.z)
  assert.ok(nearPipe.brook > 0.4 && nearPipe.shore > 0.35)
  // Listen from the buried end. The sound should come from the mouth.
  assert.ok(at(-687.7, -1444.8).brookPan < -0.3)
  assert.equal(at(pipe.x, pipe.z, 3).brook, 0)
  assert.ok(at(274, -102, 2).reeds > marsh.reeds)
  assert.equal(at(274, -102, 3).reeds, 0)
  const [, ring] = town.lakes.find(bogLake)
  assert.ok(at(...ring[0]).reeds > 0.2)
  const right = at(290, -105, 1, Math.PI).reedsPan
  assert.ok(right > 0 && Math.abs(at(290, -105).reedsPan + right) < 1e-6)
  assert.ok(at(344, 1).brook > 0.33)
  assert.equal(at(1094, 211).brook, 0)
  assert.ok(at(1094, 211).birds > at(1157, -154).birds)
  assert.ok(at(1094, 211, 0).birds > at(1094, 211, 2).birds)
  const ice = at(-823, -1520, 3)
  assert.equal(ice.birds + ice.shore + ice.brook, 0)
  assert.ok(ice.wind > 0)
  assert.equal(ice.snow, 1)
  for (const season of [0, 1, 2]) assert.equal(at(-823, -1520, season).snow, 0)
  for (const distance of [-3, 0, 1.5, 2.6]) assert.equal(at(...market.point(axis, distance), 3).snow, 0)
  assert.equal(at(...market.point(axis, 3.2), 3).snow, 1)
  const shop = at(...market.point(axis, -2))
  assert.equal(shop.wind + shop.birds + shop.shore + shop.brook, 0)
})

test('the reed bed and water stay continuous across the railway footbridge', () => {
  const mix = natureMap(town)
  const along = (t, yaw) => mix({ x: 278.8 - 10 * t, z: -105.2 + 2.1 * t, yaw, season: 1 })
  for (const yaw of [0, Math.PI / 2, Math.PI * 1.5]) {
    let last = along(0, yaw)
    for (let i = 1; i <= 100; i++) {
      const now = along(i / 100, yaw),
        reverse = along(i / 100, yaw + Math.PI)
      assert.ok(now.reeds > 0.22 && now.shore > 0.1)
      for (const field of ['shorePan', 'reedsPan']) {
        assert.ok(Math.abs(now[field] - last[field]) < 0.018)
        assert.ok(Math.abs(now[field] + reverse[field]) < 1e-6)
      }
      last = now
    }
  }
  assert.ok(along(0, 0).shorePan < -0.1 && along(1, 0).shorePan > 0.1)
})

test('water from both banks of the pond road stays balanced on the walk to the substation', () => {
  const mix = natureMap(town)
  const at = (x, yaw = -Math.PI / 2, season = 1) =>
    mix({ x, z: -119.9 + (x - 544) * 0.022, yaw, season })
  let last = at(540)
  for (let x = 540; x <= 584; x += 0.5) {
    const current = at(x)
    assert.ok(current.shore > 0.08 && current.shore <= 0.15 && current.reeds > 0.02)
    assert.ok(Math.abs(current.shorePan) < 0.11)
    assert.ok(Math.abs(current.shorePan - last.shorePan) < 0.04)
    assert.ok(Math.abs(current.shorePan + at(x, Math.PI / 2).shorePan) < 1e-6)
    last = current
  }
  assert.equal(at(562, 0, 3).shore + at(562, 0, 3).reeds, 0)
})

test('sound direction rotates with the listener and ignores culverts and imaginary closing segments', () => {
  const mix = natureMap({
    areas: [],
    lakes: [],
    streams: [
      [
        [0, 0],
        [0, 60],
        [60, 60],
      ],
      [
        [2, 0],
        [2, 50],
      ],
    ],
    waterways: [
      ['stream', false],
      ['stream', true],
    ],
  })
  const at = (x, yaw) => mix({ x, z: 30, yaw, season: 1 })
  assert.equal(at(30, 0).brook, 0)
  assert.ok(at(2, 0).brookPan < 0)
  assert.ok(at(2, Math.PI).brookPan > 0)
  assert.ok(at(2, 0).brook > at(12, 0).brook)
  assert.equal(at(18, 0).brook, 0)
  for (const name of ['shore', 'brook', 'birds', 'wind']) {
    const file = readFileSync('public/audio/' + name + '.mp3')
    assert.ok(file.length > 10000 && file.length < 1000000)
  }
})

test('copied walks reproduce all 192 environments regardless of the recipient’s saved choices', () => {
  const params = new URLSearchParams('season=winter&weather=rain&time=midnight&lang=ru')
  assert.deepEqual(readConditions(params), { season: 3, weather: 'rain', timeOfDay: 'daytime', event: 'none' })
  for (const event of events) for (let season = 0; season < 4; season++) for (const weather of skies) for (const timeOfDay of periods) {
    const choice = { season, weather, timeOfDay, event }
    shareConditions(params, choice)
    assert.deepEqual(readConditions(params, { season: 'winter', weather: 'snow', timeOfDay: 'night', event: 'new-year' }), choice)
    assert.equal(params.has('weather'), false)
    assert.equal(params.get('lang'), 'ru')
  }
  shareConditions(params, readConditions(new URLSearchParams('sky=bad&time=invalid')))
  assert.equal(params.get('season'), 'summer')
  assert.equal(params.get('sky'), 'clear')
  assert.equal(params.get('time'), 'daytime')
  assert.equal(readConditions(new URLSearchParams('sky=overcast')).weather, 'overcast')
})

function settingsBrowser() {
  const store = () => {
    const data = new Map()
    return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key) }
  }
  const location = new URL('https://example.test/Kuznechnoe/?other=1#walk=1,2,3')
  const history = { replaceState(_, title, url) { location.href = url.href } }
  return { localStorage: store(), sessionStorage: store(), location, history }
}

test('only explicit choices are remembered and editing a shared view survives refresh', () => {
  const browser = settingsBrowser()
  const start = { labels: true, season: 1, weather: 'clear', timeOfDay: 'daytime', event: 'none' }
  assert.deepEqual(loadPreferences(browser), start)
  const personal = { labels: false, season: 3, weather: 'snow', timeOfDay: 'night', event: 'new-year' }
  for (const [key, value] of Object.entries(personal)) savePreference(key, value, browser)
  assert.equal(browser.location.search, '?other=1')
  assert.deepEqual(loadPreferences(browser), personal)
  browser.location.search = '?other=1&weather=rain&time=bogus&season=spring'
  assert.deepEqual(loadPreferences(browser), { ...personal, weather: 'rain', season: 0 })
  savePreference('weather', 'mist', browser)
  assert.equal(browser.location.hash, '#walk=1,2,3')
  assert.equal(browser.location.searchParams.get('other'), '1')
  assert.equal(browser.location.searchParams.has('weather'), false)
  assert.deepEqual(loadPreferences(browser), { ...personal, season: 0, weather: 'mist' })
  browser.location.search = ''
  assert.deepEqual(loadPreferences(browser), { ...personal, weather: 'mist' })
  for (const [key, value] of Object.entries(start)) savePreference(key, value, browser)
  assert.deepEqual(loadPreferences(browser), start)
})

test('a failed settings write keeps the newer choice in this tab until the next successful save', () => {
  const browser = settingsBrowser(), other = { ...settingsBrowser(), localStorage: browser.localStorage }
  const before = { nature: 'on', labels: true, resolution: 1, name: 'A' }
  const chosen = { nature: 'off', labels: false, resolution: .6, name: 'Valentina' }
  for (const [key, value] of Object.entries(before)) savePreference(key, value, browser)
  const write = browser.localStorage.setItem
  browser.localStorage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
  for (const [key, value] of Object.entries(chosen)) {
    savePreference(key, value, browser)
    assert.equal(readPreference(key, browser), String(value))
    assert.equal(readPreference(key, other), String(before[key]))
  }
  assert.equal(loadPreferences(browser).labels, false)
  browser.localStorage.setItem = write
  for (const [key, value] of Object.entries(before)) {
    savePreference(key, value, browser)
    assert.equal(readPreference(key, browser), String(value))
    assert.equal(browser.sessionStorage.getItem('kuznechnoe.' + key), null)
    savePreference(key, chosen[key], other)
    assert.equal(readPreference(key, browser), String(chosen[key]))
  }
})

test('invalid preferences, disabled storage and standalone tab recovery are safe', () => {
  const browser = settingsBrowser()
  for (const k of ['season', 'weather', 'timeOfDay', 'labels', 'event']) browser.localStorage.setItem('kuznechnoe.' + k, 'bad')
  assert.deepEqual(loadPreferences(browser), { labels: true, season: 1, weather: 'clear', timeOfDay: 'daytime', event: 'none' })
  browser.location.href = 'file:///Friends.html'
  savePreference('season', 0, browser)
  savePreference('labels', false, browser)
  const blocked = { get() { throw new Error('Storage disabled') } }
  Object.defineProperty(browser, 'localStorage', blocked)
  assert.equal(loadPreferences(browser).season, 0)
  assert.equal(loadPreferences(browser).labels, false)
  Object.defineProperty(browser, 'sessionStorage', blocked)
  browser.location.href = 'https://example.test/#map'
  savePreference('timeOfDay', 'morning', browser)
  assert.equal(loadPreferences(browser).timeOfDay, 'morning')
  assert.equal(browser.location.hash, '#map')
  browser.history.replaceState = () => { throw new Error('No history access') }
  assert.doesNotThrow(() => savePreference('season', 2, browser))
})

test('morning and evening reverse the sun direction, mist clears above town and the shop stays dry', () => {
  const uniforms = atmosphere()
  const scene = { fog: { color: new SkyColor() } }
  const sun = { color: new SkyColor() }, ambient = { color: new SkyColor() }
  const camera = { position: new SkyPosition(0, 1.77, 0) }
  const cloudy = {}
  const show = (weather, timeOfDay = 'daytime', view = {}) =>
    lightScene(uniforms, scene, sun, ambient, cloudy, { weather, timeOfDay, ...view }, camera, () => 0)
  // The large map of the lamplight stays off the graphics card until the lamps are lit.
  const sheet = uniforms.streetMap.sheet = {}
  show('clear', 'daytime')
  show('clear', 'morning')
  assert.equal(uniforms.streetMap.value, null)
  assert.ok(uniforms.sunRay.value.x > 0.9)
  show('clear', 'evening')
  assert.equal(uniforms.streetMap.value, sheet)
  assert.ok(uniforms.sunRay.value.x < -0.9)
  show('rain', 'night')
  assert.equal(uniforms.air.value.z, 1)
  assert.equal(uniforms.air.value.w, 1)
  assert.equal(cloudy.value, 1)
  const rainLight = uniforms.daylight.value.b
  show('thunderstorm', 'night')
  assert.equal(uniforms.air.value.z, 1)
  assert.ok(uniforms.daylight.value.b < rainLight)
  const lightning = { x: 840, z: 110, strength: .9 }
  show('thunderstorm', 'night', { lightning })
  assert.ok(uniforms.daylight.value.b > rainLight)
  assert.equal(uniforms.lightning.value.w, .9)
  // The haze alone takes far hills into the sky on foot. Fog would leave them darker than it.
  show('clear', 'night', { mode: 'walk' })
  assert.equal(scene.fog.density, 0)
  show('clear', 'daytime', { mode: 'walk' })
  assert.ok(scene.fog.density > 0)
  show('clear', 'night', { mode: 'aerial', r: 700 })
  assert.ok(scene.fog.density > 0)
  show('mist')
  assert.equal(uniforms.lightning.value.w, 0)
  const near = uniforms.air.value.x
  assert.ok(near > 0.01)
  for (const r of [75, 230, 715, 882, 2100]) {
    show('mist', 'evening', { mode: 'aerial', r })
    const depth = uniforms.air.value.x * r
    assert.ok(Math.exp(-depth * (0.35 + depth)) > 0.6, 'town visible at orbit focus')
  }
  camera.position.y = 500
  show('mist')
  assert.ok(uniforms.air.value.x < near / 5)
  const [x,z] = market.point(axis, -4)
  assert.ok(inShop(x,z))
  camera.position.set(x,1.77,z)
  assert.equal(show('thunderstorm', 'night'), true)
  const beforeFlash = uniforms.daylight.value.clone()
  assert.equal(show('thunderstorm', 'night', { lightning }), true)
  assert.ok(uniforms.daylight.value.equals(beforeFlash))
  assert.equal(show('snow'), true)
  assert.equal(uniforms.air.value.x, 0)
  camera.position.y = 8
  assert.equal(show('snow'), false)
  show('clear')
  assert.equal(cloudy.value, 0)
  assert.equal(uniforms.air.value.length(), 0)
  assert.equal(sun.intensity, 2.72)
  assert.equal(ambient.intensity, 1.38)
})

test('all sixteen Walk presets have a distinct outdoor mix and stay quiet inside', () => {
  const mix = natureMap(town)
  const [x, z] = market.point(axis, -4)
  const balances = new Set()
  for (const season of [0, 1, 2, 3]) {
    for (const timeOfDay of ['morning', 'daytime', 'evening', 'night']) {
      const state = { season, timeOfDay, yaw: 0, weather: 'clear' }
      const outside = mix({ ...state, x: 274, z: -102 })
      const shop = mix({ ...state, x, z })
      for (const name of natureLayers) {
        assert.ok(outside[name] >= 0 && outside[name] <= 1, name)
        assert.equal(shop[name], 0, name)
      }
      balances.add(natureLayers.map((name) => outside[name]).join(','))
      assert.equal(outside.birds > 0, season !== 3 && (timeOfDay !== 'night' || season === 1))
      // One bird that stays awake on a light summer night, far from a chorus.
      if (timeOfDay === 'night') assert.ok(outside.birds < .4 * mix({ ...state, timeOfDay: 'evening', x: 274, z: -102 }).birds || season === 3)
      assert.equal(outside.owl > 0, timeOfDay === 'night' && season !== 3)
      assert.equal(outside.frost > 0, season === 3 && timeOfDay !== 'night')
      assert.equal(outside.leaves > 0, season === 2)
      assert.equal(outside.crickets > 0, season !== 3)
      assert.equal(outside.frogs > 0, season < 2)
    }
  }
  assert.equal(balances.size, 16)
})

test('dawn favours birds and warm evenings bring out crickets and frogs by the reeds', () => {
  const mix = natureMap(town)
  const at = (season, timeOfDay, overrides) =>
    mix({ x: 290, z: -105, yaw: 0, season, timeOfDay, weather: 'clear', ...overrides })
  const spring = at(0, 'evening')
  const summer = at(1, 'evening')
  assert.deepEqual(at(1), at(1, 'daytime'))
  assert.ok(at(0, 'morning').birds > at(0, 'daytime').birds && at(0, 'daytime').birds > spring.birds)
  assert.ok(summer.crickets > at(1, 'daytime').crickets && summer.crickets > spring.crickets)
  assert.ok(spring.frogs > summer.frogs && spring.frogs > at(0, 'daytime').frogs)
  assert.ok(spring.frogsPan < 0 && Math.abs(spring.frogsPan + at(0, 'evening', { yaw: Math.PI }).frogsPan) < 1e-6)
  assert.equal(at(0, 'evening', { x: 1094, z: 211 }).frogs, 0)
  assert.ok(at(1, 'evening', { weather: 'rain' }).crickets < summer.crickets)
  const flakes = at(0, 'evening', { weather: 'snow' })
  assert.equal(flakes.frogs + flakes.crickets, 0)
})

test('winter nights keep a gentle breeze and quieter footsteps in every weather', () => {
  const mix = natureMap(town)
  for (const weather of skies) {
    const state = { x: 1094, z: 211, yaw: 0, season: 3, weather, overcast: weather !== 'clear' }
    const day = mix({ ...state, timeOfDay: 'daytime' })
    const night = mix({ ...state, timeOfDay: 'night' })
    assert.ok(night.wind > 0 && night.wind < day.wind)
    assert.ok(night.snow > 0 && night.snow < day.snow)
    assert.equal(night.frost + night.owl, 0)
    assert.equal(night.rain, day.rain)
  }
})

test('night quiets birds, walls soften rain and winter alone controls snow contacts', () => {
  const mix = natureMap(town)
  const state = { x: 274, z: -102, yaw: 0, season: 1, weather: 'rain', timeOfDay: 'daytime' }
  const wet = mix(state)
  assert.ok(wet.rain > 0 && wet.birds > 0)
  assert.equal(mix({ ...state, timeOfDay: 'night' }).birds, 0)
  const flakes = mix({ ...state, weather: 'snow' })
  assert.equal(flakes.snow, 0)
  assert.equal(flakes.rain, 0)
  assert.ok(flakes.birds > wet.birds)
  assert.equal(mix({ ...state, season: 3 }).snow, 1)
  const storm = mix({ ...state, weather: 'thunderstorm' })
  assert.ok(storm.rain > wet.rain && storm.wind > wet.wind)
  for (const [x,z] of [market.point(axis, -4), shopPoint(rocketStand.x, -3.6),
    stairPoint(0, -flatDepth), stairPoint(halfWidth + 2, -flatDepth - 3)]) {
    for (const weather of ['rain', 'thunderstorm']) {
      const here = { ...state, weather, x, z }
      const inside = mix(here), roof = mix({ ...here, onRoof: true })
      assert.ok(inside.sheltered && !roof.sheltered)
      assert.ok(inside.rain > 0 && inside.rain < roof.rain * .5)
      assert.equal(inside.wind + inside.birds + inside.snow, 0)
    }
  }
})

test('an opening lightning sample is invisible and the first real strike reuses its buffers', () => {
  const scene = new Scene(), cold = new Scene(), light = { value: null }
  const show = lightningView(scene, light), direct = lightningView(cold, light)
  const sample = show.prepare()
  const { position, tangentDir, edge } = sample.geometry.attributes
  assert.ok(position.count && sample.geometry.index.count)
  assert.equal(sample.visible, false)
  assert.equal(show.prepare(), sample)
  assert.equal(light.value, null)
  for (const seed of [72, 361]) {
    const flash = { x: 801, z: -214, seed }
    show(flash)
    direct(flash)
    assert.equal(scene.children.length, 1)
    assert.equal(show.prepare(), sample)
    assert.ok(sample.visible)
    for (const [name, attribute] of Object.entries({ position, tangentDir, edge })) {
      assert.equal(sample.geometry.attributes[name], attribute)
      assert.deepEqual(attribute.array, cold.children[0].geometry.attributes[name].array)
    }
    assert.deepEqual(sample.geometry.index.array, cold.children[0].geometry.index.array)
    show(null)
    assert.equal(sample.visible, false)
  }
})

test('shared lightning has one peak, the same forks and independent sound travel times', () => {
  const state = { x: 0, z: 0, yaw: 0, weather: 'thunderstorm' }
  const guest = { ...state, z: -343 }
  const sent = [], heard = []
  const remote = thunderstorm({ state: guest, reduced: true, send: assert.fail, play: () => heard.push('guest') })
  const host = thunderstorm({ state, random: () => .5, play: () => heard.push('host'),
    send(strike) { sent.push(strike); remote.receive(strike) } })
  const strengths = []
  function advance(frames) {
    for (let i = 0; i < frames; i++) {
      host.step(.05, true)
      remote.step(.05, false)
      if (state.lightning) strengths.push(state.lightning.strength)
    }
  }
  advance(82)
  assert.equal(sent.length, 1)
  assert.equal(guest.lightning, undefined)
  assert.deepEqual(forks(state.lightning), forks(sent[0]))
  assert.ok(forks(sent[0]).length > 1)
  assert.ok(Math.abs(host.delay - remote.delay - 1) < .051)
  advance(35)
  assert.deepEqual(heard, ['guest'])
  assert.equal(state.lightning, null)
  assert.equal(strengths.filter((s, i) => s > (strengths[i - 1] ?? 0) && s > (strengths[i + 1] ?? 0)).length, 1)
  advance(30)
  assert.deepEqual(heard, ['guest', 'host'])
  advance(343)
  assert.equal(sent.length, 2)
  state.weather = guest.weather = 'rain'
  advance(500)
  assert.equal(sent.length, 2)
  assert.equal(host.delay, null)
  assert.equal(state.lightning, null)
  assert.equal(heard.length, 2)
})

test('thunder rolls decay to silence and leave headroom under the weather mix', () => {
  const context = { createBuffer: (_, n) => {
    const data = new Float32Array(n)
    return { getChannelData: () => data }
  } }
  const rms = a => Math.sqrt(a.reduce((sum, s) => sum + s*s, 0) / a.length)
  for (const seed of [0, 2319, 0xffffffff]) {
    const data = thunderSound(context, seed).getChannelData(0)
    assert.equal(Math.abs(data[0]) + Math.abs(data.at(-1)), 0)
    assert.ok(data.every(x => Math.abs(x) <= .16))
    assert.ok(rms(data.subarray(0, 24000)) > .02)
    assert.ok(rms(data.subarray(-24000)) < .006)
  }
})
