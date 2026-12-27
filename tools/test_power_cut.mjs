// In a thunderstorm the power fails across the whole town, and comes back.
import assert from 'node:assert/strict'
import test from 'node:test'
import { DataUtils, MeshBasicMaterial, Group, Mesh, Scene, ShaderLib, ShaderMaterial } from 'three'
import { atmosphere, outdoorMaterials, roomLight } from '../src/atmosphere.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { lampNames, lampOn, switchedOn, toggleLamp } from '../src/flatLamps.js'
import { flatLight, tiles } from '../src/flatLight.js'
import { flames } from '../src/candles.js'
import { doorWatch } from '../src/doorAudio.js'
import { candlesLit, failing, mains, powerCut, powered, roomLevel } from '../src/powerCut.js'
import { lamplit, roomLamps } from '../src/roomLamps.js'
import { powerHouse } from '../src/powerHousePlan.js'
import { lamplight } from '../src/shopKit.js'
import { shopPosition } from '../src/marketPlan.js'
import { humMap } from '../src/townHums.js'
import { aboard, datum } from '../src/stationPlan.js'
import { readTown } from './townData.mjs'

const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// Somewhere inside the train at the station.
function aboardAt() {
  for (let x = 600; x < 1100; x += 3) for (let z = 900; z < 1300; z++) if (aboard(x, z)) return [x, z]
}
const storm = more => ({ weather: 'thunderstorm', season: 2, timeOfDay: 'night', ...more })
// A storm in which lightning strikes every twenty seconds.
function weather(cut, state, seconds, each = () => {}) {
  for (let t = 0; t < seconds; t += 0.05) {
    if (Math.floor(t / 20) !== Math.floor((t + 0.05) / 20)) cut.struck()
    cut.step(0.05)
    each(t)
  }
}

test('now and then a storm takes the power for a good while, and nothing else does', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const state = storm(), told = [], cut = powerCut({ state, send: (...said) => told.push(said), random: dice(seed * 77) })
    const dark = []
    let last = true, since = 0
    weather(cut, state, 1800, t => {
      if (powered(state) === last) return
      last = !last
      if (last) dark.push([since, t - since])
      else since = t
    })
    const long = dark.filter(([, length]) => length > 5)
    assert.ok(long.length >= 2 && long.length <= 4, `${long.length} times in half an hour`)
    assert.ok(long[0][0] > 55 && long[0][0] < 130, `first after ${long[0][0]} s`)
    for (const [, length] of long) assert.ok(length > 355 && length < 605, `${length} s`)
    // Everybody hears when it goes and when it is back.
    assert.ok(told.every(([left], i) => (i % 2 ? left === 0 : left >= 360 && left <= 999)), JSON.stringify(told))
  }
  const state = storm({ weather: 'rain' }), cut = powerCut({ state, send: assert.fail, random: dice(5) })
  for (let i = 0; i < 4000; i++) cut.step(0.1)
  assert.equal(mains(state), 1)
})

test('the lamps dip once and never flicker, and with reduced motion they only fade', () => {
  for (const reduced of [false, true]) {
    let falls = 0, down = false, before = 1
    for (let age = 0; age < 3; age += 0.01) {
      const now = failing(age, reduced)
      assert.ok(now >= 0 && now <= 1 && Math.abs(now - before) < 0.12)
      if (now < before - 1e-9 && !down) falls++
      if (now !== before) down = now < before
      before = now
    }
    assert.equal(falls, reduced ? 1 : 2)
    assert.equal(before, 0)
  }
})

test('friends lose the power with the host, get it back with the host, or by themselves if the host has gone', () => {
  const hosting = storm(), guest = storm(), late = storm(), friends = []
  const host = powerCut({ state: hosting, send: (...said) => friends.forEach(f => f.receive(...said)), random: dice(9) })
  friends.push(powerCut({ state: guest, send: assert.fail }))
  weather(host, hosting, 400, () => {
    friends[0].step(0.05)
    if (!host.now || late.joined) return
    if (host.now[1] < 20) return
    late.joined = true
    friends.push(powerCut({ state: late, send: assert.fail }))
    friends[1].receive(...host.now)
    friends[1].step(0.01)
    assert.equal(mains(late), 0, 'dark at once for somebody who joins in the dark')
  })
  assert.ok(late.joined)
  assert.ok(Math.abs(mains(guest) - mains(hosting)) < 0.1)
  const alone = storm(), cut = powerCut({ state: alone, send: assert.fail })
  cut.receive(60, 0)
  for (let i = 0; i < 900; i++) cut.step(0.05)
  assert.ok(!powered(alone))
  for (let i = 0; i < 600; i++) cut.step(0.05)
  assert.ok(powered(alone))
  // Better weather brings it back at once.
  cut.receive(60, 5)
  cut.step(0.05)
  assert.ok(!powered(alone))
  alone.weather = 'clear'
  for (let i = 0; i < 20; i++) cut.step(0.05)
  assert.equal(mains(alone), 1)
  assert.equal(cut.now, null)
})

test('one after another a few candles appear in the windows of the town, and they go when the power is back', () => {
  const state = storm(), cut = powerCut({ state, send: () => {} })
  cut.receive(400, 0)
  const seen = []
  let changes = 0
  for (let t = 0; t < 405; t += 0.05) {
    const before = state.candles
    const said = cut.step(0.05)
    if (t > 5 && state.candles !== before) { assert.ok(said, 'the picture is drawn again'); changes++ }
    if (Math.abs(t % 10) < 0.05) seen.push(candlesLit(state))
  }
  assert.equal(seen[1], 0); assert.equal(seen.at(-3), 1); assert.ok(changes > 10 && changes < 60)
  assert.ok(seen.slice(0, -2).every((v, i) => !i || v >= seen[i - 1]))
  for (let i = 0; i < 40; i++) cut.step(0.05)
  assert.equal(candlesLit(state), 0)
})

test('candles burn without power, light their room softly and are shared like lamps', () => {
  assert.equal(flames.length, 3)
  const light = flatLight(), s = storm({ mains: 0 }), level = name => { const { x, y, w, h } = tiles[name], d = light.map.image.data; let sum = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) sum += DataUtils.fromHalfFloat(d[4 * ((y + j) * 128 + x + i)]); return sum / w / h }
  light.update(s)
  const dark = level('kitchen')
  toggleLamp(s, 'candleKitchen')
  assert.ok(lampOn(s, 'candleKitchen'))
  assert.equal(light.update(s), true)
  assert.ok(level('kitchen') > dark + 0.07 && level('kitchen') < 0.4, `${dark} ${level('kitchen')}`)
  s.mains = 1
  assert.ok(lampOn(s, 'candleKitchen'), 'nobody blows it out when the power is back')
  // A match and a breath, not the click of a switch.
  const watch = doorWatch(), other = storm()
  watch(other); toggleLamp(other, 'candleLounge')
  assert.deepEqual(watch(other), [{ kind: 'candle', move: 'open' }])
  toggleLamp(other, 'candleLounge')
  assert.deepEqual(watch(other).map(e => [e.kind, e.move]).at(-1), ['candle', 'shut'])
})

test('without power no lamp burns, and a switch that was turned meanwhile counts afterwards', () => {
  const s = storm({ mains: 0 })
  assert.ok(lampNames.every(name => !lampOn(s, name)))
  assert.ok(switchedOn(s, 'kitchen'))
  toggleLamp(s, 'kitchen')
  s.mains = 1
  assert.ok(!lampOn(s, 'kitchen') && lampOn(s, 'living'))
  assert.equal(lamplight(storm({ mains: 0 })), 0)
  assert.ok(lamplight(storm()) > 0.5)
  // The garland on the tree goes out as well, so in winter the lounge is as dark as the rest.
  const light = flatLight(), sum = () => light.map.image.data.reduce((a, v) => a + v, 0)
  light.update(storm({ season: 3, mains: 0 }))
  const dark = sum()
  light.update(storm({ season: 3 }))
  assert.ok(sum() > dark * 1.2)
})

test('shops go dark, and the substation keeps the weak lamp of its batteries', () => {
  const [x, z] = shopPosition(9, 9), night = storm()
  assert.equal(roomLight(night, x, 30, z), 1)
  assert.equal(roomLight({ ...night, mains: 0 }, x, 30, z), 0)
  const seat = aboardAt()
  assert.equal(roomLight({ ...night, mains: 0 }, seat[0], datum + 2, seat[1]), 1, 'a train has power of its own')
  const [u, w] = powerHouse.point(7.6, 2)
  const lit = roomLight(night, u, powerHouse.level + 1.6, w), weak = roomLight({ ...night, mains: 0 }, u, powerHouse.level + 1.6, w)
  assert.ok(lit === 1 && weak > 0.2 && weak < 0.5, `${lit} ${weak}`)
  // By day some light is left from the windows, at night hardly any.
  assert.equal(roomLevel(storm()), 1)
  assert.ok(roomLevel(storm({ mains: 0 })) < 0.05 && roomLevel(storm({ mains: 0, timeOfDay: 'daytime' })) > 0.3)
})

test('the hall and shops share one lamp level from their first draw through repeated storms', () => {
  const scene = new Scene(), climate = atmosphere(), renderer = {}, materials = outdoorMaterials(climate)
  const output = sceneOutput(renderer, materials.prepare, materials.variant)
  const lamps = roomLamps(climate.flashlight, output.prepare)
  function compile(material) {
    const shader = { ...ShaderLib.basic, uniforms: {} }
    material.onBeforeCompile(shader, renderer)
    return shader
  }
  const hall = lamplit(new Group()), wall = new MeshBasicMaterial()
  wall.userData.cabin = true
  const early = new Mesh(undefined, wall)
  hall.add(early)
  scene.add(hall)
  // The station hall can be compiled while the town is still being built.
  materials.outside(wall)
  output.prepare(wall)
  lamps.added(early)
  const station = compile(wall)
  output.attach(scene, lamps.added)
  const shop = lamplit(new Group()), goods = new MeshBasicMaterial(), detail = new MeshBasicMaterial()
  detail.onBeforeCompile = shader => { shader.uniforms.price = { value: 12 } }
  shop.add(new Mesh(undefined, goods), new Mesh(undefined, [goods, detail]))
  scene.add(shop)
  const stock = compile(goods)
  for (const shader of [station, stock, compile(detail)]) {
    assert.equal(shader.fragmentShader.match(/vec3 bareColor;/g).length, 1)
    assert.equal(shader.fragmentShader.match(/vec3 beamLight\(/g).length, 1)
    assert.match(shader.fragmentShader, /beamLight\(bareColor\)/)
    assert.match(shader.fragmentShader, /if \(toScreen\)/)
    assert.equal(shader.uniforms.flashlight, climate.flashlight)
    assert.equal(shader.uniforms.roomLamps, station.uniforms.roomLamps)
  }
  assert.notEqual(goods.customProgramCacheKey(), detail.customProgramCacheKey())
  assert.equal(compile(detail).uniforms.price.value, 12)
  const keys = () => [wall, goods, detail].map(m => [m.version, m.customProgramCacheKey()])
  const initial = keys()
  assert.equal(stock.uniforms.roomLamps.value, 1)
  for (let i = 0; i < 2; i++) {
    for (const state of [storm(), storm({ mains: .4 }), storm({ mains: 0 }), storm({ weather: 'clear' })]) {
      lamps.update(state)
      assert.equal(stock.uniforms.roomLamps.value, roomLevel(state))
      assert.deepEqual(keys(), initial)
    }
  }
  lamps.update(storm({ mains: 0 }))
  const more = new MeshBasicMaterial()
  shop.add(new Mesh(undefined, more))
  assert.equal(compile(more).uniforms.roomLamps, stock.uniforms.roomLamps)
  assert.ok(stock.uniforms.roomLamps.value < .05)
})

test('the street, substation, handheld things and custom shaders keep their own light', () => {
  const scene = new Scene(), shop = lamplit(new Group()), house = new Group()
  house.userData.lamplit = false
  const street = new MeshBasicMaterial(), own = new MeshBasicMaterial(), held = new MeshBasicMaterial()
  const late = new MeshBasicMaterial(), custom = new ShaderMaterial()
  held.userData.held = late.userData.late = true
  shop.add(house, new Mesh(undefined, [held, late, custom]))
  house.add(new Mesh(undefined, own))
  scene.add(shop, new Mesh(undefined, street))
  const output = sceneOutput({}), lamps = roomLamps({}, output.prepare)
  output.attach(scene, lamps.added)
  lamps.update(storm({ mains: 0 }))
  for (const material of [street, own, held, late, custom]) {
    const shader = { ...ShaderLib.basic, uniforms: {} }
    material.onBeforeCompile(shader)
    assert.ok(!shader.uniforms.roomLamps)
    assert.doesNotMatch(material.customProgramCacheKey(), /-lamps/)
  }
})

test('whatever hums falls silent, and the clocks tick on', () => {
  const town = readTown(), at = humMap(town)
  const [x, z] = powerHouse.point(5, 2), here = storm({ x, z, yaw: 0 })
  assert.ok(at(here).transformer > 0.1)
  const quiet = at({ ...here, mains: 0 })
  assert.equal(quiet.transformer + quiet.corona + quiet.fridge, 0)
  assert.ok(quiet.clock > 0)
})
