import assert from 'node:assert/strict'
import test from 'node:test'
import { drawTiming } from '../src/drawTiming.js'
import { expose } from '../src/exposure.js'
import { discoveryList, fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { firstAid } from '../src/firstAid.js'
import { useFlask } from '../src/flask.js'
import { play } from '../src/gameMode.js'
import { handoffPlay } from '../src/handoff.js'
import { tossPlay } from '../src/toss.js'
import { sameOffer } from '../src/offers.js'
import { palPlay } from '../src/pals.js'
import { pocket } from '../src/pocket.js'
import { stationPoint } from '../src/railwayPath.js'
import { resistance } from '../src/resistance.js'
import { samovarPlay } from '../src/samovar.js'
import { samovarGlass, samovarStamp, samovarTap } from '../src/samovarPlan.js'
import { hallLevel } from '../src/ticketPlan.js'
import { eyeHeight } from '../src/walk.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function counter(data = {}, u = .67) {
  let saved = JSON.stringify(data), fail = false, aim
  const storage = () => ({ getItem: () => saved, setItem(_, record) {
    if (fail) throw Error('Storage unavailable')
    saved = record
  } })
  const load = () => pocket(undefined, storage, null)
  const bag = load(), sounds = []
  const s = { ...stationPoint(u, .25), mode: 'walk', stairStep: 0, bob: 0, crouch: 0, jump: 0,
    watch: { day: 1 }, season: 3, weather: 'clear', timeOfDay: 'morning', top: 'puffer' }
  firstAid({ s, bag })
  const eye = () => hallLevel + eyeHeight(s)
  function face(at) {
    aim = at
    const x = s.x - at.x, z = s.z - at.z
    s.yaw = Math.atan2(x, z)
    s.pitch = Math.atan2(eye() - at.y, Math.hypot(x, z))
  }
  face(samovarTap)
  const play = samovarPlay({ s, bag, eye, offBy: p => p === aim ? 0 : 1, sound: id => sounds.push(id) })
  const tick = (dt = .05, others = []) => play.step(dt, others, false, false)
  const light = () => { s.flashlight = true; tick() }
  const use = act => {
    const offer = play.target()
    assert.equal(offer?.act, act)
    return play.use(offer)
  }
  const peer = () => ({ ...stationPoint(u, .25), y: hallLevel, torch: !!s.flashlight, yaw: s.yaw, pitch: s.pitch })
  tick()
  return { s, bag, load, sounds, face, play, tick, light, use, peer, block: value => { fail = value } }
}

test('a fresh walker can try the cold tap and warm up without discovering the date or the railway', () => {
  const { s, bag, play, face, light, use, tick, sounds, load } = counter()
  const before = bag.claim
  assert.ok(use('turn'))
  assert.ok(s.samovarRattle && !s.thermal.drink)
  tick(.7)
  assert.deepEqual(sounds, ['clink', 'clink'])
  face(samovarStamp)
  light()
  assert.ok(s.samovarHot && !bag.knows('samovar'))
  s.flashlight = false
  tick(2)
  face(samovarGlass)
  assert.equal(play.target().what, 'glass')
  assert.ok(resistance(s).affected)
  s.thermal.strain = -38
  assert.ok(use('drink'))
  assert.equal(s.thermal.strain, -8)
  assert.ok(!resistance(s).affected)
  assert.ok(!use('drink'))
  tick(2.1)
  assert.equal(s.samovarHot, false)
  assert.equal(sounds.at(-1), 'sip')
  assert.equal(s.thermal.left, 60)
  expose(s, 60)
  assert.ok(resistance(s).affected && !s.thermal.drink)
  assert.deepEqual(bag.claim, before)
  assert.ok(!bag.neural && !bag.noticedRepeat && !bag.railway && !bag.breakfast)
  assert.deepEqual(discoveryList(s, bag), [])
  assert.deepEqual(fieldNotes(s, load(), 'light'), savedDiscoveries(['samovar'])[0].notes)
})

test('an idle software view keeps the steam moving until the water cools', () => {
  const { s, light, tick } = counter()
  const world = { tv: {}, software: true, movingWindows: false }
  const view = drawTiming(s, world, false)
  assert.equal(view.animationDue(110), false)
  light()
  assert.equal(view.animationDue(90), false)
  assert.equal(view.animationDue(110), true)
  assert.equal(drawTiming(s, world, true).animationDue(110), false)
  s.flashlight = false
  tick(4)
  assert.equal(view.animationDue(110), false)
})

test('one beam can serve several passengers and the last glass never empties another flask', () => {
  const lamp = counter({}, -.38), a = counter({ crafts: { flask: 2 } }), b = counter()
  lamp.light()
  for (const guest of [a, b]) {
    guest.tick(.05, [lamp.peer()])
    assert.ok(guest.s.samovarHot)
    assert.ok(!guest.s.flashlight)
  }
  const tap = a.play.target()
  a.face(samovarGlass)
  assert.equal(a.play.target().act, 'drink')
  assert.ok(!a.play.use(tap))
  a.face(samovarTap)
  assert.ok(a.use('fill'))
  assert.deepEqual(a.load().flask, { kind: 'hot', left: 2 })
  assert.ok(!a.s.thermal.drink && !lamp.bag.knows('samovar'))
  assert.ok(b.use('drink'))
  assert.ok(useFlask(a.s, a.bag, 'drink'))
  assert.equal(a.bag.flask.left, 1)
  assert.equal(a.s.thermal.drink, 'cold')
  a.tick(1)
  assert.ok(a.use('fill'))
  assert.equal(a.bag.flask.left, 2)
  a.bag.nextDay()
  a.s.watch.day++
  a.tick()
  assert.ok(!a.s.samovarHot && !a.s.samovarPour)
  assert.equal(a.load().flask, null)
  assert.equal(a.load().craftGrade('flask'), 2)
  assert.ok(a.load().knows('samovar'))
})

test('cold water changes only on a deliberate heat action, even as another player moves the light', () => {
  const { s, bag, play, use, light, tick, face } = counter({ crafts: { flask: 2 }, flask: { kind: 'cool', left: 1 } })
  const cold = play.target()
  light()
  const heat = play.target()
  assert.ok(!sameOffer(cold, heat) && !play.use(cold))
  face(samovarGlass)
  assert.ok(use('drink'))
  assert.deepEqual(bag.flask, { kind: 'cool', left: 1 })
  face(samovarTap)
  s.flashlight = false
  tick(5)
  assert.ok(!play.use(heat))
  light()
  assert.ok(use('heat'))
  assert.deepEqual(bag.flask, { kind: 'hot', left: 1 })
  tick(1)
  assert.ok(use('fill'))
  assert.deepEqual(bag.flask, { kind: 'hot', left: 2 })
})

test('a hot tap tops up a pocket thermos without changing the hand or taking a sip', () => {
  const { s, bag, light, play, use, tick, load } = counter({ food: { thermos: 3, alenka: 2 } })
  assert.equal(play.target().act, 'turn')
  light()
  const refill = play.target()
  assert.equal(refill.act, 'thermos')
  Object.assign(s, { food: 'alenka', foodLeft: 2, mealAge: 0 })
  assert.ok(!play.use(refill), 'wait until the current bite is finished')
  s.mealAge = Infinity
  assert.ok(use('thermos'))
  assert.equal(load().portions('thermos'), 7)
  assert.equal(bag.portions('alenka'), 2)
  assert.equal(s.food, 'alenka')
  assert.equal(s.foodLeft, 2)
  assert.ok(s.samovarPour && !s.thermal.drink)
  tick(1)
  assert.equal(play.target().act, 'drink')
  assert.ok(!play.use(refill), 'a stale refill cannot turn into a drink')
})

test('the glass still serves tea and the trail flask has priority over a pocket thermos', () => {
  const { s, bag, use, tick, light, face } = counter({
    crafts: { flask: 2 }, flask: { kind: 'cool', left: 1 }, food: { thermos: 1 },
  })
  light()
  face(samovarGlass)
  assert.ok(use('drink'))
  tick(1)
  face(samovarTap)
  assert.ok(use('heat'))
  tick(1)
  assert.ok(use('fill'))
  tick(1)
  assert.equal(bag.portions('thermos'), 1)
  assert.ok(use('thermos'))
  assert.equal(bag.portions('thermos'), 7)
  assert.deepEqual(bag.flask, { kind: 'hot', left: 2 })
  assert.ok(!s.food && !s.foodLeft)
})

test('a missing or borrowed thermos cannot accept an earlier refill offer', () => {
  const { bag, play, light, s } = counter({ food: { thermos: 1 } })
  light()
  const refill = play.target()
  bag.eatFood('thermos')
  assert.ok(!play.use(refill))
  bag.borrow('thermos')
  bag.eatFood('thermos')
  assert.equal(play.target().act, 'drink')
  assert.ok(!play.use(refill))
  assert.equal(bag.portions('thermos'), 6)
  assert.ok(!s.samovarPour && !bag.knows('samovar'))
})

test('both containers are available at the same tap, and a choice cannot follow the eye to the glass', () => {
  const { s, bag, play, light, tick, face } = counter({
    crafts: { flask: 2 }, flask: { kind: 'cool', left: 1 }, food: { thermos: 2, alenka: 2 },
  })
  Object.assign(s, { food: 'alenka', foodLeft: 2, mealAge: Infinity })
  light()
  const heat = play.target(), [tea] = heat.more
  assert.equal(heat.act, 'heat')
  assert.equal(tea.act, 'thermos')
  face(samovarGlass)
  assert.equal(play.target().more, undefined)
  assert.ok(!play.use(tea))
  face(samovarTap)
  assert.ok(play.use(tea))
  assert.deepEqual(bag.flask, { kind: 'cool', left: 1 })
  assert.equal(bag.portions('thermos'), 7)
  assert.equal(s.food, 'alenka')
  assert.equal(s.foodLeft, 2)
  tick(1)
  assert.ok(!play.use(tea))
  assert.equal(play.target().more, undefined)
  assert.ok(play.use(heat))
  assert.deepEqual(bag.flask, { kind: 'hot', left: 1 })
})

test('the empty beach thermos can be refilled and immediately pour a friend a serving', () => {
  const { s, bag, light, use, load } = counter()
  assert.ok(!bag.refillThermos())
  bag.buyFood('thermos', 1)
  Object.assign(s, { food: 'thermos', foodLeft: 1, mealAge: Infinity })
  light()
  assert.ok(use('thermos'))
  assert.equal(s.foodLeft, 7)
  assert.equal(load().portions('thermos'), 7)
  const friend = { slot: 1, x: s.x, z: s.z - 1.25, y: hallLevel }, visit = {}, messages = []
  const player = { surface: () => hallLevel, snowBlocked: () => false }
  const friends = { slot: 0, awake: [friend], visit: () => visit,
    handoff: (to, text) => to === friend.slot && messages.push(text), playHandoff() {}, showHandoff() {} }
  const tosses = tossPlay({ s, player, bag })
  const exchange = handoffPlay({ s, player, bag, friends, tosses, changed() {}, notify() {} })
  const pals = palPlay({ s, bag, player, friends: () => friends.awake, pour: exchange.pour })
  s.yaw = s.pitch = 0
  assert.equal(pals.use(), 'pour')
  assert.equal(load().portions('thermos'), 7, 'nothing spent on the offer')
  const [, token, cup] = messages[0].split(' ')
  assert.deepEqual(JSON.parse(cup), { k: 'flask-tea', r: 3 })
  exchange.receive('ready ' + token, 1)
  assert.equal(messages[1], 'send ' + token)
  exchange.receive('done ' + token, 1)
  assert.equal(load().portions('thermos'), 6)
  assert.equal(s.foodLeft, 6)
})

test('a failed save gives no water, animation or discovery', () => {
  const a = counter({ crafts: { flask: 1 } })
  a.light()
  a.block(true)
  assert.ok(!a.use('fill') && !a.bag.flask)
  a.block(false)
  a.bag.buyFood('thermos', 2)
  Object.assign(a.s, { food: 'thermos', foodLeft: 2, mealAge: Infinity })
  a.block(true)
  assert.ok(!a.use('thermos'))
  assert.equal(a.s.foodLeft, 2)
  assert.equal(a.bag.portions('thermos'), 2)
  assert.ok(!a.bag.knows('samovar') && !a.s.samovarPour)
  const b = counter({ food: { thermos: 3 } })
  b.light()
  b.block(true)
  assert.ok(!b.use('thermos'))
  assert.equal(b.bag.portions('thermos'), 3)
  assert.ok(!b.bag.knows('samovar') && !b.s.samovarPour)
})

test('decline stale poses, light through the counter, wrong floors, and every Explore interaction', () => {
  const a = counter(), b = counter({}, -.4)
  b.light()
  const peer = b.peer()
  for (const change of [{ busy: 'away' }, { y: hallLevel + 3 }, { torch: false }, { seatYaw: 1 },
    { yaw: peer.yaw + .8 }, { pitch: peer.pitch + .8 }, stationPoint(.67, -2)]) {
    a.tick(.05, [{ ...peer, told: { ...peer, ...change } }])
    assert.ok(!a.s.samovarHot)
  }
  const shown = a.play.target()
  a.s.jump = .1
  assert.ok(!a.play.use(shown))
  play('explore')
  const away = counter()
  away.light()
  assert.ok(!away.play.target() && !away.s.samovarHot)
})
