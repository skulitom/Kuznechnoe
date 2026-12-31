import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView, foodHand } from '../src/carryHand.js'
import { contactTime } from '../src/carryMotion.js'
import { fishPlay } from '../src/fishing.js'
import { forageLevel } from '../src/forageSound.js'
import {
  bendOf, castAt, fish, fishIds, floatPose, furthest, haul, hooked, inPieces, isFish, lasts, lineOut, longest, nearest, nextBite, nothing, openWater, pickFish, readLine, rodId, stages, wholeFish, writeLine,
} from '../src/fishPlan.js'
import { fishView } from '../src/fishView.js'
import { dice } from '../src/synth.js'
import { trailWalker } from '../src/trailWalker.js'
import { foodIds } from '../src/foodPlan.js'
import { dressPosition, passOn, poseActions, position, readPosition } from '../src/walkParty.js'

// A lake to the north of z = -1, deeper further out.
const lake = (x, z) => z < -1 ? { level: -.3, depth: Math.min(1, (-1 - z) / 4.5) } : null
const pond = (x, z) => Math.hypot(x, z + 6) < 5 ? { level: -.3, depth: Math.min(1, (5 - Math.hypot(x, z + 6)) / 3) } : null

function angler({ state = {}, waterAt = lake, surface = (x, z) => waterAt(x, z)?.level ?? 0, wallAt = () => false, friends = [], lent = new Set(), seed = 1, room = true, turned } = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', food: rodId, foodLeft: 1, fling: Infinity, ...state }
  const bag = new Map(), heard = [], splashes = [], player = { surface, climbing: false, waterAt, wallAt }, random = dice(seed)
  for (let i = 0; i < 8; i++) random()
  const origins = {}
  const play = fishPlay({
    s, player, random, turned, friends: () => friends, splash: e => splashes.push(e),
    sound(kind, { x, z }) {
      heard.push(kind)
      origins[kind] = { x, z }
    },
    bag: { lent, eatFood: id => bag.set(id, (bag.get(id) ?? 0) - 1), portions: id => bag.get(id) ?? 0 },
    hold: id => { s.food = id; s.foodLeft = id ? 1 : 0 },
    stow: id => room && (bag.set(id, (bag.get(id) ?? 0) + 1), true),
  })
  const run = (seconds, each) => {
    for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
      play.step(1 / 60)
      if (each?.() === false) return t
    }
  }
  const until = (stage, most = 200) => {
    run(most, () => play.line.stage !== stage)
    assert.equal(play.line.stage, stage)
  }
  const cast = (held = .5) => {
    assert.equal(play.press(), 'swing')
    run(held)
    assert.ok(play.release())
    until('waiting', 3)
  }
  // Someone who winds, and lets go when it makes off.
  const bring = () => run(120, () => {
    if (play.line.stage !== 'playing') return false
    if (play.status().running) play.release()
    else play.press()
  })
  return { s, bag, heard, origins, splashes, play, run, until, cast, bring }
}

test('a cast can also return a kept fish close to shore, never by default or on loan', () => {
  const lent = new Set(['plotva'])
  const { s, bag, play, splashes } = angler({ state: { food: 'alenka' }, lent })
  bag.set('okun', 2).set('plotva', 1).set('alenka', 1)
  const offer = play.castTarget()
  assert.equal(offer.kind, 'cast')
  assert.deepEqual(offer.more.map(o => o.what), ['okun'])
  assert.equal(play.letGo('plotva'), undefined)
  assert.equal(play.letGo('alenka'), undefined)
  assert.equal(play.letGo('lesch'), undefined)
  lent.add('okun')
  assert.equal(play.letGo('okun'), undefined)
  lent.clear()
  s.z = 3.5
  assert.equal(play.castTarget().more, undefined, 'within casting distance, too far to release')
  assert.equal(play.letGo('okun'), undefined)
  assert.equal(splashes.length, 0)
  s.z = 0
  assert.equal(play.letGo('okun'), 'okun')
  assert.equal(s.food, 'alenka')
  assert.equal(play.line.stage, 'ready')
  assert.deepEqual([...bag], [['okun', 1], ['plotva', 1], ['alenka', 1]])
  assert.equal(splashes.at(-1).kind, 'rise')
})

test('a pocket cast is offered only at a reachable shore and never replaces a held fish', () => {
  const state = { food: 'alenka' }
  const { s, play } = angler({ state })
  assert.equal(play.castTarget().what, 'water')
  assert.equal(s.food, 'alenka')
  assert.equal(play.line.stage, 'ready')
  for (const invalid of [{ food: rodId }, { food: 'okun' }, { yaw: Math.PI }, { pitch: -.5 },
    { pitch: 1.4 }, { swimming: true }, { seat: { lying: true } }, { ride: {} }, { jump: .1 }, { z: 8 }]) {
    assert.equal(angler({ state: { ...state, ...invalid } }).play.castTarget(), undefined)
  }
  assert.equal(angler({ state, wallAt: (x, y, z) => z < -1 }).play.castTarget(), undefined)
  assert.equal(angler({ state, surface: () => 4 }).play.castTarget(), undefined, 'water under a deck')
  s.food = rodId
  assert.equal(play.press(), 'swing')
  assert.ok(play.release())
  s.food = null
  assert.equal(play.castTarget(), undefined)
})

test('even at full cast the bite carries from the float and the strike sounds in hand', () => {
  const t = angler({ seed: 3 })
  t.cast(1.3)
  t.until('bite', 60)
  const { x, z } = t.origins.bite, distance = Math.hypot(x - t.s.x, z - t.s.z)
  assert.ok(Math.abs(distance - furthest) < .1)
  assert.ok(forageLevel('bite', distance) > .05)
  assert.ok(forageLevel('bite', longest) > forageLevel('plip', furthest))
  assert.equal(t.play.press(), 'hooked')
  assert.deepEqual(t.origins.strike, { x: t.s.x, z: t.s.z })
})

test('pike are the usual catch, and some casts bring nothing', () => {
  const random = dice(5), seen = {}, casts = 6000
  for (let i = 0; i < casts; i++) {
    const { id, wait, touches } = nextBite(random, { open: true, far: 9 })
    seen[id] = (seen[id] ?? 0) + 1
    assert.ok(id ? wait > 7 && wait < 32 : wait === Infinity)
    assert.ok(touches.length < 3 && touches.every((t, i) => !i || t > touches[i - 1] + 1.6))
  }
  assert.ok(Math.abs(seen.null / casts - nothing) < .02, String(seen.null))
  const pike = seen.shchuka + seen.shchuryonok
  for (const id of fishIds) {
    assert.ok(seen[id] > .02 * casts, id)
    if (!['shchuka', 'shchuryonok'].includes(id)) assert.ok(pike > 2 * seen[id], id)
  }
  assert.ok(pike > .4 * (casts - seen.null))
  // Neither pike nor bream live in a pond.
  for (let i = 0; i < 600; i++) assert.ok(!fish[pickFish(random, { open: false })].open)
  // Evening is better than noon, and a missed bite makes them wary.
  const mean = more => { let n = 0, sum = 0; for (let i = 0; i < 3000; i++) { const { id, wait } = nextBite(random, more); if (id) { n++; sum += wait } } return sum / n }
  assert.ok(mean({ dim: true }) < .8 * mean({}) && mean({ again: 2 }) > 1.3 * mean({}))
})

test('a cast lands on deep enough water, further the longer the button is held', () => {
  const me = { x: 0, z: 0, yaw: 0, y: 0 }, land = { waterAt: lake }
  const near = castAt(me, 0, land), far = castAt(me, 1, land)
  assert.ok(Math.abs(near.far - nearest) <= .25 && Math.abs(far.far - furthest) <= .25)
  assert.ok(near.z < -1 && near.level === -.3)
  // No water behind, and none at the foot of a cliff.
  assert.equal(castAt({ ...me, yaw: Math.PI }, .5, land), undefined)
  assert.equal(castAt({ ...me, y: 12 }, .5, land), undefined)
  // A small pond takes the float in even when it was thrown too hard.
  const small = castAt(me, 1, { waterAt: pond })
  assert.ok(pond(small.x, small.z).depth >= .22 && small.far < 11)
  // A wall is in the way.
  const stopped = castAt(me, 1, { waterAt: lake, wallAt: (x, y, z) => z < -5 })
  assert.ok(stopped.far <= 5)
  assert.ok(openWater(lake, 0, -40) && !openWater(pond, 0, -6))
})

test('a thin fence blocks a cast both at the bank and beyond the nearest water', () => {
  const me = { x: 0, z: 0, yaw: 0, y: 0 }
  const fence = far => ({ waterAt: lake, wallAt: (x, y, z) => Math.abs(z + far) <= .03 })
  for (const force of [0, .5, 1]) {
    assert.equal(castAt(me, force, fence(.71)), undefined)
    assert.equal(castAt(me, force, fence(1.375)), undefined)
    const at = castAt(me, force, fence(3.175))
    assert.ok(at.far > 2.9 && at.far < 3.175)
  }
})

test('a float lands beside a footbridge and never under it', () => {
  const bridge = (x, z) => z < -5 && z > -10, t = angler({ surface: (x, z) => bridge(x, z) ? .5 : lake(x, z)?.level ?? 0 })
  for (const held of [0, .2, .4, .6, .9, 1.3]) {
    t.cast(held)
    assert.ok(!bridge(t.play.line.x, t.play.line.z), `${held}: ${t.play.line.z}`)
    t.play.press()
    t.until('ready')
  }
})

test('from the cast to the fish in the hand, kept or let go', () => {
  const kept = {}
  for (let seed = 1; seed < 60; seed++) {
    const t = angler({ seed })
    t.cast(.6)
    assert.ok(t.heard.includes('cast') && t.heard.includes('plip') && t.splashes.length)
    t.run(40, () => t.play.line.stage !== 'bite')
    if (t.play.line.stage !== 'bite') continue
    t.run(.5)
    assert.equal(t.heard.at(-1), 'bite')
    assert.equal(t.heard.filter(kind => kind === 'bite').length, 1)
    const { id } = t.play.line
    assert.equal(t.play.press(), 'hooked')
    assert.equal(t.heard.at(-1), 'strike')
    t.bring()
    // Nobody who lets it run loses it.
    t.until('caught', lasts.lifting + .1)
    assert.equal(t.play.line.id, id)
    assert.equal(t.play.action(), id)
    const catchOffer = t.play.fishOffer(0, k => k === id)
    assert.equal(catchOffer.intent, 'release')
    assert.equal(catchOffer.more[0].intent, 'keep')
    assert.equal(t.play.fishOffer(0, () => false).more, undefined, 'no room')
    if (seed % 2) {
      assert.equal(t.play.press(), 'kept')
      assert.equal(t.bag.get(id), 1)
      kept[id] = true
      // Later it can still be put back into the lake.
      Object.assign(t.s, { food: id, foodLeft: 1 })
      assert.equal(t.play.action(), id)
      assert.equal(t.play.fishOffer(.13).intent, 'held')
      assert.equal(t.play.letGo(), id)
      assert.equal(t.bag.get(id), 0)
      assert.equal(t.s.food, null)
      t.s.food = id
      t.s.foodLeft = 1
      t.s.yaw = Math.PI
      assert.equal(t.play.action(), undefined, 'not on dry land')
    } else {
      assert.equal(t.play.letGo(), id)
      assert.equal(t.bag.size, 0)
      assert.equal(t.splashes.at(-1).kind, 'rise')
    }
    assert.equal(t.play.line.stage, 'ready')
    // The rod settles, and nothing moves after that.
    assert.ok(t.play.step(1 / 60))
    t.run(1.5)
    assert.ok(!t.play.step(1 / 60))
  }
  assert.ok(Object.keys(kept).length >= 3, JSON.stringify(kept))
})

test('where nothing bites, a fish shows itself somewhere else in reach, once and after a good while', () => {
  let quiet = 0
  for (let seed = 1; seed < 40; seed++) {
    const t = angler({ seed })
    t.cast()
    if (t.run(44, () => t.play.line.stage !== 'bite') !== undefined) continue
    quiet++
    const rises = () => t.splashes.filter(e => e.kind === 'rise'), before = rises().length, { x, z } = t.play.line
    t.run(60)
    assert.equal(rises().length, before + 1)
    const at = rises().at(-1)
    assert.ok(Math.hypot(at.x - x, at.z - z) >= 7 && Math.hypot(at.x - t.s.x, at.z - t.s.z) < 25 && lake(at.x, at.z).depth > .5, JSON.stringify(at))
  }
  assert.ok(quiet > 2 && quiet < 14, String(quiet))
})

test('too early brings the line in, too late and it is gone', () => {
  const early = angler()
  early.cast()
  early.run(2)
  assert.equal(early.play.press(), 'back')
  early.until('ready', 1)
  const late = angler({ seed: 3 })
  late.cast()
  late.until('bite', 60)
  late.until('waiting', 4)
  assert.equal(late.play.status().landed, 0)
  assert.equal(late.play.line.id, null)
})

test('a big pike gets away from whoever only winds, and small fish do not', () => {
  const random = dice(9), forced = id => {
    let away = 0
    for (let i = 0; i < 300; i++) {
      const f = hooked(id)
      let far = 9
      for (let t = 0; t < 40 && far > 2 && f.strain < 1; t += 1 / 60) far -= haul(f, 1 / 60, true, random)
      if (f.strain >= 1) away++
    }
    return away / 300
  }
  assert.ok(forced('shchuka') > .35, String(forced('shchuka')))
  for (const id of ['shchuryonok', 'okun', 'plotva', 'yorsh', 'lesch']) assert.equal(forced(id), 0, id)
  // Letting it run always brings it in, within a minute.
  for (const id of fishIds) for (let i = 0; i < 100; i++) {
    const f = hooked(id)
    let far = 13, t = 0
    for (; far > 2 && t < 60; t += 1 / 60) far -= haul(f, 1 / 60, !f.running, random)
    assert.ok(far <= 2 && f.strain < 1, `${id} ${far} ${t}`)
    assert.ok(bendOf(f, true) <= 1 && bendOf(f, true) > bendOf(f, false))
  }
})

test('the line comes back when its owner leaves, and winter closes the lake', () => {
  const walks = angler()
  walks.cast()
  walks.s.z = 25
  walks.run(.1)
  assert.equal(walks.play.line.stage, 'back')
  for (const change of [{ food: null }, { mode: 'map' }, { swimming: true }, { season: 3 }]) {
    const t = angler()
    t.cast()
    Object.assign(t.s, change)
    t.run(.1)
    assert.equal(t.play.line.stage, 'ready', JSON.stringify(change))
  }
  assert.equal(angler({ state: { season: 3 } }).play.press(), 'ice')
  assert.equal(angler({ state: { yaw: Math.PI } }).play.press(), 'dry')
  assert.equal(angler({ state: { food: 'myach' } }).play.press(), undefined)
  // With a fish in the hand and the rod put away, the fish goes into the bag.
  const t = angler({ seed: 3 })
  t.cast()
  t.until('bite', 60)
  t.play.press()
  t.bring()
  t.until('caught', 2)
  const { id } = t.play.line
  t.s.food = null
  t.run(.1)
  assert.equal(t.bag.get(id), 1)
  // A full bag leaves it in the hand.
  const full = angler({ seed: 3, room: false })
  full.cast()
  full.until('bite', 60)
  full.play.press()
  full.bring()
  full.until('caught', 2)
  assert.equal(full.play.press(), 'full')
  assert.equal(full.play.line.stage, 'caught')
})

test('releasing a kept fish while the bag is full leaves the new catch on the rod', () => {
  const { s, bag, play, cast, until, bring, run } = angler({ seed: 3, room: false })
  cast()
  until('bite', 60)
  play.press()
  bring()
  until('caught', 2)
  const caught = play.line.id, other = fishIds.find(id => id !== caught)
  bag.set(other, 1)
  s.food = other
  run(.8)
  assert.equal(play.fishOffer(0, () => false).intent, 'held')
  assert.equal(play.letGo(), other)
  assert.equal(bag.get(other), 0)
  assert.equal(play.line.stage, 'ready', 'other tools must be usable while the rod is away')
  assert.equal(play.letGo(), undefined)
  s.food = rodId
  s.foodLeft = 1
  run(.2)
  assert.equal(play.letGo(), caught)
  assert.equal(play.line.stage, 'ready')
})

test('a landed fish that does not fit survives an interruption and can still be released once', () => {
  for (const away of [{ mode: 'map' }, { food: 'alenka' }, { wave: true }, { binoculars: true }]) {
    const t = angler({ seed: 3, room: false })
    t.cast()
    t.until('bite', 60)
    t.play.press()
    t.bring()
    t.until('caught', 2)
    const { id } = t.play.line
    assert.equal(t.play.press(), 'full')
    const step = position({ ...t.s, crouch: 0, jump: 0, immersion: 0 }, { surface: () => 0, climbing: false, onRoof: false })
    Object.assign(t.s, away)
    t.run(2)
    assert.equal(t.play.line.stage, 'ready')
    assert.equal(t.play.line.id, null)
    if (away.mode === 'map') {
      dressPosition(step, t.s)
      assert.equal(readPosition(passOn(JSON.stringify(step))).line, undefined)
    }
    assert.equal(t.play.action(), undefined, 'the fish is not offered while busy or holding something else')
    Object.assign(t.s, { mode: 'walk', food: rodId, wave: false, binoculars: false })
    t.run(.2)
    assert.equal(t.play.action(), id)
    assert.equal(t.play.press(), 'full')
    assert.equal(t.play.letGo(), id)
    assert.equal(t.play.letGo(), undefined)
    assert.equal(t.bag.size, 0)
  }
})

test('fish stay away while somebody swims beside the float', () => {
  const friends = [{ swimming: true, x: 0, z: -8 }], t = angler({ friends, seed: 3 })
  t.cast()
  t.run(80)
  assert.ok(['waiting', 'nibble'].includes(t.play.line.stage) && t.play.status().landed === 0)
  friends.length = 0
  t.until('bite', 60)
})

test('the float shows each bite in its own way, and settles again', () => {
  for (const id of fishIds) {
    let deepest = 0, last
    const { bite } = fish[id]
    for (let age = 0; age <= bite; age += 1 / 60) {
      const p = floatPose('bite', age, id)
      if (last) assert.ok(Math.abs(p.sink - last.sink) < .06 && Math.abs(p.along - last.along) < .06, id)
      last = p
      deepest = Math.max(deepest, p.sink)
    }
    assert.ok(deepest > .06, id)
    assert.ok(Math.abs(floatPose('bite', bite, id).sink) < .01, id)
  }
  assert.ok(floatPose('nibble', .12).sink > .03 && Math.abs(floatPose('nibble', lasts.nibble).sink) < .002)
  assert.ok(floatPose('bite', .6, 'lesch').sink < -.03, 'a bream lifts it')
})

test('friends are sent the line in a few numbers, and nonsense is refused', () => {
  const me = { x: 940, z: 451 }, line = { stage: 'playing', x: 951.23, z: 444.87, id: 'shchuka', bend: .62 }
  const sent = JSON.parse(JSON.stringify(writeLine(line)))
  assert.ok(JSON.stringify(sent).length < 34)
  assert.deepEqual(readLine(sent, me), { line: 'playing', fish: 'shchuka', bend: .6, floatX: 951.2, floatZ: 444.9 })
  // A rod carried about town says nothing. Beside a lake it is pulled out.
  assert.equal(writeLine({ stage: 'ready' }), undefined)
  assert.equal(readLine(writeLine({ stage: 'ready', out: true }), me).line, 'ready')
  for (const stage of stages.slice(1)) assert.equal(readLine(writeLine({ ...line, stage }), me).line, stage)
  const far = longest + 9
  for (const bad of [null, 'x', {}, [], [6, 2, 5, 951], [-1, 2, 5, 951, 444], [10, 2, 5, 951, 444], [6, 7, 5, 951, 444], [6, 0, 5, 951, 444], [6, 2, 21, 951, 444], [6, 2, -1, 951, 444], [6.5, 2, 5, 951, 444], [6, 2, 5, 951, '444'], [6, 2, 5, 951, null], [3, 0, 0, 940 + far, 451]])
    assert.equal(readLine(bad, me), undefined, JSON.stringify(bad))
  assert.ok(lineOut('waiting') && lineOut('back') && !lineOut('caught') && !lineOut('swing') && !lineOut('ready'))
  assert.deepEqual([...inPieces, ...wholeFish].sort(), [...fishIds].sort())
  assert.ok(isFish('okun') && !isFish('toString') && !isFish(undefined))
})

test('opening the map reels in the line for friends without moving the rod to the map camera', () => {
  const t = angler({ state: { crouch: 0, jump: 0, immersion: 0 } })
  t.cast()
  const step = position(t.s, { surface: () => 0, climbing: false, onRoof: false })
  const seen = () => readPosition(passOn(JSON.stringify(step)))
  assert.equal(seen().line, 'waiting')
  t.s.mode = 'map'
  t.run(1)
  dressPosition(step, { ...t.s, x: 450, z: 300 })
  const friend = seen()
  assert.equal(friend.line, undefined)
  assert.equal(friend.food, rodId)
  assert.deepEqual([friend.x, friend.z], [0, 0])
})

test('a replacement angler starts their own cast without landing the last visitor’s float', () => {
  const friends = [], t = angler({ friends })
  function hear(visit, line) {
    friends[0] = { slot: 1, visit, food: rodId, line, x: 2, z: 0, floatX: 2, floatZ: -7 }
    t.play.step(1 / 60)
  }
  hear({}, 'flying')
  hear({}, 'waiting')
  assert.deepEqual(t.heard, ['cast'])
  const next = {}
  hear({}, 'flying')
  hear(next, 'flying')
  hear(next, 'flying')
  hear(next, 'waiting')
  assert.deepEqual(t.heard, ['cast', 'cast', 'cast', 'plip'])
})

test('a friend sees the whole of it in the pose, and hears it', () => {
  const t = angler({ seed: 3 }), { s, play } = t
  Object.assign(s, { x: 940.123, z: 0, crouch: 0, jump: 0, immersion: 0, mealAge: Infinity, pack: true, flashlight: true, hid: true })
  const body = { surface: () => 12.123, climbing: false, onRoof: false }
  const seen = () => {
    const raw = JSON.stringify(position(s, body))
    assert.ok(raw.length < 330, String(raw.length))
    return readPosition(raw)
  }
  const stagesSeen = new Set(), others = [], friend = angler({ friends: others }), changed = poseActions()
  let early = 0
  const watch = () => {
    const pose = seen()
    assert.equal(pose.food, rodId)
    assert.equal(pose.line ?? 'ready', play.line.stage)
    if (lineOut(play.line.stage)) assert.ok(Math.hypot(pose.floatX - play.line.x, pose.floatZ - play.line.z) < .1)
    stagesSeen.add(pose.line)
    if (changed(s, body, s.food)) early++
    others[0] = { ...pose, slot: 1 }
    friend.play.step(1 / 60)
  }
  play.press()
  t.run(.4, watch)
  play.release()
  t.run(60, () => { watch(); return play.line.stage !== 'bite' })
  play.press()
  t.run(60, () => {
    watch()
    if (play.status().running) play.release()
    else play.press()
    return play.line.stage !== 'caught'
  })
  t.run(.2, watch)
  for (const stage of ['swing', 'flying', 'waiting', 'bite', 'playing', 'lifting', 'caught']) assert.ok(stagesSeen.has(stage), stage)
  assert.ok(early >= 7, 'each step is told at once')
  for (const kind of ['cast', 'plip', 'reel', 'slip']) assert.ok(friend.heard.includes(kind), kind)
  assert.deepEqual(friend.heard.filter(k => k === 'bite' || k === 'strike'), ['bite', 'strike'])
  assert.deepEqual(friend.origins.strike, { x: others[0].x, z: others[0].z })
  assert.ok(friend.origins.bite.z < -nearest)
  assert.ok(friend.splashes.some(e => e.kind === 'rise' && Math.abs(e.y + .3) < 1e-9))
  // Nobody can say it about something else in the hand.
  const other = JSON.parse(JSON.stringify(position(s, body)))
  other.food = foodIds.indexOf('okun')
  assert.equal(readPosition(JSON.stringify(other)).line, undefined)
})

const paint = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(4 * a.at(-1) * a.at(-2)) }) : () => {}, set: () => true })
function canvas(t) {
  const before = globalThis.document
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
}

test('switching to a rod shows the line only after the old hand has lowered', t => {
  canvas(t)
  const camera = new T.PerspectiveCamera(60, 1.6, .05, 900)
  const hands = carryView(camera, new T.Group())
  const s = { mode: 'walk', yaw: 0, pitch: 0, foodLeft: 1, mealAge: Infinity, fling: Infinity,
    line: { stage: 'ready', age: 0, force: 0 } }
  function draw(food, lift, visible = true, reduced = false) {
    s.food = food
    hands(s, { lift, release: 9, pickup: 'swap' }, visible, 1, reduced)
    if (food === rodId) return hands.tackle()
  }
  // Both the first use and a rod already in the model cache.
  for (let i = 0; i < 2; i++) {
    draw('myach', 1)
    assert.ok(!draw(rodId, 0))
    assert.ok(!draw(rodId, contactTime - .001))
    assert.ok(draw(rodId, contactTime).rod.model)
    assert.ok(!draw(rodId, 1, false))
    assert.ok(draw(rodId, 1).rod.model)
  }
  draw('myach', 1)
  assert.ok(draw(rodId, 0, true, true).rod.model)
})

test('the line runs from the rod to the float, in the own hands and in those of a friend', t => {
  canvas(t)
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.6, .05, 900), level = 11, avatar = trailWalker(false)
  camera.position.set(0, 13.6, 0)
  scene.add(camera, avatar.root)
  const hands = carryView(camera, new T.Group()), view = fishView(scene, camera, false), at = { x: 1.5, z: -8 }
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, food: rodId, foodLeft: 1, mealAge: Infinity, fling: Infinity }
  const friend = { x: 3, y: 12, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false, food: rodId, left: 1, slot: 2 }
  let time = 5
  for (const id of fishIds) for (const stage of stages) {
    for (let i = 0; i < 40; i++) {
      const age = i / 60, out = lineOut(stage)
      s.line = { stage, age, id, x: at.x, z: at.z, level, bend: out ? .5 : 0, force: .5, out: true, winding: true }
      time += 1 / 60
      hands(s, { lift: 1, release: 9 }, true, 1, true)
      Object.assign(friend, { line: stage, fish: id, bend: .5, floatX: at.x, floatZ: at.z })
      avatar.update(friend, 1 / 60, 2, { x: 0, z: 0, y: 12 }, false)
      camera.updateMatrixWorld(true)
      view.draw({ line: s.line, ...hands.tackle() }, [{ slot: 2, line: stage, x: at.x, z: at.z, id, ...avatar.root.userData.tackle }], time, new T.Color(1, 1, 1), () => ({ level, depth: 1 }))
    }
    const lines = view.group.children.filter(o => o.isLine && o.visible)
    assert.equal(lines.length, 2, stage)
    for (const line of lines) {
      const { position } = line.geometry.attributes, { count } = line.geometry.drawRange
      assert.ok(count > 20)
      for (let i = 0; i < count; i++) {
        const p = new T.Vector3().fromBufferAttribute(position, i)
        assert.ok(Number.isFinite(p.x + p.y + p.z) && p.length() < 30, `${id} ${stage}`)
      }
      assert.equal(line.layers.mask, 2, 'the lake does not mirror it')
    }
    // The game does not place a thing again that says it has been placed.
    for (let o = avatar.root.userData.tackle.rod.model; o !== scene; o = o.parent) assert.ok(o.matrixWorldNeedsUpdate, 'the rod is drawn where the line starts')
    // Each float is where the line says while it waits.
    if (stage === 'waiting') for (const bob of view.group.children.filter(o => o.isMesh && o.visible)) assert.ok(Math.hypot(bob.position.x - at.x, bob.position.z - at.z, bob.position.y - level) < .1)
    const fishSeen = view.group.children.filter(o => o.isGroup && o.visible).length
    assert.equal(fishSeen, stage === 'lifting' ? 2 : 0, stage)
  }
  // Without a rod in the hand nothing is left over the water.
  view.draw(null, [], time + 1, new T.Color(1, 1, 1), () => null)
  assert.ok(view.group.children.every(o => !o.visible))
})

test('the head of every fish shows ahead of the mitten', () => {
  for (const id of Object.keys(fish)) {
    const { item, lips } = foodHand(id).userData, seen = new T.Box3().setFromObject(item)
    // The first finger ends 3.8 cm along the fish.
    assert.ok(seen.max.y > .08 && Math.abs(seen.max.y - lips.y) < .012, `${id} ${seen.max.y} ${lips.y}`)
  }
})
