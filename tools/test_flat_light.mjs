import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { atmosphere, lightScene } from '../src/atmosphere.js'
import { doorWatch } from '../src/doorAudio.js'
import { lampGlow, lampInView, lampNames, lampOn, lamps, settleLamps, toggleLamp, usual } from '../src/flatLamps.js'
import { flatLight, flatLightGLSL, lights, share, sunInside, tiles } from '../src/flatLight.js'
import { flatBlocked, flatDepth, flatStep, roomAt, rooms } from '../src/flatPlan.js'
import { sharedDoors } from '../src/sharedDoors.js'
import { halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'

const from = T.DataUtils.fromHalfFloat, width = 128
const all = names => Object.fromEntries(names.map(name => [name, true]))
// Light at a point of a room: red, green, blue, and whether its lamp is on.
function at(light, room, x, d) {
  const { x: X, y: Y, w, h, area: [l, a, r, b] } = tiles[room]
  const i = Math.round((x - l) / (r - l) * (w - 1)), j = Math.round((d - a) / (b - a) * (h - 1))
  return Array.from({ length: 4 }, (_, k) => from(light.map.image.data[4 * ((Y + j) * width + X + i) + k]))
}
function mean(light, room) {
  const { x, y, w, h } = tiles[room]
  let sum = 0
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) sum += from(light.map.image.data[4 * ((y + j) * width + x + i) + 1])
  return sum / w / h
}

test('every room has its own part of the light map, and none overlap', () => {
  const taken = new Set(), { width: W, height: H } = flatLight().map.image
  for (const [name, { x, y, w, h, area }] of Object.entries(tiles)) {
    assert.ok(x + w <= W && y + h <= H, name)
    assert.ok(w > 1 && h > 1)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const at = (y + j) * W + x + i
      assert.ok(!taken.has(at), name)
      taken.add(at)
    }
    // The foyer shares the part of the hall it belongs to.
    if (name !== 'hall') assert.deepEqual(area, rooms[name])
  }
  for (const name of Object.keys(rooms)) if (name !== 'foyer') assert.ok(tiles[name], name)
})

test('lamps stay on where no daylight comes, and come on elsewhere after dark', () => {
  const summer = { season: 1, timeOfDay: 'daytime', weather: 'clear' }
  for (const name of ['hall', 'passage', 'toilet', 'bath']) assert.ok(usual(name, summer), name)
  for (const name of ['living', 'cactus', 'nyusha', 'computer', 'kitchen', 'homework', 'ring', 'desk']) assert.ok(!usual(name, summer), name)
  const evening = { ...summer, timeOfDay: 'evening' }
  assert.deepEqual(['living', 'kitchen', 'cactus', 'nyusha'].map(name => usual(name, evening)), [true, true, false, false])
  assert.ok(usual('cactus', { ...summer, timeOfDay: 'night' }))
  assert.ok(usual('nyusha', { ...summer, season: 3, timeOfDay: 'evening' }))
  assert.ok(!usual('nyusha', { ...summer, season: 3 }), 'a clear winter day is light enough')
  assert.ok(usual('nyusha', { season: 3, timeOfDay: 'daytime', weather: 'snow' }))
})

test('a switch only remembers what differs from the usual, until the hour changes it', () => {
  const s = { season: 1, timeOfDay: 'night', weather: 'clear' }
  assert.ok(lampOn(s, 'cactus'))
  assert.ok(toggleLamp(s, 'cactus'))
  assert.ok(!lampOn(s, 'cactus'))
  assert.equal(settleLamps(s), false)
  s.timeOfDay = 'daytime'
  assert.equal(settleLamps(s), true)
  assert.ok(!s.lamps.cactus && !lampOn(s, 'cactus'))
  assert.equal(settleLamps(s), false)
  // The hall is on at every hour, so switching it off outlasts the day.
  toggleLamp(s, 'hall')
  s.timeOfDay = 'evening'
  settleLamps(s)
  assert.ok(!lampOn(s, 'hall'))
  assert.equal(toggleLamp(s, 'cellar'), false)
})

test('light fills the room of its lamp and reaches others only through the doors', () => {
  const light = flatLight(), night = { season: 0, timeOfDay: 'night', weather: 'clear' }
  const big = lampNames.filter(name => !lamps[name].over)
  light.update({ ...night, lamps: all(big) })
  const dark = Object.fromEntries(Object.keys(tiles).map(name => [name, mean(light, name)]))
  for (const name in dark) assert.ok(dark[name] < 0.15, `${name} is dark: ${dark[name]}`)
  for (const name of big) {
    light.update({ ...night, lamps: all(big.filter(other => other !== name)) })
    const { room } = lamps[name], here = mean(light, room)
    assert.ok(here > 0.85, `${room} is lit: ${here}`)
    for (const other in dark) if (other !== room) assert.ok(mean(light, other) < here * 0.45, `${other} stays darker than ${room}`)
    for (const other in tiles) {
      const [, , , lit] = at(light, other, tiles[other].area[0], tiles[other].area[1])
      assert.equal(lit, +(other === room), 'and only its own bulbs shine')
    }
  }
  // From the hall, light falls into the lounge through its door, and hardly gets into the bathroom.
  light.update({ ...night, lamps: all(big.filter(name => name !== 'hall')) })
  assert.ok(mean(light, 'living') - dark.living > 2 * (mean(light, 'bath') - dark.bath))
  // Nothing comes through the shared wall of the kitchen and the study.
  light.update({ ...night, lamps: all(big.filter(name => name !== 'kitchen')) })
  assert.ok(at(light, 'computer', 3.3, -4.3)[1] < 0.2)
})

test('by day it is bright at the windows and dim at the back of the rooms', () => {
  const light = flatLight(), sky = { season: 1, timeOfDay: 'daytime', weather: 'clear', lamps: { hall: true } }
  light.update(sky)
  const near = at(light, 'living', 1.5, 7.9)[1], far = at(light, 'living', 1.5, 1.6)[1]
  assert.ok(near > 1 && far < near * 0.75 && far > 0.3, `${near} ${far}`)
  const clear = mean(light, 'computer')
  light.update({ ...sky, weather: 'rain' })
  assert.ok(mean(light, 'computer') < clear)
  light.update({ ...sky, timeOfDay: 'morning' })
  const [r, , b] = at(light, 'balcony', 5, 7.5)
  assert.ok(r > b, 'mornings are warm')
  light.update({ ...sky, season: 0, timeOfDay: 'night', lamps: all(['living']) })
  const [q, , c] = at(light, 'living', 1.5, 7.9)
  assert.ok(c > q, 'and nights are blue')
})

test('the map is drawn again only when something changes', () => {
  const light = flatLight(), s = { season: 1, timeOfDay: 'evening', weather: 'clear' }, ray = { x: -0.95, y: 0.16, z: 0.2 }
  assert.equal(light.update(s, ray), true)
  const { version } = light.map
  for (let i = 0; i < 5; i++) assert.equal(light.update(s, ray), false)
  assert.equal(light.map.version, version)
  toggleLamp(s, 'homework')
  assert.equal(light.update(s, ray), true)
  assert.equal(light.uniforms.flatPools.value.x, 1)
  assert.equal(light.update(s, { ...ray, x: -0.9 }), true, 'the sun has come round')
})

test('the story sun moves its patch every frame without repainting the flat every frame', () => {
  const light = flatLight(), ray = new T.Vector3(.6, .55, -.1)
  const s = { season: 1, timeOfDay: 'morning', watch: { minutes: 360 } }
  light.update(s, ray)
  const dawn = mean(light, 'computer')
  s.watch.minutes = 510
  light.update(s, ray)
  const middle = mean(light, 'computer')
  const { flatBeam, flatSun } = light.uniforms
  const beam = flatBeam.value.clone(), sun = flatSun.value.clone(), version = light.map.version
  assert.ok(Math.abs(beam.x - 1.65) < .001)
  for (let i = 0; i < 10; i++) {
    s.watch.minutes += .002
    ray.x -= .0001
    light.update(s, ray)
  }
  assert.ok(!flatBeam.value.equals(beam) && !flatSun.value.equals(sun))
  assert.equal(light.map.version, version)
  s.timeOfDay = 'daytime'
  s.watch.minutes = 660
  light.update(s, ray)
  assert.ok(dawn < middle && middle < mean(light, 'computer'))
  // The white night has no shaft of moonlight.
  s.timeOfDay = 'evening'
  s.watch.minutes = 19 * 60 + 37.5
  light.update(s, ray)
  assert.ok(Math.abs(flatBeam.value.x - .71) < .001)
  s.timeOfDay = 'night'
  s.watch.minutes = 21 * 60
  light.update(s, ray)
  assert.equal(flatSun.value.w, 0)
  assert.equal(flatBeam.value.length(), 0)
})

test('automatic lighting fades towards the new hour, but direct switches take effect at once', () => {
  const light = flatLight(), s = { season: 1, timeOfDay: 'daytime', watch: { minutes: 16 * 60 + 46 } }
  const stored = () => at(light, 'kitchen', 1.5, -4)[3]
  light.update(s)
  assert.ok(stored() > .25 && stored() < .75)
  assert.equal(lampOn(s, 'kitchen'), false, 'the shared switch still follows the clock')
  toggleLamp(s, 'kitchen')
  settleLamps(s)
  light.update(s)
  assert.equal(stored(), 1)
  s.timeOfDay = 'evening'
  s.watch.minutes = 17 * 60
  settleLamps(s)
  toggleLamp(s, 'kitchen')
  s.watch.minutes = 20 * 60 + 50
  light.update(s)
  assert.equal(stored(), 0, 'a manual override stays off')
  assert.ok(lampGlow(s, 'computer') > 0 && lampGlow(s, 'computer') < 1)
  assert.equal(lampGlow({ ...s, mains: 0 }, 'computer'), 0)
  assert.equal(lampGlow({ ...s, watch: null }, 'computer'), 0)
  assert.equal(lampGlow({ season: 3, timeOfDay: 'daytime', watch: { minutes: 660 }, skyMinutes: 360 }, 'living'), 1)
})

test('the far windows follow the same fading light when the furniture is hidden', () => {
  const scene = new T.Group(), show = stairwell(scene, () => new T.Texture())
  const eye = new T.Vector3(9000, 0, 0)
  const red = minutes => {
    show(eye, { watch: { minutes }, season: 1, timeOfDay: minutes >= 1020 ? 'evening' : 'daytime' }, 0)
    let color
    scene.traverseVisible(mesh => {
      if (mesh.material?.userData.cabin && mesh.instanceColor?.version) color = mesh.instanceColor.getX(0)
    })
    return color
  }
  const unlit = red(960), dim = red(1006), lit = red(1020)
  assert.ok(unlit < dim && dim < lit)
})

test('the sun looks in where it stands: the lounge in the morning, the kitchen in the evening', () => {
  const climate = atmosphere(), light = flatLight(), scene = new T.Scene()
  scene.background = new T.Color()
  scene.fog = new T.Fog(0, 1, 100)
  const lamp = () => ({ color: new T.Color(), groundColor: new T.Color(), position: new T.Vector3() })
  const facing = { living: d => d[2], balcony: d => d[2], cactus: d => d[0], kitchen: d => -d[2], computer: d => -d[2] }
  const sees = (timeOfDay, season = 1) => {
    const s = { season, timeOfDay, weather: 'clear' }
    lightScene(climate, scene, lamp(), lamp(), {}, s, { position: new T.Vector3(0, 1.8, 0) }, () => 0)
    const ray = climate.sunRay.value
    light.update(s, ray)
    const way = sunInside(ray)
    return Object.keys(lights).filter(name => light.uniforms.flatSun.value.w && way[1] > 0 && facing[name](way) > 0.2)
  }
  const morning = sees('morning'), evening = sees('evening')
  assert.ok(morning.includes('living') && !morning.includes('kitchen'), morning.join())
  assert.ok(evening.includes('kitchen') && !evening.includes('living'), evening.join())
  assert.ok(sees('night', 0).includes('living'), 'the moon')
  light.update({ season: 1, timeOfDay: 'daytime', weather: 'overcast' }, { x: 0, y: 1, z: 0 })
  assert.equal(light.uniforms.flatSun.value.w, 0, 'no patches of sun under cloud')
  // Halfway across a room a window fills less of the view than from its sill.
  const gap = lights.living
  assert.ok(share(1.5, 8, gap) > share(1.5, 5, gap) && share(1.5, 5, gap) > share(-0.6, 5, gap))
})

test('the shader is given every room and no whole numbers where fractions belong', () => {
  assert.doesNotMatch(flatLightGLSL.body, /undefined|NaN/)
  assert.doesNotMatch(flatLightGLSL.body, /vec[234]\((?:[^()]*,)?-?\d+(?:,|\))/)
  assert.equal(flatLightGLSL.body.match(/area=/g).length, Object.keys(tiles).length)
})

const eye = stairBay.sill + flatStep * rise + 1.62
// Somebody at a free spot near the switch, looking straight at it.
function before(name, turn = 0) {
  const { room, over, key: [x, y, d, nx = 0, nd = 0] } = lamps[name], here = over ? room : roomAt(x + 0.1 * nx, d + 0.1 * nd)
  for (let r = 0.5; r < 1.5; r += 0.1) for (let a = 0; a < 48; a++) {
    const X = x + r * Math.cos(a * Math.PI / 24), D = d + r * Math.sin(a * Math.PI / 24)
    if (roomAt(X, D) !== here || flatBlocked(X, D) || (!over && (X - x) * nx + (D - d) * nd < r / 2)) continue
    const [px, pz] = stairPoint(halfWidth + X, -flatDepth - D), [kx, kz] = stairPoint(halfWidth + x, -flatDepth - d)
    const s = { mode: 'walk', season: 1, timeOfDay: 'daytime', weather: 'clear', stairStep: flatStep, x: px, z: pz }
    s.yaw = Math.atan2(-(kx - px), -(kz - pz)) + turn
    s.pitch = Math.atan2(1.62 - y, r)
    return s
  }
}

test('every switch can be reached, and only when it is looked at', () => {
  for (const name of lampNames) {
    const s = before(name)
    assert.ok(s, `somewhere to stand by ${name}`)
    assert.equal(lampInView(s, eye)?.name, name)
    assert.equal(lampInView({ ...s, stairStep: flatStep - 8 }, eye), undefined, 'not from the floor below')
    assert.equal(lampInView({ ...s, mode: 'fly' }, eye), undefined)
    assert.notEqual(lampInView(before(name, Math.PI), eye)?.name, name)
  }
})

test('friends see the same lamps, and hear the click where it was made', () => {
  const host = { season: 1, timeOfDay: 'night', weather: 'clear' }, guest = { ...host }, a = sharedDoors(host), b = sharedDoors(guest), hear = doorWatch(), listen = doorWatch()
  hear(guest)
  listen(host)
  toggleLamp(host, 'living')
  const [[i, way]] = a.changes()
  assert.equal(way, 1)
  b.turn(i, way, { x: 1200, z: 80 })
  assert.ok(!lampOn(guest, 'living'))
  assert.deepEqual(hear(guest), [{ kind: 'switch', move: 'open', from: { x: 1200, z: 80 } }])
  assert.deepEqual(listen(host), [{ kind: 'switch', move: 'open' }])
  assert.deepEqual(b.changes(), [])
  assert.equal(a.row(), b.row())
  // Morning comes for both. Nobody has pressed anything, so there is nothing to tell or hear.
  settleLamps(host)
  settleLamps(guest)
  host.timeOfDay = guest.timeOfDay = 'morning'
  assert.ok(settleLamps(host) && settleLamps(guest))
  assert.deepEqual(a.changes(), [])
  assert.deepEqual(b.changes(), [])
  assert.ok(hear(guest).every(({ from }) => from.x === Infinity))
  // The next press is news again.
  toggleLamp(guest, 'living')
  assert.equal(b.changes().length, 1)
  assert.equal(hear(guest)[0].from, undefined)
})
