import { collectToken } from './tokenFixture.mjs'
import { binLabel, binOffer } from '../src/binActions.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { cans } from '../src/sprayPlan.js'
import { crackerIds } from '../src/crackerPlan.js'
import { findIds } from '../src/foragePlan.js'
import { rodId } from '../src/fishPlan.js'
import { food, foodCount, foodIds, isRest, remainder, roomFor, staysInHand } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { play } from '../src/gameMode.js'
import { nearbyThing } from '../src/fireworks.js'
import { fits, headReserved, kinds, space } from '../src/lostPlan.js'
import { cleanupBonus, pocket, recyclingRate } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'
import { binAhead, bins, openings, urns } from '../src/bins.js'
import { court as schoolCourt, sportLift } from '../src/stadiumPlan.js'
import { basketball, basketTime, hoops } from '../src/basketball.js'
import { flight, gripSound, thick, tossPlay } from '../src/toss.js'
import { along, askFor, ball, flingTime, fullTime, isThing, knocks, power, readThing, speedOf, tapTime, things, writeThing } from '../src/tossPlan.js'
import { paperIds } from '../src/paperPlan.js'
import { helmets } from '../src/powerHousePlan.js'
import { deckId } from '../src/tapeList.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { thingModel, thingView } = await import('../src/thingView.js')

const open = { surface: () => 0, wallAt: () => false, roofTop: () => -Infinity }
const from = (speed, up = .3, y = 1.6) => ({ x: 0, y, z: 0, vx: 0, vy: speed * Math.sin(up), vz: -speed * Math.cos(up) })
const far = end => Math.hypot(end.x, end.z)

function thrower(state = {}, ground = open, random = () => .37, bins = [], more = {}) {
  const lying = new Map(), bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1, ...state }
  const player = { climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }), waterAt: () => {}, snowGround: () => 0, ...ground }
  const snow = snowPlay(s, player), heard = []
  let meals, id = 0, full = false
  const hold = item => {
    snow.takeInHand(item)
    meals.held()
    toss.changed()
  }
  meals = foodPlay({ s, player, bag, inside: () => false, hold })
  for (const find of findIds) s[find] = 0
  s.fluff = 2
  const toss = tossPlay({
    s, player, bag, hold, stop: () => meals.release(), drops: () => lying,
    send(item) {
      if (full) return false
      const thing = readThing(writeThing(item))
      assert.ok(thing, writeThing(item))
      lying.set(++id, thing)
      return true
    },
    remove: id => lying.delete(id), sound: kind => heard.push(kind), random, bins, ...more,
  })
  hold(null)
  const run = time => { for (let t = 0; t < time - 1e-9; t += 1 / 60) { toss.step(1 / 60); meals.step(1 / 60) } }
  const go = held => {
    toss.press()
    run(held)
    return toss.release()
  }
  return { s, bag, player, snow, meals, toss, lying, heard, hold, run, go, fill: () => { full = true } }
}

test('a quick click is a gentle toss and holding on throws farther', () => {
  assert.equal(power(0), 0)
  assert.equal(power(tapTime), 0)
  assert.equal(power(fullTime), 1)
  assert.equal(power(9), 1)
  const landed = [.05, .4, .7, 1.2, 4].map(held => {
    const { bag, hold, go, run, lying } = thrower()
    bag.takeRockets(1)
    hold('rocket')
    assert.equal(go(held), 'rockets')
    run(5)
    return far(lying.get(1))
  })
  assert.ok(landed[0] > 1.4 && landed[0] < 3.6, `gentle: ${landed[0]}`)
  for (let i = 1; i < 4; i++) assert.ok(landed[i] > landed[i - 1] + 1.5, landed.join())
  assert.ok(landed[3] > 11 && landed[3] < 24, `full: ${landed[3]}`)
  assert.ok(Math.abs(landed[4] - landed[3]) < .01, 'it does not grow for ever')
})

test('a handful of gentle tosses spreads out, and a hard throw still goes where you look', () => {
  let turn = 0
  const { bag, hold, go, run, lying } = thrower({}, open, () => (turn = (turn + .618034) % 1))
  bag.takeRockets(16)
  hold('rocket')
  for (let i = 0; i < 16; i++) {
    assert.equal(go(i < 8 ? .05 : 2), 'rockets')
    run(4)
  }
  const all = [...lying.values()], near = all.slice(0, 8), hard = all.slice(8)
  for (const a of near) for (const b of near) assert.ok(a === b || Math.hypot(a.x - b.x, a.z - b.z) > .015, 'not on the same spot')
  assert.ok(Math.max(...near.map(a => Math.max(...near.map(b => Math.hypot(a.x - b.x, a.z - b.z))))) > .25)
  for (const { x, z } of hard) assert.ok(Math.abs(Math.atan2(x - .17, -z)) < .04, `aim ${x} ${z}`)
})

test('nothing leaves the hand before the button is let go', () => {
  const { bag, hold, toss, lying, run, s } = thrower()
  bag.buyFood('alenka')
  hold('alenka')
  toss.press()
  run(2)
  assert.equal(lying.size, 0)
  assert.ok(toss.charging && s.pull > .9)
  toss.cancel()
  assert.equal(toss.release(), undefined)
  run(.5)
  assert.equal(lying.size, 0)
  assert.equal(s.pull, 0)
  // Seated, swimming or looking through binoculars.
  for (const change of [{ swimming: true }, { wave: 1 }, { mode: 'map' }, { binoculars: {} }]) {
    Object.assign(s, change)
    toss.press()
    run(.3)
    assert.equal(toss.release(), undefined, JSON.stringify(change))
    for (const key of Object.keys(change)) s[key] = key === 'mode' ? 'walk' : null
  }
  assert.equal(bag.amount('alenka'), 1)
})

test('everything that fits in a hand can be thrown and picked up again', () => {
  const hands = [
    ['rockets', 'rocket', t => t.bag.takeRockets(2), t => t.bag.rockets],
    ['sparklers', 'sparkler', t => t.bag.takeSparklers(2), t => t.bag.sparklers],
    ['lens', 'lens', () => {}, t => t.bag.lenses],
    ['snowball', 'snowball', t => { t.s.season = 3; t.s.hasSnowball = true }, t => +t.s.hasSnowball],
    ...crackerIds.map(id => [id, id, t => t.bag.takeCrackers(id, 2), t => t.bag.crackers(id)]),
    ...cans.map(({ id }) => [id, id, t => t.bag.cans.add(id), t => +t.bag.cans.has(id)]),
    ...findIds.map(id => [id, id, t => { t.s[id] = 2 }, t => t.s[id]]),
    // The cassette player is put down, not thrown.
    ...foodIds.filter(id => id !== deckId).map(id => [id, id, t => t.bag.buyFood(id), t => t.bag.portions(id)]),
  ]
  for (const [kind, item, give, count] of hands) {
    const t = thrower()
    give(t)
    t.hold(item)
    const before = count(t)
    assert.equal(t.go(.05), kind)
    const thing = t.lying.get(1)
    assert.equal(thing.k, kind)
    assert.ok(count(t) < before, `${kind} left the bag`)
    t.run(flingTime + .1)
    assert.equal(t.s.fling, Infinity)
    t.run(6)
    assert.ok(thing.age > thing.time)
    assert.ok(!t.toss.refuses(thing), kind)
    const got = t.toss.collect(thing)
    assert.equal(got.item, item)
    assert.equal(count(t), before, `${kind} is back`)
    assert.ok(askFor(kind).length === 2)
  }
})

test('half a chocolate bar stays half a bar, and the next one comes to hand', () => {
  const { s, bag, hold, go, run, lying, toss } = thrower(), { portions } = food('alenka')
  bag.buyFood('alenka')
  bag.buyFood('alenka')
  bag.eatFood('alenka', 3)
  hold('alenka')
  assert.equal(go(.05), 'alenka')
  assert.equal(lying.get(1).r, portions - 3)
  run(1)
  assert.equal(s.food, 'alenka')
  assert.equal(s.foodLeft, portions)
  toss.collect(lying.get(1))
  assert.equal(bag.portions('alenka'), 2 * portions - 3)
  // The last one leaves an empty hand.
  const last = thrower()
  last.bag.buyFood('limon')
  last.hold('limon')
  last.go(.05)
  last.run(1)
  assert.equal(last.s.food, null)
})

test('catching another open pack changes the next throw but never refills an empty being lowered', () => {
  const { s, bag, hold, meals, toss, go, run, lying } = thrower()
  bag.buyFood('alenka', 3)
  hold('alenka')
  toss.collect({ k: 'alenka', r: 2, asked: .2 })
  assert.equal(go(.05), 'alenka')
  assert.equal(lying.get(1).r, 1)
  toss.collect({ k: 'alenka', r: 2, to: 1 })
  assert.equal(s.foodLeft, 1, 'the bar already leaving the hand keeps its size')
  run(1)
  assert.equal(s.foodLeft, 2)

  bag.buyFood('pepsi', 1)
  hold('pepsi')
  assert.ok(meals.use())
  run(1.2)
  assert.equal(s.foodLeft, 0)
  toss.collect({ k: 'pepsi', r: 2, asked: .1 })
  run(1)
  assert.equal(s.food, 'rest-pepsi')
  assert.equal(bag.portions('pepsi'), 2)
})

test('only the button that drew back the arm can release or cancel the throw', () => {
  for (const chewing of [false, true]) {
    const { bag, hold, meals, toss, run, lying } = thrower()
    bag.buyFood('pirozhok')
    hold('pirozhok')
    if (chewing) meals.press()
    run(.1)
    toss.press('right')
    toss.press('lt')
    toss.release('lt')
    toss.cancel('touch')
    run(3)
    assert.equal(lying.size, 0)
    assert.ok(toss.charging)
    assert.equal(toss.release('right'), 'pirozhok')
    assert.equal(lying.size, 1)
  }
})

test('releasing an old button after changing hands cannot spend the new item', () => {
  const { bag, hold, toss, lying } = thrower()
  bag.buyFood('myach')
  hold('myach')
  toss.press('left')
  hold('lens')
  toss.press('lt')
  toss.release('left')
  assert.equal(lying.size, 0)
  assert.ok(toss.charging)
  toss.cancel('lt')
  assert.ok(!toss.charging)
  assert.equal(toss.release('lt'), undefined)
})

test('a bite is swallowed before the rest is thrown', () => {
  const { bag, hold, meals, toss, run, lying } = thrower()
  bag.buyFood('pirozhok')
  hold('pirozhok')
  meals.press()
  run(.1)
  toss.press()
  assert.equal(toss.release(), undefined)
  assert.equal(lying.size, 0)
  run(4)
  assert.equal(lying.size, 1)
  assert.equal(lying.get(1).r, food('pirozhok').portions - 1)
})

test('switching hands cancels both a charged throw and a tap queued while chewing', () => {
  for (const chewing of [false, true]) {
    const { bag, hold, meals, toss, run, lying } = thrower()
    bag.buyFood('pirozhok')
    hold('pirozhok')
    if (chewing) meals.press()
    run(.1)
    toss.press()
    if (chewing) toss.release()
    else run(.5)
    hold('lens')
    run(.2)
    if (!chewing) toss.release()
    run(2)
    assert.equal(lying.size, 0)
    assert.equal(bag.lenses, 1)
    assert.equal(toss.inHand()?.k, 'lens')
    toss.press()
    assert.equal(toss.release(), 'lens')
  }
})

// Flat tops as `[x, z, half as wide, height, how level]`, with the ground under them.
const tops = list => ({ rooms: { touch(item, x, y, z, dx, dy, dz, long) {
  let best
  for (const [a, b, r, h, ny = 1] of [...list, [0, 0, 99, 0]]) {
    const far = (h - y) / dy
    if (dy < 0 && far >= 0 && far <= Math.min(long, best?.distance ?? long) && Math.abs(x + dx * far - a) <= r && Math.abs(z + dz * far - b) <= r) best = { distance: far, ny, y: h }
  }
  return best
} } })
const feet = t => ({ dropPoint: turn => ({ x: -Math.sin(t.yaw + turn) * .9, y: 0, z: -Math.cos(t.yaw + turn) * .9 }) })

test('only one pending hat can use a bare head when all pockets are full', () => {
  const { s, bag, toss } = thrower({}, open, undefined, [], { fits: id => fits(s, bag, id) })
  bag.dropHat(bag.hat)
  for (const id of foodIds.slice(0, space(bag) - kinds(s, bag).length)) bag.buyFood(id)
  assert.ok(!toss.refuses({ k: 'cap' }))
  const release = toss.reserve({ k: 'cap' })
  assert.ok(headReserved(s, bag))
  for (const k of ['cap', 'brim']) assert.equal(toss.refuses({ k }), 'bag')
  release()
  assert.ok(toss.collect({ k: 'cap' }).equipped)
  assert.equal(kinds(s, bag).length, space(bag))
})

test('dropping a worn or packed hat leaves the hands alone and only spends a successful drop', () => {
  const t = thrower({}, { ...open, ...feet({ yaw: 0 }) }, undefined, [], { fits: () => false })
  const { bag, toss, s, lying } = t
  t.hold('lens')
  assert.equal(toss.put('cap'), undefined)
  assert.equal(toss.refuses({ k: 'cap' }), 'bag')
  assert.equal(toss.put('pompom'), 'pompom')
  assert.equal(bag.hat, null)
  assert.equal(toss.put('pompom'), undefined)
  assert.ok(!toss.refuses({ k: 'cap' }))
  assert.ok(toss.collect({ k: 'cap' }).equipped)
  assert.equal(bag.hat, 'cap')
  assert.ok(!toss.collect({ k: 'cap' }).equipped)
  assert.equal(toss.put('cap', true), 'cap')
  assert.equal(bag.hats('cap'), 0)
  assert.equal(bag.hat, 'cap')
  assert.equal(toss.put('cap', true), undefined)
  assert.equal(lying.size, 2)
  assert.equal(readThing(writeThing({ ...lying.get(1), n: 2 })), undefined)
  s.helmet = 1
  assert.equal(toss.put('cap'), undefined)
  delete s.helmet
  t.fill()
  assert.equal(toss.put('cap'), 'full')
  assert.equal(bag.hat, 'cap')
  assert.equal(toss.inHand().k, 'lens')
})

test('items placed where you look land without a throw and can be picked up again', () => {
  const spots = [['rockets', 'rocket', t => t.bag.takeRockets(1)], ['lens', 'lens', () => {}], ...crackerIds.map(id => [id, id, t => t.bag.takeCrackers(id, 1)]), ...cans.map(({ id }) => [id, id, t => t.bag.cans.add(id)]),
    ...findIds.map(id => [id, id, t => { t.s[id] = 2 }]), ...foodIds.filter(id => id !== deckId).map(id => [id, id, t => t.bag.buyFood(id)])]
  for (const [kind, item, give] of spots) for (const from of ['hand', 'bag']) {
    const t = thrower({ pitch: .62 }, { ...open, ...feet({ yaw: 0 }) }, undefined, [], tops([[0, -1.2, .4, .75]]))
    give(t)
    if (from === 'hand') t.hold(item)
    assert.equal(t.toss.put(from === 'hand' ? undefined : kind), kind, `${kind} from the ${from}`)
    const thing = t.lying.get(1)
    assert.deepEqual([thing.k, thing.y, thing.legs ?? null], [kind, .75, null], 'on the table, at rest')
    assert.ok(Math.abs(thing.x) < .4 && Math.abs(thing.z + 1.2) < .4)
    assert.equal(t.s.fling, Infinity, 'the arm does not swing')
    t.run(.1)
    assert.equal(t.toss.collect(thing).item, item)
  }
})

test('intact containers keep their material when emptied and only a real pickup sounds', () => {
  for (const [cue, ids] of [
    ['glassTap', ['pepsi', 'rest-pepsi', 'jam', 'rest-jam', 'gazirovka']],
    ['plasticTap', ['baikal', 'rest-baikal', 'pistolet']],
    ['tinTap', ['goroshek', 'rest-goroshek']],
    ['patter', ['rest-alenka']], ['bounce', ['myach']],
  ]) for (const id of ids) {
    const t = thrower({ pitch: .62 }, { ...open, ...feet({ yaw: 0 }) })
    t.bag.buyFood(id)
    assert.equal(t.toss.put(id), id)
    const thing = t.lying.get(1)
    assert.deepEqual(t.heard, [cue], id)
    t.toss.collect(thing)
    assert.deepEqual(t.heard, [cue, 'grasp'], id)
  }
  const { toss, heard } = thrower()
  toss.collect({})
  toss.collect({ k: 'pepsi' }, true)
  toss.collect({ k: 'pepsi', asked: .2 })
  toss.collect({ k: 'pepsi', to: 0 })
  toss.collect({ k: 'snowball' })
  assert.deepEqual(heard, [])
})

test('a touch through the glove keeps the shell sound but damps it according to the contents', () => {
  for (const [id, kind] of [['pepsi', 'glassTap'], ['baikal', 'plasticTap'], ['goroshek', 'tinTap']]) {
    const full = gripSound(id), empty = gripSound(remainder(id))
    assert.equal(full.kind, kind)
    assert.equal(empty.kind, kind)
    assert.ok(full.dull < empty.dull && full.gain < empty.gain && empty.gain < .5)
  }
  assert.ok(gripSound('pepsi', 1).dull > gripSound('pepsi').dull)
  assert.equal(gripSound('sprayRed').kind, 'tinTap')
  for (const id of ['chips-crab', 'rest-alenka', 'juice-apple']) assert.equal(gripSound(id).kind, 'rustle')
  for (const id of ['myach', 'snowball', null]) assert.equal(gripSound(id), undefined)
})

test('passing a wrapper teaches the recipient without costing the sender a recipe', () => {
  const sender = thrower(), friend = thrower()
  const part = remainder('alenka')
  sender.bag.buyFood(part)
  assert.ok(sender.bag.knowsRecipe('light'))
  sender.hold(part)
  assert.equal(sender.toss.give({ x: 0, y: 0, z: -1, slot: 1 }), part)
  assert.equal(friend.bag.knowsRecipe('light'), false)
  friend.toss.collect(sender.lying.get(1))
  assert.equal(sender.bag.portions(part), 0)
  assert.equal(friend.bag.portions(part), 1)
  assert.ok(sender.bag.knowsRecipe('light'))
  assert.ok(friend.bag.knowsRecipe('light'))
})

test('over the back of a table, on a slope and in the open there is still a place for it', () => {
  const put = (state, list) => {
    const t = thrower(state, { ...open, ...feet({ yaw: 0 }) }, undefined, [], tops(list))
    t.bag.buyFood('alenka')
    assert.equal(t.toss.put('alenka'), 'alenka')
    return t.lying.get(1)
  }
  // Looking level across the room, there is a table right in front.
  assert.equal(put({ pitch: 0 }, [[0, -1, .4, .75]]).y, .75)
  // A steep roof would not hold it, so it goes at the feet.
  assert.equal(put({ pitch: .62 }, [[0, -1.2, .4, .75, .5]]).y, 0)
  assert.equal(put({ pitch: 0 }, []).y, 0)
  const t = thrower({}, { ...open, dropPoint: () => undefined })
  t.bag.buyFood('alenka')
  assert.equal(t.toss.put('alenka'), 'nowhere')
  assert.equal(t.bag.portions('alenka'), food('alenka').portions, 'it stays in the bag')
  t.fill()
  t.player.dropPoint = () => ({ x: 0, y: 0, z: -.9 })
  assert.equal(t.toss.put('alenka'), 'full')
  assert.ok(!t.lying.size)
})

test('laying something down from the bag leaves the hand alone', () => {
  const t = thrower({}, { ...open, ...feet({ yaw: 0 }) })
  for (const id of ['alenka', 'buratino']) t.bag.buyFood(id)
  t.hold('buratino')
  assert.equal(t.toss.put('alenka'), 'alenka')
  assert.equal(t.s.food, 'buratino')
  assert.equal(t.toss.put(), 'buratino')
  assert.equal(t.s.food, null)
  assert.equal(t.toss.put(), undefined, 'nothing is left in the hand')
  t.bag.buyFood(deckId)
  assert.equal(t.toss.put(deckId), undefined, 'the player has a way of its own')
})

test('with no room for it the thing stays in the hand', () => {
  const { s, bag, hold, go, run, fill, toss, lying } = thrower()
  bag.takeRockets(2)
  hold('rocket')
  assert.equal(go(.7), 'rockets')
  run(2)
  const force = s.flung
  assert.ok(force > 0)
  assert.equal(toss.status().thrown, 1)
  fill()
  assert.equal(go(.05), 'full')
  assert.equal(toss.status().thrown, 1)
  assert.equal(s.flung, force)
  assert.equal(lying.size, 1)
  assert.equal(bag.rockets, 1)
  assert.ok(s.rocket && s.fling === Infinity)
})

test('a burning sparkler goes on burning where it falls and then is gone', () => {
  const { s, bag, hold, snow, go, run, lying, toss } = thrower()
  bag.takeSparklers(1)
  hold('sparkler')
  assert.ok(snow.lightSparkler(bag))
  s.sparkTime = 5
  assert.equal(go(.05), 'sparklers')
  assert.ok(!s.sparkTime)
  assert.equal(lying.get(1).r, 5)
  run(3)
  const caught = toss.collect(lying.get(1))
  assert.ok(caught.burning > 1.5 && caught.burning < 2.2)
  assert.equal(bag.sparklers, 0)
  run(3)
  assert.equal(lying.size, 0)
})

test('it bounces off walls, stays out of them and slides off a roof', () => {
  const fence = { ...open, wallAt: (x, y, z) => z < -4 && z > -4.3 && y < 2.4 }
  const hit = flight(from(12), fence)
  assert.ok(hit.z > -4, `in front of the fence: ${hit.z}`)
  assert.ok(flight(from(12, 1.1), fence).z < -4.3, 'or over it')
  for (let i = 0; i < 200; i++) {
    const a = i * 2.4, end = flight({ x: 0, y: 1.6, z: 0, vx: Math.cos(a) * (3 + i % 11), vy: i % 7, vz: Math.sin(a) * (3 + i % 11) },
      { ...open, wallAt: (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) > 3 })
    assert.ok(Math.max(Math.abs(end.x), Math.abs(end.z)) <= 3.01, `throw ${i} stays in the room`)
    assert.ok(Math.abs(end.y) < 1e-6)
  }
  const roof = (x, z) => z < -3 && z > -9 && Math.abs(x) < 5 ? 3 + .7 * (3 - Math.abs(z + 6)) : -Infinity
  const slid = flight(from(8, 1), { ...open, roofTop: roof })
  assert.ok(Math.abs(slid.y) < 1e-6 && (slid.z >= -3 || slid.z <= -9), JSON.stringify([slid.y, slid.z]))
  const flat = flight(from(8, 1), { ...open, roofTop: (x, z) => z < -3 && z > -9 ? 3 : -Infinity })
  assert.ok(Math.abs(flat.y - 3) < 1e-6, 'a flat roof keeps it')
  const lake = flight(from(9), { ...open, waterAt: (x, z) => z < -3 ? { level: 0, depth: 2 } : undefined })
  assert.ok(lake.floats)
  assert.ok(!flight(from(9), { ...open, snow: true, waterAt: () => ({ level: 0, depth: 2 }) }).floats, 'ice holds it')
  const friend = flight(from(10, .1), { ...open, bodies: [{ x: 0, y: 0, z: -3 }] })
  assert.ok(friend.struck && friend.z > -3, 'it drops at their feet')
  const room = flight(from(9, 1.3), { ...open, room: () => ({ floor: 0, ceiling: 2.5 }) })
  let top = 0
  const at = {}
  const seen = readThing(writeThing({ ...room, k: 'lens', a: 0, s: 1 }))
  for (let t = 0; t < seen.time; t += .02) top = Math.max(top, along(seen, t, at).y)
  assert.ok(top < 2.75, `under the ceiling: ${top}`)
})

test('a low throw meeting a wall and a raised lip in one step never runs backwards', () => {
  const start = { x: 0, y: .07, z: 0, vx: 2.5, vy: -1.3, vz: 0 }
  for (const wall of [.064, .074, .09]) {
    const end = flight(start, { ...open, surface: x => x > .02 ? .04 : 0, wallAt: x => x > wall })
    assert.ok(end.legs.every(leg => leg[leg.length === 5 ? 3 : 6] >= 0))
    // It may slide back down the lip, starting where the throw began.
    assert.ok(end.x <= wall)
    assert.ok(Math.abs(end.x + end.legs[0][0] - start.x) < 1e-8)
    const item = readThing(writeThing({ ...end, k: 'tarelka', r: 1, s: 1 }))
    assert.ok(item)
    assert.ok(item.time >= 0)
  }
})

test('a throw rebounds at the same point where it reaches a friend or the ceiling', () => {
  for (const balloon of [false, true]) for (const ceiling of [false, true]) {
    const friend = { x: 0, y: 0, z: -1.25 }
    const contact = ceiling ? { room: () => ({ floor: 0, ceiling: 2.35 }) } : { bodies: [friend] }
    const end = flight(from(balloon ? 3.5 : 9, ceiling ? 1.2 : 0), {
      ...open, ...contact, balloon, air: balloon ? [0, -1.65, 0] : undefined,
    })
    const [[x, y, z, vx, vy, vz, t, , ay = -9.81], [u, v, w]] = end.legs
    assert.ok(Math.hypot(x + vx * t - u, y + vy * t + ay * t * t / 2 - v, z + vz * t - w) < .00001)
    const gap = ceiling ? 2.35 - (end.y + v + 2 * thick) : Math.hypot(end.x + u, end.z + w - friend.z) - .28
    assert.ok(gap >= -1e-8 && gap < .001)
    const item = readThing(writeThing({ ...end, k: balloon ? 'balloon-red' : 'myach', r: 1, s: 1 }))
    const at = item.legs[0][6], a = along(item, at, {}), b = along(item, at + .000001, {})
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < .02)
  }
})

// A hall 6 by 8 metres with a counter a metre high, and nothing but its faces.
const hall = { floor: 0, ceiling: 2.6 }
const boxes = [[-3, 3, 0, 2.6, -6, 2, true], [-1, 1, 0, 1, -3.4, -2.6]]
const indoors = {
  ...open,
  wallAt: (x, y, z) => Math.abs(x) > 3 || z < -6 || z > 2 || (Math.abs(x) < 1.2 && z > -3.6 && z < -2.4),
  room: (x, y, z) => Math.abs(x) <= 3 && z >= -6 && z <= 2 && y > -.3 && y < 3 ? hall : undefined,
  touch(_, x, y, z, dx, dy, dz, far) {
    let near = null
    for (const [x0, x1, y0, y1, z0, z1, outer] of boxes)
      for (const [axis, at, n] of [[0, x0, -1], [0, x1, 1], [1, y0, -1], [1, y1, 1], [2, z0, -1], [2, z1, 1]]) {
        const p = [x, y, z], d = [dx, dy, dz], side = outer ? -n : n, t = (at - p[axis]) / d[axis]
        if (d[axis] * side >= 0 || !(t > .02 && t < (near?.distance ?? far))) continue
        const hit = p.map((v, i) => v + d[i] * t)
        if ([[x0, x1], [y0, y1], [z0, z1]].some(([a, b], i) => i !== axis && (hit[i] < a || hit[i] > b))) continue
        near = { distance: t, x: hit[0], y: hit[1], z: hit[2], nx: axis === 0 ? side : 0, ny: axis === 1 ? side : 0, nz: axis === 2 ? side : 0 }
      }
    return near
  },
}
test('indoors it lands on the counter you see and stays in the room', () => {
  const at = {}
  let onTop = 0
  for (const z of [0, -1.4]) for (let speed = 1.5; speed < 14; speed += .5) for (const up of [-.5, 0, .3, .9]) for (const vx of [0, 1.7, -3]) {
    const end = flight({ ...from(speed, up), z, vx }, indoors), thing = readThing(writeThing({ ...end, k: 'lens', a: 0, s: 1 }))
    assert.ok(thing, `${speed} ${up} ${vx}`)
    assert.ok(Math.abs(end.x) < 3 && end.z > -6 && end.z < 2, `${speed} ${up} ${vx} left the room: ${end.x} ${end.z}`)
    const counter = Math.abs(end.x) <= 1.02 && end.z >= -3.42 && end.z <= -2.58
    assert.ok(Math.abs(end.y - (counter ? 1 : 0)) < .02, `${speed} ${up} ${vx} rests at ${end.y}, ${end.x} ${end.z}`)
    onTop += counter
    for (let t = 0; t < thing.time; t += .02) {
      along(thing, t, at)
      assert.ok(at.y > -.03 && at.y < 2.65 && Math.abs(at.x) < 3.05 && at.z > -6.05, `${speed} ${up} ${vx} at ${t}: ${at.x} ${at.y} ${at.z}`)
    }
  }
  assert.ok(onTop > 8, `${onTop} on the counter`)
  // A gentle toss from in front of it stays there.
  for (const up of [-.2, 0, .2]) assert.ok(Math.abs(flight({ ...from(speedOf(0), up), z: -1.85 }, indoors).y - 1) < .02, `${up}`)
  // Some floors are not among the measured faces, but the earth below them is.
  const hollow = { ...indoors, touch: (...ray) => {
    const hit = indoors.touch(...ray)
    return hit?.y === 0 && hit.ny ? { ...hit, y: -.19 } : hit
  } }
  for (let speed = 1.5; speed < 12; speed += .5) assert.ok(flight(from(speed), hollow).y > -.02, `${speed} fell through the floor`)
  // Before the room is measured, the counter is a wall.
  const early = flight(from(5, .3), { ...indoors, touch: () => {} })
  assert.ok(early.z > -2.6 && Math.abs(early.y) < .02)
})

test('a slanted wall sends it off at the angle it came in, whether its faces are known or not', () => {
  for (let turn = 0; turn < 6.2; turn += .37) {
    const nx = Math.cos(turn), nz = Math.sin(turn), off = (x, z) => 4 + x * nx + z * nz
    const wall = { ...open, wallAt: (x, y, z, seen) => !seen && off(x, z) < 0 }
    const faces = (_, x, y, z, dx, dy, dz, far) => {
      const into = dx * nx + dz * nz, distance = off(x, z) / -into
      if (into < 0 && distance < far) return { distance, y: y + dy * distance, nx, ny: 0, nz }
      return dy < 0 && y / -dy < far ? { distance: y / -dy, y: 0, nx: 0, ny: 1, nz: 0 } : null
    }
    for (const [world, error] of [[wall, .9], [{ ...wall, touch: faces }, .02]]) for (const skew of [-.8, 0, .5]) {
      const a = turn + Math.PI + skew
      const { legs: [first, next], ...end } = flight({ x: 0, y: 1.6, z: 0, vx: Math.cos(a) * 11, vy: 3, vz: Math.sin(a) * 11 }, world)
      assert.ok(off(end.x + next[0], end.z + next[2]) < .15, 'it flies right up to the wall')
      const out = next[3] * nx + next[5] * nz, along = next[5] * nx - next[3] * nz, was = first[5] * nx - first[3] * nz
      assert.ok(out > 1 && Math.abs(along - .75 * was) < error, `${turn} ${skew}: ${out} ${along} of ${was}`)
    }
  }
})

test('outdoors it lands on the bonnet you see, and falls past a stone that is wide enough to stand on', () => {
  // A car in the way, and the ground around it as people walk on it: a little wider than the stone.
  const car = [[-1, 1, 0, 1, -4, -2]], stone = [[3, 3.4, 0, .8, -3, -2.6]]
  const touch = (...ray) => {
    const kept = boxes.splice(0, 2, ...car, ...stone), hit = indoors.touch(...ray)
    boxes.splice(0, 2, ...kept)
    const [, , y, , , dy, , far] = ray
    return hit ?? (dy < 0 && y / -dy < far ? { distance: y / -dy, y: 0, nx: 0, ny: 1, nz: 0 } : null)
  }
  const field = { ...open, surface: (x, z) => x > 2.7 && x < 3.7 && z > -3.3 && z < -2.3 ? .8 : 0, soil: () => 0,
    wallAt: (x, y, z, seen) => !seen && Math.abs(x) < 1 && z > -4 && z < -2, touch }
  const on = flight({ x: 0, y: 1.6, z: 0, vx: 0, vy: 1.5, vz: -5 }, field)
  assert.ok(Math.abs(on.y - 1) < .02, `on the car: ${on.y}`)
  const beside = flight({ x: 2.8, y: 1.6, z: -2.8, vx: 0, vy: 0, vz: 0 }, field)
  assert.ok(Math.abs(beside.y) < .02, `beside the stone: ${beside.y}`)
  assert.ok(Math.abs(flight({ x: 3.2, y: 1.6, z: -2.8, vx: 0, vy: 0, vz: 0 }, field).y - .8) < .02, 'on the stone')
})

test('a hand reaches a high shelf but not the floor above', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, jump: 0 }
  const reach = y => nearbyThing(new Map([[1, { x: 0, y, z: -1, k: 'lens' }]]), s, open)
  for (const y of [-.8, 0, 1, 1.6]) assert.equal(reach(y), 1, `${y}`)
  for (const y of [-1.2, 1.9, 3.2]) assert.equal(reach(y), undefined, `${y}`)
})

test('it rests on the ground you see', () => {
  let ready = false
  const lying = new Map([[1, { ...readThing(JSON.stringify({ x: 3, y: 0, z: 0, k: 'lens', a: 0, s: 1 })) }]])
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1 }
  let asked = 0
  const toss = tossPlay({ s, player: { ...open, velocity: () => ({ x: 0, z: 0 }), waterAt() {} }, bag: {}, hold() {}, drops: () => lying, send: () => true,
    rooms: { get ready() { return ready } }, drawn: () => { asked++; return .08 } })
  toss.step(.1)
  assert.equal(asked, 0, 'not measured yet')
  ready = true
  for (let i = 0; i < 60; i++) toss.step(1 / 60)
  assert.equal(asked, 1)
  assert.equal(lying.get(1).lift, .08)
  assert.ok(!toss.step(.1), 'and then nothing moves')
})

// How fast it is just before it lies still, and how far it slid or rolled.
function rest(end) {
  const thing = readThing(writeThing({ ...end, k: 'lens', a: 0, s: 1 })), at = {}
  assert.ok(thing, 'the message is accepted')
  const { x, y, z } = along(thing, thing.time - .02, at), slides = thing.legs?.map((leg, i) => [leg, thing.legs[i + 1] ?? [0, 0, 0]]).filter(([leg]) => leg.length === 5) ?? []
  return { speed: Math.hypot(x - end.x, y - end.y, z - end.z) / .02, rolled: slides.reduce((sum, [a, b]) => sum + Math.hypot(a[0] - b[0], a[2] - b[2]), 0) }
}

test('a nearly vertical rebound settles as readily as a vertical one', () => {
  for (const lively of [false, true]) for (const vx of [0, .0001, -.002, .01]) {
    const end = flight({ x: 0, y: 2.68, z: 0, vx, vy: -2, vz: 0 }, { ...open, lively })
    const thing = readThing(writeThing({ ...end, k: 'myach', r: 1, s: 1 }))
    assert.ok(thing, 'the throw fits in a shared message')
    assert.ok(thing.time < 6)
    assert.ok(thing.legs.every(leg => leg.length === 7), 'no slow slide across level ground')
  }
})

test('whatever slides or rolls slows down until it lies still', () => {
  for (const lively of [false, true]) for (const snow of [false, true]) {
    const roll = (speed, more) => rest(flight(from(speed, .1), { ...open, lively, snow, ...more }))
    for (const speed of [3, 6, 10, 14]) assert.ok(roll(speed).speed < .4, `${lively} ${snow} ${speed}: ${roll(speed).speed}`)
    assert.ok(roll(14).rolled > 1.3 * roll(8).rolled)
  }
  const rolled = more => rest(flight(from(12, .1), { ...open, ...more })).rolled
  assert.ok(rolled({ lively: true }) > 5 * rolled({}), 'a ball rolls on')
  assert.ok(rolled({ snow: true, ice: () => true }) > 2 * rolled({ snow: true }), 'and on ice everything does')
  // However long and steep the hill.
  for (const grade of [.3, .5, .7]) assert.ok(rest(flight({ x: 0, y: .3, z: 0, vx: 0, vy: 0, vz: 0 }, { ...open, lively: true, surface: (x, z) => grade * z })).speed < .4, `${grade}`)
})

test('a ball rolls down a bank, comes back from a wall and stops at your feet', () => {
  // Level at the top and at the foot, 12 m apart.
  const bank = (x, z) => -.4 * Math.max(0, Math.min(12, -z)), hill = { ...open, surface: bank }
  const drop = (z, more) => flight({ x: 0, y: bank(0, z) + .3, z, vx: 0, vy: 0, vz: 0 }, { ...hill, ...more })
  const ball = drop(-3, { lively: true })
  assert.ok(ball.z < -13 && ball.z > -20 && rest(ball).speed < .4, `it rolls out at the foot: ${ball.z}`)
  assert.ok(Math.abs(drop(-3).z + 3) < .1, 'a bottle lies where it fell')
  // Gently up the bank and down again.
  const back = flight({ x: 0, y: bank(0, -13) + .1, z: -13, vx: 1, vy: 0, vz: 5 }, { ...hill, lively: true })
  assert.ok(back.z < -12 && back.x > .5, `${back.x} ${back.z}`)
  const low = { x: 0, y: .1, z: 0, vx: 0, vy: 0, vz: -6 }, wall = { ...open, lively: true, wallAt: (x, y, z) => z < -3 }
  const again = flight(low, wall)
  assert.ok(again.z > -2.5 && rest(again).speed < .4, `off the wall: ${again.z}`)
  const friend = { x: 0, y: 0, z: -2, crouch: 0 }
  assert.ok(Math.abs(flight(low, { ...open, lively: true, bodies: [friend] }).z + 1.7) < .1)
  // Along a kerb it does not turn aside, and off a steep roof it still comes down.
  const kerb = flight({ ...low, x: .1 }, { ...open, lively: true, surface: x => x > 0 ? .12 : 0 })
  assert.ok(Math.abs(kerb.x - .1) < .01)
  const steep = flight({ x: 1, y: 7, z: 0, vx: 0, vy: 0, vz: 0 }, { ...open, roofTop: x => Math.abs(x) < 3 ? 7 - 1.2 * Math.abs(x) : -Infinity })
  assert.ok(steep.x > 3 && steep.y < .02, `${steep.x} ${steep.y}`)
})

test('it meets a friend as they stand, sit or lie, from above too', () => {
  const past = (friend, y, up = 0) => flight({ x: 0, y, z: 0, vx: 0, vy: up, vz: -6 }, { ...open, bodies: [{ x: 0, y: 0, z: -2, ...friend }] }).struck
  assert.ok(past({}, 1.7) && !past({}, 2.7))
  // Lobbed high, it comes down on the head.
  assert.ok(flight({ x: 0, y: 1.5, z: 0, vx: 0, vy: 9, vz: -1.05 }, { ...open, bodies: [{ x: 0, y: 0, z: -2 }] }).struck)
  assert.ok(past({ y: .45, seatYaw: 0 }, 1.5) && !past({ y: .45, seatYaw: 0 }, 2.4))
  assert.ok(past({ y: .45, seatYaw: 0 }, .5), 'legs')
  assert.ok(!past({ seatYaw: 0, lying: true }, 1.3))
})

test('the longest flights from a roof still reach everybody', () => {
  for (const [k, height] of [['tarelka', 16], ['samolyotik', 28], ['myach', 28]]) for (const pitch of [-1, -.7, -.3, 0]) {
    const { bag, hold, go, lying } = thrower({ pitch }, { ...open, surface: (x, z) => z > -1 ? height : 0, velocity: () => ({ x: 0, z: -8 }) })
    bag.buyFood(k)
    hold(k)
    assert.equal(go(1.4), k)
    const [thing] = lying.values()
    assert.ok(Math.hypot(thing.x, thing.z) > 15 && thing.y < .1, `${k} ${pitch}: ${thing.x} ${thing.y} ${thing.z}`)
  }
})

test('everyone sees one unbroken path that ends at rest', () => {
  const step = (x, z) => z < -5 ? .6 : 0, at = {}
  for (let i = 0; i < 150; i++) {
    const a = i * .37, speed = speedOf(i % 10 / 9)
    const end = flight({ x: 0, y: 1.6, z: 0, vx: Math.cos(a) * speed, vy: (i % 5) - 1, vz: Math.sin(a) * speed },
      { ...open, surface: step, wallAt: (x, y, z) => Math.abs(x) > 7 && y < 2, roofTop: (x, z) => z > 4 && z < 9 ? 2.6 - .3 * (z - 4) : -Infinity })
    const text = writeThing({ ...end, k: 'steklo', r: 4, a: 1, s: 999999, by: 3 }), thing = readThing(text)
    assert.ok(thing, text)
    assert.ok(text.length + 'item 1234567890 '.length <= 440, `${text.length}`)
    let last = { ...along(thing, 0, at) }
    assert.ok(Math.hypot(last.x, last.y - 1.6, last.z) < .15)
    for (let t = 0; t <= thing.time + .1; t += 1 / 120) {
      along(thing, t, at)
      assert.ok(Math.hypot(at.x - last.x, at.y - last.y, at.z - last.z) < .34, `throw ${i} jumps at ${t}`)
      assert.ok(Math.abs(at.z + 5) < .06 || at.y > step(at.x, at.z) - .03, `throw ${i} under the ground at ${t}`)
      last = { ...at }
    }
    assert.deepEqual([at.x, at.y, at.z, at.rest], [thing.x, thing.y, thing.z, 0])
    for (const { at: time, hard } of knocks(thing)) assert.ok(time <= thing.time + 1e-6 && hard <= 1)
  }
})

test('messages about things are checked', () => {
  const good = { x: 10, y: 1, z: 20, k: 'alenka', r: 3, a: 1, s: 5, legs: [[1, 1, 1, 2, 3, 4, .5], [0, 0, .3, .4, .2]] }
  assert.ok(readThing(JSON.stringify(good)))
  for (const bad of [{ k: 'rocket launcher' }, { k: 'constructor' }, { k: undefined }, { r: 0 }, { r: 99 }, { r: 1.5 }, { r: undefined }, { x: 1e9 }, { z: null }, { y: 'x' },
    { a: 70 }, { n: 0 }, { n: 4 }, { s: -1 }, { s: 1.5 }, { by: 12 }, { legs: 'x' }, { legs: [[1, 2]] }, { legs: [[0, 0, 0, 0, 0, 0, -1]] }, { legs: [[0, 0, 0, 0, 0, 0, 50]] },
    { legs: [[900, 0, 0, 0, 0, 0, 1]] }, { legs: [[0, 0, 0, 1, -7]] }, { legs: Array(9).fill([0, 0, 0, 0, 0, 0, 0]) }])
    assert.equal(readThing(JSON.stringify({ ...good, ...bad })), undefined, JSON.stringify(bad))
  for (const text of ['', 'null', '3', '[]', '{']) assert.equal(readThing(text), undefined)
  const inStory = ['coat', 'hands', 'legs', 'studs', 'rubber', 'felt', 'token']
  for (const id of [...things, ...foodIds]) assert.equal(isThing(id), !inStory.includes(id), id)
  play('tuesday')
  for (const id of [...things, ...foodIds, ...paperIds]) assert.ok(isThing(id), id)
  play('explore')
  for (const id of [...paperIds, ball]) assert.ok(!isThing(id), id)
  for (const [r, ok] of [[undefined, false], [0, false], [1, true], [helmets.length, true], [helmets.length + 1, false]])
    assert.equal(!!readThing(JSON.stringify({ ...good, k: 'helmet', r })), ok, `helmet ${r}`)
})

test('only what has come to rest within reach can be picked up', () => {
  const player = { surface: () => 0 }, s = { mode: 'walk', x: 0, z: 0, yaw: 0, jump: 0 }
  const items = new Map([[4, { k: 'lens', x: 0, y: 0, z: -1.5, age: .3, time: .9 }]])
  assert.equal(nearbyThing(items, s, player), undefined, 'still flying')
  items.get(4).age = 1
  assert.equal(nearbyThing(items, s, player), 4)
  assert.equal(nearbyThing(new Map([[-6, items.get(4)]]), s, player), undefined, 'the host has not numbered it')
  s.swimming = true
  assert.equal(nearbyThing(items, s, player), undefined)
  items.get(4).w = 1
  assert.equal(nearbyThing(items, s, player), 4, 'a swimmer reaches what floats')
})

test('the fallback pickup skips a closer object on the other side of a wall', () => {
  const player = { surface: () => 0, wallAt: (x, y, z) => x < .25 && Math.abs(z + .7) <= .03 }
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, jump: 0 }
  const drops = new Map([[1, { x: 0, y: 0, z: -1.2 }], [2, { x: 1.2, y: 0, z: -1.2 }]])
  assert.equal(nearbyThing(drops, s, player), 2)
  drops.delete(2)
  assert.equal(nearbyThing(drops, s, player), undefined)
})

test('a full hand or bag leaves it on the ground', () => {
  const { s, bag, toss } = thrower()
  for (let i = 0; i < roomFor; i++) bag.buyFood('alenka')
  const release = toss.reserve({ k: 'rest-alenka', r: 1 })
  assert.equal(foodCount(bag), roomFor)
  assert.ok(!toss.refuses({ k: 'rest-baikal', r: 1 }))
  release()
  assert.equal(toss.refuses({ k: 'pirozhok', r: 3 }), 'bag')
  assert.ok(!toss.refuses({ k: 'rockets' }))
  s.berries = 99
  assert.equal(toss.refuses({ k: 'berries' }), 'hand')
  const [{ id }] = cans
  bag.cans.add(id)
  assert.equal(toss.refuses({ k: id }), 'can')
  s.hasSnowball = true
  assert.equal(toss.refuses({ k: 'snowball' }), 'snowball')
})

test('a partial pickup may use spare portions in a packet only once', () => {
  const { bag, toss } = thrower()
  bag.buyFood('buratino', (roomFor - 1) * food('buratino').portions)
  bag.buyFood('alenka', 1)
  const pieces = { k: 'alenka', r: 2 }
  assert.ok(!toss.refuses(pieces))
  const release = toss.reserve(pieces)
  assert.equal(toss.refuses(pieces), 'bag')
  assert.ok(!toss.refuses({ k: 'alenka', r: 1 }))
  release()
  assert.ok(!toss.refuses(pieces))
})

test('a pending pickup or returned throw keeps its portions, stack and pocket free', () => {
  const { s, bag, toss } = thrower()
  bag.buyFood('alenka', (roomFor - 1) * food('alenka').portions)
  const release = toss.reserve({ k: 'thermos', r: 3 })
  assert.equal(bag.incoming.get('thermos'), 3)
  assert.ok(!fits(s, bag, 'thermos'))
  assert.equal(toss.refuses({ k: 'pirozhok', r: 1 }), 'bag')
  release()
  assert.ok(fits(s, bag, 'thermos'))
  assert.ok(!toss.refuses({ k: 'pirozhok', r: 1 }))
  s.berries = 96
  const berries = toss.reserve({ k: 'berries', n: 3 })
  assert.equal(toss.refuses({ k: 'berries' }), 'hand')
  berries()
  assert.ok(!toss.refuses({ k: 'berries' }))
  const rocket = toss.reserve({})
  assert.equal(bag.incoming.get('rockets'), 1)
  rocket()
  assert.equal(bag.incoming.size, 0)
})

test('every model lies on the ground', () => {
  for (const k of [...things, ball, ...foodIds]) {
    const r = foodIds.includes(k) ? food(k).portions : k === 'clocks' ? 2 : k === 'burs' || k === 'helmet' ? 1 : k === 'sparklers' ? 0 : undefined
    const items = new Map([[1, { k, r, n: 1, x: 5, y: 2, z: 5, a: .7, s: 12, age: 9, time: 0, touch: 0 }]]), scene = new T.Scene()
    thingView(scene, false)(items, null, 0)
    const [mesh] = scene.children, box = new T.Box3()
    mesh.updateMatrixWorld(true)
    mesh.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh) box.expandByObject(o, true) })
    assert.ok(Math.abs(box.min.y - 2) < .012, `${k} touches the ground: ${box.min.y - 2}`)
    const size = box.getSize(new T.Vector3())
    assert.ok(size.y < .26 && Math.max(size.x, size.z) < (k === rodId ? .85 : k === 'sanki' ? .95 : .75), `${k}: ${size.toArray()}`)
    assert.ok(Math.hypot((box.min.x + box.max.x) / 2 - 5, (box.min.z + box.max.z) / 2 - 5) < .05, `${k} is where it says`)
    assert.ok(thingModel({ k, r, n: 1 }).userData.half < .13, k)
  }
  assert.equal(thick, .05)
})

test('a throw that ends far away is seen on its way there', () => {
  const end = flight({ x: 0, y: 60, z: 0, vx: 30, vy: 0, vz: 0 }, open), scene = new T.Scene(), view = thingView(scene, false)
  const item = { ...readThing(writeThing({ ...end, k: 'myach', r: 1, a: 1, s: 5 })), age: 1 }, eye = { x: 0, z: 0 }
  view(new Map([[1, item]]), eye, 0)
  assert.ok(end.x > 130 && scene.children[0].visible && scene.children[0].position.x < 60, `${end.x}`)
  item.age = item.time + 1
  view(new Map([[1, item]]), eye, 0)
  assert.ok(!scene.children[0].visible)
})

test('a ball turns the way it rolls, and rests on the ground all along', () => {
  // Across a bank, down, and off a wall.
  const surface = (x, z) => .25 * Math.max(-8, Math.min(0, x)), end = flight({ x: -1, y: 1, z: 0, vx: 0, vy: 0, vz: -7 }, { ...open, lively: true, surface, wallAt: x => x < -11 })
  const item = readThing(writeThing({ ...end, k: 'myach', r: 1, a: 1, s: 5 })), scene = new T.Scene(), view = thingView(scene, false), slow = 1 / 200
  assert.ok(item.legs.filter(leg => leg.length === 5).length > 2 && end.x < -8 && end.z < -2)
  const at = age => {
    item.age = age
    view(new Map([[1, item]]), null, 0)
    const [{ position, quaternion }] = scene.children
    return { place: position.clone(), turn: quaternion.clone() }
  }
  for (let t = item.touch, sum = item.legs[0][6], i = 0; t < item.time - slow; t += slow) {
    while (t > sum) sum += item.legs[++i][item.legs[i].length === 5 ? 3 : 6]
    const a = at(t), b = at(t + slow)
    // The lowest point of the ball stands still while it rolls.
    const way = b.place.clone().sub(a.place).setY(0), low = new T.Vector3(0, -.0797, 0), turned = low.clone().applyQuaternion(b.turn.multiply(a.turn.invert())).sub(low).setY(0)
    if (sum - t > slow && item.legs[i].length === 5) assert.ok(turned.add(way).length() < .1 * way.length() + 1e-4, `${t}: ${turned.length()} of ${way.length()}`)
    assert.ok(a.place.y > surface(a.place.x) + .07, `${t}: ${a.place.y}`)
  }
})

test('a ball that rolls far over waves in the ground is seen on the ground', () => {
  for (const [fall, long, high, vx] of [[.2, 5, .12, 4], [.2, 5, .12, 8], [.2, 12, .4, 4], [.28, 5, .12, 4], [.28, 12, .4, 8]]) {
    const surface = x => -fall * x + high * Math.sin(x * 6.28 / long), end = flight({ x: 0, y: 1.5, z: 0, vx, vy: 2, vz: 1 }, { ...open, lively: true, surface })
    const text = writeThing({ ...end, k: 'myach', r: 1, a: 1, s: 5 }), item = readThing(text), at = {}
    assert.ok(text.length < 410 && item.x > 19, `${text.length} ${item.x}`)
    for (let t = item.time, i = item.legs.length - 1; item.legs[i].length === 5; i--) for (const until = t - item.legs[i][3]; t > until; t -= .02) {
      along(item, t, at)
      assert.ok(Math.abs(at.y - surface(at.x)) < .12, `${at.y - surface(at.x)} m off the ground`)
    }
  }
})

test('food leaves behind what it really would', () => {
  for (const [id, kind] of [['baikal', 'bottle'], ['pepsi', 'bottle'], ['prosto', 'carton'], ['smetana', 'cup'], ['sgush', 'tin'], ['honey', 'jar'], ['mishka', 'pack'], ['alenka', 'wrapper'], ['semerenko', 'core'], ['mandarin', 'peel']]) {
    assert.equal(food(remainder(id))?.kind, kind, id)
    assert.equal(staysInHand(id), !['wrapper', 'core', 'peel'].includes(kind), id)
  }
  // Bread is eaten whole, a plate stays at home, and an empty bottle leaves nothing more.
  for (const id of foodIds) if (isRest(id) || id.startsWith('home-') || ['borodin', 'pryanik'].includes(id) && !remainder(id)) assert.equal(remainder(id), null, id)
  for (const id of foodIds.filter(isRest)) assert.ok(isThing(id) && food(id).ask.every(Boolean), id)
})

test('the empty bottle stays in the hand and can be thrown to a friend', () => {
  const { s, bag, hold, meals, run, go, lying, toss } = thrower()
  bag.buyFood('pepsi', 1)
  hold('pepsi')
  meals.press()
  meals.release()
  run(2.4)
  assert.equal(s.food, 'rest-pepsi')
  assert.deepEqual([bag.foods(), bag.rests()], [[], ['rest-pepsi']])
  // Nothing left to drink, and nothing to say about it.
  meals.press()
  assert.equal(s.mealAge, Infinity)
  meals.release()
  assert.equal(go(.4), 'rest-pepsi')
  run(5)
  assert.equal(lying.get(1).k, 'rest-pepsi')
  assert.equal(s.food, null)
  toss.collect(lying.get(1))
  assert.equal(bag.rests().length, 1)
})

test('leftovers never keep you from the next bite', () => {
  const { s, bag, hold, meals, run } = thrower()
  bag.buyFood('alenka', 1)
  bag.buyFood('alenka')
  hold('alenka')
  meals.press()
  meals.release()
  run(2.4)
  assert.equal(s.food, 'alenka', 'the second bar comes up, not the wrapper')
  assert.deepEqual(bag.rests(), ['rest-alenka'])
  assert.equal(s.foodLeft, 4)
})

test('a good throw goes into the bin, and a bad one bounces off', () => {
  const bin = [{ i: 3, x: 0, y: .73, z: -3, r: .33 }]
  const at = speed => flight(from(speed, .5), { ...open, bins: bin })
  let inside = 0, outside = 0
  for (let v = 1; v < 9; v += .05) {
    const end = at(v)
    if (end.bin === undefined) outside++
    else {
      inside++
      assert.equal(end.bin, 3)
      assert.ok(Math.hypot(end.x, end.z + 3) < .01 && end.y < .73 && end.y > .3)
    }
  }
  assert.ok(inside > 6 && outside > 40, inside + ' in and ' + outside + ' out')
  // From the side, or without a bin, nothing is swallowed.
  assert.equal(flight({ x: 0, y: .5, z: 0, vx: 0, vy: 0, vz: -9 }, { ...open, bins: bin }).bin, undefined)
})

test('E puts everything empty in the bin and friends hear it land', () => {
  const list = [{ i: 2, x: 0, y: .6, z: -1.1, r: .34, deep: .25, wide: .1 }]
  const { s, bag, hold, run, lying, heard, toss } = thrower({ pitch: .6 }, open, () => .37, list)
  assert.equal(toss.bin(), undefined, 'nothing to throw away')
  for (const id of ['pepsi', 'baikal', 'alenka']) bag.buyFood(remainder(id))
  bag.buyFood('mishka')
  hold('mishka')
  assert.equal(toss.bin()?.i, 2)
  assert.equal(toss.empties(), 3)
  assert.ok(toss.tidy())
  assert.deepEqual([bag.rests(), bag.foods(), s.food], [[], ['mishka'], 'mishka'])
  assert.deepEqual([...lying.values()].map(item => item.b), [2, 2, 2])
  run(1.2)
  assert.ok(heard.includes('bin') && heard.includes('rustle'))
  // Not over the shoulder, and not from across the street.
  bag.buyFood('rest-pepsi')
  s.yaw = Math.PI
  assert.equal(toss.bin(), undefined)
  s.yaw = 0
  s.z = 6
  assert.equal(toss.bin(), undefined)
})

test('what is in a bin is checked, and nobody picks it up again', () => {
  const thing = readThing(writeThing({ x: 800, y: 12, z: 1000, k: 'rest-pepsi', r: 1, b: 4, s: 7 }))
  assert.equal(thing.b, 4)
  for (const b of [-1, 401, 1.5, 'x']) assert.equal(readThing(JSON.stringify({ x: 800, y: 12, z: 1000, k: 'rest-pepsi', r: 1, b })), undefined)
  const s = { mode: 'walk', x: 800, z: 1000, yaw: 0, jump: 0 }, player = { surface: () => 11.4 }
  assert.equal(nearbyThing(new Map([[1, { ...thing, age: 9, time: 1 }]]), s, player), undefined)
  assert.equal(nearbyThing(new Map([[1, { ...thing, b: undefined, age: 9, time: 1 }]]), s, player), 1)
  assert.equal(bins.length, urns.length + 14)
  assert.ok(openings(() => 10).every(b => b.y > 10.5 && b.y < 13))
  assert.equal(new Set(bins.map(b => b.x.toFixed(1) + b.z.toFixed(1))).size, bins.length)
  assert.equal(binAhead([], { x: 0, y: 1.6, z: 0 }, 0, 0), undefined)
})

test('bulk disposal saves each stack once and retains any packs a shared walk cannot take', () => {
  const bins = [{ i: 2, x: 0, y: .6, z: -1.1, r: .34, deep: .25, wide: .1 }]
  for (const limit of [0, 2, 5]) {
    let accepted = 0
    const { bag, toss } = thrower({ pitch: .6 }, open, () => .37, bins, {
      send() {
        if (accepted === limit) return false
        accepted++
        return true
      },
    })
    const k = remainder('pepsi')
    bag.buyFood(k, 9)
    const spend = bag.eatFood, saved = []
    bag.eatFood = (pack, count) => {
      saved.push(count)
      return spend(pack, count)
    }
    assert.equal(toss.tidy(), limit > 0)
    const used = limit === 5 ? 9 : limit
    assert.equal(bag.portions(k), 9 - used)
    assert.equal(accepted, limit)
    assert.deepEqual(saved, used ? [used] : [])
  }
})

test('the cassette player only flies with the tape code that keeps its place', () => {
  const t = thrower()
  t.bag.buyFood(deckId)
  t.hold(deckId)
  assert.equal(t.go(.05), undefined)
  assert.ok(!t.lying.size && t.bag.portions(deckId))
})

test('an active bin removes empties and only the person depositing them gets a refund once', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const bins = [{ i: 0, x: 0, y: .6, z: -1.1, r: .34, deep: .25, wide: .1 }]
  const payments = []
  const { bag, s, toss, run, lying, hold } = thrower({ pitch: .6, overnight: { gear: true } },
    open, () => .37, bins, { recycled: amount => payments.push(amount) })
  assert.ok(collectToken(bag) && bag.installChip())
  bag.buyFood('rest-alenka', 4)
  bag.buyFood('alenka', 1)
  hold('rest-alenka')
  assert.ok(!toss.binOne('rest-alenka'))
  assert.ok(toss.tidy())
  assert.equal(lying.size, 0)
  assert.equal(toss.empties(), 0)
  assert.equal(bag.portions('alenka'), 1)
  assert.ok(!s.food)
  assert.ok(!toss.tidy())
  bag.buyFood('rest-baikal')
  hold('rest-baikal')
  assert.equal(toss.put(), 'rest-baikal')
  const empty = lying.get(1)
  assert.equal(empty.b, 0)
  run(2)
  assert.equal(lying.size, 0)
  lying.set(2, { ...empty, by: 1, age: 0 })
  run(2)
  assert.equal(lying.size, 0)
  assert.deepEqual(payments, [4 * recyclingRate, recyclingRate + cleanupBonus])
  assert.equal(bag.roubles, 5 * recyclingRate + cleanupBonus)
  bag.nextDay()
  assert.equal(bag.roubles, 5 * recyclingRate + cleanupBonus)
  assert.equal(bag.earningsBonus, cleanupBonus)
  assert.deepEqual(bag.earnings, [
    { id: 'rest-alenka', count: 4, amount: 20 }, { id: 'rest-baikal', count: 1, amount: 5 },
  ])
})

test('only a confirmed guest throw goes on the personal morning slip', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const bins = [{ i: 0, x: 0, y: .6, z: -1.1, r: .34, deep: .25, wide: .1 }]
  for (const accepted of [false, true]) {
    let confirm
    const { bag, toss, hold } = thrower({ pitch: .6, overnight: { gear: true } },
      open, () => .37, bins, { hosting: () => false, send(item, pay) { confirm = pay; return true } })
    assert.ok(collectToken(bag) && bag.installChip())
    bag.buyFood('rest-baikal')
    hold('rest-baikal')
    assert.equal(toss.put(), 'rest-baikal')
    assert.equal(bag.roubles, 0)
    if (accepted) confirm()
    bag.nextDay()
    assert.deepEqual(bag.earnings, accepted ? [{ id: 'rest-baikal', count: 1, amount: 5 }] : [])
  }
})

test('bulk disposal skips pinned empties, including one held bottle from a stack', () => {
  const bins = [{ i: 2, x: 0, y: .6, z: -1.1, r: .34, deep: .25, wide: .1 }]
  const { bag, hold, lying, s, toss } = thrower({ pitch: .6 }, open, () => .37, bins)
  const carton = remainder('prosto'), bottle = remainder('buratino')
  bag.buyFood('tetrad')
  bag.buyFood(carton, 2)
  bag.buyFood(bottle, 3)
  assert.ok(bag.craft('roll', 1, carton, 'tetrad'))
  assert.ok(bag.pinProject('wraps', true))
  hold(bottle)
  assert.equal(toss.empties(), 2)
  assert.ok(toss.tidy())
  assert.deepEqual([...lying.values()].map(item => item.k), [bottle, bottle])
  assert.equal(bag.portions(bottle), 1)
  assert.equal(bag.portions(carton), 1)
  assert.equal(s.food, bottle)
  assert.equal(toss.empties(), 0)
  assert.equal(toss.bin(), undefined)
  assert.equal(toss.looseEmpty(), undefined)
  assert.ok(!toss.binOne(bottle))
  assert.ok(bag.pinProject('wraps', false))
  assert.equal(toss.empties(), 2)
})

test('every spare has a picture and a label identifying its source in the bin menu', () => {
  for (const what of foodIds.filter(isRest)) {
    const option = { kind: 'discard', what, pocket: true }
    const [name, , { item }] = binLabel(option, true)
    assert.equal(item, what)
    assert.ok(name.length > binLabel(option, false)[0].length)
    assert.doesNotMatch(name, /undefined/)
  }
})

test('an ordinary bin accepts a specific spare directly from a pocket without a throw or a change of hand', () => {
  const bins = [{ i: 2, x: 0, y: .6, z: -1.1, r: .34, deep: .25, wide: .1 }]
  const { bag, hold, toss, lying, run, s, fill } = thrower({ pitch: .6 }, open, () => .37, bins)
  const bottle = remainder('buratino'), carton = remainder('prosto')
  bag.buyFood('alenka')
  bag.buyFood('tetrad')
  bag.buyFood(carton, 2)
  bag.buyFood(bottle, 3)
  assert.ok(bag.craft('roll', 1, carton, 'tetrad'))
  assert.ok(bag.pinProject('wraps', true))
  hold('alenka')
  const offer = () => binOffer({ kind: 'bin', at: toss.opening(), what: true }, bag, isRest(s.food) && s.food)
  const bulk = offer()
  assert.equal(bulk.count, 2)
  assert.deepEqual(bulk.more.map(o => o.what), [bottle])
  assert.ok(!toss.binOne(carton, true), 'the carton is pinned')
  assert.equal(toss.binOne(bottle, true), true)
  assert.equal(s.fling, Infinity)
  run(.7)
  assert.equal(s.food, 'alenka')
  assert.equal(bag.portions(bottle), 2)
  assert.deepEqual([...lying.values()].map(v => [v.k, v.b]), [[bottle, 2]])
  assert.equal(offer().more, undefined, 'no duplicate action for a single spare')
  assert.equal(offer().id, bottle)
  hold(bottle)
  assert.equal(offer().kind, 'discard')
  assert.equal(offer().more, undefined)
  assert.ok(!toss.binOne(bottle, true), 'a held pack must use the in-hand action')
  hold('alenka')
  fill()
  assert.equal(toss.binOne(bottle, true), 'full')
  assert.equal(bag.portions(bottle), 2)
  assert.equal(s.food, 'alenka')
})

test('an ordinary lid takes only the held carton and leaves the rest in the bag', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const bins = [{ i: 2, x: 0, y: .6, z: -1.1, r: .34, deep: .25, wide: .1 }]
  const { bag, hold, toss, lying, heard, run, s, fill } = thrower({ pitch: .6 }, open, () => .37, bins)
  const k = 'rest-petmol'
  bag.buyFood(k, 2)
  bag.buyFood('rest-pepsi')
  hold(k)
  assert.equal(toss.looseEmpty(), k)
  assert.ok(!toss.binOne('rest-pepsi'))
  s.yaw = Math.PI
  assert.ok(!toss.binOne(k))
  s.yaw = 0
  assert.equal(toss.binOne(k), true)
  assert.ok(!toss.binOne(k))
  assert.equal(bag.portions(k), 1)
  assert.equal(bag.portions('rest-pepsi'), 1)
  assert.equal(bag.roubles, 0)
  assert.deepEqual([...lying.values()].map(v => [v.k, v.b]), [[k, 2]])
  run(1.2)
  assert.ok(!s.food && !bag.claimStage && heard.includes('rustle'))
  hold(k)
  fill()
  assert.equal(toss.binOne(k), 'full')
  assert.equal(bag.portions(k), 1)
  assert.equal(s.food, k)
})

test('shoot through all four station and school nets, share one score and recover the same ball after the rebound', () => {
  const rings = hoops(open.surface)
  assert.equal(rings.length, 4)
  for (const ring of rings) for (const distance of [1.55, 3, 5, 7.35]) {
    const x = ring.x + distance * ring.fx, z = ring.z + distance * ring.fz
    const floor = ring.id < 2 ? 0 : schoolCourt.height + sportLift
    const ground = { ...open, surface: () => floor }
    const s = { mode: 'walk', x, z, yaw: Math.atan2(ring.fx, ring.fz), pitch: -Math.atan2(ring.y - floor - 1.77, distance) }
    const noises = [], updates = [], angles = []
    const hinges = new Map([[ring.key, q => angles.push(q)]])
    const court = basketball({ s, H: open.surface, hinges, sound: k => noises.push(k), send: text => updates.push(text) })
    const { toss, bag, hold, lying, run } = thrower(s, ground, undefined, [], { basketball: court })
    assert.ok(!toss.basket())
    bag.buyFood('myach')
    hold('myach')
    assert.equal(toss.basket().id, ring.id)
    assert.ok(!toss.shoot(ring.id ^ 1))
    assert.equal(toss.shoot(ring.id), 'myach')
    assert.equal(toss.shoot(ring.id), undefined)
    const ball = lying.get(1)
    assert.ok(ball)
    const hit = basketTime(ball, court.rings, thick)
    assert.equal(hit?.ring.id, ring.id)
    assert.ok(hit.at > .7 && hit.at < 1.5)
    assert.equal(court.score(ring.id), 0)
    run(3)
    assert.equal(bag.portions('myach'), 0)
    assert.deepEqual(noises, ['swishNet'])
    assert.ok(angles.some(q => Math.abs(q) > .1) && angles.at(-1) === 0)
    assert.equal(updates.length, 1)
    assert.equal(court.score(ring.id), 1)
    const follower = basketball({ s, H: open.surface, guest: () => true, send: assert.fail })
    assert.equal(follower.requested('9'), false)
    assert.ok(!follower.match('[1.5,2]') && !follower.match('[0,1,2]') && !follower.match('x'))
    assert.ok(follower.match(updates[0]))
    assert.equal(follower.score(ring.id), 1)
    assert.equal(follower.score(ring.id ^ 1), 0)
    run(8)
    assert.equal(lying.size, 1)
    assert.ok(Math.hypot(ball.x - ring.x, ball.z - ring.z) > .5)
    toss.collect(ball)
    assert.equal(bag.portions('myach'), 1)
    court.fresh()
    assert.equal(court.row(), '[0,0,0,0]')
    assert.ok(follower.match('[1,2]'))
    assert.equal(follower.row(), '[1,2,0,0]')
    for (const bad of ['[1,2,-3,4]', '[1,2,3,4,5]', '[0,1,2,1000000]']) assert.ok(!follower.match(bad))
    assert.equal(follower.row(), '[1,2,0,0]')
  }
})

test('rounding a rim shot for friends neither erases a swish nor turns a miss into a point', () => {
  const rings = hoops(open.surface), ring = rings[0], distance = 1.36
  const face = Math.atan2(ring.fx, ring.fz) - 1.25
  const x = ring.x + distance * Math.sin(face), z = ring.z + distance * Math.cos(face)
  const yaw = face + Math.atan2(-.36, distance)
  for (const [offset, scores] of [[-.27, true], [-.09, false]]) {
    const s = { mode: 'walk', x, z, yaw, pitch: Math.atan2(1.77 - ring.y + offset, distance) }
    const court = basketball({ s, H: open.surface })
    const { toss, bag, hold, lying, run } = thrower(s, open, undefined, [], { basketball: court })
    bag.buyFood('myach')
    hold('myach')
    assert.equal(toss.shoot(0), 'myach')
    const ball = lying.get(1), hit = basketTime(ball, rings, thick)
    assert.equal(!!hit, scores)
    if (hit) assert.equal(hit.at, ball.legs[0][6] + ball.legs[1][6])
    run(5)
    assert.equal(court.score(0), Number(scores))
  }
})

test('a near miss rebounds off the rim and only descending rubber balls score', () => {
  const rings = hoops(open.surface), ring = rings[0]
  const drop = offset => {
    const end = flight({ x: ring.x + offset, y: 3.36, z: ring.z, vx: 0, vy: 0, vz: 0 }, { ...open, rings, lively: true })
    return readThing(writeThing({ ...end, k: 'myach', r: 1, a: 0, s: 7 }))
  }
  const inNet = drop(.03), rim = drop(.26)
  assert.ok(basketTime(inNet, rings, thick))
  const { swish, ...older } = inNet
  assert.equal(swish, 1)
  assert.ok(basketTime(readThing(writeThing(older)), rings, thick))
  // A long sequence of later deflections forces the coarser message format.
  const legs = inNet.legs.slice(0, 2)
  while (legs.length < 8) legs.push([-14.17, 10.03, 11.11, -15.31, -10.14, 14.16, .744])
  const compact = writeThing({ ...inNet, legs, s: 932162, by: 2 })
  assert.ok(compact.length < 410)
  assert.equal(basketTime(readThing(compact), rings, thick)?.at, inNet.legs[0][6])
  for (const bad of [-1, 1.1, '1', inNet.legs.length]) assert.equal(readThing(JSON.stringify({ ...inNet, swish: bad })), undefined)
  assert.ok(!basketTime({ ...inNet, x: inNet.x + 1 }, rings, thick))
  assert.ok(!basketTime({ ...inNet, y: inNet.y - 1 }, rings, thick))
  assert.ok(!basketTime({ ...rim, swish: 1 }, rings, thick))
  assert.ok(!basketTime({ ...inNet, k: 'alenka' }, rings, thick))
  assert.ok(!basketTime({ ...inNet, to: 2 }, rings, thick))
  assert.ok(!basketTime(rim, rings, thick))
  assert.ok(rim.legs[1][4] > 0 && rim.legs[1][3] > 0)
  const under = { k: 'myach', x: ring.x, y: 0, z: ring.z, legs: [[0, 1, 0, 0, 8, 0, .36]] }
  assert.ok(!basketTime(under, rings, thick))
  const court = basketball({ s: {}, H: open.surface, send: assert.fail })
  inNet.age = 2
  court.watch(inNet, 0, false, thick)
  court.watch({ ...inNet, asked: .03 }, 0, true, thick)
  assert.equal(court.score(0), 0)
  const updates = [], host = basketball({ s: {}, H: open.surface, send: row => updates.push(row) })
  const ball = readThing(writeThing(inNet))
  ball.age = ball.time
  host.watch(ball, 0, true, thick)
  host.watch(ball, ball.time, true, thick)
  assert.equal(host.score(0), 1)
  assert.equal(updates.length, 1)
})
