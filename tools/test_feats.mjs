// The achievements for what somebody does, rather than for where they walk.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { badges, chapters, goals } from '../src/badges.js'
import { fast, feats, found, lost } from '../src/feats.js'
import { camps } from '../src/firePlan.js'
import { fishIds } from '../src/fishPlan.js'
import { foundLine } from '../src/lessons.js'
import { mushroomIds } from '../src/mushroomPlan.js'
import { outings } from '../src/outings.js'
import { longThrow, pocket } from '../src/pocket.js'
import { rareIds } from '../src/rarePlan.js'
import { sledId } from '../src/sledPlan.js'
import { canIds } from '../src/sprayPlan.js'
import { terrain, town } from './land.mjs'

// Somebody who does as the test says. `after` lets the time for one more look go by.
function life(data) {
  let saved = data
  const store = () => ({ getItem: () => saved ?? null, setItem: (_, text) => { saved = text } })
  const won = [], told = [], bag = pocket(id => won.push(id), store, null, (...news) => told.push(news))
  const s = { mode: 'walk', x: 1000, z: 1000, jump: 0, crouch: 0, season: 0, weather: 'clear', timeOfDay: 'daytime', mains: 1 }
  const player = { onRoof: false, surface: terrain }, friends = { others: [], waving: false }
  const fishing = { line: { stage: 'ready' } }, sledding = { status: () => ({ train: life.train }) }, fires = [], beasts = {}
  const cats = { near: null, status: () => cats.near }
  life.train = []
  const extra = feats({ s, player, bag, friends, fishing, sledding, campfire: { around: () => fires }, cats: () => cats, animals: () => beasts })
  const out = outings({ s, player, bag, data: town, friends, snow: { bursts: [] }, quarry: { event: null }, also: extra.step })
  const after = (time = .3) => { for (let t = 0; t < time; t += .05) out.step(.05) }
  const go = (x, z) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x - s.x, z - s.z) / 2)), from = [s.x, s.z]
    for (let i = 1; i <= n; i++) {
      s.x = from[0] + (x - from[0]) * i / n
      s.z = from[1] + (z - from[1]) * i / n
      after(.25)
    }
  }
  const land = (x, z) => { Object.assign(s, { x, z }); after() }
  after()
  return { s, bag, won, told, player, friends, fishing, fires, beasts, cats, extra, after, go, land, get saved() { return saved } }
}

test('every achievement has a picture of its own in the phone', () => {
  const [, block] = readFileSync('src/phone.js', 'utf8').split('const badgeIcons = {'), listed = [...block.split('\n}')[0].matchAll(/^ {2}(\w+): (\w+),$/gm)]
  assert.deepEqual(listed.map(([, id]) => id).sort(), Object.keys(badges).sort())
  // Two that sit in one chapter never look the same.
  const icon = new Map(listed.map(([, id, name]) => [id, name]))
  for (const { ids, name } of chapters) assert.equal(new Set(ids.map(id => icon.get(id))).size, ids.length, name[1])
})

test('fish, mushrooms and paint count once for each kind, over many visits', () => {
  const t = life()
  t.fishing.line = { stage: 'caught', id: fishIds[0] }
  t.after(3)
  assert.deepEqual(t.won, ['fish'])
  assert.deepEqual(t.told, [['fishes', fishIds[0], 1, goals.fishes]])
  for (const id of ['boot', ...fishIds.slice(1, 3)]) {
    t.fishing.line = { stage: 'caught', id }
    t.after()
  }
  t.fishing.line = { stage: 'ready' }
  for (const id of mushroomIds.slice(0, 2)) t.bag.buyFood(id)
  t.bag.buyFood('muhomor')
  t.bag.cans.add(canIds[1])
  t.after()
  assert.deepEqual([t.bag.progress('fishes')[0], t.bag.progress('mushrooms')[0], t.bag.progress('paint')[0]], [3, 3, 1])
  for (const [kind, id, count, goal] of t.told) assert.ok(foundLine(kind, id, count, goal).includes(`${count} из ${goal}`))
  // The cans are gone after a reload, but not that they were found.
  const later = life(t.saved)
  for (const id of canIds) later.bag.cans.add(id)
  for (const id of mushroomIds.slice(3, 6)) later.bag.buyFood(id)
  later.fishing.line = { stage: 'caught', id: fishIds[4] }
  later.after()
  assert.deepEqual([...later.won].sort(), ['fishes', 'mushrooms', 'paint'])
  assert.deepEqual(life(JSON.stringify({ notes: { fishes: ['whale', fishIds[0]], rings: 7, seasons: null }, binned: 'many' })).bag.progress('fishes'), [1, 4])
})

test('snow, sleds and cushions', () => {
  const t = life()
  t.s.ride = { speed: fast - .1, own: true }
  t.after()
  assert.deepEqual(t.won, [])
  t.s.ride.speed = fast
  t.after()
  assert.deepEqual(t.won, ['sled'])
  t.s.ride = null
  t.bag.buyFood(sledId, 1)
  t.after()
  assert.equal(t.won.at(-1), 'oldSled')
  t.s.seat = { snow: true }
  t.s.sweep = .3
  t.after()
  assert.equal(t.won.at(-1), 'oldSled')
  t.s.sweep = .97
  t.after()
  assert.equal(t.won.at(-1), 'angel')
  t.s.seat = { den: 0 }
  t.after()
  assert.equal(t.won.at(-1), 'den')
})

test('a summer night, a storm that takes the power, a squirrel and a whole year', () => {
  const t = life()
  t.s.swimming = true
  t.s.timeOfDay = 'night'
  t.after()
  assert.deepEqual(t.won, [])
  t.s.season = 1
  t.after()
  assert.deepEqual(t.won, ['whiteSwim'])
  t.s.swimming = false
  t.s.mains = 0
  t.after()
  assert.equal(t.won.at(-1), 'dark')
  t.beasts.held = { kind: 'elk' }
  t.after()
  assert.equal(t.won.at(-1), 'dark')
  t.beasts.held = { kind: 'squirrel' }
  t.after()
  assert.equal(t.won.at(-1), 'squirrel')
  for (const season of [0, 1, 2, 3]) {
    t.s.season = season
    // Changing the season without a walk in it is not enough, nor is a trip over the map.
    t.land(t.s.x + 300, t.s.z)
    assert.equal(t.bag.progress('seasons')[0], season)
    t.go(t.s.x + 110, t.s.z)
    assert.equal(t.bag.progress('seasons')[0], season + 1)
  }
  assert.equal(t.won.at(-1), 'seasons')
  assert.ok(!t.told.length, 'nobody is told about seasons')
})

test('old campfires count on foot, and a cat that comes along for a while', () => {
  const t = life()
  for (const [x, z] of camps.slice(0, 2)) t.land(x, z)
  assert.deepEqual(t.bag.progress('rings'), [0, 5])
  for (const [x, z] of camps.slice(0, 5)) {
    t.land(x + 25, z)
    t.go(x + 1, z)
  }
  assert.deepEqual(t.won, ['rings'])
  assert.equal(t.told.filter(([kind]) => kind === 'rings').length, 5)
  t.land(1000, 1000)
  t.cats.near = { visiting: false, walking: true, distance: 2 }
  t.go(1050, 1000)
  t.cats.near = { visiting: true, walking: true, distance: 12 }
  t.go(1100, 1000)
  assert.ok(!t.won.includes('catTail'))
  t.cats.near.distance = 2
  t.go(1120, 1000)
  assert.ok(!t.won.includes('catTail'))
  t.go(1135, 1000)
  assert.equal(t.won.at(-1), 'catTail')
})

test('friends who have lost each other have to meet on foot', () => {
  const t = life(), p = { slot: 1, x: 1003, z: 1000, y: terrain(1003, 1000) }
  const walks = (x, z) => {
    const n = Math.ceil(Math.hypot(x - p.x, z - p.z) / 2), from = [p.x, p.z]
    for (let i = 1; i <= n; i++) {
      Object.assign(p, { x: from[0] + (x - from[0]) * i / n, z: from[1] + (z - from[1]) * i / n })
      t.after(.25)
    }
  }
  t.friends.others.push(p)
  t.after()
  walks(1000 + lost - 20, 1000)
  walks(1003, 1000)
  assert.ok(!t.won.includes('reunion'), 'that was not far enough')
  walks(1000 + lost + 20, 1000)
  assert.deepEqual(t.extra.status().parted, [1])
  // Over the map, both ways.
  Object.assign(p, { x: 1003 })
  t.after()
  assert.ok(!t.won.includes('reunion'))
  walks(1000 + lost + 20, 1000)
  t.land(p.x - 4, 1000)
  assert.ok(!t.won.includes('reunion'))
  walks(p.x + lost + 20, 1000)
  t.go(p.x - found + 1, 1000)
  assert.ok(t.won.includes('reunion'))
})

test('a replacement in the same slot has to make their own return journey', () => {
  const t = life()
  let visit = {}
  t.friends.visit = () => visit
  const meet = distance => {
    const x = 1000 + distance
    t.friends.others[0] = { slot: 1, x, z: 1000, y: terrain(x, 1000) }
    t.after()
  }
  for (let d = lost + 2; d >= found; d -= 2) meet(d)
  assert.deepEqual(t.extra.status().parted, [1])
  visit = {}
  meet(found - 1)
  assert.ok(!t.won.includes('reunion'))
  assert.deepEqual(t.extra.status().parted, [])
  for (let d = lost + 2; d >= found - 2; d -= 2) meet(d)
  assert.ok(t.won.includes('reunion'))
})

test('a train of sleds, one fire and a jump off the shoulders', () => {
  const t = life()
  t.s.ride = { speed: 5, own: true }
  t.after()
  assert.deepEqual(t.won, [])
  life.train = [{ slot: 1 }]
  t.after()
  assert.deepEqual(t.won, ['convoy'])
  t.s.ride = null
  const p = { slot: 1, x: t.s.x + 1.5, z: t.s.z, y: terrain(t.s.x + 1.5, t.s.z), seatYaw: 1 }
  t.friends.others.push(p)
  t.fires.push({ x: t.s.x, z: t.s.z + 2, lit: false })
  t.s.seat = {}
  t.after()
  assert.ok(!t.won.includes('fireside'))
  t.fires[0].lit = true
  t.after()
  assert.equal(t.won.at(-1), 'fireside')
  t.s.seat = null
  t.s.swimming = true
  t.after()
  assert.ok(!t.won.includes('dive'))
  Object.assign(t.s, { swimming: false, onShoulders: true })
  t.after()
  Object.assign(t.s, { onShoulders: false })
  t.after(1)
  t.s.swimming = true
  t.after()
  assert.equal(t.won.at(-1), 'dive')
})

test('bins and rare rockets keep count', () => {
  const t = life()
  for (let i = 0; i < goals.tidy - 1; i++) t.bag.bin(1.5)
  assert.deepEqual(t.bag.progress('tidy'), [19, 20])
  const later = life(t.saved)
  assert.deepEqual(later.won, [])
  later.bag.bin(longThrow)
  later.bag.bin(2)
  assert.deepEqual(later.won, ['farBin', 'tidy'])
  assert.deepEqual(later.bag.progress('tidy'), [20, 20])
  rareIds.forEach((id, day) => later.bag.hunt(id, day))
  assert.deepEqual(later.won, ['farBin', 'tidy', 'rare', 'rares'])
  assert.equal(goals.rares, rareIds.length)
  // Those who had found some before there was an achievement get it now.
  const early = life(JSON.stringify({ hunted: { [rareIds[0]]: 3 } })), full = life(JSON.stringify({ hunted: Object.fromEntries(rareIds.map(id => [id, 3])) }))
  assert.deepEqual([early.won, full.won], [['rare'], ['rare', 'rares']])
})
