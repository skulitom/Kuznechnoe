// The colours of the fireworks, and the rare ones that are hidden for a day.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { apart, flight, freshSeed, isRareKind, mostDots, paletteOf, palettes, rareKinds, starsOf, styleOf, turning } from '../src/burstPlan.js'
import { eastGrade } from '../src/eastRidge.js'
import { readHeights, readTown } from './townData.mjs'
import { surveyWoods } from '../src/mushroomPlan.js'
import { ascent, fireworks, fuseTime, readPlanted, readRocket, writePlanted } from '../src/fireworks.js'
import { food, foodIds } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { bareIce } from '../src/icePlan.js'
import { ruinsFloor } from '../src/forestPlan.js'
import { sampler } from '../src/paving.js'
import { fits, kinds, lostPlay } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { tuesday } from '../src/partField.js'
import { hides, isRare, rareIds, rareNumber, rareSpots } from '../src/rarePlan.js'
import { roadIndex } from '../src/roads.js'
import { channels } from '../src/streams.js'
import { readThing, writeThing } from '../src/tossPlan.js'
import { towerFloor } from '../src/waterTowerPlan.js'
import { walker } from '../src/walk.js'
import { woodFloor } from '../src/woodFloorPlan.js'

const { hypot, sin, cos, max, min } = Math
const shot = { x: 100, y: 7, z: 0, yaw: .4, angle: 1.48, seed: 31, at: 1700000000123 }
const numbers = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
const shelf = (data = {}) => ({ getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v } })

function launcher(store = null) {
  const bag = pocket(undefined, () => store), heard = [], sent = []
  const s = { mode: 'walk', x: 100, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0 }
  const player = { surface: () => 7, snowBlocked: () => false, climbing: false, onRoof: false,
    dropPoint: () => ({ x: s.x - sin(s.yaw) * 1.1, z: s.z - cos(s.yaw) * 1.1, y: 7 }) }
  const show = fireworks({ s, player, bag, inside: () => false, sound: (...a) => heard.push(a), send: p => sent.push(p) })
  return { bag, s, player, show, heard, sent }
}

test('the fuse of a planted rocket cannot be reached through a thin fence', () => {
  const { s, player, show } = launcher()
  const point = { x: s.x, y: 7, z: -1.8 }
  s.planted = [point]
  assert.equal(show.target(), point)
  player.snowBlocked = (x, y, z) => Math.abs(z + .81) <= .03
  assert.equal(show.target(), undefined)
  assert.deepEqual(s.planted, [point])
})

test('every palette is bright, and its colours are far enough from grey', () => {
  assert.ok(palettes.length >= 10)
  assert.equal(new Set(palettes.map(p => p.stars.join())).size, palettes.length)
  for (const { name, ...colours } of palettes) for (const [part, c] of Object.entries(colours)) {
    assert.ok(c.every(v => v >= 0 && v <= 1), `${name} ${part}`)
    assert.ok(max(...c) > .6, `${name} ${part} is dark`)
    // Only the silver one is meant to be white.
    if (part === 'stars' && name !== 'silver') assert.ok(max(...c) - min(...c) > .5, `${name} is grey`)
  }
})

test('launches in a row never look alike, whoever lights them', () => {
  const recent = [], used = new Set(), random = numbers(5)
  for (let i = 0; i < 400; i++) {
    const seed = freshSeed(recent, random)
    assert.ok(Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff)
    assert.ok(!recent.slice(-apart + 1).includes(paletteOf(seed)))
    recent.push(paletteOf(seed))
    used.add(paletteOf(seed))
  }
  assert.equal(used.size, palettes.length)
  // What friends have just launched counts too.
  const { show, bag, s, sent } = launcher()
  s.rocket = true
  for (let i = 0; i < 40; i++) {
    const theirs = { ...shot, seed: i % palettes.length, x: 300 }
    show.receive(theirs)
    bag.takeRockets(1)
    assert.equal(show.launch(), 'planted')
    assert.equal(show.launch(), 'lit')
    assert.notEqual(paletteOf(sent.at(-1).seed), paletteOf(theirs.seed))
    for (let k = 0; k < 30; k++) show.step(.3)
  }
})

test('friends see the same burst from what they are sent', () => {
  for (let rare = 0; rare <= rareKinds; rare++) for (const seed of [0, 13, 4294967295]) {
    const mine = { ...shot, seed, ...(rare && { rare }), fuse: true }, theirs = readRocket(JSON.stringify(mine))
    assert.deepEqual(theirs, mine)
    assert.deepEqual(starsOf(theirs), starsOf(mine))
    assert.deepEqual(styleOf(theirs), styleOf(mine))
  }
  // Without a seed or with a kind from a later version it is an ordinary, coloured one for everybody.
  const { seed, ...bare } = shot, plain = readRocket(JSON.stringify(bare))
  assert.equal(plain.seed, shot.at % 0x100000000)
  assert.equal(starsOf(plain).length, starsOf(shot).length)
  for (const rare of [0, rareKinds + 1, -1, 1.5, '2', null, {}]) assert.deepEqual(readRocket(JSON.stringify({ ...shot, rare })), shot)
  for (const seed of [-1, 1.5, 2 ** 32, 'x', null]) assert.equal(readRocket(JSON.stringify({ ...shot, seed })), undefined)
  // Those that stand and wait are shown to friends with their kind.
  const standing = [{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6, rare: 2 }]
  assert.deepEqual(readPlanted(writePlanted(standing)), standing)
  assert.deepEqual(readPlanted('[[1,2,3,9]]'), [{ x: 1, y: 2, z: 3 }])
})

test('each rare one has a shape of its own and costs no more to draw', () => {
  const at = {}, spans = []
  for (let rare = 0; rare <= rareKinds; rare++) for (const seed of [3, 77, 123456]) {
    const one = { ...shot, seed, rare }, stars = starsOf(one), style = styleOf(one)
    let most = 0
    for (let t = 0; t < style.lasts + .2; t += .05) {
      let dots = 0
      for (const { at: start = 0, life } of stars) {
        const age = t - start
        if (age < 0) continue
        if (age <= life + style.tail(t)) dots += style.trail + 1
        if (style.crackle && age > life && age < life + .72) dots += style.crackle
      }
      most = max(most, dots)
      if (rare && t > style.lasts) assert.equal(dots, 0, `${rare} is cut off`)
    }
    assert.ok(most <= mostDots, `${rare} ${most}`)
    let wide = 0, high = 0
    for (const star of stars) {
      flight(style, star, star.life * .6, at)
      assert.ok([at.x, at.y, at.z, ...star.tint, ...star.turn, ...star.tail].every(Number.isFinite))
      // It goes out in the air. The burst is more than sixty metres up.
      flight(style, star, star.life, at)
      assert.ok(at.y > -60, `${rare} ${at.y}`)
      wide = max(wide, hypot(at.x, at.z))
      high = max(high, at.y)
    }
    if (seed === 3) spans.push([stars.length, style.lasts, wide].join())
  }
  assert.equal(new Set(spans).size, rareKinds + 1)
  assert.equal(turning(0), 0)
  assert.equal(turning(1), 1)
})

test('the places change each day, and one of every kind is there', () => {
  assert.equal(hides.length % rareIds.length, 0)
  for (let day = 20000; day < 20060; day++) {
    const now = rareSpots(day), next = rareSpots(day + 1)
    assert.deepEqual(now, rareSpots(day))
    assert.deepEqual(now.map(p => p.id).sort(), [...rareIds].sort())
    assert.ok(next.every(p => !now.some(q => q.x === p.x && q.z === p.z)))
    for (const p of now) for (const q of now) assert.ok(p === q || hypot(p.x - q.x, p.z - q.z) > 150)
  }
  // Every place has each kind in turn.
  const seen = new Set()
  for (let day = 0; day < 15; day++) for (const { id, x } of rareSpots(day)) seen.add(id + x)
  assert.equal(seen.size, hides.length * rareIds.length)
})

test('a seasonal alternative shares the same find until morning, independently for each walker', t => {
  const usual = rareSpots(tuesday)
  play('tuesday')
  t.after(() => play('explore'))
  const hidden = rareSpots(tuesday), seasonal = hidden.find(p => p.winter)
  assert.ok(seasonal)
  assert.deepEqual(hidden.filter(p => !p.winter), usual)
  const { x, z, id, day, tall } = seasonal
  const s = { mode: 'walk', season: 1, x, z: z + 1.2, yaw: 0, pitch: Math.atan2(1.55 - tall, 1.2) }
  const H = sampler(readHeights())
  const player = walker(readTown(), s, true, H)
  const find = store => lostPlay({ s, player, bag: pocket(undefined, () => store), ground: H, hidden })
  const store = shelf(), bag = pocket(undefined, () => store), finds = lostPlay({ s, player, bag, ground: H, hidden })
  const both = finds.spots.filter(p => p.id === id), [land, ice] = both
  player.reset()
  player.step(.1, 0, 0, false)
  assert.ok(s.swimming && finds.gone(id, ice) && !finds.gone(id, land))
  assert.ok(bareIce(x, z) && ice.y === player.waterAt(x, z).level)
  s.season = 3
  player.step(.1, 0, 0, false)
  assert.ok(s.onIce && !s.swimming)
  assert.equal(finds.target(), ice)
  bag.hunt(id, day)
  assert.ok(both.every(p => finds.gone(id, p)))
  assert.ok(!find(store).target(), 'still gone after reload')
  assert.equal(find(shelf()).target()?.id, id, 'a friend has a turn too')
  bag.forgetHunts()
  assert.equal(finds.target(), ice)
  bag.hunt(land.id, land.day)
  assert.ok(!finds.target())
})

test('a rare rocket is found once a day, and carried, planted, lit and taken back', () => {
  const store = shelf(), { bag, s, show, sent, heard, player } = launcher(store), hidden = rareSpots(20001), finds = lostPlay({ s, player, bag, ground: () => 5, hidden })
  const before = kinds(s, bag).length
  for (const [i, spot] of finds.spots.filter(p => p.day).entries()) {
    assert.equal(spot.y, 7)
    Object.assign(s, { x: spot.x, z: spot.z + 1.2, yaw: 0, pitch: Math.atan2(1.55 - spot.tall, 1.2) })
    assert.equal(finds.target(), spot)
    assert.ok(fits(s, bag, spot.id))
    bag.hunt(spot.id, spot.day)
    bag.buyFood(spot.id)
    assert.equal(finds.target(), undefined)
    assert.equal(kinds(s, bag).length, before + 1, 'all of them take one place in the bag')
    assert.equal(bag.foods().length, i + 1)
  }
  // After a reload it is still gone today and there is another one tomorrow.
  const again = pocket(undefined, () => store), later = { s: { ...s }, player, bag: again, ground: () => 5 }
  assert.ok(lostPlay({ ...later, hidden }).spots.filter(p => p.day).every(p => lostPlay({ ...later, hidden }).gone(p.id, p)))
  assert.ok(lostPlay({ ...later, hidden: rareSpots(20002) }).spots.filter(p => p.day).every(p => !lostPlay({ ...later, hidden: rareSpots(20002) }).gone(p.id, p)))
  assert.equal(pocket(undefined, () => shelf({ 'kuznechnoe.pocket.v1': '{"hunted":{"raketa-iva":"x","kaput":3}}' })).hunted('raketa-iva'), undefined)
  Object.assign(s, { x: 100, z: 0, yaw: 0, pitch: 0 })
  for (const id of rareIds) {
    s.food = id
    assert.equal(show.launch(), 'planted')
    assert.equal(bag.portions(id), 0)
    assert.equal(s.planted[0].rare, rareNumber(id))
    s.food = null
    assert.equal(show.launch(), 'lit')
    assert.equal(sent.at(-1).rare, rareNumber(id))
    assert.deepEqual(readRocket(JSON.stringify(sent.at(-1))), sent.at(-1))
    heard.length = 0
    for (let t = 0; t < fuseTime + ascent + styleOf(sent.at(-1)).lasts + .3; t += .1) show.step(.1)
    assert.deepEqual(heard.map(([kind, , rare]) => [kind, rare]), [['launch', undefined], ['burst', rareNumber(id)]])
    assert.equal(show.shells.length, 0)
  }
  // An ordinary one in the hand lights a rare one that stands there.
  bag.buyFood(rareIds[1])
  s.food = rareIds[1]
  show.launch()
  s.food = null
  assert.equal(show.target().rare, 2)
  show.take(show.target())
  assert.deepEqual(s.planted, [])
})

test('friends know what a rare rocket is, and can be handed one', () => {
  // The number in the list of food is what friends are sent, so they stay together at the end.
  assert.deepEqual(foodIds.slice(foodIds.indexOf(rareIds[0])).slice(0, rareIds.length), rareIds)
  for (const id of rareIds) {
    assert.ok(isRare(id) && isRareKind(rareNumber(id)))
    assert.ok(food(id).name.every(Boolean) && food(id).ask.every(Boolean))
    const thing = readThing(writeThing({ x: 100, y: 7, z: 3, k: id, r: 1, a: 1, s: 12, legs: null }))
    assert.equal(thing.k, id)
  }
})

test('every hidden rocket stands in the open and can be walked up to', () => {
  const bytes = path => { const raw = readFileSync(path); return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) }
  const town = readTown(), grid = new Int16Array(bytes('public/geo/height.bin'))
  eastGrade(grid, town)
  const H = sampler(grid), roads = roadIndex(town.roads), streams = channels(town, H, roads), soil = (x, z) => streams.floor(x, z, H(x, z))
  const things = woodFloor(surveyWoods(new Uint16Array(bytes('public/geo/trees.bin'))), soil, (x, z, r) => !roads.blocked(x, z, null, r + .35) && !streams.inside(x, z, r + .1), streams.lines)
  const floor = (x, z) => towerFloor(x, z) ?? ruinsFloor(x, z, things.level(x, z, soil(x, z)))
  for (const [x, z, a] of hides) {
    const s = { x, z, yaw: a + Math.PI, pitch: 0, season: 1, weather: 'clear', mode: 'walk', sunUpper: false, stairStep: 0 }, w = walker(town, s, true, floor, H, [], undefined, { round: things.solid, rests: things.seats })
    const place = `${x}, ${z}`, y = w.surface(x, z)
    assert.ok(Number.isFinite(y) && !w.waterAt(x, z) && !roads.blocked(x, z, null, .2), place)
    // The stick is clear of whatever the top leans on.
    for (const up of [.05, .2, .35]) assert.ok(!w.snowBlocked(x + sin(a) * .31 * up, y + up, z + cos(a) * .31 * up), `${place} is inside something`)
    things.solid(x, z, (u, v, r) => assert.ok(hypot(u - x, v - z) > r - .1, `${place} is in a tree`))
    // From a place in reach, one can walk away until the rocket is far behind.
    const step = .45, name = (i, j) => i + ' ' + j, seen = new Set(), queue = []
    const free = (u, v) => { const p = w.start(u, v); return p && hypot((p.x ?? p[0]) - u, (p.z ?? p[1]) - v) < .01 && !w.waterAt(u, v) }
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (hypot(i, j) * step < 1.9 && free(x + i * step, z + j * step)) { seen.add(name(i, j)); queue.push([i, j]) }
    assert.ok(queue.length, `${place} cannot be reached`)
    let away = false
    while (queue.length && !away) {
      const [i, j] = queue.shift(), here = w.surface(x + i * step, z + j * step)
      away = hypot(i, j) * step > 22
      for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (seen.has(name(u, v)) || !free(x + u * step, z + v * step) || Math.abs(w.surface(x + u * step, z + v * step) - here) > .45) continue
        seen.add(name(u, v))
        queue.push([u, v])
      }
    }
    assert.ok(away, `${place} is shut in`)
  }
})
