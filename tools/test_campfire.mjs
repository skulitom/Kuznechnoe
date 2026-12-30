import assert from 'node:assert/strict'
import test from 'node:test'
import { EventEmitter } from 'node:events'
import * as T from 'three'
import { campfirePlay, stokeTime } from '../src/campfire.js'
import { fireLabel, fireOffer } from '../src/fireActions.js'
import { readTown } from './townData.mjs'
import {
  addStick, aimsAt, bakeTime, burn, camps, campFires, canAdd, clearOfCamps, coalTime, done, glow, golden, hot, light, log, logsAt, makeFire, most, need, onStick, readDeed, readFire,
  skewers, sticksIn, stickTime, toasted, toastTime, wetness, writeDeed, writeFire,
} from '../src/firePlan.js'
import { food, foodCount, foodIds, fromFire, isFood, roomFor } from '../src/foodPlan.js'
import { foodModel } from '../src/foodModel.js'
import { foodPlay } from '../src/foodPlay.js'
import { foragePlay } from '../src/forage.js'
import { handful } from '../src/foragePlan.js'
import { play } from '../src/gameMode.js'
import { campLogs } from '../src/hearthView.js'
import { hearthLevel, hearthReach, hearthWave } from '../src/hearthSound.js'
import { fits, fitsSkewer, kinds, space } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { roadIndex } from '../src/roads.js'
import { snowPlay } from '../src/snowPlay.js'
import { thingModel } from '../src/thingView.js'
import { tossPlay } from '../src/toss.js'
import { flingTime, readThing, writeThing } from '../src/tossPlan.js'
import { eyeHeight, walker } from '../src/walk.js'
import { invitation, poseActions, position, readPosition, walkParty } from '../src/walkParty.js'

const run = (f, time, wet = 0) => { for (let t = 0; t < time; t += .1) burn(f, .1, wet) }
const stacked = (n = need) => {
  const f = makeFire(1, 0, 0, 0)
  for (let i = 0; i < n; i++) addStick(f)
  return f
}

test('four sticks burn for a few minutes, glow as coals and go out', () => {
  const f = stacked(need - 1)
  assert.ok(!light(f), 'three are not enough')
  addStick(f)
  assert.ok(light(f))
  run(f, 12)
  assert.ok(f.heat > .7 && sticksIn(f) === need)
  run(f, need * stickTime - 14)
  assert.ok(f.lit)
  run(f, 10)
  assert.ok(!f.lit && !f.wood && f.coal > .9 && hot(f))
  const embers = glow(f)
  run(f, coalTime / 2)
  assert.ok(hot(f) && glow(f) < embers)
  run(f, coalTime)
  assert.equal(glow(f), 0)
  assert.ok(!hot(f) && f.cold > 0 && f.burnt)
})

test('another stick keeps it going, and wakes the coals', () => {
  const f = stacked()
  light(f)
  while (canAdd(f)) addStick(f)
  assert.ok(f.wood <= most && sticksIn(f) === most)
  assert.ok(!addStick(f), 'there is only so much room')
  run(f, most * stickTime + 40)
  assert.ok(!f.lit && hot(f))
  addStick(f)
  assert.ok(f.lit, 'no match is needed')
  run(f, 6)
  assert.ok(f.heat > .3)
  run(f, 900)
  addStick(f)
  assert.ok(!f.lit, 'cold ash does not light anything')
})

test('rain puts a fire out sooner', () => {
  const time = weather => {
    const f = stacked()
    light(f)
    let t = 0
    while (hot(f)) {
      burn(f, .5, wetness(weather))
      t += .5
    }
    return t
  }
  assert.ok(time('rain') < time('snow') && time('snow') < time('clear'))
  assert.ok(time('rain') < time('clear') * .45)
  assert.equal(wetness('overcast'), 0)
})

test('bread and sausages turn golden and then to charcoal, more slowly over coals', () => {
  const flames = stacked(6), coals = stacked()
  light(flames)
  run(flames, 12)
  light(coals)
  run(coals, need * stickTime + 30)
  const until = (id, f, there) => {
    let toast = 0, t = 0
    while (!there(toast) && t < 200) {
      toast = toasted(id, toast, .1, f)
      t += .1
    }
    return t
  }
  for (const id in toastTime) {
    const [golden, burnt] = [done, v => v >= 1].map(there => until(id, flames, there))
    assert.ok(golden > 4 && golden < 11, `${id} is golden after ${golden} s`)
    assert.ok(burnt > golden + 9, `${id}: time to take it off`)
    assert.ok(until(id, coals, done) > golden * 1.1)
    assert.equal(toasted(id, .4, 5, makeFire(1, 0, 0, 0)), .4)
  }
  for (const [from, id] of Object.entries(onStick)) assert.ok(isFood(from) && isFood(id) && fromFire(id) && toastTime[id], from)
})

test('messages about fires are checked', () => {
  const f = stacked(most)
  light(f)
  run(f, 33.3)
  Object.assign(f, { id: 123456789, x: -1462.337, z: -1331.912, y: 53.4321, a: 2.9999, potatoes: [1.4, 40, 22.2, 7] })
  const text = writeFire(f), read = readFire(text)
  assert.ok(('fire ' + text).length < 200, text)
  for (const key of ['x', 'y', 'z', 'a', 'wood', 'heat', 'coal']) assert.ok(Math.abs(read[key] - f[key]) < .006, key)
  assert.deepEqual([read.id, read.lit, read.burnt, read.potatoes], [f.id, true, true, [1, 40, 22, 7]])
  assert.equal(readFire(writeFire(read)).wood, read.wood)
  for (const bad of ['', 'x', '[]', 'null', '{}', ...[{ i: 0 }, { i: 1.5 }, { x: 1e9 }, { y: null }, { w: 99 }, { h: -1 }, { c: 2 }, { p: [99] }, { p: 'no' }, { p: [1, 1, 1, 1, 1] }].map(v => JSON.stringify({ ...JSON.parse(text), ...v }))])
    assert.equal(readFire(bad), undefined, bad)
  assert.deepEqual(readDeed(writeDeed({ act: 'lay', x: 10.123, z: -5 })), { act: 'lay', x: 10.12, z: -5 })
  assert.deepEqual(readDeed(writeDeed({ act: 'light', fire: f })), { act: 'light', id: f.id })
  for (const bad of ['', '{"o":"burn","i":1}', '{"o":"add"}', '{"o":"add","i":-1}', '{"o":"lay","x":1}', '{"o":"lay","x":99999,"z":1}']) assert.equal(readDeed(bad), undefined, bad)
})

test('woodland planting keeps the full clearing around each fire ring', () => {
  for (const [x, z] of camps) {
    for (const [dx, dz] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [4, 4], [5, 5], [6.001, 0]]) {
      const u = x + dx, v = z + dz
      assert.equal(clearOfCamps(u, v, 6), camps.every(([a, b]) => Math.hypot(a - u, b - v) > 6))
    }
  }
})

const town = readTown()
test('the old fire rings are in the forest, away from roads and houses, with logs to sit on', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1 }, place = walker(town, s, true, () => 0), roads = roadIndex(town.roads)
  assert.equal(new Set(camps.map(String)).size, camps.length)
  for (const camp of camps) {
    const [x, z] = camp
    assert.ok(!roads.blocked(x, z, null, 2.5), `${camp}: on a road`)
    for (let a = 0; a < 6.28; a += .4) for (const r of [0, 1, 2.6]) assert.ok(!place.wallAt(x + r * Math.cos(a), 1.2, z + r * Math.sin(a)), `${camp}: something in the way`)
    for (const other of camps) assert.ok(other === camp || Math.hypot(other[0] - x, other[1] - z) > 200)
    const logs = logsAt(camp)
    for (const at of logs) {
      // Someone on the log can reach the fire, and nobody has to sit in it.
      const away = Math.hypot(at.x - x, at.z - z)
      assert.ok(Math.abs(away - log.away) < 1e-9)
      Object.assign(s, { x: at.x + (at.x - x) * .1, z: at.z + (at.z - z) * .1, seat: null, jump: 0 })
      s.yaw = Math.atan2(s.x - x, s.z - z)
      assert.ok(place.seatAction(), `${camp}: no seat`)
      place.toggleSeat()
      assert.ok(s.seat, `${camp}: cannot sit down`)
      assert.ok(Math.hypot(s.x - x, s.z - z) < 2.2 && Math.hypot(s.x - x, s.z - z) > 1.2)
      s.seat = null
    }
    assert.ok(Math.hypot(logs[0].x - logs[1].x, logs[0].z - logs[1].z) > 2)
  }
})

// Somebody in a flat clearing with a full bag.
const clearing = { surface: () => 0, wallAt: () => false, blockedAt: () => false, roofTop: () => -Infinity, climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }), waterAt: () => {}, snowGround: () => 0 }
function camper(party = {}, state = {}) {
  let saved = null
  const storage = () => ({ getItem: () => saved, setItem(_, text) { saved = text } }), bag = pocket(() => {}, storage, null), heard = [], lying = new Map()
  const s = { mode: 'walk', x: 500, z: 500, yaw: 0, pitch: .62, crouch: 0, jump: 0, bob: 0, season: 1, weather: 'clear', immersion: 0, ...state }, player = { ...clearing }
  const snow = snowPlay(s, player)
  bag.bindForage(s)
  let meals, fire, toss
  const hold = item => {
    fire?.release()
    snow.takeInHand(item)
    meals.held()
    toss?.changed()
  }
  meals = foodPlay({ s, player, bag, inside: () => false, hold, tasted: bag.taste, after: id => fire.after(id) })
  fire = campfirePlay({ s, player, bag, hold, fits: (id, from) => from ? fitsSkewer(s, bag, from) : fits(s, bag, id),
    sound: kind => heard.push(kind), clear: (x, z) => x < 600, ...party })
  toss = tossPlay({ s, player, bag, hold, drops: () => lying, send: item => !!lying.set(1, readThing(writeThing(item))), random: () => .4 })
  hold(null)
  const wait = (time, step = 1 / 30) => {
    for (let t = 0; t < time - 1e-9; t += step) {
      fire.step(step)
      meals.step(step)
      toss.step(step)
    }
  }
  const act = () => {
    const result = fire.use()
    wait(stokeTime + .05)
    return result
  }
  const sticks = n => {
    s.sticks = n
    hold('sticks')
  }
  // Look at a fire from a step away.
  const face = (f, away = 1.4) => {
    Object.assign(s, { x: f.x, z: f.z + away, yaw: 0 })
    s.pitch = Math.atan2(eyeHeight(s) - .15, away)
  }
  return { s, bag, player, fire, meals, toss, lying, heard, hold, wait, act, sticks, face, saved: () => JSON.parse(saved) }
}
const offer = c => c.fire.target()?.act

test('a hearth can use exact pocket ingredients without making every clearing a kitchen', () => {
  const { s, fire, bag, face, hold, wait } = camper()
  const hearth = fire.fires.get(1)
  s.sticks = 2
  for (const id of ['borodinsky', 'darnitsky', 'potato', 'alenka']) bag.buyFood(id)
  hold('alenka')
  assert.deepEqual(fire.options(true), [])
  face(hearth)
  assert.deepEqual(fire.options(true).map(o => o.act), ['add'])
  Object.assign(hearth, { wood: 5, lit: true, heat: 1 })
  wait(.25)
  const list = fire.options(true)
  assert.deepEqual(list.map(o => o.act), ['add', 'skewer', 'skewer', 'bury'])
  const offered = fireOffer(list, at => ({ at, off: .05 }))
  const [one, two] = offered.more
  assert.notEqual(fireLabel(one, true)[0], fireLabel(two, true)[0])
  assert.equal(one.subject, hearth)
  assert.equal(one.intent, 'borodinsky')
  assert.equal(fireLabel(one)[2].item, one.intent)
  const bury = list.find(o => o.act === 'bury')
  const bread = list.find(o => o.from === 'borodinsky')
  bag.lent.add('potato')
  assert.ok(!fire.options(true).some(o => o.act === 'bury'))
  assert.ok(!fire.use(bury))
  assert.equal(hearth.potatoes.length, 0)
  bag.lent.delete('potato')
  assert.equal(fire.use(bury).act, 'bury')
  assert.equal(s.food, 'alenka')
  assert.equal(hearth.potatoes.length, 1)
  assert.equal(bag.portions('potato'), 0)
  const before = bag.portions('borodinsky'), other = bag.portions('darnitsky')
  s.yaw += Math.PI
  assert.ok(!fire.use(bread))
  assert.equal(bag.portions('borodinsky'), before)
  face(hearth)
  assert.equal(fire.use(bread).gained, 'fire-bread')
  assert.equal(bag.portions('borodinsky'), before - 1)
  assert.equal(bag.portions('darnitsky'), other)
  assert.equal(s.sticks, 1)
  assert.equal(s.food, 'fire-bread')
  assert.ok(!fire.options(true).some(o => o.act === 'skewer'))
})

test('a fire is laid stick by stick, lit and fed', () => {
  const c = camper()
  assert.equal(offer(c), undefined)
  c.sticks(6)
  assert.equal(offer(c), 'lay')
  c.s.pitch = 0
  assert.equal(offer(c), undefined, 'only while looking at the ground')
  c.s.pitch = .62
  c.act()
  const [built] = [...c.fire.fires.values()].filter(f => !f.old)
  assert.ok(built && sticksIn(built) === 1 && c.s.sticks === 5)
  assert.ok(Math.hypot(built.x - c.s.x, built.z - c.s.z) > .9, 'not on their own feet')
  // The same view now looks at the fire.
  for (let i = 1; i < need; i++) {
    const job = c.fire.target()
    assert.deepEqual([job.act, job.count, job.need], ['add', i, need])
    c.act()
  }
  assert.equal(offer(c), 'light')
  assert.equal(c.s.sticks, 2)
  c.act()
  assert.ok(built.lit)
  assert.equal(offer(c), 'add')
  c.act()
  assert.equal(c.s.sticks, 1)
  assert.deepEqual(c.heard.filter(k => ['stick', 'light'].includes(k)), ['stick', 'stick', 'stick', 'stick', 'light', 'stick'])
  // There is always a little room between two fires.
  c.s.x += 1
  c.s.pitch = .5
  const second = c.fire.target()
  assert.ok(second?.act !== 'lay' || Math.hypot(second.x - built.x, second.z - built.z) > 3)
  Object.assign(c.s, { x: 800, z: 800 })
  assert.equal(offer(c), undefined, 'nowhere to build one there')
})

test('a click lays one stick at a time and never lights the fire by accident', () => {
  const c = camper()
  c.sticks(7)
  for (let i = 0; i < 6; i++) {
    c.fire.stoke()
    c.fire.stoke()
    c.wait(stokeTime + .05)
  }
  const [f] = [...c.fire.fires.values()].filter(f => !f.old)
  assert.equal(sticksIn(f), 6)
  assert.ok(!f.lit)
  assert.equal(c.s.sticks, 1)
  c.fire.stoke()
  assert.equal(c.s.sticks, 0)
  assert.equal(c.fire.stoke(), undefined)
})

function burning(c, wood = 8) {
  const f = c.fire.fires.get(1)
  Object.assign(f, { wood, lit: true, burnt: true })
  c.face(f)
  c.wait(12)
  return f
}

test('a save during skewering or the last bite keeps the meal and the returned stick together', t => {
  play('tuesday')
  t.after(() => play('explore'))
  for (const [from, id] of Object.entries(onStick)) {
    let row = JSON.stringify({ food: { [from]: 1 }, received: ['sticks'], provisions: { sticks: 2 } })
    let writes = 0
    const store = { getItem: () => row, setItem(_, text) {
      if (writes++ > 0) throw new Error('Storage full')
      row = text
    } }
    const load = () => pocket(undefined, () => store, null)
    const bag = load(), s = { mode: 'walk', x: 0, z: 0, mealAge: Infinity }
    bag.bindForage(s)
    const fire = campfirePlay({ s, bag, player: { surface: () => 0 } })
    writes = 0
    assert.ok(fire.skewer(from))
    assert.equal(writes, 1)
    const cooked = load(), next = {}
    cooked.bindForage(next)
    assert.equal(next.sticks, 1)
    assert.equal(cooked.portions(from), 0)
    assert.equal(cooked.portions(id), food(id).portions)
    assert.equal(cooked.toast(id), 0)
    for (let left = food(id).portions; left; left--) {
      writes = 0
      assert.ok(cooked.usePortion(id, left === 1))
      assert.equal(writes, 1)
      const restored = {}, check = load()
      check.bindForage(restored)
      assert.equal(restored.sticks, left === 1 ? 2 : 1)
      assert.equal(check.portions(id), left - 1)
    }
  }
})

test('the chosen mushroom goes on a stick in the bag before reaching a fire', () => {
  const id = 'fire-mushroom'
  for (const from of ['maslenok', 'osinovik']) {
    const c = camper()
    c.sticks(2)
    c.bag.buyFood('maslenok', 5)
    c.bag.buyFood('osinovik', 3)
    if (from === 'osinovik') c.hold('maslenok')
    assert.equal(c.fire.skewer(from), true)
    assert.deepEqual([c.bag.portions('maslenok'), c.bag.portions('osinovik')], from === 'maslenok' ? [4, 3] : [5, 2])
    assert.deepEqual([c.s.sticks, c.s.finds, c.s.food, c.s.foodLeft, c.bag.portions(id)], [1, null, id, 3, 3])
    assert.equal(c.fire.press(), false)
    assert.equal(c.s.toasts[id], 0)
    burning(c)
    assert.ok(c.fire.press())
    c.wait(10)
    c.fire.release()
    const brown = c.s.toasts[id]
    assert.ok(done(brown))
    const other = from === 'maslenok' ? 'osinovik' : 'maslenok'
    const before = c.bag.portions(other)
    assert.equal(c.fire.skewer(other), false, 'another mushroom would replace the half-roasted one')
    assert.deepEqual([c.s.sticks, c.bag.portions(other), c.bag.portions(id), c.s.toasts[id]], [1, before, 3, brown])
    assert.equal(c.bag.toast(id), Math.round(brown * 1000) / 1000)
    c.s.pitch = -.3
    c.meals.press()
    c.wait(9)
    c.meals.release()
    assert.deepEqual([c.bag.portions(id), c.s.sticks], [0, 2])
  }
})

test('preparing a skewer rechecks supplies, compatibility and space before spending either item', () => {
  let room = true
  const c = camper({ fits: () => room })
  c.bag.buyFood('sosiski', 2)
  c.s.sticks = 0
  assert.equal(c.fire.skewer('sosiski'), false)
  assert.equal(c.bag.portions('sosiski'), 2)
  c.sticks(2)
  for (const from of ['muhomor', 'potato']) {
    c.bag.buyFood(from, 2)
    assert.equal(c.fire.skewer(from), false, from)
    assert.equal(c.bag.portions(from), 2)
  }
  assert.equal(c.fire.skewer('borodinsky'), false, 'the last slice is gone')
  room = false
  c.bag.buyFood('maslenok', 2)
  assert.equal(c.fire.skewer('maslenok'), false)
  assert.equal(c.bag.portions('maslenok'), 2)
  assert.deepEqual([c.s.sticks, c.s.finds, c.s.food], [2, 'sticks', null])
  assert.ok(skewers.every(id => !c.bag.portions(id)))
  assert.ok(!c.heard.includes('skewer'))
})

test('rye bread, sausages and mushrooms go on a stick, brown in the flames and are eaten', () => {
  for (const [from, id] of [['borodinsky', 'fire-bread'], ['darnitsky', 'fire-bread'], ['sosiski', 'fire-sausage'], ['bely', 'fire-mushroom']]) {
    const c = camper(), f = burning(c)
    c.bag.buyFood(from, 5)
    c.hold(from)
    assert.notEqual(offer(c), 'skewer', 'there is no stick yet')
    c.s.sticks = 2
    assert.equal(offer(c), 'skewer')
    assert.equal(c.act().gained, id)
    assert.deepEqual([c.s.food, c.s.sticks, c.bag.portions(from), c.bag.portions(id)], [id, 1, 4, 3])
    // Held over the fire for as long as the button is down.
    assert.ok(c.fire.press())
    c.wait(10)
    assert.ok(c.s.roasting && c.s.roastReach > .99)
    assert.ok(done(c.s.toasts[id]), `${id}: ${c.s.toasts[id]}`)
    c.fire.release()
    const golden = c.s.toasts[id]
    c.wait(5)
    assert.equal(c.s.toasts[id], golden)
    assert.ok(c.s.roastReach < .01)
    assert.ok(Math.abs(c.saved().toast[id] - golden) < .001, 'kept for the next visit')
    // Looking away, the same button takes a bite.
    c.s.pitch = -.3
    assert.ok(!c.fire.press())
    c.meals.press()
    c.wait(9)
    c.meals.release()
    c.wait(2)
    assert.equal(c.bag.portions(id), 0)
    assert.equal(c.s.sticks, 2, 'the stick is still good')
    assert.equal(c.s.food, from, 'the next one comes out')
    assert.ok(c.saved().tasted.includes(id))
    c.face(f)
    assert.equal(offer(c), 'skewer')
    c.act()
    assert.equal(c.s.toasts[id], 0, 'a fresh one is not toasted yet')
  }
})

test('a fish from the lake is roasted whole or in pieces', () => {
  for (const [from, id] of [['okun', 'fire-fish'], ['plotva', 'fire-fish'], ['shchuka', 'fire-chunks'], ['lesch', 'fire-chunks']]) {
    const c = camper()
    burning(c)
    c.bag.buyFood(from)
    c.s.sticks = 1
    c.hold(from)
    assert.equal(offer(c), 'skewer')
    assert.equal(c.act().gained, id)
    assert.deepEqual([c.s.food, c.bag.portions(from), c.bag.portions(id)], [id, 0, 3])
    c.fire.press()
    // Fish takes a little longer than bread.
    c.wait(14)
    assert.ok(done(c.s.toasts[id]), `${id}: ${c.s.toasts[id]}`)
    c.fire.release()
    c.s.pitch = -.3
    c.meals.press()
    c.wait(9)
    assert.equal(c.bag.portions(id), 0)
    assert.equal(c.s.sticks, 1)
  }
})

test('the skewer guard lifts bread and sausages, then every skewer, even after a long frame', t => {
  for (const grade of [1, 2]) for (const id of skewers) {
    const c = camper()
    t.mock.method(c.bag, 'craftGrade', key => key === 'guard' ? grade : 0)
    burning(c)
    c.bag.buyFood(id)
    c.hold(id)
    assert.ok(c.fire.press())
    c.wait(2)
    assert.ok(c.s.roasting && c.s.roastReach > .99)
    c.fire.step(40)
    if (grade === 1 && !['fire-bread', 'fire-sausage'].includes(id)) {
      assert.ok(c.s.roasting)
      assert.equal(c.s.toasts[id], 1)
      continue
    }
    assert.equal(c.s.roasting, false)
    assert.equal(c.s.roastReach, 0)
    assert.equal(c.saved().toast[id], golden[0])
    assert.ok(c.fire.press(), 'aiming over the fire still takes the press')
    c.wait(2)
    assert.equal(c.s.roasting, false)
    assert.equal(c.s.toasts[id], golden[0])
    c.s.pitch = -.3
    assert.equal(c.fire.press(), false, 'look away to eat')
  }
})

test('a newly fitted guard cannot restore overcooked food or brown it further', t => {
  const c = camper()
  burning(c)
  const id = 'fire-sausage'
  c.bag.buyFood(id)
  c.hold(id)
  c.fire.press()
  c.wait(23)
  const before = c.s.toasts[id]
  assert.ok(before > golden[1] && before < 1)
  t.mock.method(c.bag, 'craftGrade', key => key === 'guard' ? 1 : 0)
  c.wait(1)
  assert.equal(c.s.roasting, false)
  assert.equal(c.s.toasts[id], before)
  c.fire.press()
  c.wait(4)
  assert.equal(c.s.toasts[id], before)
})

test('held too long it is burnt, and a cold fire toasts nothing', () => {
  const c = camper(), f = burning(c)
  c.bag.buyFood('sosiski')
  c.s.sticks = 1
  c.hold('sosiski')
  c.act()
  c.fire.press()
  c.wait(40)
  assert.equal(c.s.toasts['fire-sausage'], 1)
  assert.ok(c.heard.includes('sizzle'))
  c.heard.length = 0
  c.wait(6)
  assert.ok(!c.heard.includes('sizzle'), 'charcoal is quiet')
  c.fire.release()
  Object.assign(f, { lit: false, wood: 0, coal: 0, heat: 0 })
  assert.ok(!c.fire.press())
})

test('potatoes bake in the coals', () => {
  const c = camper(), f = burning(c, 3)
  c.bag.buyFood('potato')
  c.bag.buyFood('potato')
  c.hold('potato')
  assert.equal(offer(c), 'bury')
  c.act()
  c.act()
  assert.equal(c.s.food, null)
  assert.equal(f.potatoes.length, 2)
  c.wait(bakeTime / 2)
  assert.notEqual(offer(c), 'dig', 'still raw')
  c.wait(bakeTime / 2 + 1)
  assert.equal(offer(c), 'dig')
  c.act()
  c.act()
  assert.equal(f.potatoes.length, 0)
  assert.equal(c.heard.filter(name => name === 'ash').length, 4)
  assert.equal(c.bag.portions('fire-potato'), 6)
  assert.equal(c.s.food, 'fire-potato')
})

test('nobody walks through a fire, but anyone can jump over it', () => {
  const c = camper(), f = burning(c)
  Object.assign(c.s, { x: f.x + .2, z: f.z })
  c.fire.step(.02)
  assert.ok(Math.hypot(c.s.x - f.x, c.s.z - f.z) > .5)
  Object.assign(c.s, { x: f.x + .2, z: f.z, jump: .6 })
  c.fire.step(.02)
  assert.equal(c.s.x, f.x + .2)
  assert.equal(offer(c), undefined)
  assert.equal(aimsAt(f, { x: f.x, y: 1.6, z: f.z + 9 }, 0, .2), Infinity)
})

test('built fires that went cold are tidied away, the old rings stay', () => {
  const c = camper()
  c.sticks(4)
  for (let i = 0; i < 5; i++) c.act()
  const count = c.fire.fires.size
  assert.equal(count, camps.length + 1)
  c.s.x += 30
  c.wait(1100, .5)
  assert.equal(c.fire.fires.size, camps.length)
  assert.deepEqual([...c.fire.fires.keys()], campFires(() => 0).map(f => f.id))
})

// Two people on one walk, joined by nothing but their messages.
function pair() {
  const post = { host: [], guest: [] }, link = { on: true }
  const host = camper({ send: text => post.guest.push(text) })
  const guest = camper({ guest: () => link.on, ask: text => link.on && !!post.host.push(text) }, { x: 501.2, z: 501 })
  const deliver = () => {
    while (post.host.length + post.guest.length) {
      for (const text of post.host.splice(0)) post.guest.push(host.fire.requested(text, guest.s) ? 'yes' : 'no')
      for (const text of post.guest.splice(0)) guest.fire.receive(text)
    }
  }
  return { host, guest, post, link, deliver }
}

test('adding a whole log does not double the landing with a stick sound', () => {
  const { host, guest, deliver } = pair()
  host.fire.feed(host.fire.fires.get(1))
  deliver()
  for (const { heard } of [host, guest]) assert.ok(!heard.includes('stick'))
})

test('a stick on glowing coals catches without striking a match on either side', () => {
  const { host, guest, deliver } = pair()
  const fire = host.fire.fires.get(1)
  fire.coal = .7
  host.face(fire)
  host.sticks(1)
  host.act()
  deliver()
  for (const { heard } of [host, guest]) {
    assert.ok(heard.includes('catch'))
    assert.ok(!heard.includes('light'))
  }
})

test('friends lay, feed and share the same fire', () => {
  const { host, guest, deliver, link, post } = pair()
  guest.sticks(5)
  guest.act()
  assert.equal(guest.s.sticks, 4)
  assert.equal(guest.fire.fires.size, camps.length, 'the host has not answered yet')
  deliver()
  const mine = [...host.fire.fires.values()].find(f => !f.old), theirs = guest.fire.fires.get(mine.id)
  assert.ok(theirs && Math.hypot(theirs.x - mine.x, theirs.z - mine.z) < .02)
  host.sticks(3)
  host.face(mine)
  guest.face(theirs)
  host.act()
  guest.act()
  deliver()
  host.act()
  deliver()
  assert.equal(sticksIn(theirs), need)
  assert.equal(offer(guest), 'light')
  guest.act()
  deliver()
  assert.ok(mine.lit && theirs.lit && guest.heard.includes('light') && host.heard.includes('light'))
  // It burns the same way for both between messages.
  host.wait(15)
  guest.wait(15)
  assert.ok(Math.abs(mine.heat - theirs.heat) < .05 && Math.abs(mine.wood - theirs.wood) < .05)
  // Two want the last place at once, and one gets the stick back.
  mine.wood = most - 1.2
  deliver()
  guest.s.sticks = 3
  host.act()
  guest.fire.use()
  deliver()
  assert.equal(guest.s.sticks, 3)
  // One potato, two hands.
  mine.potatoes.push(bakeTime)
  host.wait(11)
  deliver()
  assert.equal(offer(guest), 'dig')
  assert.equal(guest.fire.use().gained, undefined, 'not theirs yet')
  host.act()
  deliver()
  assert.deepEqual([host.bag.portions('fire-potato'), guest.bag.portions('fire-potato')], [3, 0])
  mine.potatoes.push(bakeTime)
  host.wait(11)
  deliver()
  guest.hold(null)
  guest.fire.use()
  assert.equal(guest.s.food, null)
  assert.ok(host.fire.requested(post.host.shift(), guest.s))
  assert.equal(guest.fire.receive('yes').gained, 'fire-potato')
  assert.equal(guest.s.food, 'fire-potato')
  deliver()
  // Back at home are the guest's own fires.
  link.on = false
  assert.equal(guest.fire.fires.size, camps.length)
  assert.ok([...guest.fire.fires.values()].every(f => !f.wood))
})

test('a latecomer hears about every fire that is not cold, and lost requests are paid back', () => {
  const { host, guest, link } = pair()
  host.sticks(4)
  for (let i = 0; i < 5; i++) host.act()
  burning(host, 3)
  const news = host.fire.news()
  assert.equal(news.length, 3)
  assert.equal(news[0], 'all')
  for (const text of news) guest.fire.receive(text)
  assert.equal([...guest.fire.fires.values()].filter(f => f.lit).length, 2)
  guest.sticks(5)
  guest.face(guest.fire.fires.get(1))
  guest.fire.use()
  assert.equal(guest.s.sticks, 4)
  link.on = false
  guest.wait(.1)
  assert.equal(guest.s.sticks, 5)
  // The host only listens to someone standing there.
  assert.equal(host.fire.requested('{"o":"add","i":1}', { x: 0, z: 0 }), false)
  assert.equal(host.fire.requested('{"o":"lay","x":610,"z":500}', { x: 610, z: 501 }), false)
  assert.equal(host.fire.requested('nonsense', host.s), false)
})

for (const act of ['lay', 'bury', 'dig']) test('a pending ' + act + ' cannot overfill the bag while the fire is shared', () => {
  const { host, guest, link } = pair()
  const { bag, s, fire } = guest
  if (act === 'lay') guest.sticks(1)
  else {
    const f = burning(host)
    if (act === 'dig') f.potatoes.push(bakeTime)
    else {
      bag.buyFood('potato')
      guest.hold('potato')
    }
    for (const row of host.fire.news()) fire.receive(row)
    guest.face(fire.fires.get(1))
  }
  const size = () => kinds(s, bag).length
  const fill = space(bag) - size() - Number(act === 'dig')
  for (const id of foodIds.slice(0, fill)) bag.buyFood(id)
  assert.equal(fire.use()?.act, act)
  guest.hold(null)
  assert.equal(fits(s, bag, foodIds[24]), false)
  assert.equal(size(), space(bag))
  assert.equal(fits(s, bag, foodIds[0]), true)
  if (act === 'lay') {
    link.on = false
    fire.step(.1)
    assert.equal(s.sticks, 1)
  } else if (act === 'bury') {
    fire.receive('no')
    assert.equal(bag.portions('potato'), 1)
  } else {
    fire.receive('yes')
    assert.equal(bag.portions('fire-potato'), food('fire-potato').portions)
  }
  assert.equal(bag.incoming.size, 0)
  assert.equal(size(), space(bag))
})

test('late fire receipts cannot feed or refund the new bag, or settle a fresh dig', () => {
  for (const reply of ['yes', 'no', 'all']) {
    const { host, guest } = pair()
    const { fire, bag, s } = guest
    burning(host).potatoes.push(bakeTime, bakeTime)
    for (const row of host.fire.news()) fire.receive(row)
    guest.face(fire.fires.get(1))
    assert.equal(fire.use()?.act, 'dig')
    assert.ok(bag.incoming.has('fire-potato'))
    fire.dawn()
    assert.equal(bag.incoming.size, 0)
    if (reply === 'all') {
      for (const row of host.fire.news()) fire.receive(row)
    }
    assert.equal(fire.use()?.act, 'dig')
    if (reply !== 'all') fire.receive(reply)
    assert.ok(bag.incoming.has('fire-potato'))
    assert.equal(bag.portions('fire-potato'), 0)
    fire.receive('yes')
    assert.equal(bag.portions('fire-potato'), food('fire-potato').portions)
    assert.equal(bag.incoming.size, 0)
    assert.equal(s.food, 'fire-potato')
  }
  const { guest, link } = pair()
  guest.sticks(1)
  guest.act()
  guest.fire.dawn()
  link.on = false
  guest.fire.step(.1)
  assert.equal(guest.s.sticks, 0)
})

test('the last shopping place buys only one baked potato even if the guest keeps pressing', () => {
  const { host, guest, post } = pair()
  const { bag, fire } = guest
  burning(host).potatoes.push(bakeTime, bakeTime)
  for (const row of host.fire.news()) fire.receive(row)
  guest.face(fire.fires.get(1))
  bag.buyFood('alenka', (roomFor - 1) * food('alenka').portions)
  assert.equal(fire.use()?.act, 'dig')
  assert.equal(foodCount(bag), roomFor)
  assert.ok(fire.use()?.no)
  assert.equal(post.host.length, 1)
  fire.receive('yes')
  assert.equal(foodCount(bag), roomFor)
  assert.ok(fire.use()?.no)
})

test('a stick that may come back still counts towards a full bundle', () => {
  const { guest } = pair()
  const { s, bag, player } = guest
  const twig = { kind: 'branch', crop: 7 }
  const wild = foragePlay({ s, bag, player, plants: [twig] })
  guest.sticks(handful.sticks)
  assert.equal(guest.fire.use()?.act, 'lay')
  assert.equal(guest.s.sticks, handful.sticks - 1)
  assert.ok(guest.toss.refuses({ k: 'sticks' }))
  assert.equal(wild.pick(twig), 'full')
  guest.fire.receive('yes')
  assert.ok(!guest.toss.refuses({ k: 'sticks' }))
  assert.equal(wild.pick(twig), 'sticks')
  assert.equal(s.sticks, handful.sticks)
})

test('a pickup in flight can keep the last ingredient slot or bring a skewer already made', () => {
  const { s, bag, fire, sticks } = camper()
  sticks(2)
  bag.buyFood('sosiski', 1)
  const ready = bag.reserve(onStick.sosiski)
  assert.equal(fire.skewer('sosiski'), false)
  ready()
  const rest = bag.reserve('sosiski')
  const fill = space(bag) - kinds(s, bag).length
  for (const id of foodIds.filter(id => id !== 'sosiski').slice(0, fill)) bag.buyFood(id)
  assert.equal(kinds(s, bag).length, space(bag))
  assert.equal(fitsSkewer(s, bag, 'sosiski'), false)
  rest()
  assert.equal(fitsSkewer(s, bag, 'sosiski'), true)
})

test('a partly opened pack on its way keeps its place in the shopping bag', () => {
  const { s, bag, sticks } = camper()
  sticks(1)
  bag.buyFood('sosiski', 1)
  bag.buyFood('alenka', (roomFor - 1) * food('alenka').portions)
  const rest = bag.reserve('sosiski')
  assert.equal(foodCount(bag), roomFor)
  assert.equal(fitsSkewer(s, bag, 'sosiski'), false)
  rest()
  assert.equal(fitsSkewer(s, bag, 'sosiski'), true)
})

test('a last stick on a skewer frees no pocket while another may come back from the fire', () => {
  const { guest } = pair()
  const { s, bag, fire } = guest
  guest.sticks(2)
  bag.buyFood('sosiski', 2)
  const fill = space(bag) - kinds(s, bag).length
  for (const id of foodIds.slice(0, fill)) bag.buyFood(id)
  assert.equal(fire.use()?.act, 'lay')
  assert.equal(s.sticks, 1)
  assert.equal(fitsSkewer(s, bag, 'sosiski'), false)
  fire.receive('yes')
  assert.equal(fitsSkewer(s, bag, 'sosiski'), true)
})

for (const act of ['lay', 'add', 'bury', 'dig']) test('the campfire and the cost of ' + act + ' reach the next host together', () => {
  const { host, guest, link, post } = pair()
  if (act === 'lay' || act === 'add') guest.sticks(1)
  if (act === 'bury' || act === 'dig') {
    const fire = burning(host)
    if (act === 'dig') fire.potatoes.push(bakeTime)
    else {
      guest.bag.buyFood('potato', 1)
      guest.hold('potato')
    }
  }
  if (act !== 'lay') {
    for (const text of host.fire.news()) guest.fire.receive(text)
    guest.face(guest.fire.fires.get(1))
  }
  post.guest.length = 0
  assert.equal(guest.fire.use()?.act, act)
  assert.ok(host.fire.requested(post.host.shift(), guest.s, row => post.guest.push('yes ' + row)))
  // Deliver only the next message before this player takes over.
  const result = guest.fire.receive(post.guest.shift())
  guest.fire.adopt()
  link.on = false
  if (act === 'lay' || act === 'add') {
    assert.equal(guest.s.sticks, 0)
    assert.equal([...guest.fire.fires.values()].filter(f => f.wood).length, 1)
  } else if (act === 'bury') {
    assert.equal(guest.bag.portions('potato'), 0)
    assert.equal(guest.fire.fires.get(1).potatoes.length, 1)
  } else {
    assert.equal(guest.bag.portions('fire-potato'), food('fire-potato').portions)
    assert.equal(guest.fire.fires.get(1).potatoes.length, 0)
    assert.equal(result.gained, 'fire-potato')
  }
})

test('when the host leaves, their fires burn on for whoever leads now', () => {
  const { host, guest, link } = pair(), lit = c => c.fire.news().slice(1).map(text => JSON.parse(text)).sort((a, b) => a.i - b.i)
  host.sticks(4)
  for (let i = 0; i < 5; i++) host.act()
  burning(host, 3)
  for (const text of host.fire.news()) guest.fire.receive(text)
  const news = lit(host)
  assert.equal(news.length, 2)
  // This stick was on its way to the host.
  guest.sticks(5)
  guest.face(guest.fire.fires.get(1))
  guest.fire.use()
  assert.equal(guest.s.sticks, 4)
  guest.fire.adopt()
  link.on = false
  assert.equal(guest.s.sticks, 5)
  assert.deepEqual(lit(guest), news)
  // The next one built gets a number of its own.
  Object.assign(guest.s, { x: 540, z: 540, pitch: .62 })
  guest.act()
  const ids = [...guest.fire.fires.keys()]
  assert.equal(ids.at(-1), Math.max(...news.map(f => f.i)) + 1)
  assert.equal(guest.fire.fires.size, camps.length + 2)
})

const connection = () => Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], send(text) { this.out.push(text) }, close() { this.open = false } })
const base = { x: 155, z: 24, y: 10, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
test('the walk carries fires from the host and wishes from the guests', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = Object.assign(new EventEmitter(), { open: true, destroy() {} }), asked = []
  let ticket
  const host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => base, receive() {}, fireNews: () => ['all', '{"i":1}'],
    onFire: (text, pose) => { asked.push([text, pose.x]); return text === 'good' } })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const a = connection()
  peer.emit('connection', a)
  a.emit('data', 'join ' + invitation(ticket).key)
  a.emit('data', 'fire good')
  assert.equal(asked.length, 0, 'not before they have arrived')
  a.emit('data', JSON.stringify(base))
  assert.deepEqual(a.out.filter(m => m.startsWith('fire ')), ['fire all', 'fire {"i":1}'])
  a.emit('data', 'fire good')
  a.emit('data', 'fire bad')
  assert.deepEqual(a.out.slice(-2), ['fire yes', 'fire no'])
  assert.deepEqual(asked, [['good', 155], ['bad', 155]])
  for (let i = 0; i < 40; i++) a.emit('data', 'fire good')
  assert.ok(asked.length < 14, 'nobody can ask forty times at once')
  host.tellFire('gone 4')
  assert.equal(a.out.at(-1), 'fire gone 4')
  assert.equal(host.askFire('{}'), false)

  const c = connection(), far = Object.assign(new EventEmitter(), { connect: () => c, destroy() {} }), told = []
  const guest = walkParty({ makePeer: () => far, changed() {}, receive() {}, sample: () => base, onFire: (...all) => told.push(all) })
  t.after(() => guest.leave())
  assert.equal(guest.askFire('{}'), false)
  guest.start(ticket)
  far.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  c.emit('data', 'fire all')
  assert.deepEqual(told, [['all']])
  assert.ok(guest.askFire('{"o":"add","i":1}'))
  assert.equal(c.out.at(-1), 'fire {"o":"add","i":1}')
  guest.tellFire('gone 1')
  assert.equal(c.out.at(-1), 'fire {"o":"add","i":1}', 'guests do not speak for the host')
})

test('friends see what is on the stick and how brown it is', () => {
  const c = camper(), changed = poseActions()
  burning(c)
  c.bag.buyFood('borodinsky')
  c.s.sticks = 1
  c.hold('borodinsky')
  c.act()
  changed(c.s, c.player, c.s.food)
  c.fire.press()
  assert.ok(changed(c.s, c.player, c.s.food), 'sent at once')
  c.wait(7)
  const text = JSON.stringify(position(c.s, c.player)), pose = readPosition(text)
  assert.ok(text.length < 400)
  assert.deepEqual([pose.food, pose.roasting, pose.toast], ['fire-bread', true, Math.round(20 * c.s.toasts['fire-bread'])])
  assert.equal(readPosition(text.replace(/"toast":\d+/, '"toast":77')).toast, undefined)
})

test('one whole mushroom or fish steak comes off per bite and the others stay on the stick', () => {
  for (const id of ['fire-mushroom', 'fire-chunks']) {
    const own = foodModel(id), other = foodModel(id)
    const visible = model => model.group.children[1].children.find(stage => stage.visible)
    own.show(3, false, .55)
    other.show(3, false, 0)
    const whole = visible(own).children[0], neighbour = visible(other).children[0]
    assert.equal(whole.geometry, neighbour.geometry)
    assert.notEqual(whole.material, neighbour.material)
    const all = whole.geometry.attributes.position.array
    for (const count of [2, 1]) {
      own.show(count, true, .55)
      const stage = visible(own)
      assert.equal(stage.children.length, 1)
      const rest = stage.children[0].geometry.attributes.position.array
      assert.deepEqual(rest, all.subarray(0, count * all.length / 3))
    }
    own.show(0, true, .55)
    assert.equal(visible(own), undefined)
    assert.equal(visible(other).children[0], neighbour)
  }
})

test('a dropped skewer rests on the ground at every stage of a meal', () => {
  for (const k of skewers) for (let r = 1; r <= food(k).portions; r++) {
    const skewer = thingModel({ k, r, t: .57 })
    skewer.position.y = skewer.userData.half
    const box = new T.Box3().setFromObject(skewer, true)
    assert.ok(Math.abs(box.min.y) < .0001, `${k} with ${r} left is ${box.min.y} m off the ground`)
  }
})

test('a toasted slice stays as brown when it is thrown to a friend', () => {
  const c = camper(), friend = camper()
  burning(c)
  c.bag.buyFood('borodinsky')
  c.s.sticks = 1
  c.hold('borodinsky')
  c.act()
  c.fire.press()
  c.wait(7)
  c.fire.release()
  const brown = c.s.toasts['fire-bread']
  c.toss.press()
  c.wait(.05)
  assert.equal(c.toss.release(), 'fire-bread')
  c.wait(flingTime + .1)
  const thing = c.lying.get(1)
  assert.ok(Math.abs(thing.t - brown) < .006)
  assert.equal(c.bag.portions('fire-bread'), 0)
  assert.ok(!friend.toss.refuses(thing))
  friend.toss.collect(thing)
  assert.equal(friend.s.toasts['fire-bread'], thing.t)
  assert.ok(friend.toss.refuses(thing), 'one at a time')
  for (const bad of [{ t: 2 }, { t: -1 }, { t: 'x' }, { k: 'alenka', r: 3, t: .5 }]) assert.equal(readThing(JSON.stringify({ ...JSON.parse(writeThing(thing)), ...bad })), undefined)
})

test('the logs are solid from every side', () => {
  const scene = new T.Scene(), meshes = campLogs(scene, () => 0, { value: new T.Vector3() })
  assert.equal(meshes.length, camps.length, 'one lot for each camp')
  assert.equal(scene.children.reduce((n, mesh) => n + mesh.count, 0), camps.flatMap(logsAt).length)
  const [{ geometry }] = meshes, { position } = geometry.attributes, index = geometry.index
  const [a, b, c, middle, face] = Array.from({ length: 5 }, () => new T.Vector3())
  let area = 0
  for (let i = 0; i < index.count; i += 3) {
    ;[a, b, c].forEach((v, k) => v.fromBufferAttribute(position, index.getX(i + k)))
    middle.copy(a).add(b).add(c).divideScalar(3)
    face.crossVectors(b.sub(a), c.sub(a))
    if (face.length() < 1e-9) continue
    const end = Math.abs(Math.abs(middle.x) - log.length / 2) < 1e-6
    assert.ok(end ? face.x * middle.x > 0 : face.y * middle.y + face.z * middle.z > 0, `face ${i / 3} looks inwards`)
    area += face.length() / 2
  }
  assert.ok(area > 2 * Math.PI * log.thick * log.length * .9)
})

test('sticks fill a hand and no more', () => {
  const c = camper()
  c.sticks(handful.sticks)
  const f = burning(c)
  c.bag.buyFood('fire-bread', 1)
  c.hold('fire-bread')
  c.s.pitch = -.4
  c.meals.press()
  c.wait(3)
  assert.equal(c.s.sticks, handful.sticks)
  assert.ok(f.lit)
})

test('the crackle repeats without a click and fades with distance', () => {
  const rate = 16000, wave = hearthWave(rate, 5)
  assert.equal(wave.length, rate * 5)
  let most = 0, step = 0, sum = 0
  for (let i = 0; i < wave.length; i++) {
    assert.ok(Number.isFinite(wave[i]))
    most = Math.max(most, Math.abs(wave[i]))
    if (i) step = Math.max(step, Math.abs(wave[i] - wave[i - 1]))
    sum += wave[i] ** 2
  }
  assert.ok(most > .7 && most < .85)
  assert.ok(Math.abs(wave[0] - wave.at(-1)) < step * .5)
  assert.ok(Math.sqrt(sum / wave.length) < .16, 'soft, with room for the crackles')
  const at = distance => hearthLevel({ heat: .9, coal: 1, distance })
  assert.ok(at(1) > at(5) && at(5) > at(15) && at(hearthReach) === 0)
  assert.ok(at(1) <= .3 && hearthLevel({ heat: 0, coal: .5, distance: 1 }) < .04)
})
