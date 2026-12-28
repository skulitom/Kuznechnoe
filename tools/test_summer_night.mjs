import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { atmosphere, mistOver, prepareLamps } from '../src/atmosphere.js'
import { hourOf, nightOf, silverClouds, whiteNight } from '../src/summerNight.js'
import { layMist, mistAt, mistCells, mistiness, mistReach } from '../src/groundMist.js'
import { fireflyGlades, glowReach, glowworms, isShining, wormIn } from '../src/glowworms.js'
import { glowwormView, wormGeometry } from '../src/glowwormView.js'
import * as T from 'three'
import { surveyWoods } from '../src/mushroomPlan.js'
import { sampler } from '../src/paving.js'
import { readHeights } from './townData.mjs'
import { callKinds, calls, callSites, callWatch } from '../src/farCalls.js'
import { houseDistance, landCover } from '../src/fieldPlan.js'
import { waterField } from '../src/swimming.js'
import { eyeHeight } from '../src/walk.js'

const { hypot, atan2, PI } = Math
const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url), 'utf8'))
const night = { season: 1, timeOfDay: 'night', weather: 'clear' }
const kind = landCover(town.areas), house = houseDistance(town.buildings), water = waterField(town.lakes)

test('only the nights of summer are light', () => {
  for (const season of [0, 1, 2, 3]) for (const timeOfDay of ['morning', 'daytime', 'evening', 'night']) {
    const light = season === 1 && timeOfDay === 'night'
    assert.equal(whiteNight({ season, timeOfDay }), light)
    assert.equal(hourOf({ season, timeOfDay }), light ? 'whiteNight' : timeOfDay)
    assert.equal(mistiness({ season, timeOfDay }) > 0, light)
    assert.equal(isShining({ season, timeOfDay }), light)
  }
  assert.equal(hourOf({}), 'daytime')
  for (const weather of ['rain', 'thunderstorm', 'mist', 'snow']) assert.equal(mistiness({ ...night, weather }), 0)
  assert.ok(mistiness({ ...night, weather: 'overcast' }) < mistiness(night))
})

test('silver clouds come on some nights, the same ones for everybody', () => {
  const nights = Array.from({ length: 900 }, (_, i) => silverClouds(20000 + i))
  const share = nights.filter(n => n > .15).length / nights.length
  assert.ok(share > .25 && share < .6, String(share))
  assert.ok(nights.every(n => n >= 0 && n <= 1) && nights.some(n => n === 1))
  // One night is one number from the evening until the morning.
  const evening = Date.UTC(2026, 5, 20, 19) / 1000
  for (let h = 0; h < 12; h++) assert.equal(nightOf(evening + h * 3600), nightOf(evening))
  assert.notEqual(nightOf(evening + 24 * 3600), nightOf(evening))
})

test('mist lies over the meadows, the brooks and the water, and stays out of the streets', () => {
  const lie = (height, more = {}) => {
    const steps = layMist({ height, kind, house, water, ...more })
    let step, count = 0
    do { step = steps.next(); count++ } while (!step.done)
    assert.ok(count > mistCells, 'the work comes in small pieces')
    return step.value
  }
  const map = lie(() => 20), sums = {}
  for (let x = -2700; x < 2700; x += 37) for (let z = -2700; z < 2700; z += 41) {
    const { thick, level } = mistAt(map, x, z), land = water(x, z) ? 'water' : house(x, z) < 6 ? 'street' : kind(x, z)
    assert.ok(thick >= 0 && thick <= 1 && level > 0)
    const s = sums[land] ??= [0, 0]
    s[0] += thick
    s[1]++
  }
  const mean = k => sums[k][0] / sums[k][1]
  assert.ok(mean(8) > .42 && mean('water') > .4 && mean(1) < .15 && mean('street') < .06, JSON.stringify(sums))
  // The same meadow on a slope has much less, and in a hollow it has more.
  const at = [-560, 860], flat = mistAt(map, ...at).thick
  assert.ok(mistAt(lie(x => 20 + .2 * x), ...at).thick < .2 * flat)
  const bowl = (x, z) => 20 - 3 * Math.exp(-(((x - at[0]) ** 2 + (z - at[1]) ** 2) / 1600))
  const low = mistAt(lie(bowl), ...at)
  assert.ok(low.thick > 1.2 * flat && low.level < 18)
  // A brook in the woods has a ribbon of its own.
  const brook = lie(() => 20, { brook: x => Math.abs(x - 7) < 16 })
  let more = 0
  for (let z = -2000; z < 2000; z += 100) more += mistAt(brook, 7, z).thick - mistAt(map, 7, z).thick
  assert.ok(more > 5)
  // Off the edge of the map it keeps what the edge has.
  assert.ok(Number.isFinite(mistAt(map, 9 * mistReach, 0).thick))
})

// Every spot will do, and the ground is flat.
function meadow(more = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, ...night, ...more }, worms = glowworms({ place: () => true, ground: () => 5 })
  const run = (seconds, each = () => {}, others = []) => {
    for (let t = 0; t < seconds; t += 1 / 30) {
      worms.step(s, 1 / 30, others, 1.7e9)
      each(t)
    }
  }
  // Find a stretch that has some.
  for (let i = 0; i < 80 && worms.list.length < 6; i++) {
    s.x += 60
    run(.04)
  }
  assert.ok(worms.list.length >= 6)
  const nearest = () => [...worms.list].sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z))[0]
  return { s, worms, run, nearest }
}

test('a long night walk never loses the glow-worms on the way, nor does the next night', () => {
  const { s, worms } = meadow()
  let now = 1.7e9
  const step = () => {
    const before = new Map(worms.list.map(w => [w.id, w]))
    worms.step(s, 1 / 30, [], now)
    for (const w of worms.list) assert.ok(w.at.every(Number.isFinite) && w.lit >= 0)
    return before
  }
  for (let i = 0; i < 1600; i++) {
    s.z += 2
    const before = step()
    for (const w of worms.list) if (before.has(w.id)) assert.equal(w, before.get(w.id), 'one that is in sight stays the same')
  }
  now += 86400
  step()
})

test('fireflies drift in real woodland clearings on summer nights without flying blades of grass', () => {
  const raw = readFileSync('public/geo/trees.bin'), woods = surveyWoods(new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2))
  const ground = sampler(readHeights()), place = () => false
  const scene = new T.Scene(), render = glowwormView(scene, () => {})
  for (const [x, z] of fireflyGlades) {
    assert.ok(kind(x, z) === 1 && house(x, z) > 40 && woods.trunk(x, z, 20) > 5 && woods.trunk(x, z, 20) < 14)
    const s = { ...night, x, z: z + 6, yaw: 0, bob: 0, mode: 'walk' }
    const swarm = glowworms({ ground, place }), again = glowworms({ ground, place })
    const tick = (life, seconds) => life.step(s, .05, [], 1.7e9 + seconds)
    assert.ok(tick(swarm, 0))
    tick(again, 0)
    assert.deepEqual(swarm.flying, again.flying)
    assert.ok(swarm.flying.length > 8 && !swarm.list.length)
    render(swarm.list, {}, { getCurrentViewport: () => ({ w: 720 }) }, swarm.flying)
    assert.ok(scene.children.filter(o => o.visible).every(o => o.isPoints))
    const first = swarm.flying[0].at.slice()
    tick(swarm, 2)
    assert.notDeepEqual(swarm.flying[0].at, first)
    for (const { at: [u, y, v] } of swarm.flying) {
      assert.ok(hypot(u - x, v - z) < 5 && !water(u, v))
      assert.ok(y > ground(u, v) + .4 && y < ground(u, v) + 2.5)
    }
    swarm.disturb({ kind: 'blast', x, y: ground(x, z), z, radius: 10 })
    tick(swarm, 3)
    assert.ok(swarm.flying.every(f => f.lit === 0))
    assert.ok(!tick(glowworms({ ground, place, reduced: true }), 4))
    s.weather = 'rain'
    assert.ok(!tick(swarm, 5) && !swarm.flying.length)
  }
})

test('glow-worms sit in the same places for everybody and in others the next night', () => {
  const found = day => {
    const list = []
    for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) {
      const w = wormIn(i, j, day, () => true)
      if (w) list.push([w.x, w.z])
    }
    return list
  }
  const one = found(20600), again = found(20600), next = found(20601)
  assert.deepEqual(one, again)
  assert.notDeepEqual(one, next)
  // Some here and there, not a carpet.
  assert.ok(one.length > 250 && one.length < 2200, String(one.length))
  assert.equal(wormIn(3, 4, 20600, () => false), undefined)
})

test('they shine steadily on a summer night and are gone at any other time', () => {
  const { s, worms, run } = meadow()
  run(4)
  assert.ok(worms.list.every(w => w.lit > .55 && w.lit <= 1))
  let jump = 0
  const before = new Map(worms.list.map(w => [w, w.lit]))
  run(3, () => { for (const w of worms.list) { jump = Math.max(jump, Math.abs(w.lit - before.get(w))); before.set(w, w.lit) } })
  assert.ok(jump < .02, 'no flicker')
  assert.ok(worms.list.every(w => hypot(w.x - s.x, w.z - s.z) < glowReach + 8))
  for (const change of [{ season: 2 }, { timeOfDay: 'evening' }, { weather: 'rain' }, { mode: 'aerial' }]) {
    const old = { ...s }
    Object.assign(s, change)
    assert.equal(worms.step(s, 1 / 30), false)
    assert.equal(worms.list.length, 0)
    Object.assign(s, old)
    run(.04)
    assert.ok(worms.list.length)
  }
})

test('one goes dark when somebody stamps past, and shines again when it is quiet', () => {
  const { s, run, nearest } = meadow()
  const w = nearest(), near = d => Object.assign(s, { x: w.x + d, z: w.z })
  // Coming close slowly does no harm, and neither does being set down beside it.
  near(1.2)
  run(3)
  assert.ok(w.lit > .5)
  run(2, t => near(1.2 - .4 * t))
  run(3)
  assert.ok(w.lit > .5, 'a slow step at an arm\'s length')
  // Running past puts it out.
  near(-6)
  run(2, t => near(-6 + 6 * t))
  assert.equal(w.lit > .5, false)
  run(4)
  assert.equal(w.lit, 0)
  run(32)
  assert.ok(w.lit > .5)
  // So does a friend.
  const friend = { id: 'a', x: w.x - 6, z: w.z }
  run(2, t => { friend.x = w.x - 6 + 6 * t }, [friend])
  assert.ok(w.lit < .3)
})

test('the light of a torch puts out the one it points at', () => {
  const { s, run, nearest } = meadow(), w = nearest()
  Object.assign(s, { x: w.x, z: w.z + 3, yaw: 0 })
  run(3)
  const eye = 5 + eyeHeight(s), [x, y, z] = w.at
  // Looking down is a positive angle.
  Object.assign(s, { yaw: atan2(s.x - x, s.z - z), pitch: atan2(eye - y, hypot(x - s.x, z - s.z)), flashlight: true })
  run(3)
  assert.ok(w.lit < .3)
  s.flashlight = false
  run(40)
  assert.ok(w.lit > .5)
  Object.assign(s, { yaw: s.yaw + PI / 2, flashlight: true })
  run(4)
  assert.ok(w.lit > .5, 'a torch pointed elsewhere')
})

test('the model of a glow-worm is small, sits on its blade and shines at the tail', () => {
  const g = wormGeometry()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  assert.ok(max.y < .4 && min.y > -.001 && max.x < .1 && max.z - min.z < .02)
  assert.ok(g.index.count / 3 < 1200)
  for (const name of ['position', 'normal', 'color']) assert.ok(g.attributes[name].array.every(Number.isFinite))
  assert.ok(Math.max(...g.index.array) < g.attributes.position.count)
})

test('corncrakes rasp in the meadows and nightjars purr in the woods, away from the houses', () => {
  const sites = callSites(town), heard = { corncrake: 0, nightjar: 0, cuckoo: 0 }
  // The seed of a sound is its place in the list.
  assert.deepEqual(callKinds.slice(-3), ['wings', 'corncrake', 'nightjar'])
  let seed = 7
  const watch = callWatch(town, () => (seed = seed * 16807 % 2147483647) / 2147483647)
  const s = { x: -560, z: 860, yaw: 0, ...night }
  for (let t = 0; t < 1800; t += .1) for (const e of watch(t, s)) if (e.kind in heard) {
    heard[e.kind]++
    if (e.kind === 'cuckoo') continue
    assert.ok(sites.lonely(...e.site) && e.level <= calls[e.kind].gain && e.distance > 55)
    assert.equal(kind(...e.site), e.kind === 'corncrake' ? 8 : kind(...e.site))
  }
  assert.ok(heard.corncrake > 6 && heard.nightjar > 4 && heard.cuckoo > 1, JSON.stringify(heard))
  for (const change of [{ season: 0 }, { season: 2 }, { timeOfDay: 'evening' }, { weather: 'rain' }]) for (const k of ['corncrake', 'nightjar']) assert.equal(calls[k].when({ ...s, ...change }), false)
  assert.equal(calls.cuckoo.when({ ...night, season: 0 }), false)
})

test('glow-worms dim under a firework and recover after it has faded', () => {
  const { worms, run, nearest } = meadow()
  const w = nearest(), far = worms.list.find(o => hypot(o.x - w.x, o.z - w.z) > 12)
  run(1)
  worms.disturb({ kind: 'blast', x: w.x, y: w.y + 10, z: w.z, radius: 12 })
  run(1)
  assert.equal(w.lit, 0)
  assert.ok(far.lit > .3)
  run(20)
  assert.ok(w.lit > .3)
})

test('preparing the glow and its pool leaves daylight empty and reuses both shapes on approach', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const draw = glowwormView(scene, () => {}), renderer = { getCurrentViewport: () => ({ w: 720 }) }
  const surfaces = draw.prepare()
  assert.equal(surfaces.length, 3)
  assert.ok(surfaces.every(o => !o.visible && o.geometry.attributes.position))
  const worm = { at: [1, .4, 0], x: 1, y: 0, z: 0, lit: 1, size: 1, yaw: 0 }
  camera.position.x = 24
  draw([worm], camera, renderer)
  assert.deepEqual(surfaces.filter(o => o.visible), surfaces.filter(o => o.isPoints))
  assert.ok(surfaces.some(o => o.isPoints))
  camera.position.x = 0
  draw([worm], camera, renderer)
  assert.ok(surfaces.every(o => o.visible))
  assert.equal(scene.children.length, surfaces.length)
  draw.prepare().forEach((o, i) => assert.equal(o, surfaces[i]))
  assert.ok(surfaces.every(o => o.visible))
  draw([], camera, renderer)
  assert.ok(surfaces.every(o => !o.visible))
})

test('warming night textures leaves daylight intact and does not repeat the survey at night', async () => {
  let painted = 0, asked = 0
  const climate = atmosphere(() => ++painted), sheet = {}
  climate.streetMap.sheet = sheet
  const ground = new Float32Array(2 * mistCells ** 2)
  const survey = async () => { asked++; return ground }
  const mist = mistOver(climate, survey), camera = new T.PerspectiveCamera()
  const day = { season: 1, timeOfDay: 'daytime', weather: 'clear' }
  mist(day, camera, false, 10, false)
  assert.equal(asked, 0)
  prepareLamps(climate)
  prepareLamps(climate)
  assert.equal(climate.streetMap.value, sheet)
  assert.equal(painted, 1)
  assert.equal(climate.windowTime.value, -1)
  await Promise.all([mist.prepare(), mist.prepare()])
  const map = climate.mistLand.value
  assert.equal(map.image.width, mistCells)
  assert.equal(climate.mist.value.x, 0)
  mist({ ...day, timeOfDay: 'night' }, camera, false, 20, false)
  assert.ok(climate.mist.value.x > 0)
  mist(day, camera, false, 30, false)
  assert.equal(climate.mist.value.x, 0)
  assert.equal(climate.mistLand.value, map)
  assert.equal(asked, 1)
  prepareLamps(atmosphere(() => assert.fail('still windows need no animation'), true))
})

test('an overcast summer start keeps the same mist sampler through the doorway and back', async () => {
  const climate = atmosphere(), camera = new T.PerspectiveCamera()
  const night = { season: 1, timeOfDay: 'night', weather: 'overcast' }
  let surveys = 0
  const draw = mistOver(climate, async () => {
    surveys++
    return new Float32Array(2 * mistCells ** 2)
  })
  await draw.prepare()
  const map = climate.mistLand.value
  assert.equal(map.type, T.HalfFloatType)
  assert.equal(map.format, T.RGFormat)
  assert.equal(map.minFilter, T.LinearFilter)
  const version = map.version
  for (const [time, inside] of [[0, false], [5100, true], [6100, false]]) {
    draw(night, camera, inside, time, false)
    assert.equal(climate.mist.value.x > 0, !inside)
    assert.equal(climate.mistLand.value, map)
    assert.equal(map.version, version)
  }
  assert.equal(surveys, 1)
})
