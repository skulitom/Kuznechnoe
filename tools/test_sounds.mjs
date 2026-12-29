// Checks for the game sounds and the rules that decide when they play.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readTown } from './townData.mjs'
import { places } from '../src/places.js'
import { walker } from '../src/walk.js'
import { market } from '../src/novostroyekPlan.js'
import { courtFloor, shopPoint } from '../src/shopPlan.js'
import { depot } from '../src/plazas.js'
import { express, railPoint } from '../src/stationPlan.js'
import { crossing, gate } from '../src/levelCrossing.js'
import { crossingBells } from '../src/crossingSound.js'
import { halfWidth, stairDoor, stairEntry, stairPoint, stairBay } from '../src/stairPlan.js'
import { flatDepth, flatStep, rooms } from '../src/flatPlan.js'
import { tanks } from '../src/substationPlan.js'
import { layers, natureMap, outsideCutoff, passingTrain, snowSlots, snowStep, stepGain, windy } from '../src/ambience.js'
import { footing } from '../src/footing.js'
import { play } from '../src/gameMode.js'
import { splashes, stepLevel, stepSound, surfaces, takes, wetStep } from '../src/stepAudio.js'
import { doorKinds, doorSound, doorWatch, leaves } from '../src/doorAudio.js'
import { handKinds, handSound, handWatch } from '../src/handAudio.js'
import { nearbySwimmers, waterKinds, waterSound, waterTakes, waterWatch } from '../src/waterAudio.js'
import { humLoop, humMap, hums } from '../src/townHums.js'
import { callKinds, calls, callSites, callSound, callWatch, hearing } from '../src/farCalls.js'
import { contacts, contactLength, stepRows, floorRows, trackRows, stride, walkFoley, doorRows, doorStride, waterRows } from '../src/walkFoley.js'
import { gust, soundStage } from '../src/soundStage.js'
import { bandpass, dice, limitCurve, limited, limitKnee, limitRange, seamless, space } from '../src/synth.js'

const town = readTown()
const context = {
  sampleRate: 48000,
  createBuffer(channels, length, rate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return { length, duration: length / rate, sampleRate: rate, getChannelData: c => data[c] }
  },
}
const sampled = buffer => {
  const wave = buffer.getChannelData(0)
  let peak = 0, sum = 0, most = 0
  const span = Math.round(buffer.sampleRate * 0.05)
  for (let i = 0; i < wave.length; i++) {
    assert.ok(Number.isFinite(wave[i]))
    peak = Math.max(peak, Math.abs(wave[i]))
    sum += wave[i] ** 2 - (i >= span ? wave[i - span] ** 2 : 0)
    most = Math.max(most, sum)
  }
  return { wave, peak, loud: Math.sqrt(most / span) }
}
const lottery = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const inRoom = name => {
  const [l, a, r, b] = rooms[name]
  const [x, z] = stairPoint(halfWidth + (l + r) / 2, -flatDepth - (a + b) / 2)
  return { x, z, stairStep: flatStep }
}

test('footsteps match the ground that is drawn, indoors and out', () => {
  const under = footing(town)
  const at = (x, z, more) => under({ x, z, season: 1, ...more })
  const place = id => places.find(p => p.id === id).walk
  assert.equal(at(...place('town')), 'asphalt')
  assert.equal(at(...place('power')), 'gravel')
  assert.equal(at(...place('rail')), 'ballast')
  assert.equal(at(...place('beach')), 'sand')
  assert.equal(at(...place('quarry')), 'gravel')
  assert.equal(at(...place('ruins')), 'litter')
  assert.equal(at(...place('ruins'), { season: 2 }), 'leaves')
  assert.equal(at(782, 997), 'gravel') // service yard at the station
  assert.equal(at(273.8, -104.15), 'wood')
  assert.equal(at(344, 9.5), 'wood')
  assert.equal(at(...railPoint(30, 0)), 'asphalt')
  assert.equal(at(...railPoint(20, express.w)), 'carriage')
  assert.equal(at(...market.point(2, -8)), 'tile')
  assert.equal(at(...shopPoint(6, -4)), 'boards')
  assert.equal(at(depot.x, depot.z), 'tile')
  assert.equal(at(...stairPoint(0.7, -1), { stairStep: 0 }), 'concrete')
  for (const room of ['bath', 'toilet', 'kitchen']) assert.equal(under({ season: 1, ...inRoom(room) }), 'tile')
  for (const room of ['hall', 'living', 'nyusha']) assert.equal(under({ season: 1, ...inRoom(room) }), 'boards')
  assert.equal(under({ x: 0, z: 0, season: 1 }, true), 'metal')
  // Every place on the map has a recipe for its ground.
  for (const season of [0, 1, 2]) for (const { walk } of places) if (walk) assert.ok(surfaces.includes(at(...walk, { season })))
})

test('steps, slabs and yards sound paved, while earth banks do not', () => {
  const under = footing(town), level = 27.2
  const s = { season: 1, yaw: 0 }
  const player = walker(town, s, true, (x, z) => courtFloor(x, z, level), () => level)
  const at = (x, z) => under({ x, z, season: 1 }, false, player.stand(x, z))
  const [x, z] = shopPoint(9.9, 0.6)
  assert.ok(player.stand(x, z).raised > 0.3)
  assert.equal(at(x, z), 'concrete')
  for (const [u, w] of [[9.9, 2.6], [3, 7], [22, 14], [-5, -4], [14, 38]]) assert.equal(at(...shopPoint(u, w)), 'gravel')
  const lawn = [1105, -41]
  assert.equal(under({ x: lawn[0], z: lawn[1], season: 1 }), 'grass')
  const on = (x, z, stand) => under({ x, z, season: 1 }, false, stand)
  assert.equal(on(...lawn, { raised: 0.06 }), 'asphalt')
  assert.equal(on(...lawn, { raised: 0.4 }), 'concrete')
  assert.equal(on(...lawn, { raised: 0.4, block: true }), 'concrete')
  // Gravel between the blocks of the ruins.
  assert.equal(on(1093, 227, { raised: 0.2 }), 'gravel')
  assert.equal(on(1093, 227, { raised: 1.2, block: true }), 'concrete')
  // The bank of the pond road is shaped earth, whatever its height.
  assert.equal(on(226, -347, { raised: 0.5 }), on(226, -347, {}))
  // Mapped flights of stairs, whether or not they rise above the ground.
  const flight = town.roads.find(([, width, , , , stairs]) => stairs && width < 2)
  const [[a, b], [c, d]] = flight[0]
  assert.equal(on((a + c) / 2, (b + d) / 2, {}), 'concrete')
})

test('every step is short, silent at both ends and as loud as its other takes', () => {
  for (const name of surfaces) {
    const heard = []
    for (let take = 0; take < takes; take++) {
      const buffer = stepSound(context, name, take), { wave, peak, loud } = sampled(buffer)
      assert.ok(buffer.duration <= 0.5 && peak > 0.2 && peak < 1, name)
      assert.ok(Math.abs(wave[0]) < 1e-6 && Math.abs(wave.at(-1)) < 1e-6, name)
      heard.push(loud)
    }
    assert.ok(Math.max(...heard) < 1.35 * Math.min(...heard), `${name} varies too much`)
    assert.notDeepEqual(stepSound(context, name, 0).getChannelData(0), stepSound(context, name, 1).getChannelData(0))
    assert.deepEqual(stepSound(context, name, 2).getChannelData(0), stepSound(context, name, 2).getChannelData(0))
    const walk = stepLevel(name, 3.8, false)
    assert.ok(stepLevel(name, 8, false) > walk && stepLevel(name, 1.8, false, true) < 0.5 * walk)
    assert.ok(stepLevel(name, 0, true) > walk && stepLevel(name, 0, true) < 0.6)
  }
  for (let take = 0; take < 3; take++) assert.ok(sampled(wetStep(context, take)).peak < 1)
})

test('dry ground sounds dry, with its weight in the middle and no splash on top', () => {
  // Decibels between 250 and 1400 Hz over those above 2 kHz.
  const dryness = buffer => {
    const wave = buffer.getChannelData(0), rate = buffer.sampleRate
    const energy = centres => centres.reduce((sum, hertz) => {
      const band = bandpass(hertz, 1.4, rate)
      return sum + wave.reduce((all, v) => all + band(v) ** 2, 0)
    }, 0)
    return 10 * Math.log10(energy([360, 720]) / energy([2830, 5600, 11000]))
  }
  for (const name of ['concrete', 'tile', 'boards', 'carriage', 'wood', 'metal', 'stone', 'sand'])
    for (let take = 0; take < takes; take++) assert.ok(dryness(stepSound(context, name, take)) > 3, name)
  // Fine grit and crumbs of dry earth crackle, so these may be brighter. Both
  // were chosen by ear.
  for (const name of ['asphalt', 'earth'])
    for (let take = 0; take < takes; take++) assert.ok(dryness(stepSound(context, name, take)) > -3, name)
  for (let take = 0; take < 3; take++) assert.ok(dryness(wetStep(context, take)) < -8)
  assert.ok(splashes('asphalt') && !splashes('boards'))
})

test('soft ground gives way gently, and hard floors knock once without ringing', () => {
  const shape = (name, take) => {
    const buffer = stepSound(context, name, take), wave = buffer.getChannelData(0), ms = buffer.sampleRate / 1000
    const level = Array.from({ length: Math.floor(wave.length / ms / 2) }, (_, i) =>
      Math.hypot(...wave.subarray(Math.round(i * 2 * ms), Math.round((i + 1) * 2 * ms))))
    const top = Math.max(...level), from = i => Math.max(...level.slice(i / 2))
    // How well the 60 ms after the peak match themselves a moment later.
    const peak = Math.round(level.indexOf(top) * 2 * ms), after = wave.subarray(peak, peak + 60 * ms)
    const all = after.reduce((sum, v) => sum + v * v, 0)
    let ringing = 0
    for (let lag = 20; lag < 320; lag++) {
      let same = 0
      for (let i = lag; i < after.length; i++) same += after[i] * after[i - lag]
      ringing = Math.max(ringing, same / all)
    }
    return { rise: 2 * (level.findIndex(v => v > 0.7 * top) - level.findIndex(v => v > 0.1 * top)), second: 20 * Math.log10(from(80) / top), ringing }
  }
  const mean = (name, key) => Array.from({ length: takes }, (_, take) => shape(name, take)[key]).reduce((a, b) => a + b) / takes
  for (const name of ['asphalt', 'grass', 'sand', 'leaves']) assert.ok(mean(name, 'rise') > 8, name + ' lands with a click')
  for (const name of ['concrete', 'tile', 'boards', 'carriage', 'wood', 'metal'])
    for (let take = 0; take < takes; take++) assert.ok(shape(name, take).second < -8, name + ' taps twice')
  for (const name of ['asphalt', 'concrete', 'tile', 'boards', 'wood']) assert.ok(mean(name, 'ringing') < 0.4, name + ' rings like a drum')
  for (const name of ['asphalt', 'concrete', 'grass', 'sand', 'boards']) assert.ok(stepLevel(name, 3.8) < 0.7 * stepLevel('gravel', 3.8), name + ' is too loud')
  // Pavement and grass need to carry over the wind even below full volume.
  for (const name of ['asphalt', 'grass']) assert.ok(stepLevel(name, 3.8) * .8 > .04, name + ' is lost in wind')
  for (const name of surfaces) assert.ok(stepLevel(name, 3.8) < .13, name + ' is too loud')
})

test('doors, windows, water and small handling sounds are clean and distinct', () => {
  const all = [
    ...doorKinds.flatMap(kind => ['open', 'close', 'shut'].map(move => doorSound(context, kind, move))),
    ...waterKinds.flatMap(kind => Array.from({ length: waterTakes }, (_, take) => waterSound(context, kind, take))),
    ...handKinds.map(kind => handSound(context, kind)),
  ]
  for (const buffer of all) {
    const { wave, peak } = sampled(buffer)
    assert.ok(peak > 0.05 && peak < 1)
    assert.ok(Math.abs(wave[0]) < 1e-6 && Math.abs(wave.at(-1)) < 1e-6)
  }
  assert.deepEqual(new Set(doorKinds), new Set([...leaves.map(l => l.kind), 'window', 'switch', 'candle']))
})

test('a door sounds as it opens, turns back and meets its frame, but not when a walk begins', () => {
  const [x, z] = stairPoint(stairEntry.x, 1.6)
  const s = { mode: 'walk', x, z, yaw: -stairBay.angle, stairStep: 0 }
  const watch = doorWatch(), heard = []
  const run = seconds => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      stairDoor.advance(s, 1 / 60, false)
      for (const { kind, move } of watch(s)) heard.push(kind + ' ' + move)
    }
  }
  run(0.2)
  assert.deepEqual(heard, [])
  assert.ok(stairDoor.use(s))
  run(1)
  assert.deepEqual(heard, ['steel open'])
  // Step clear of the leaf before closing it.
  ;[s.x, s.z] = stairPoint(stairEntry.x, 2.6)
  assert.ok(stairDoor.use(s))
  run(1)
  assert.deepEqual(heard, ['steel open', 'steel close', 'steel shut'])

  // An open door in a saved walk is already there. Windows arrive later on.
  const late = doorWatch(), open = { doorOpen: true, doorSlide: 1 }
  assert.deepEqual(late(open), [])
  open.windows = { kitchen: { open: true, swing: 0 } }
  assert.deepEqual(late(open), [{ kind: 'window', move: 'open' }])
  assert.deepEqual(late(open), [])
  // With reduced motion a door is open or closed at once.
  open.doorOpen = false
  open.doorSlide = 0
  assert.deepEqual(late(open), [{ kind: 'slider', move: 'shut' }])
})

test('the switch and the seats sound once for each change', () => {
  const watch = handWatch(), s = { x: 0, z: 0 }
  assert.deepEqual(watch(s), [])
  s.flashlight = true
  assert.deepEqual(watch(s).map(e => e.kind), ['switch'])
  assert.deepEqual(watch(s), [])
  s.seat = {}
  assert.deepEqual(watch(s).map(e => e.kind), ['bench'])
  s.seat = null
  assert.deepEqual(watch(s).map(e => e.kind), ['bench'])
  s.seat = { lying: true }
  assert.deepEqual(watch(s).map(e => e.kind), ['bed'])
})

test('nearby wet steps and strokes follow each friend without repeating surface breaks', () => {
  const hear = nearbySwimmers(), listener = { x: 0, z: 0, season: 1 }
  const a = { slot: 1, x: 2, z: 0, depth: .2 }, b = { slot: 2, x: -3, z: 0, depth: 1, swimming: true }
  function listen(...friends) {
    const heard = []
    hear(listener, friends, (kind, p, level) => heard.push([p.slot, kind, level]))
    return heard
  }
  assert.deepEqual(listen(a, b), [])
  a.z = b.z = .8
  assert.deepEqual(listen(b, a), [[1, 'wade', .6]])
  b.z = 1.4
  assert.deepEqual(listen(a, b), [[2, 'stroke', .8]])
  b.crouch = 1
  assert.deepEqual(listen(a, b), [])
  b.z = 2.8
  assert.deepEqual(listen(a, b), [[2, 'stroke', .45]])
  b.crouch = 0
  assert.deepEqual(listen(a, b), [])
  for (const absent of [[], [{ ...a, jumping: true }], [{ ...a, depth: 0 }], [{ ...a, onShoulders: true }]]) {
    assert.deepEqual(listen(...absent), [])
    a.z++
    assert.deepEqual(listen(a), [])
  }
  b.x = 50
  assert.deepEqual(listen(b), [])
  b.x += 2
  assert.deepEqual(listen(b), [])
  b.x = 2
  assert.deepEqual(listen(b), [])
  b.x += 6
  assert.deepEqual(listen(b), [])
  listener.season = 3
  b.x += 2
  assert.deepEqual(listen(b), [])
  listener.season = 1
  b.x += 2
  assert.deepEqual(listen(b), [])
  b.x += 2.8
  assert.equal(listen(b).length, 1)
  assert.deepEqual(listen(b), [])
})

test('wading alternates feet at walking intervals even with less frequent poses', () => {
  for (const interval of [.1, .5]) {
    const watch = waterWatch(), heard = []
    const move = x => watch({ x, z: 0, wading: true, immersion: .4 })
    for (let i = 0; i * interval <= 16; i++) heard.push(...move(i * interval))
    assert.equal(heard.length, 10)
    for (const [i, event] of heard.entries()) {
      assert.equal(event.kind, 'wade')
      assert.ok(Math.abs(event.pan) > 0 && Math.abs(event.pan) < .2)
      if (i) assert.equal(event.pan, -heard[i - 1].pan)
    }
    assert.deepEqual(move(16), [])
    assert.deepEqual(move(100), [])
    assert.deepEqual(move(100.8), [heard[0]])
  }
})

test('water answers wading, strokes and a jump, and stays quiet otherwise', () => {
  const lakes = [[0, [[-40, -40], [40, -40], [40, 40], [-40, 40]], []]]
  const swim = (s, seconds, drive) => {
    const w = walker({ buildings: [], lakes }, s, false), watch = waterWatch(), heard = []
    w.reset()
    watch(s)
    for (let t = 0; t < seconds; t += 1 / 60) {
      drive(w, t)
      heard.push(...watch(s).map(e => e.kind))
    }
    return heard
  }
  const west = { yaw: Math.PI / 2, season: 1 }
  const entering = swim({ ...west, x: 41, z: 0 }, 6, w => w.step(1 / 60, 0, -1, false))
  assert.ok(entering.includes('wade') && entering.includes('stroke') && !entering.includes('splash'))
  assert.ok(entering.indexOf('wade') < entering.indexOf('stroke'))
  assert.deepEqual(swim({ ...west, x: 0, z: 0 }, 3, w => w.step(1 / 60, 0, 0, false)), [])
  assert.deepEqual(swim({ ...west, season: 3, x: 41, z: 0 }, 5, w => w.step(1 / 60, 0, -1, false)), [])
  const jump = swim({ ...west, x: 41.5, z: 0 }, 2, (w, t) => {
    if (!t) w.jump()
    w.step(1 / 60, 0, -1, true)
  })
  assert.equal(jump.filter(kind => kind === 'splash').length, 1)
  // Travelling across the map is not a stroke.
  const watch = waterWatch(), s = { x: 0, z: 0, swimming: true, season: 1 }
  watch(s)
  assert.deepEqual(watch({ ...s, x: 900 }), [])
})

test('hums stay with their machines, clocks tick indoors and rain finds the sills and eaves', () => {
  const at = humMap(town)
  const day = { yaw: 0, season: 1, weather: 'clear', timeOfDay: 'daytime' }
  const [tx, tz] = tanks[0]
  const close = at({ ...day, x: tx, z: tz + 7 })
  assert.ok(close.transformer > 0.2 && close.transformer > 3 * at({ ...day, x: tx, z: tz + 45 }).transformer)
  assert.equal(at({ ...day, x: tx, z: tz + 80 }).transformer, 0)
  // Turning round swaps the ears.
  const side = { ...day, x: tx - 14, z: tz }
  assert.ok(at(side).transformerPan > 0.2)
  assert.ok(Math.abs(at(side).transformerPan + at({ ...side, yaw: Math.PI }).transformerPan) < 1e-6)

  const kitchen = at({ ...day, ...inRoom('kitchen') }, false, 0), hall = at({ ...day, ...inRoom('hall') }, false, 0)
  assert.ok(kitchen.fridge > 2 * hall.fridge && hall.clock > kitchen.clock && hall.clock > 0.02)
  assert.ok(at({ ...day, ...inRoom('living') }, false, 0).clock > 2 * kitchen.clock)
  assert.ok(at({ ...day, x: depot.x, z: depot.z }, false, 0).clock > 0.1)
  const [cx, cz] = railPoint(20, express.w)
  assert.ok(at({ ...day, x: cx, z: cz }, false, 0).carriage > 0.1)
  assert.equal(at({ ...day, x: cx, z: cz }, true).carriage, 0)

  assert.equal(kitchen.sill, 0)
  assert.ok(at({ ...day, weather: 'rain', ...inRoom('kitchen') }, false, 0).sill > 0.1)
  const [wx, wz] = places.find(p => p.id === 'uppercourt').walk
  let eaves = 0, thaw = 0
  for (let x = wx - 40; x < wx + 40; x += 2) for (let z = wz - 40; z < wz + 40; z += 2) {
    eaves = Math.max(eaves, at({ ...day, x, z, weather: 'rain' }).eaves)
    thaw = Math.max(thaw, at({ ...day, x, z, season: 0 }).eaves)
    assert.equal(at({ ...day, x, z }).eaves, 0)
    assert.equal(at({ ...day, x, z, season: 0, timeOfDay: 'night' }).eaves, 0)
  }
  assert.ok(eaves > 0.15 && thaw > 0.1 && thaw < eaves)
  for (const name of hums) for (const mix of [close, kitchen, hall]) assert.ok(mix[name] >= 0 && mix[name] <= 0.35)
})

test('only the overlap is faded and a loop with no spare samples stays intact', () => {
  const source = Float32Array.of(1, 2, 3, 4, 5, 6)
  const loop = seamless(source, 4)
  assert.deepEqual(loop, Float32Array.of(5, 8 * Math.sqrt(.5), 3, 4))
  loop[2] = 0
  assert.equal(source[2], 3)
  assert.deepEqual(seamless(source, source.length), source)
})

test('the steady loops join without a click', async () => {
  for (const name of hums) {
    const { wave, peak, loud } = sampled(await humLoop(context, name))
    assert.ok(peak > 0.02 && peak < 0.75 && loud > 0.002, name)
    let usual = 0
    for (let i = 1; i < wave.length; i++) usual = Math.max(usual, Math.abs(wave[i] - wave[i - 1]))
    assert.ok(Math.abs(wave[0] - wave.at(-1)) <= usual, `${name} jumps at the join`)
  }
})

test('distant calls keep to their season, hour, weather and place', () => {
  const heard = (x, z, setting, seconds = 1500, seed = 11) => {
    const watch = callWatch(town, lottery(seed)), events = []
    const s = { x, z, yaw: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', ...setting }
    for (let t = 0; t < seconds; t += 0.1) for (const e of watch(t, s)) events.push({ ...e, t })
    return events
  }
  const kinds = events => new Set(events.map(e => e.kind))
  const wood = [1094, 211], lake = [-823, -1520]
  const spring = kinds(heard(...wood, { season: 0, timeOfDay: 'morning' }))
  for (const kind of ['cuckoo', 'woodpecker', 'dog', 'train', 'bell']) assert.ok(spring.has(kind), kind)
  // Every crow comes from a rooster in its yard: see test_backyards.mjs.
  assert.ok(!spring.has('cock'))
  const winter = kinds(heard(...wood, { season: 3 }))
  assert.ok(winter.has('bullfinch') && winter.has('tit') && !winter.has('cuckoo') && !winter.has('swift') && !winter.has('gull'))
  const night = kinds(heard(...wood, { timeOfDay: 'night' }))
  assert.ok(night.has('train') && !night.has('cock') && !night.has('crow') && !night.has('bell'))
  const rain = kinds(heard(...wood, { season: 0, weather: 'rain' }))
  assert.ok(!rain.has('cuckoo') && !rain.has('woodpecker') && rain.has('train'))
  assert.ok(kinds(heard(...lake, {})).has('gull') && !kinds(heard(...wood, {})).has('gull'))
  assert.ok(kinds(heard(...lake, { season: 3 })).has('ice') && !kinds(heard(...lake, {})).has('ice'))
  assert.ok(!kinds(heard(...wood, { season: 3 })).has('ice'))

  for (const setting of [{ season: 0, timeOfDay: 'morning' }, { season: 1 }, { season: 2, timeOfDay: 'evening' }, { season: 3 }]) {
    const events = heard(...wood, setting)
    // Company, but never a crowd, and something within the first minute.
    assert.ok(events.length / 25 > 1.5 && events.length / 25 < 10)
    assert.ok(events[0].t < 60)
    for (const e of events) {
      assert.ok(e.level > 0 && e.level <= calls[e.kind].gain && Math.abs(e.pan) <= 0.8)
      assert.ok(e.times.length >= 1 && e.times.length <= 12)
      if (e.kind === 'train') assert.ok(e.distance >= 900 && e.dull < 1500)
    }
  }
})

test('calls come from their own direction, fade with distance and never pile up after a pause', () => {
  const s = { x: 0, z: 0, yaw: 0 }
  assert.ok(hearing('dog', [100, 0], s).pan > 0.7 && hearing('dog', [-100, 0], s).pan < -0.7)
  assert.ok(Math.abs(hearing('dog', [100, 0], s).pan + hearing('dog', [100, 0], { ...s, yaw: Math.PI }).pan) < 1e-9)
  for (const kind of callKinds) {
    const near = hearing(kind, [calls[kind].range * 0.1, 0], s), far = hearing(kind, [calls[kind].range * 0.7, 0], s)
    assert.ok(near.level > far.level && near.dull >= far.dull && near.echo <= far.echo)
    assert.equal(hearing(kind, [calls[kind].range, 0], s).level, 0)
  }
  const watch = callWatch(town, lottery(3)), at = { ...s, x: 1094, z: 211, season: 1, weather: 'clear', timeOfDay: 'morning' }
  for (let t = 0; t < 30; t += 0.1) watch(t, at)
  assert.deepEqual(watch(4000, at), [])
  assert.deepEqual(watch(4000.1, at), [])
  assert.ok(callSites(town).line.length > 15 && callSites(town).yards.length > 30)
})

test('the two road bells strike on the flashing clock and never catch up after a pause', () => {
  const listener = { ...crossing, yaw: 0 }, strikes = []
  const stage = { ...soundStage(context, {}), play: (clip, mix) => strikes.push({ clip, ...mix }) }
  const signal = crossingBells(context, stage, listener)
  assert.equal(signal(false, 0), false)
  assert.ok(signal(true, .04))
  assert.equal(strikes.length, 0) // Sound takes about 61 ms to reach the middle.
  for (let i = 5; i < 100; i++) signal(true, i / 100)
  assert.equal(strikes.length, 4)
  const [left, right] = strikes
  assert.ok(left.pan < -.5 && right.pan > .5)
  assert.equal(left.level, right.level)
  assert.notEqual(left.rate, right.rate)
  assert.ok(strikes.every(s => s.clip === left.clip && s.clip.duration / s.rate < .5))
  const { wave, peak, loud } = sampled(left.clip)
  assert.ok(!wave[0] && !wave.at(-1) && peak < .8 && loud > .15)
  listener.yaw = Math.PI
  signal(true, 1.07, 0)
  assert.ok(strikes[4].pan > .5 && strikes[4].dull < left.dull && strikes[4].level < left.level / 4)
  signal(false, 1.1)
  signal(false, 6.07)
  signal(true, 18.4)
  assert.equal(strikes.length, 6)
  signal(true, 18.57)
  assert.equal(strikes.length, 8)
})

test('a bell by the near gate arrives first and fades out before the next street', () => {
  const c = Math.cos(crossing.angle), s = Math.sin(crossing.angle)
  const post = crossing.x + (gate.u + .95) * c + gate.verge * s
  const listener = { x: post - 2, z: crossing.z + (gate.u + .95) * s - gate.verge * c, yaw: 0 }
  const strikes = []
  const signal = crossingBells(context, { stock() {}, sound() {}, play: (_, mix) => strikes.push(mix) }, listener)
  signal(true, .015)
  assert.equal(strikes.length, 1)
  signal(true, .14)
  assert.equal(strikes.length, 2)
  const [near, far] = strikes
  assert.ok(near.pan > .8 && far.pan < -.5 && near.level > 2 * far.level && near.dull > far.dull)
  listener.x = post + 164
  assert.ok(signal(true, .98))
  assert.ok(strikes[2].level > 0 && strikes[2].level < .00001)
  listener.x = post + 166
  assert.equal(signal(true, 1.49), false)
  assert.equal(strikes.length, 3)
})

test('one freight take follows the engine, waits at a stop and rolls past the listener', async () => {
  const starts = [], stops = [], state = { x: 0, z: -5, yaw: 0 }
  const point = () => ({ setTargetAtTime(value) { this.value = value } })
  const gain = point(), pan = point(), frequency = point(), playbackRate = point()
  const node = { connect: target => target, disconnect() {} }
  const audio = {
    currentTime: 0,
    createBufferSource: () => ({
      ...node, playbackRate, start: (...args) => starts.push(args), stop: time => stops.push(time),
    }),
    createBiquadFilter: () => ({ ...node, frequency, Q: {} }),
    createGain: () => ({ ...node, gain }),
    createStereoPanner: () => ({ ...node, pan }),
  }
  const stage = { sound(key) {
    assert.match(key, /^calltrain[01]$/)
    return Promise.resolve({ duration: 27 })
  } }
  const train = passingTrain(audio, stage, {}, state)
  const at = (x, speed = 10) => ({ x, z: 0, dx: 1, dz: 0, speed })
  await Promise.resolve()
  train(at(-190))
  assert.equal(starts.length, 0)
  audio.currentTime = 9
  train(at(-100))
  const approach = gain.value, distant = frequency.value
  assert.ok(approach > 0 && pan.value < -.7)
  audio.currentTime = 18
  train(at(-20, 0))
  assert.equal(playbackRate.value, 0)
  assert.equal(gain.value, 0)
  audio.currentTime = 24
  train(at(-20, 5))
  assert.equal(playbackRate.value, .5)
  audio.currentTime = 32
  train(at(50))
  assert.ok(Math.abs(pan.value) < .1 && gain.value > approach && frequency.value > distant)
  audio.currentTime = 37
  train(at(100))
  assert.ok(pan.value > .7)
  state.yaw = Math.PI
  train(at(100), 0)
  assert.ok(pan.value < -.7 && gain.value < approach && frequency.value < distant)
  train(null)
  assert.equal(gain.value, 0)
  assert.ok(stops[0] > audio.currentTime)
  assert.deepEqual(starts, [[9, 0]])
  // Returning to a walk mid-pass should pick up the wagons, not sound a second horn.
  const late = passingTrain(audio, stage, {}, state)
  await Promise.resolve()
  late(at(50))
  assert.deepEqual(starts[1], [37, 15])
})

test('an animal calls again in its own voice, but never the same way twice running', () => {
  const watch = callWatch(town, lottery(5)), s = { x: 1094, z: 211, yaw: 0, season: 1, weather: 'clear', timeOfDay: 'morning' }
  let barks = 0
  for (let t = 0; t < 4000; t += 0.1) for (const { kind, times } of watch(t, s)) {
    const { each, takes } = calls[kind]
    for (const [i, { take }] of times.entries()) {
      assert.ok(take >= 0 && take < takes)
      if (!i || !each) continue
      assert.equal(Math.floor(take / each), Math.floor(times[0].take / each))
      assert.notEqual(take, times[i - 1].take)
      barks += kind === 'dog'
    }
  }
  assert.ok(barks > 20)
})

test('each call opens and closes on silence', async () => {
  for (const kind of callKinds) for (let take = 0; take < calls[kind].takes; take++) {
    const { wave, peak } = sampled(await callSound(context, kind, take))
    assert.ok(peak > 0.8 && peak < 0.91, kind)
    assert.ok(Math.abs(wave[0]) < 1e-6 && Math.abs(wave.at(-1)) < 1e-6, kind)
  }
})

test('the limiter leaves ordinary levels alone and never clips', () => {
  for (const x of [0, 0.1, -0.5, limitKnee]) assert.equal(limited(x), x)
  const curve = limitCurve()
  for (let i = 1; i < curve.length; i++) assert.ok(curve[i] >= curve[i - 1])
  assert.ok(curve.at(-1) < 1 && curve.at(-1) > 0.99 && curve[0] === -curve.at(-1))
  assert.equal(curve[(curve.length - 1) / 2], 0)
  // Smooth across the knee, so there is no edge to hear.
  const slope = x => (limited(x + 1e-4) - limited(x - 1e-4)) / 2e-4
  assert.ok(Math.abs(slope(limitKnee - 0.01) - slope(limitKnee + 0.01)) < 0.01)
  assert.equal(limitRange, 2)
})

test('gusts rise and fall gently, harder in a storm, and move only the wind and what it stirs', () => {
  for (const storm of [false, true]) {
    let low = 9, high = 0, last = gust(0, storm)
    for (let t = 0; t < 900; t += 0.25) {
      const now = gust(t, storm)
      assert.ok(Math.abs(now - last) < 0.12)
      low = Math.min(low, now)
      high = Math.max(high, now)
      last = now
    }
    assert.ok(low > 0.6 && high < 1.25 && high - low > 0.25)
  }
  for (const name of windy) assert.ok(layers.includes(name))
  assert.ok(!windy.has('shore') && !windy.has('birds'))
  // Outdoor calls need to know how much of the outside is heard.
  const mix = natureMap(town), s = { yaw: 0, season: 1, weather: 'clear', timeOfDay: 'daytime' }
  assert.equal(mix({ ...s, x: 1094, z: 211 }).outside, 1)
  assert.equal(mix({ ...s, ...inRoom('kitchen') }).outside, 0)
  assert.equal(mix({ ...s, ...inRoom('kitchen'), air: 0.6 }).outside, 0.6)
})

test('rain and distant reports brighten gradually through a partly open sash', () => {
  for (const [closed, open] of [[1650, 18000], [290, 6800], [290, 3800]]) {
    const hear = air => outsideCutoff(closed, open, air)
    assert.equal(hear(0), closed)
    assert.ok(hear(.05) > closed && hear(.05) < 1.2 * closed)
    assert.ok(hear(.05) < hear(.2) && hear(.2) < hear(.6) && hear(.6) < open)
    assert.ok(Math.abs(hear(1) - open) < .01)
  }
})

test('rooms answer briefly and the open air answers late', () => {
  const small = space(context, { seconds: 0.5, decay: 11, taps: [0.007, 0.013], dull: 4200, seed: 1 })
  const { wave, peak } = sampled(small)
  assert.ok(peak > 0 && Math.abs(wave.at(-1)) < 1e-6)
  const energy = (from, to) => wave.slice(from * 48000, to * 48000).reduce((sum, v) => sum + v * v, 0)
  assert.ok(energy(0, 0.1) > 20 * energy(0.3, 0.4))
})

test('door, handling and water takes are cached separately and vary within their playback windows', async () => {
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: name === 'water' ? 21.36 : 47.52 }
  }, () => 0)
  sounds.prepareDoors()
  sounds.prepareDoors()
  assert.ok(!sounds.door('flat', 'shut'))
  await Promise.resolve()
  assert.deepEqual(requests, ['doors'])
  assert.ok(!sounds.door('candle', 'open'))
  assert.ok(!sounds.water('wade'))
  sounds.prepareWater()
  await Promise.resolve()
  assert.deepEqual(requests, ['doors', 'water'])
  for (let i = 0; i < 3; i++) {
    for (const [row, key] of doorRows.entries()) {
      const clip = key === 'flatshut' ? sounds.door('flat', 'shut') : sounds.door(key)
      assert.equal(clip.buffer.name, 'doors')
      assert.equal(clip.offset, (row * 2 + i % 2) * doorStride)
      assert.ok(clip.offset + clip.duration < clip.buffer.duration)
    }
    for (const [key, [first, spacing, count]] of Object.entries(waterRows)) {
      const clip = sounds.water(key)
      assert.equal(clip.buffer.name, 'water')
      assert.equal(clip.offset, first + spacing * (i % count))
      assert.ok(clip.offset + clip.duration < clip.buffer.duration)
    }
  }
  assert.deepEqual(requests, ['doors', 'water'])
})

test('short door and water files fall back until the next sound activation', async () => {
  let ready = false
  const sounds = walkFoley(async () => ({ duration: ready ? 48 : 21 }))
  sounds.prepareDoors()
  sounds.prepareWater()
  await new Promise(setImmediate)
  ready = true
  assert.ok(!sounds.door('lightOn') && !sounds.water('bubble'))
  sounds.retryMissing()
  sounds.prepareDoors()
  sounds.prepareWater()
  await Promise.resolve()
  assert.ok(sounds.door('lightOn') && sounds.water('bubble'))
})

test('brush and ice contacts load independently and do not repeat with the same foot', async () => {
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: name === 'brush' ? 2.8 : 2.6 }
  }, () => 0)
  assert.ok(!sounds.brush())
  await Promise.resolve()
  const offsets = new Set()
  for (let i = 0; i < 5; i++) {
    const clip = sounds.brush()
    assert.ok(clip.offset + clip.duration < 2.8)
    offsets.add(clip.offset)
  }
  assert.equal(offsets.size, 5)
  assert.deepEqual(requests, ['brush'])
  assert.ok(!sounds.glide())
  await Promise.resolve()
  const { offset, duration, buffer } = sounds.glide()
  assert.ok(offset > 0 && offset + duration < buffer.duration)
  assert.deepEqual(requests, ['brush', 'glide'])
})

test('the campfire waits for a complete recording and retries only on request', async t => {
  t.mock.method(console, 'warn', () => {})
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: requests.length === 1 ? 14 : 14.16 }
  })
  assert.equal(sounds.hearth(), undefined)
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(sounds.hearth(), null)
  sounds.retryMissing()
  assert.equal(sounds.hearth(), undefined)
  await Promise.resolve()
  assert.equal(sounds.hearth().duration, 14.16)
  assert.deepEqual(requests, ['hearth', 'hearth'])
})

test('snow and ice soften a crouched step but keep the full landing', () => {
  const step = (landing, low) => snowStep(2, landing, low, () => .5)
  assert.equal(step(false, true).gain, .45 * step(false, false).gain)
  assert.deepEqual(step(true, true), step(true, false))
})

test('long walks avoid the last three takes even with splashes and reel turns between steps', async () => {
  const sounds = walkFoley(async () => ({ duration: 18 }), dice(837))
  sounds.prepare({ season: 1 })
  sounds.prepareAngling()
  await Promise.resolve()
  const rows = [[], [], []]
  for (let i = 0; i < 120; i++) {
    const offsets = [sounds.contact('grass').offset, sounds.contact('wet').offset, sounds.snow(snowSlots)]
    sounds.action('reel')
    for (const [j, take] of offsets.entries()) {
      assert.ok(!rows[j].slice(-3).includes(take))
      rows[j].push(take)
    }
  }
  assert.deepEqual(rows.map(row => new Set(row).size), [contacts, contacts, snowSlots])
})

test('winter only loads once on snow, varies throws and keeps runner loops away from the bangs', async () => {
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: 29.04 }
  }, () => 0)
  sounds.prepare({ season: 1 })
  assert.ok(!sounds.winter('boot'))
  sounds.prepare({ season: 3 })
  sounds.prepare({ season: 3 })
  await Promise.resolve()
  assert.deepEqual(requests, ['steps', 'winter'])
  const actions = ['scoop', 'throw', 'powder', 'coat', 'wall', 'boot']
  const last = new Map()
  for (let i = 0; i < 10; i++) for (const kind of actions) {
    const clip = sounds.winter(kind)
    assert.equal(clip.buffer.name, 'winter')
    assert.notEqual(clip.offset, last.get(kind))
    assert.ok(clip.offset + clip.duration < 14.64)
    last.set(kind, clip.offset)
  }
  let end = 14.64
  for (const kind of ['sledSnow', 'sledIce', 'sledHard']) {
    const clip = sounds.winter(kind)
    assert.ok(clip.loop && clip.offset > end && clip.duration > 4)
    end = clip.offset + clip.duration
    assert.ok(end < clip.buffer.duration)
  }
  assert.ok(!sounds.winter('rush'))
})

test('outdoor steps and thunder load once, on demand, without delaying contacts', async () => {
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: name === 'winter' ? 29.04 : 18 }
  }, () => 0)
  sounds.prepare({ season: 3, weather: 'snow' })
  assert.deepEqual(requests, ['winter'])
  assert.ok(!sounds.winter('scoop'))
  sounds.prepare({ season: 1, weather: 'rain' })
  assert.deepEqual(requests, ['winter', 'steps'])
  assert.ok(!sounds.contact('grass'))
  sounds.prepare({ season: 1, weather: 'thunderstorm' })
  sounds.prepare({ season: 1, weather: 'thunderstorm' })
  assert.ok(!sounds.thunder(200, 1))
  await Promise.resolve()
  assert.deepEqual(requests, ['winter', 'steps', 'thunder', 'hills'])
  assert.equal(sounds.thunder(200, 1).name, 'thunder')
  assert.equal(sounds.thunder(1500, 1).name, 'hills')
  assert.ok(!sounds.contact('boards'))
  // Returning from a verge or playing a splash doesn't reset the last take.
  for (let i = 0; i <= contacts; i++) for (const [row, name] of stepRows.entries()) {
    const step = sounds.contact(name === 'litter' && i % 2 ? 'leaves' : name)
    assert.equal(step.buffer.name, 'steps')
    assert.equal(step.offset, (row * contacts + i % contacts) * stride)
    assert.equal(step.duration, contactLength)
  }
})

test('floor contacts load once on entry or on an outdoor plank and vary separately per surface', async () => {
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: floorRows.length * contacts * stride }
  }, () => 0)
  assert.ok(!sounds.contact('wood'))
  assert.deepEqual(requests, ['floors'])
  sounds.prepareFloors()
  assert.ok(!sounds.contact('tile'))
  await Promise.resolve()
  for (let i = 0; i <= contacts; i++) for (const [row, name] of floorRows.entries()) {
    const step = sounds.contact(name)
    assert.equal(step.buffer.name, 'floors')
    assert.equal(step.offset, (row * contacts + i % contacts) * stride)
    assert.equal(step.duration, contactLength)
  }
  assert.deepEqual(requests, ['floors'])
})

test('all surfaces have recordings and the less common ones wait for a step', async () => {
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: trackRows.length * contacts * stride }
  }, () => 0)
  assert.deepEqual([...stepRows.filter(name => name !== 'wet'), 'leaves', ...floorRows, ...trackRows].sort(),
    [...surfaces].sort())
  sounds.prepare({ season: 1 })
  assert.ok(!sounds.contact('unknown'))
  assert.deepEqual(requests, ['steps'])
  assert.ok(!sounds.contact('sand'))
  await Promise.resolve()
  for (const [row, name] of trackRows.entries()) {
    const a = sounds.contact(name), b = sounds.contact(name)
    assert.equal(a.buffer.name, 'tracks')
    assert.equal(a.offset, row * contacts * stride)
    assert.equal(b.offset, (row * contacts + 1) * stride)
    assert.equal(b.duration, contactLength)
  }
  assert.deepEqual(requests, ['steps', 'tracks'])
})

test('the cassette keys and lid have distinct movements, with three takes for handling tapes', async () => {
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: 5.28 }
  }, () => 0)
  assert.ok(!sounds.deck('clink'))
  assert.deepEqual(requests, [])
  sounds.prepareDeck()
  assert.ok(!sounds.deck('key'))
  await Promise.resolve()
  for (const [i, kind] of ['key', 'releaseKey', 'lid', 'closeLid', 'shuffle'].entries()) {
    for (let take = 0; take < (kind === 'shuffle' ? 3 : 2); take++) {
      const clip = sounds.deck(kind)
      assert.equal(clip.buffer.name, 'deck')
      assert.ok(Math.abs(clip.offset - (i * 2 + take) * .48) < .001)
      assert.ok(clip.duration < .45)
    }
  }
  assert.deepEqual(requests, ['deck'])
})

test('a truncated file leaves synthesis available and retries only on re-entry', async t => {
  t.mock.method(console, 'warn', () => {})
  let attempts = 0
  const sounds = walkFoley(async () => ({ duration: ++attempts === 1 ? 14 : 18 }))
  const day = { season: 0, weather: 'clear' }
  sounds.prepare(day)
  await new Promise(setImmediate)
  sounds.prepare(day)
  assert.equal(attempts, 1)
  assert.ok(!sounds.contact('earth'))
  sounds.retryMissing()
  sounds.prepare(day)
  await Promise.resolve()
  assert.equal(attempts, 2)
  assert.ok(sounds.contact('earth'))
})

test('handling cues vary within their own row and never borrow meal or deck sounds', async () => {
  const requested = []
  const foley = walkFoley(async name => {
    requested.push(name)
    return { name, duration: 14.4 }
  }, () => 0)
  assert.ok(!foley.handling('key') && !foley.handling('munch'))
  assert.deepEqual(requested, [])
  assert.ok(!foley.handling('coins'))
  foley.prepareHandling()
  await Promise.resolve()
  for (let i = 0; i < 3; i++) {
    for (const [row, kind] of ['drawItem', 'stowItem', 'wrapper', 'uncap', 'fizz', 'coins'].entries()) {
      const clip = foley.handling(kind)
      assert.equal(clip.offset, (row * 3 + i) * .8)
      assert.ok(clip.offset + clip.duration < clip.buffer.duration)
    }
  }
  assert.deepEqual(requested, ['handling'])
})

test('the kitchen loads once and each action varies within its own time window', async () => {
  const requests = []
  const foley = walkFoley(async name => {
    requests.push(name)
    return { name, duration: 18.96 }
  }, () => 0)
  assert.ok(!foley.kitchen('coins'))
  assert.deepEqual(requests, [])
  assert.ok(!foley.kitchen('simmer'))
  foley.prepareKitchen()
  await Promise.resolve()
  for (const [kind, first, seconds] of [['simmer', 0, 2.02], ['fry', 4.16, 2.02], ['kettle', 8.32, 2.02],
    ['pour', 12.48, 1.3], ['fillCup', 15.2, .86], ['dish', 17.04, .58]]) {
    for (let i = 0; i < (kind === 'dish' ? 3 : 2); i++) {
      const clip = foley.kitchen(kind)
      assert.ok(Math.abs(clip.offset - first - i * (seconds + .06)) < 1e-6)
      assert.ok(Math.abs(clip.duration - seconds) < 1e-6)
      assert.ok(clip.offset + clip.duration < clip.buffer.duration)
    }
  }
  assert.deepEqual(requests, ['kitchen'])
})

test('the reel fits between winds and varies independently of the float', async () => {
  const requests = []
  const foley = walkFoley(async name => {
    requests.push(name)
    return { name, duration: 15.24 }
  }, () => 0)
  assert.ok(!foley.action('pip'))
  assert.deepEqual(requests, [])
  assert.ok(!foley.action('plip'))
  foley.prepareAngling()
  await Promise.resolve()
  const offsets = new Set()
  for (let i = 0; i < 5; i++) {
    const clip = foley.action('reel')
    assert.ok(clip.duration / .92 < .42)
    offsets.add(clip.offset)
    assert.ok(foley.action('bite').offset > foley.action('plip').offset)
  }
  assert.equal(offsets.size, 5)
  assert.deepEqual(requests, ['angling'])
})

test('the stage cuts each shoe contact in buffer time even with a pitch shift', () => {
  const starts = [], node = { connect: target => target }
  const stage = soundStage({
    currentTime: 2,
    createGain: () => ({ ...node, gain: {} }),
    createBufferSource: () => ({ ...node, playbackRate: {}, start: (...args) => starts.push(args) }),
  }, {})
  stage.play({ duration: 18 }, { level: .1, rate: .88, delay: .5, offset: stride, duration: contactLength })
  stage.play({ duration: .2 }, { level: .1 })
  assert.deepEqual(starts, [[2.5, stride, contactLength], [2]])
})

test('a rising or falling call bends over its own slot at the cat’s speed', () => {
  const points = []
  const record = (v, t) => points.push([v, t])
  const stage = soundStage({
    currentTime: 3,
    createGain: () => ({ gain: {}, connect() {} }),
    createBufferSource: () => ({
      playbackRate: {}, connect: target => target, start() {},
      detune: { setValueAtTime: record, linearRampToValueAtTime: record },
    }),
  }, {})
  for (const bend of [-120, 120]) {
    stage.play({ duration: 77.94 }, { level: .2, bend, rate: .8, duration: .8, delay: .5 })
    assert.deepEqual(points.splice(0), [[-.7 * bend, 3.5], [0, 3.96], [bend, 4.4]])
  }
})

test('autumn and food clips are independent and loaded only on demand', async () => {
  const requests = []
  const sounds = walkFoley(async name => {
    requests.push(name)
    return { name, duration: 18 }
  }, () => 0)
  sounds.prepare({ season: 1 })
  await Promise.resolve()
  assert.deepEqual(requests, ['steps'])
  sounds.prepare({ season: 2 })
  assert.equal(sounds.contact('leaves').buffer.name, 'steps')
  await Promise.resolve()
  assert.equal(sounds.contact('leaves').buffer.name, 'underfoot')
  assert.equal(sounds.contact('litter').buffer.name, 'steps')
  sounds.prepareMeal()
  sounds.prepareMeal()
  assert.ok(!sounds.meal('crunch', 'aport'))
  await Promise.resolve()
  assert.deepEqual(requests, ['steps', 'underfoot', 'meal'])
  const choices = [['crunch', 'kartofel'], ['crunch', 'aport'], ['munch', 'alenka'], ['munch', null], ['sip', 'buratino']]
  for (let take = 0; take < 4; take++) for (const [row, [kind, food]] of choices.entries()) {
    const bite = sounds.meal(kind, food)
    assert.equal(bite.offset, (row * 3 + take % 3) * .8)
    assert.equal(bite.buffer.name, 'meal')
    assert.equal(bite.duration, .74)
  }
  assert.ok(!sounds.meal('wrapper', 'alenka'))
})

test('Lightfoot halves local footfalls only while walking in Story', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const s = { mode: 'walk', lightfoot: 3 }
  assert.equal(stepGain(s, false), .5)
  assert.equal(stepGain(s, true), 1)
  assert.equal(stepGain(s, false, { gain: .3 }), 1)
  for (const state of [{ lightfoot: 0 }, { swimming: true }, { wading: true }, { ride: {} }, { seat: {} }])
    assert.equal(stepGain({ ...s, ...state }, false), 1)
  play('explore')
  assert.equal(stepGain(s, false), 1)
})
