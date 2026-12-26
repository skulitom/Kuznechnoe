import assert from 'node:assert/strict'
import { test } from 'node:test'
import { badges, chapters, goals } from '../src/badges.js'
import { pocket } from '../src/pocket.js'
import { outings, hikes, summit, highGround, apart } from '../src/outings.js'
import { places } from '../src/places.js'
import { play } from '../src/gameMode.js'
import { firX, firZ } from '../src/plazas.js'
import { foodIds } from '../src/foodPlan.js'
import { readHeights, readTown } from './townData.mjs'
import { cutExcavation, ruinsFloor } from '../src/forestPlan.js'
import { sampler } from '../src/paving.js'
import { bounds, walker } from '../src/walk.js'
import { openGround } from '../src/outskirts.js'

const town = readTown()
const raw = readHeights()
const H = sampler(raw)
const spot = id => hikes(town).find(h => h.id === id)

// A walker who goes wherever the test says, a couple of metres at a time.
function trip(at, more = {}, data) {
  let saved = data
  const store = () => ({ getItem: () => saved ?? null, setItem: (_, text) => { saved = text } })
  const won = [], bag = pocket(id => won.push(id), store)
  const s = { mode: 'walk', x: at[0], z: at[1], jump: 0, crouch: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', event: 'none' }
  const player = { onRoof: false, surface: H }
  const friends = { others: [], waving: false }, snow = { bursts: [] }, quarry = { event: null }
  Object.assign(s, more)
  const out = outings({ s, player, bag, data: town, friends, snow, quarry })
  const wait = (time = .3) => { for (let t = 0; t < time; t += .05) out.step(.05) }
  const go = (x, z) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x - s.x, z - s.z) / 2)), from = [s.x, s.z]
    for (let i = 1; i <= n; i++) {
      s.x = from[0] + (x - from[0]) * i / n
      s.z = from[1] + (z - from[1]) * i / n
      wait(.25)
    }
  }
  const land = (x, z) => { Object.assign(s, { x, z }); wait() }
  wait()
  return { s, bag, won, player, friends, snow, quarry, out, wait, go, land, get saved() { return saved } }
}

test('every achievement has two languages, one chapter and a goal it can count to', () => {
  const listed = chapters.flatMap(c => c.ids)
  assert.deepEqual([...listed].sort(), Object.keys(badges).sort())
  assert.equal(new Set(listed).size, listed.length)
  for (const words of Object.values(badges)) {
    assert.equal(words.length, 4)
    assert.ok(/[а-яё]/i.test(words[0] + words[2]) && !/[а-яё]/i.test(words[1] + words[3]))
  }
  for (const place of [0, 1]) assert.equal(new Set(Object.values(badges).map(w => w[place])).size, listed.length)
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }))
  for (const id of listed) assert.deepEqual(bag.progress(id), goals[id] && [0, goals[id]])
  assert.ok(places.length >= goals.places)
})

test('the named summit is the highest ground a walker can reach', () => {
  let best = -Infinity, at
  for (let x = bounds.west; x <= bounds.east; x += 4) for (let z = bounds.north; z <= bounds.south; z += 4) {
    if (!openGround(x, z)) continue
    if (H(x, z) > best) [best, at] = [H(x, z), [x, z]]
  }
  assert.ok(Math.hypot(at[0] - summit[0], at[1] - summit[1]) < 6)
  assert.equal(Math.round(H(...summit)), 70)
})

test('each hike can be finished on foot from the nearest road or track', () => {
  const ends = { summit: [[-461.3, -935], [-500.6, -1051.1], summit], overlook: [[1612, 483], [1600, 460], [1584, 460]],
    mast: [[1746, -59.8], [1760, -28]], bog: [[1610, -500], [1585, -531], [1579, -573]], pond: [[1939.4, 60.6], [1975, 158]] }
  for (const [id, line] of Object.entries(ends)) {
    const s = { mode: 'walk', x: line[0][0], z: line[0][1], yaw: 0, pitch: 0, season: 1 }
    const p = walker(town, s, true, H, H)
    p.reset()
    const { gap, away } = spot(id)
    assert.ok(gap(s.x, s.z) >= Math.min(away, 15), id + ' starts outside')
    let left = 60
    for (const [x, z] of line.slice(1)) {
      while (Math.hypot(x - s.x, z - s.z) > 1 && gap(s.x, s.z) > 0 && left > 0) {
        s.yaw = Math.atan2(s.x - x, s.z - z)
        p.step(.05, 0, -1, true)
        left -= .05
      }
    }
    assert.ok(gap(s.x, s.z) <= 0, `${id} stops ${gap(s.x, s.z).toFixed(1)} m short at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`)
  }
})

test('the forest pit counts from whichever side you come down into it', () => {
  const heights = raw.slice()
  cutExcavation(heights)
  const base = sampler(heights), floor = (x, z) => ruinsFloor(x, z, base(x, z)), { gap } = spot('ruins')
  for (let side = 0; side < 24; side++) {
    const a = side * Math.PI / 12
    const s = { mode: 'walk', x: 1096 + 45 * Math.sin(a), z: 211 - 45 * Math.cos(a), yaw: -a + Math.PI, pitch: 0, season: 1 }
    const p = walker(town, s, true, floor, base)
    p.reset()
    assert.ok(gap(s.x, s.z) >= 15)
    for (let t = 0; t < 12 && gap(s.x, s.z) > 0; t += .05) p.step(.05, 0, -1, true)
    assert.ok(gap(s.x, s.z) <= 0, `side ${side} stops ${gap(s.x, s.z).toFixed(2)} m short`)
    assert.ok(floor(s.x, s.z) < 27.3, 'down on the gravel')
  }
})

test('a hike counts when you walk there and not when the map drops you on the spot', () => {
  const t = trip([0, 0])
  t.land(...summit)
  t.wait(2)
  t.go(summit[0] + 20, summit[1])
  t.go(...summit)
  assert.ok(!t.won.includes('summit'))
  t.land(summit[0] + 130, summit[1] + 60)
  t.go(...summit)
  assert.deepEqual(t.won, ['summit'])
  const { from } = t.out.status()
  assert.deepEqual(from, [summit[0] + 130, summit[1] + 60])
  for (const [id, start, end] of [['ruins', [1132, 156], [1095.3, 188.9]], ['overlook', [1600, 460], [1584, 460]],
    ['mast', [1746, -59.8], [1763, -26]], ['pond', [1939.4, 60.6], [1975, 160]], ['bog', [1585, -531], [1579, -567]]]) {
    const walk = trip(end)
    walk.wait(1)
    assert.ok(!walk.won.includes(id), id)
    walk.land(...start)
    walk.go(...end)
    assert.ok(walk.won.includes(id), id)
  }
})

test('three hills must be apart, and a morning on one of them counts too', () => {
  const t = trip([-508, -900])
  t.go(-508, -1080)
  assert.equal(t.bag.hills.length, 1)
  t.go(-508, -1140)
  t.go(-508, -1085)
  assert.equal(t.bag.hills.length, 1)
  t.land(-760, 200)
  t.player.onRoof = true
  t.go(-760, 45)
  assert.equal(t.bag.hills.length, 1, 'a roof is no hill')
  t.player.onRoof = false
  t.wait()
  assert.deepEqual(t.bag.progress('hills'), [2, 3])
  assert.ok(!t.won.includes('sunrise') && !t.won.includes('hills'))
  t.land(-430, -620)
  t.s.timeOfDay = 'morning'
  t.go(-430, -477)
  assert.ok(t.won.includes('sunrise') && t.won.includes('hills'))
  const [a, b, c] = t.bag.hills
  for (const [p, q] of [[a, b], [b, c], [a, c]]) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) >= apart)
  for (const [x, z] of [a, b, c]) assert.ok(H(x, z) > highGround - .2)
})

test('the walk to Okunovka survives a refresh and starts over after a trip over the map', () => {
  const t = trip([1114.65, -158.95])
  t.go(400, -400)
  t.bag.step()
  const later = trip([400.3, -400.2], {}, t.saved)
  assert.deepEqual(later.out.status().via, ['centre'])
  later.go(-823, -1540)
  assert.ok(later.won.includes('trek'))
  // The other way round, with a lift in between.
  const back = trip([-823, -1540])
  back.go(-500, -1200)
  back.land(900, -200)
  back.go(1114, -159)
  assert.ok(!back.won.includes('trek'))
  back.go(-823, -1540)
  assert.ok(back.won.includes('trek'))
  // A broken save is a fresh start.
  for (const walk of [7, { from: [1], at: null }, { from: ['a', 2], at: [1, 2] }, { from: [1, 2], at: [1e9, 2] }])
    assert.equal(trip([0, 0], {}, JSON.stringify({ walk, hills: [[1], 'x', [2, 3]], visited: ['nowhere', 'lake'], tasted: 4 })).bag.hills.length, 1)
})

test('a trip over the map starts another walk on the very next frame', () => {
  const t = trip([1114, -158])
  Object.assign(t.s, { x: 300, z: 40 })
  t.out.step(.016)
  assert.deepEqual(t.bag.walk, { from: [300, 40], at: [300, 40], via: [] })
})

test('the map and links start another walk before any frame, a refresh on the spot does not', () => {
  const t = trip([1114, -158])
  t.go(1114, -120)
  const { walk } = t.bag
  t.out.land()
  assert.equal(t.bag.walk, walk)
  Object.assign(t.s, { x: 300, z: 40 })
  t.out.land()
  assert.deepEqual(t.out.status().from, [300, 40])
})

test('places on the map add up only on foot, and each one once', () => {
  const t = trip([0, 0])
  const far = places.filter(p => places.every(q => q === p || [q.walk, q.otherWalk?.walk].filter(Boolean).every(w => Math.hypot(w[0] - p.walk[0], w[1] - p.walk[1]) > 60)))
  assert.ok(far.length > 5)
  t.land(...far[0].walk)
  t.wait(1)
  assert.equal(t.bag.visited.size, 0)
  for (const p of far.slice(0, 5)) for (let i = 0; i < 2; i++) {
    t.land(p.walk[0] + 50, p.walk[1])
    t.go(...p.walk)
  }
  assert.deepEqual([...t.bag.visited].sort(), far.slice(0, 5).map(p => p.id).sort())
  for (const p of places) t.bag.visit(p.id)
  assert.equal(t.won.filter(id => id === 'places').length, 1)
  assert.deepEqual(t.bag.progress('places'), [25, 25])
  assert.equal(JSON.parse(t.saved).visited.length, places.length)
})

test('weather, water, the New Year tree and quarry blasts count where they happen', () => {
  const t = trip([-823, -1500])
  t.wait()
  assert.deepEqual(t.won, [])
  t.s.weather = 'thunderstorm'
  t.wait()
  t.s.onIce = true
  t.wait()
  assert.deepEqual(t.won, ['storm', 'ice'])
  t.land(firX + 5, firZ + 5)
  t.s.event = 'new-year'
  t.wait()
  t.player.onRoof = true
  t.wait()
  assert.ok(!t.won.includes('roof'), 'the bed of a lorry is no roof')
  const [, ring] = town.buildings.find(b => b[2] === 'apartments'), middle = k => ring.reduce((sum, p) => sum + p[k], 0) / ring.length
  t.land(middle(0), middle(1))
  t.quarry.event = { elapsed: 0 }
  t.wait()
  assert.ok(!t.won.includes('quarry'))
  t.land(953, -1519)
  assert.deepEqual(t.won, ['storm', 'ice', 'newYear', 'roof', 'quarry'])
  // Shallow water is still the lake. The shore is not.
  const swim = trip([-900, -1700], { swimming: true })
  swim.go(-900, -1900)
  Object.assign(swim.s, { swimming: false })
  swim.wait()
  swim.s.swimming = true
  swim.go(-900, -1700)
  assert.ok(!swim.won.includes('farSwim'))
  Object.assign(swim.s, { swimming: false, wading: true })
  swim.go(-900, -1690)
  Object.assign(swim.s, { swimming: true, wading: false })
  swim.go(-900, -1810)
  assert.ok(swim.won.includes('farSwim'))
})

test('walking with a friend counts for what the two of you do together', () => {
  const t = trip([0, 0]), y = () => H(t.s.x, t.s.z)
  const p = { slot: 1, x: 200, z: 0, y: H(200, 0) }
  t.friends.others.push(p)
  t.go(0, 110)
  assert.deepEqual(t.won, [], 'too far apart')
  const beside = (dx = 1.5, dy = 0) => Object.assign(p, { x: t.s.x + dx, z: t.s.z, y: y() + dy })
  for (let i = 0; i < 60; i++) {
    beside()
    t.go(0, t.s.z + 2)
  }
  assert.deepEqual(t.won, ['together'])
  t.s.wave = {}
  t.wait(1)
  t.s.wave = null
  assert.ok(!t.won.includes('waves'))
  t.wait(3)
  t.friends.waving = true
  t.wait()
  t.friends.waving = false
  assert.equal(t.won.at(-1), 'waves')
  t.s.seat = {}
  t.wait()
  assert.equal(t.won.at(-1), 'waves')
  beside()
  p.seatYaw = 1
  t.wait()
  assert.equal(t.won.at(-1), 'sideBySide')
  delete p.seatYaw
  t.s.seat = null
  t.s.crouch = .67
  beside(.2, .85)
  p.onShoulders = true
  t.wait()
  assert.equal(t.won.at(-1), 'shoulders')
  p.onShoulders = false
  t.s.crouch = 0
  t.s.flip = .4
  t.wait()
  assert.equal(t.won.at(-1), 'flip')
  t.s.flip = 0
  t.snow.bursts = [{ hit: true, mine: false }, { hit: false, mine: true }]
  t.wait()
  assert.equal(t.won.at(-1), 'flip')
  t.snow.bursts.push({ hit: true, mine: true })
  t.wait()
  assert.equal(t.won.at(-1), 'snowball')
  p.sparkTime = 0
  t.friends.sparkTarget = p
  t.wait()
  assert.equal(t.won.at(-1), 'snowball')
  p.sparkTime = 44
  t.friends.sparkTarget = undefined
  t.wait()
  assert.equal(t.won.at(-1), 'spark')
  t.land(summit[0] + 150, summit[1])
  beside()
  t.go(...summit)
  assert.equal(t.won.at(-1), 'summit')
  beside(6)
  t.wait()
  assert.equal(t.won.at(-1), 'roped')
  t.friends.others.push({ slot: 2, x: 900, z: 0, y: 0 }, { slot: 3, x: 900, z: 0, y: 0 })
  t.wait()
  assert.equal(t.won.at(-1), 'four')
  assert.equal(new Set(t.won).size, t.won.length)
})

test('tasting and long walks add up over visits', () => {
  const t = trip([0, 0])
  for (const id of ['berries', 'berries', 'burs', 'clocks', 'blueberries']) t.bag.taste(id)
  assert.deepEqual(t.bag.progress('berries'), [2, 3])
  for (const id of foodIds.slice(0, 9)) t.bag.taste(id)
  const later = trip([0, 0], {}, t.saved)
  assert.deepEqual(later.bag.progress('snacks'), [9, 10])
  later.bag.taste('raspberries')
  later.bag.taste(foodIds[9])
  assert.deepEqual(later.won, ['berries', 'snacks'])
  const veteran = trip([0, 0], {}, JSON.stringify({ steps: 12345, earned: ['steps'] }))
  veteran.bag.step()
  assert.deepEqual(veteran.won, ['farSteps'])
  assert.deepEqual(veteran.bag.progress('farSteps'), [10000, 10000])
})

test('a late journey can still add a return stop after earning the places badge', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const stop = places.find(p => p.id === 'power')
  const a = trip([stop.walk[0] + 55, stop.walk[1]])
  for (const p of places.filter(p => p !== stop).slice(0, goals.places)) a.bag.visit(p.id)
  assert.ok(a.bag.earned.has('places'))
  assert.ok(!a.bag.visited.has(stop.id))
  a.go(...stop.walk)
  assert.ok(a.bag.visited.has(stop.id))
  assert.equal(a.won.filter(id => id === 'places').length, 1)
})
