// Sunflower seeds for the pigeons: buying them, throwing a handful, and who comes to eat.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EventEmitter } from 'node:events'
import * as T from 'three'
import { classics } from '../src/classicRange.js'
import { crumbs, pigeonSpots, underRoof } from '../src/birdPlan.js'
import { birdView } from '../src/birdView.js'
import { flocks } from '../src/birds.js'
import { flockful, handful, lieFor, lingers, middle, mostGuests, mostSeeds, perHandful, readFeed, seedId, seedsOf, skyway, strewAt, strewRest, strewTime } from '../src/feedPlan.js'
import { food, remainder } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { pocket } from '../src/pocket.js'
import { pigeonInView, seedPlay } from '../src/seedPlay.js'
import { invitation, position, walkParty } from '../src/walkParty.js'

const { hypot, sin, cos } = Math
const town = JSON.parse(readFileSync('public/geo/town.json'))
const chance = seed => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const fair = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', x: 0, z: 0, yaw: 0, pitch: .5, crouch: 0, jump: 0 }
const away = (a, b) => hypot(a.x - b.x, a.z - b.z)
// Someone at the origin looks north, at the middle of a flat square.
const shot = (more = {}) => ({ ...handful({ ...fair }, undefined, chance(11)), ...more })
function scene({ seed = 5, where = () => 'square', flock = true, at = 12, clear, water = () => null, count = 8, all = false, ...more } = {}) {
  const s = { ...fair, food: seedId, ...more }, spots = flock ? [{ kind: 'pigeon', x: 0, z: -at, where: 'square', id: 'p-test', seed: .37, count }] : []
  // The other flocks of the town stay out of it, unless they are asked for.
  const land = (x, z, kind) => kind || all ? where(x, z) : undefined
  const life = flocks({ spots, where: land, water, clear, ground: () => 0, random: chance(seed) })
  const run = (seconds, each, others = []) => { for (let t = 0; t < seconds; t += 1 / 30) { life.step(s, 1 / 30, others, 0); each?.(life) } }
  life.step(s, 1 / 30, [], 0)
  return { s, life, run, get pigeons() { return life.list.filter(b => b.kind === 'pigeon') } }
}
const lying = life => life.grain.filter(c => !(c.fall > 0)).length

test('every food shop has seeds, in a plain packet of six handfuls', () => {
  const [name, second] = classics.snack[seedId]
  assert.deepEqual([name, second], ['Семечки', 'жареные'])
  assert.equal(food(seedId).portions, 6)
  for (const file of ['classicRange', 'everestStock', 'gastronomStock', 'grocerStock', 'krasnoeStock', 'sweetShopStock', 'volcanoStock', 'sunStock']) {
    const shelves = [...readFileSync(`src/${file}.js`, 'utf8').matchAll(/'([a-z0-9 ]+)'/g)].map(m => m[1].split(' ')).filter(ids => ids.length > 1)
    assert.ok(shelves.some(ids => ids.includes(seedId)), file)
  }
})

function feeder() {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null), s = { ...fair }, sent = [], strewn = [], heard = []
  const player = { surface: () => 0, climbing: false, onRoof: false }, place = { indoors: false }
  const hold = id => { s.food = id; meals.held() }
  const meals = foodPlay({ s, player, bag, inside: () => place.indoors, hold, sound: name => heard.push(name), aim: () => ({ ware: { id: seedId, price: 69 }, shop: { goods: [], parent: new T.Group() } }) })
  const seeds = seedPlay({ s, player, meals, inside: () => place.indoors, strew: p => strewn.push(p), send: p => sent.push(p), sound: name => heard.push(name), random: chance(3) })
  const run = time => { for (let t = 0; t < time - 1e-9; t += .05) { meals.step(.05); seeds.step(.05) } }
  return { s, bag, player, place, meals, seeds, sent, strewn, heard, run, hold }
}

test('pocket seeds are for a nearby pigeon on the ground and keep the empty packet in the bag', () => {
  const { s, bag, seeds, run, hold, place } = feeder()
  const bird = { kind: 'pigeon', x: s.x, z: s.z - 4, mode: 'stand' }
  assert.ok(pigeonInView(s, [bird], () => .2))
  assert.ok(!pigeonInView(s, [bird], () => .6))
  for (const patch of [{ mode: 'fly' }, { flock: { ledge: true } }, { kind: 'crow' }, { x: s.x + 14 }])
    assert.ok(!pigeonInView(s, [{ ...bird, ...patch }], () => 0))
  bag.buyFood(seedId, 1)
  assert.ok(!seeds.target() && seeds.target(true))
  assert.ok(!seeds.use(true))
  place.indoors = true
  assert.ok(!seeds.target(true))
  place.indoors = false
  hold(seedId)
  assert.ok(seeds.use(true))
  run(strewTime + .1)
  assert.equal(seeds.handfuls, 1)
  assert.equal(s.food, seedId)
  assert.equal(bag.portions(remainder(seedId)), 1)
  assert.ok(!seeds.target(true))
})

test('one press throws one handful, and an empty packet is left after six', () => {
  const { s, bag, place, meals, seeds, sent, strewn, heard, run } = feeder()
  assert.ok(!seeds.use())
  place.indoors = true
  bag.buyFood(seedId)
  s.food = seedId
  meals.held()
  assert.equal(s.foodLeft, 6)
  assert.ok(!seeds.target(), 'not on the floor of the shop')
  place.indoors = false
  for (let n = 1; n <= 6; n++) {
    assert.ok(seeds.target() && seeds.use())
    assert.ok(!seeds.use(), 'one at a time')
    assert.ok(!meals.use(), 'and not while eating')
    run(strewAt - .1)
    assert.equal(sent.length, n - 1, 'the seeds leave the hand on its way')
    run(.2)
    assert.equal(sent.length, n)
    assert.deepEqual([s.foodLeft, s.food], [6 - n, seedId])
    run(strewTime)
  }
  assert.equal(s.food, remainder(seedId))
  assert.equal(bag.portions(seedId), 0)
  assert.equal(bag.portions(remainder(seedId)), 1)
  assert.ok(!seeds.target() && !seeds.use())
  assert.deepEqual(sent, strewn)
  assert.equal(new Set(sent.map(p => p.seed)).size, 6)
  assert.ok(sent.every(p => Number.isSafeInteger(p.at) && p.at >= 0))
  assert.equal(heard.filter(name => name === 'strew').length, 6)
  assert.equal(seeds.handfuls, 6)
})

test('the player can crack them too, and nothing is thrown on a roof, on a pull-up bar or while swimming', () => {
  const { s, bag, player, meals, seeds, run } = feeder()
  bag.buyFood(seedId)
  s.food = seedId
  meals.held()
  assert.ok(meals.use())
  assert.ok(!seeds.use(), 'the hand is at the mouth')
  run(2)
  assert.equal(s.foodLeft, 5)
  player.onRoof = true
  assert.ok(!seeds.target())
  player.onRoof = false
  s.hang = {}
  assert.ok(!seeds.target())
  s.hang = null
  // Whoever walks through a door with the arm out keeps the seeds.
  assert.ok(seeds.use())
  s.swimming = true
  run(1)
  assert.equal(s.foodLeft, 5)
  s.swimming = false
  s.food = null
  assert.ok(!seeds.target())
})

test('putting the packet away or leaving the walk interrupts a handful before release', () => {
  for (const interrupt of ['door', 'map', 'hand', 'link']) {
    const { s, bag, hold, place, seeds, sent, strewn, heard, run } = feeder()
    bag.buyFood(seedId)
    hold(seedId)
    assert.ok(seeds.use(), interrupt)
    run(.1)
    if (interrupt === 'door') place.indoors = true
    if (interrupt === 'map') s.mode = 'map'
    if (interrupt === 'hand') hold(null)
    if (interrupt === 'link') {
      seeds.leave()
      s.x += 40
    }
    run(.05)
    place.indoors = false
    s.mode = 'walk'
    hold(seedId)
    run(1)
    assert.deepEqual([seeds.handfuls, sent, strewn, heard, bag.portions(seedId)], [0, [], [], [], 6], interrupt)
    assert.ok(seeds.use())
    run(.5)
    seeds.leave()
    run(1)
    assert.deepEqual([seeds.handfuls, sent.length, strewn.length, s.foodLeft], [1, 1, 1, 5])
  }
})

test('a packet removed before the arm swings cannot feed the flock', () => {
  const { bag, hold, seeds, sent, strewn, heard, run } = feeder()
  bag.buyFood(seedId, 1)
  hold(seedId)
  assert.ok(seeds.use())
  assert.ok(bag.eatFood(seedId))
  run(1)
  assert.deepEqual([seeds.handfuls, sent, strewn, heard], [0, [], [], []])
  assert.equal(bag.portions(remainder(seedId)), 0)
  assert.ok(!seeds.target())
})

test('a handful falls the same way for everybody, in front of the feet', () => {
  for (const [yaw, pitch] of [[0, .3], [1.2, .8], [-2.5, -.4], [40, 1.5]]) {
    const p = handful({ ...fair, x: 30, z: -8, yaw, pitch }, undefined, chance(7)), seeds = seedsOf(p), [x, z] = middle(p)
    assert.deepEqual(readFeed(JSON.stringify(p)), p)
    assert.equal(seeds.length, perHandful)
    assert.deepEqual(seedsOf(readFeed(JSON.stringify(p))), seeds)
    assert.ok(away({ x, z }, { x: 30, z: -8 }) <= 3.001)
    for (const q of seeds) {
      assert.ok(hypot(q.x - x, q.z - z) < 1.01 && hypot(q.x - 30, q.z + 8) > .75)
      assert.ok(q.wait >= 0 && q.time > .3 && q.time < .8)
    }
    const ahead = -sin(yaw) * (x - 30) - cos(yaw) * (z + 8)
    assert.ok(ahead > 1.8)
  }
  // A wall two metres off cuts it short.
  const short = handful({ ...fair, pitch: .2 }, (x, z) => z > -2, chance(7))
  assert.ok(short.far < 1.6 && readFeed(JSON.stringify(short)))
  const good = shot()
  for (const bad of [{ x: 1e5 }, { z: null }, { yaw: 9 }, { far: 12 }, { far: 0 }, { seed: -1 }, { seed: .5 }, { x: 'a' }]) assert.equal(readFeed(JSON.stringify({ ...good, ...bad })), undefined)
  assert.equal(readFeed('{'), undefined)
  assert.equal(readFeed('null'), undefined)
  for (const at of [-1, 1.5, '123', null, 1e20]) assert.deepEqual(readFeed(JSON.stringify(shot({ at }))), shot())
})

test('seeds from a neighbour start at the window and bring pigeons down to the pavement', () => {
  const { life, run } = scene()
  life.strew({ ...shot(), hand: 4.25 })
  assert.ok(life.grain.every(c => c.y === 4.25))
  run(1.2)
  assert.ok(life.grain.every(c => Math.abs(c.y - .006) < 1e-6))
  run(12)
  assert.ok(life.feeding(0, 0) > 0 && life.grain.length < perHandful)
})

test('pigeons revisit a regular feeding spot after the walker returns, without creating more seeds', () => {
  for (const handfuls of [1, 2]) {
    const { s, life, run } = scene({ flock: false })
    for (let i = 0; i < handfuls; i++) {
      life.strew(shot({ seed: i + 14 }))
      run(24)
    }
    s.x = 180
    run(96)
    s.x = 0
    s.food = null
    run(12)
    const returned = life.list.filter(b => b.kind === 'pigeon' && b.mode === 'stand')
    assert.equal(returned.length, handfuls === 2 ? 3 : 0)
    assert.ok(returned.every(b => away(b, s) < 8))
    assert.equal(life.grain.length, 0)
    assert.equal(life.feeding(s.x, s.z), 0)
    run(28)
    assert.equal(life.list.length, 0)
  }
})

test('pigeons notice the seeds, come over, peck, and the seeds go one by one', () => {
  const place = scene(), { life, run, s } = place
  assert.equal(place.pigeons.length, 8)
  const before = Math.min(...place.pigeons.map(b => away(b, s)))
  assert.ok(before > 5)
  life.strew(shot())
  assert.ok(life.visited(shot()))
  run(1.2)
  assert.equal(life.grain.length, perHandful)
  let last = perHandful, most = 0, bowed = 0, seen = 0
  run(28, ({ grain }) => {
    // Never two thirds of a handful at a stroke.
    assert.ok(last - grain.length <= 3)
    last = grain.length
    most = Math.max(most, life.feeding(0, 0))
    for (const b of place.pigeons) if (b.mode === 'stand' && b.flock.meal && away(b, s) < 5) {
      seen++
      bowed += b.lean < -.25
      assert.ok(away(b, s) > .45, 'not on the feet of whoever feeds them')
    }
  })
  assert.ok(last <= 2, `${last} seeds left`)
  assert.ok(most >= 8)
  assert.ok(bowed / seen > .12, `heads down ${bowed / seen}`)
})

test('keep feeding and more join in, but never a crowd', () => {
  const place = scene(), { life, run, s } = place
  let most = 0
  for (let n = 0; n < 14; n++) {
    life.strew(shot({ seed: 1000 + 77 * n }))
    run(8, () => { most = Math.max(most, place.pigeons.length) })
  }
  assert.ok(most >= 16, `${most} came`)
  assert.ok(most <= mostGuests)
  assert.ok(life.grain.length <= mostSeeds)
  assert.ok(life.feeding(0, 0) >= flockful)
  s.food = null
  // The guests leave once there is nothing more, and the others go home.
  run(lieFor + lingers + 40)
  assert.equal(life.meals.length, 0)
  assert.equal(place.pigeons.length, 8)
  for (const b of place.pigeons) assert.ok(away(b, { x: 0, z: -12 }) < 9)
})

test('they come where no flock lives, and where nobody comes the seeds lie until they are gone', () => {
  const place = scene({ flock: false }), { life, run } = place
  assert.equal(place.pigeons.length, 0)
  life.strew(shot())
  run(20)
  assert.ok(place.pigeons.length >= 3 && place.pigeons.length <= 4)
  // Nobody lives in the forest or in the meadows, and at night they are asleep.
  for (const other of [{ where: () => 'wood' }, { where: () => 'meadow' }, { timeOfDay: 'night' }, { weather: 'thunderstorm' }]) {
    const quiet = scene({ flock: false, ...other })
    quiet.life.strew(shot())
    if (other.where) assert.ok(!quiet.life.visited(shot()))
    quiet.run(30)
    assert.equal(quiet.pigeons.length, 0)
    assert.equal(lying(quiet.life), perHandful)
    quiet.run(lieFor)
    assert.equal(quiet.life.grain.length, 0)
  }
})

test('running at them sends every one up, and they come back for the rest', () => {
  const place = scene(), { s, life, run } = place
  life.strew(shot())
  run(7)
  const eating = place.pigeons.filter(b => b.mode === 'stand' && away(b, s) < 5)
  assert.ok(eating.length >= 6)
  life.strew(shot({ seed: 5 }))
  let wings = 0
  for (let t = 0; t < .5; t += 1 / 30) {
    s.z -= 8 / 30
    run(1 / 60, () => { wings += life.calls.filter(c => c.wings).length })
  }
  s.z = 0
  run(1.2)
  assert.ok(wings)
  assert.ok(place.pigeons.every(b => b.mode === 'fly' || away(b, s) > 5), 'all gone')
  const left = life.meals[0].left
  assert.ok(left > 8)
  run(5)
  assert.equal(life.feeding(0, 0), 0)
  assert.equal(life.meals[0].left, left, 'nobody eats while they are wary')
  run(16)
  assert.ok(life.feeding(0, 0) >= 6)
  assert.ok(life.meals[0].left < left)
})

test('walking up quietly does not disturb them while they eat', () => {
  const place = scene(), { life, run, s } = place
  life.strew(shot())
  run(5)
  const friend = { slot: 1, x: 3.4, z: -2.5, yaw: 0, food: null }
  run(3, () => { friend.x = Math.max(1.9, friend.x - .9 / 30) }, [friend])
  assert.ok(life.feeding(s.x, s.z) >= 6)
})

test('paper landing by one feeding pigeon scatters the diners once, then they return', () => {
  const place = scene(), { life, run } = place
  life.strew(shot())
  run(7)
  const bird = place.pigeons.find(b => b.mode === 'stand' && b.flock.meal)
  const paper = { kind: 'paper', x: bird.x, y: bird.y, z: bird.z, radius: 1.5 }
  life.disturb({ ...paper, y: paper.y + 3 })
  life.disturb({ ...paper, x: paper.x + 20 })
  run(.1)
  assert.ok(life.feeding(0, 0) >= 6)
  life.strew(shot({ seed: 5 }))
  life.disturb(paper)
  life.disturb(paper)
  run(1)
  assert.ok(bird.flock.members.every(b => b.mode === 'fly'))
  assert.equal(bird.flock.scares, 1)
  assert.equal(life.feeding(0, 0), 0)
  run(19)
  assert.ok(life.feeding(0, 0) >= 6)
  assert.equal(bird.flock.scares, 1)
})

test('friends see the same seeds, the same guests and the same landing after a fright', () => {
  const views = [scene({ seed: 5 }), scene({ seed: 99 })], ends = []
  for (const { life, run, s } of views) {
    life.strew(readFeed(JSON.stringify(shot())))
    run(9)
    ends.push({ seeds: life.grain.length < perHandful, kinds: life.list.length })
    s.x = 0
    for (let t = 0; t < .6; t += 1 / 30) { s.z -= 8 / 30; run(1 / 60) }
    s.z = 0
    run(3)
    const own = life.list.filter(b => b.flock.id === 'p-test')
    ends.at(-1).at = [own.reduce((n, b) => n + b.x, 0) / own.length, own.reduce((n, b) => n + b.z, 0) / own.length]
  }
  const [a, b] = ends
  assert.equal(a.kinds, b.kinds)
  assert.ok(hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 6, JSON.stringify(ends))
})

test('guests fly in past the houses, or not at all', () => {
  // A house along the whole south side, closer than the last stretch of their way.
  const clear = (ax, az, bx, bz) => !(az > 14) === !(bz > 14)
  for (let seed = 0; seed < 40; seed++) {
    const way = skyway([0, 0], clear, chance(seed))
    assert.ok(way && way.z < 14.01 + 60 && way.up >= 25)
    assert.ok(clear(0, 0, way.x * 24 / hypot(way.x, way.z), way.z * 24 / hypot(way.x, way.z)))
  }
  assert.equal(skyway([0, 0], () => false, chance(1)), undefined)
  const place = scene({ flock: false, clear: () => false })
  place.life.strew(shot())
  place.run(15)
  assert.equal(place.pigeons.length, 0)
})

test('seeds on the water are for the ducks', () => {
  const pond = (x, z) => hypot(x, z) < 40 ? { level: -.4, depth: 1 } : null
  const s = { ...fair, x: 41, yaw: Math.PI / 2 }, life = flocks({ spots: [], ponds: [{ x: 32, z: 0, level: -.4, id: 'w', size: 5000, seed: .2 }], where: (x, z) => pond(x, z) ? undefined : 'shore', water: pond, ground: () => 0, random: chance(4) })
  const run = seconds => { for (let t = 0; t < seconds; t += 1 / 30) life.step(s, 1 / 30, [], 0) }
  run(.1)
  life.strew(handful(s, undefined, chance(2)))
  run(1)
  const wet = life.grain.filter(c => c.wet).length
  assert.ok(wet > 15)
  run(50)
  assert.ok(life.grain.filter(c => c.wet).length < wet - 5)
  assert.ok(!life.list.some(b => b.kind === 'pigeon'))
})

test('nothing is shed from a hand full of seeds, but bread still crumbles', () => {
  assert.ok(crumbs(seedId))
  for (const [id, falls] of [[seedId, false], ['nareznoy', true]]) {
    const place = scene({ food: id, at: 7, all: true })
    let fell = 0
    place.run(25, life => { fell = Math.max(fell, life.scraps.length) })
    assert.equal(fell > 0, falls, id)
    assert.ok(place.pigeons.some(b => away(b, place.s) < 4), 'they come up to look either way')
  }
})

test('the flocks of the town live in the open, near what they know', () => {
  const roofed = underRoof(town.buildings)
  assert.ok(pigeonSpots.length >= 5)
  for (const p of pigeonSpots) {
    for (let i = 0; i < 8; i++) assert.ok(!roofed(p.x + 3 * sin(i * Math.PI / 4), p.z + 3 * cos(i * Math.PI / 4)), p.id)
    assert.ok(town.buildings.some(([, ring]) => ring.some(([x, z]) => hypot(x - p.x, z - p.z) < 60)), p.id)
    assert.ok(pigeonSpots.every(q => q === p || away(p, q) > 70))
  }
})

test('seeds are drawn only close by, and once more for all of them', () => {
  const root = new T.Scene(), show = birdView(root), camera = new T.PerspectiveCamera(60, 1.6, .1, 500), place = scene()
  camera.position.set(0, 1.6, 0)
  camera.lookAt(0, 0, -3)
  camera.updateMatrixWorld()
  place.life.strew(shot())
  place.run(1.2)
  const count = () => { show(place.life.list, [], camera, place.life.grain); return root.children[0].children.at(-1).count }
  assert.equal(count(), perHandful)
  camera.position.set(0, 1.6, 40)
  assert.equal(count(), 0)
  for (const mesh of root.children[0].children) if (mesh.visible) for (const n of mesh.instanceMatrix.array.slice(0, 16 * mesh.count)) assert.ok(Number.isFinite(n))
})

test('a handful goes through the host to everybody else, and no faster than a hand can throw', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 5000 })
  const peer = Object.assign(new EventEmitter(), { destroy() {} }), got = [], me = { surface: () => 10, climbing: false, onRoof: false }, pose = { x: 155, z: 24, yaw: .5, pitch: .01, crouch: 0, sunUpper: false, immersion: 0, jump: 0, season: 1, weather: 'clear' }
  let pass
  const host = walkParty({ makePeer: () => peer, sample: () => position(pose, me), receive() {}, changed: (_, ticket) => { pass = ticket }, onFeed: (shot, who) => got.push([shot, who]) })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const join = () => {
    const out = [], c = Object.assign(new EventEmitter(), { out, open: true, serialization: 'raw', send: text => out.push(text), close() { c.open = false } })
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(pass).key)
    c.emit('data', 'feed ' + JSON.stringify(shot()))
    assert.equal(got.length, 0, 'not before the first pose')
    c.emit('data', JSON.stringify(position(pose, me)))
    return c
  }
  const a = join(), b = join(), fed = c => c.out.filter(text => /(^| )feed /.test(text)), good = shot()
  a.emit('data', 'feed ' + JSON.stringify({ ...good, name: 'x' }))
  assert.deepEqual(got.map(([p]) => p), [good])
  assert.equal(fed(a).length, 0)
  assert.deepEqual(fed(b), [`from ${got[0][1]} feed ${JSON.stringify(good)}`])
  // Too soon, and nonsense.
  a.emit('data', 'feed ' + JSON.stringify(shot({ seed: 4 })))
  t.mock.timers.tick(strewRest)
  a.emit('data', 'feed ' + JSON.stringify(shot({ x: 1e6 })))
  assert.equal(got.length, 1)
  a.emit('data', 'feed ' + JSON.stringify(shot({ seed: 4 })))
  b.emit('data', 'feed ' + JSON.stringify(shot({ seed: 6 })))
  assert.deepEqual(got.map(([p]) => p.seed), [good.seed, 4, 6])
  // The guest may be a few seconds ahead. Only the gap between handfuls
  // matters when two throws come through together after a stall.
  t.mock.timers.tick(strewRest)
  const first = shot({ seed: 7, at: 12000 }), second = shot({ seed: 8, at: 13000 })
  for (const p of [first, shot({ seed: 10, at: 12001 }), second]) a.emit('data', 'feed ' + JSON.stringify(p))
  t.mock.timers.tick(strewRest * 2)
  a.emit('data', 'feed ' + JSON.stringify(first))
  assert.deepEqual(got.slice(3).map(([p]) => p), [first, second])
  assert.deepEqual(fed(b).slice(-2), [first, second].map(p => 'from 1 feed ' + JSON.stringify(p)))
  // The host throws as well.
  host.strewSeeds(shot({ seed: 9 }))
  for (const c of [a, b]) assert.ok(fed(c).at(-1).endsWith('feed ' + JSON.stringify(shot({ seed: 9 }))))
  assert.ok(strewRest < strewTime * 1000)
})
