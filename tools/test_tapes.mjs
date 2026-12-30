// The cassette player: taking it along, its cassettes, one player for everybody on a walk, and the
// hidden cassettes.
import assert from 'node:assert/strict'
import test from 'node:test'
import { badges, goals } from '../src/badges.js'
import { flatStep } from '../src/flatPlan.js'
import { fitsFood, food, foodCount, foodIds, roomFor } from '../src/foodPlan.js'
import { forageSounds } from '../src/forageSound.js'
import { fits, inPockets, kinds, lostPlay } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { hides } from '../src/rarePlan.js'
import { coaches, datum, deck, express, railPoint, trainBlocked } from '../src/stationPlan.js'
import { deckId, isTape, secretTapes, tapeIds, tapeNumber } from '../src/tapeList.js'
import { deckHeard, musicRate, musicWave, outOfHearing, pairDuration, recordings, tapePosition, tunes } from '../src/tapeMusic.js'
import { position, readPosition, passOn } from '../src/walkParty.js'
import { walkFoley } from '../src/walkFoley.js'
import { ownKey, play as playGame } from '../src/gameMode.js'
import { apply, beats, caseSpots, cassettes, fresh, home, playing, readDeck, readDeed, side, swapping, wind, writeDeck, writeDeed } from '../src/tapePlan.js'
import { tapePlay } from '../src/tapePlay.js'
import { tossPlay } from '../src/toss.js'
import { tapeOffer, tapeLabel } from '../src/tapeActions.js'
import { resolveChoice } from '../src/offers.js'
import { sizeOf, solidThings } from '../src/solid.js'
import { tapeSpots } from '../src/tapeSpots.js'
import { hidden } from '../src/tapeTunes.js'
import { spot } from '../src/teaPlan.js'
import { powerHouse } from '../src/powerHousePlan.js'
import { collectToken } from './tokenFixture.mjs'

const { abs, acos, atan2, cos, hypot, max, min, sin } = Math
const floor = spot([0, 0]).y, near = (a, b, by = .02) => abs(a - b) < by
function memory() {
  const kept = {}
  return { getItem: key => kept[key] ?? null, setItem: (key, value) => { kept[key] = value } }
}
// Somebody with a bag and two hands. Out of doors the ground is flat and `pond` says where water is.
function person({ store = memory(), ground = floor, pond = () => undefined, tops = [], ...links } = {}) {
  const heard = [], sent = [], told = [], s = { mode: 'walk', yaw: 0, pitch: 0, stairStep: flatStep, season: 1, x: 0, z: 0, food: null, foodLeft: 0 }
  const bag = pocket(() => {}, () => store, null), high = links.high ?? 0
  const surface = () => ground + high, eye = () => ground + high + 1.6
  const player = { surface, waterAt: (x, z) => pond(x, z), dropPoint: () => ({ x: s.x - .9 * sin(s.yaw), y: ground + high, z: s.z - .9 * cos(s.yaw) }) }
  // The floor and the tops of tables: [x, z, half as wide, height].
  const touch = (feeler, x, y, z, dx, dy, dz, long) => {
    let best
    for (const [a, b, r, h] of [[0, 0, 1e4, ground + high], ...tops]) {
      const far = (h - y) / dy
      if (dy < 0 && far >= 0 && far <= long && far < (best?.distance ?? Infinity) && abs(x + dx * far - a) <= r && abs(z + dz * far - b) <= r) best = { distance: far, ny: 1, y: h }
    }
    return best
  }
  const offBy = p => {
    const dx = p.x - s.x, dy = p.y - eye(), dz = p.z - s.z, far = hypot(dx, dy, dz)
    return acos(min(1, (cos(s.pitch) * (-sin(s.yaw) * dx - cos(s.yaw) * dz) - sin(s.pitch) * dy) / far))
  }
  const hold = id => Object.assign(s, { food: id, foodLeft: id ? bag.portions(id) : 0 })
  let now = 0
  const play = tapePlay({ s, player, bag, offBy, touch, eye, hold, sound: kind => heard.push(kind), send: text => sent.push(text), changed: kind => told.push(kind), clock: () => now, ...links })
  const stand = (x, z, at) => Object.assign(s, { x, z, yaw: atan2(x - at.x, z - at.z), pitch: atan2(eye() - at.y, hypot(x - at.x, z - at.z)) })
  const look = (at, from = [4.75, 1.9]) => { const a = spot(from); stand(a.x, a.z, at) }
  const run = time => { for (let t = 0; t < time - 1e-6; t += .05) { now += 50; play.step(.05) } }
  const me = { s, bag, play, look, stand, run, heard, sent, told, hold, store, player, skip: ms => { now += ms } }
  run(.1)
  return me
}
const part = (deck, u, up) => ({ x: deck.x + u * cos(deck.a), y: deck.y + up, z: deck.z - u * sin(deck.a) })
const handle = deck => part(deck, 0, .26), speaker = deck => part(deck, -.15, .06), door = deck => part(deck, .15, .06)

// ----- Alone -----
test('the two worktable chairs put the cassette cases within reach, even when a friend moved the player', () => {
  for (const [chair, x, d] of [['deskChair', 5.9, 1.985], ['spareChair', 5.44, 2.045]]) {
    const { s, play, look } = person()
    s.seat = { chair }
    look(speaker(home), [x, d])
    assert.equal(play.target()?.act, 'play')
    s.deck.x += 5
    look(caseSpots[1], [x, d])
    assert.equal(play.target()?.act, 'tape')
    s.seat = { lying: true }
    assert.equal(play.target(), undefined)
  }
})

test('the player goes along in the hand, plays there, and stands wherever it is put down', () => {
  const me = person(), { s, bag, play } = me
  me.look(handle(home))
  assert.equal(play.target().act, 'take')
  assert.equal(play.use(), 'take')
  assert.ok(s.food === deckId && bag.portions(deckId) && play.mine() && !s.deck.home)
  assert.equal(play.press(), 'play')
  me.run(3)
  me.stand(40, 60, { x: 40, y: floor, z: 20 })
  me.run(1)
  assert.ok(near(s.deck.x, 40) && near(s.deck.z, 60) && near(s.deck.at, 4, .11), 'it comes along and plays on')
  // Away in the bag it is still heard, but only just.
  const open = deckHeard(s, s.deck).level
  me.hold(null)
  me.run(.1)
  assert.ok(s.deck.bagged && deckHeard(s, s.deck).level < .7 * open)
  me.hold(deckId)
  assert.equal(play.put(), 'put')
  assert.ok(s.food === null && !bag.portions(deckId) && s.deck.by === null && playing(s.deck))
  assert.ok(near(s.deck.y, floor) && hypot(s.deck.x - s.x, s.deck.z - s.z) < 1.5, 'on the ground ahead')
  me.run(2)
  // From in front, the loudspeaker side stops it and the handle takes it up again.
  const front = d => [s.deck.x + d * sin(s.deck.a), s.deck.z + d * cos(s.deck.a)]
  me.stand(...front(1.3), speaker(s.deck))
  assert.equal(play.target().act, 'stop')
  assert.equal(play.use(), 'stop')
  me.stand(...front(1.3), handle(s.deck))
  assert.equal(play.use(), 'take')
  // Looking at the desk puts it back where it belongs.
  me.look(home)
  assert.equal(me.play.place()?.home, false, 'with nothing in the way it goes on the floor')
  const desk = person({ tops: [[home.x, home.z, .3, home.y]] })
  desk.look(handle(home))
  desk.play.use()
  desk.look({ ...home, y: home.y })
  assert.equal(desk.play.put(), 'put')
  assert.deepEqual([desk.s.deck.home, desk.s.deck.x, desk.s.deck.a], [true, home.x, home.a])
  assert.ok([...me.heard, ...desk.heard].every(kind => forageSounds.includes(kind)))
})

test('it is never left in the water, and it goes home when the ice melts', () => {
  const lake = () => ({ level: floor + .4 }), me = person({ pond: lake }), { s, play } = me
  me.look(handle(home))
  play.use()
  me.stand(300, 300, { x: 300, y: floor, z: 290 })
  assert.equal(play.put(), 'refused')
  assert.ok(play.mine())
  s.season = 3
  s.onIce = true
  me.run(.1)
  assert.equal(play.put(), 'put')
  me.run(1)
  assert.ok(!s.deck.home)
  s.season = 0
  me.run(.1)
  assert.ok(s.deck.home && near(s.deck.x, home.x))
})

test('a desk cassette waits for the receipt even if its prompt was already open', () => {
  const { s, bag, play, look, run } = person()
  const at = caseSpots[1], id = tapeIds[at.tape]
  look(at)
  const offer = play.target()
  assert.equal(offer.tape, at.tape)
  const release = bag.reserve(id, 1)
  run(.1)
  assert.equal(s.deck.beside[at.tape], false)
  assert.notEqual(play.target()?.tape, at.tape)
  assert.equal(play.use(offer), undefined)
  assert.equal(bag.portions(id), 0)
  release()
  run(.1)
  assert.ok(s.deck.beside[at.tape])
  assert.equal(play.use(), 'tape')
  assert.equal(play.use(offer), undefined)
  assert.equal(bag.portions(id), 1)
})

test('each cassette is a thing of its own, and one is chosen, put in and played', () => {
  const me = person(), { s, bag, play } = me
  // The first one is in the player. The two beside it are taken one by one, and are gone from the desk.
  assert.deepEqual(caseSpots.map(at => at.tape), [0, 1, 2])
  for (const at of caseSpots.slice(1)) {
    me.look(at)
    assert.deepEqual([play.target()?.act, play.target()?.tape], ['tape', at.tape])
    assert.equal(play.use(), 'tape')
    assert.equal(s.food, tapeIds[at.tape])
    assert.notEqual(play.target()?.tape, at.tape)
  }
  me.run(.1)
  assert.deepEqual(s.deck.beside, [false, false, false])
  for (const id of ['tape-cat', 'tape-moon']) bag.buyFood(id)
  me.look(handle(s.deck))
  play.use()
  assert.ok(play.more())
  assert.equal(play.flip(1), 'choose')
  me.run(.5)
  assert.deepEqual(s.tapes.list.map(i => tapeIds[i]), ['tape-waltz', 'tape-dance', 'tape-cat', 'tape-moon'], 'what is in the player is not among them')
  assert.ok(near(s.tapesUp, 1))
  play.flip(-1)
  assert.equal(tapeIds[play.chosen()], 'tape-moon', 'round to the last one')
  play.flip(1); play.flip(1); play.flip(1)
  assert.equal(tapeIds[play.chosen()], 'tape-cat')
  assert.deepEqual(play.target(), { act: 'chosen', tape: tapeNumber('tape-cat'), off: 0 })
  me.heard.length = 0
  assert.equal(play.press(), 'swap')
  assert.ok(!playing(s.deck), 'silent while the door is open')
  assert.ok(bag.portions('tape-guitar') && !bag.portions('tape-cat'), 'the old one comes back into the bag')
  assert.equal(play.press(), undefined, 'nothing can be pressed meanwhile')
  me.run(swapping + .1)
  assert.deepEqual([s.deck.tape, playing(s.deck)], [tapeNumber('tape-cat'), true])
  assert.deepEqual(me.heard, beats.map(([, kind]) => kind))
  assert.ok(me.heard.every(kind => forageSounds.includes(kind)))
  me.run(.5)
  assert.ok(s.tapes === null && s.food === deckId)
  // A cassette held in the hand is meant.
  me.hold('tape-dance')
  assert.equal(play.press(), 'swap')
  assert.equal(s.deck.tape, tapeNumber('tape-dance'))
  me.run(4)
  play.flip(1)
  assert.equal(play.cancel(), 'cancel')
  assert.equal(s.tapes, null)
})

test('a player that stands there is taken up for another cassette and set back in its place', () => {
  const me = person(), { s, bag, play } = me
  bag.buyFood('tape-waltz')
  me.look(handle(home))
  play.use()
  me.stand(100, 100, { x: 100, y: floor, z: 95 })
  play.put()
  const { x, z, a } = s.deck
  me.stand(x + 1.2 * sin(a), z + 1.2 * cos(a), door(s.deck))
  assert.equal(play.target().act, 'choose')
  assert.equal(play.use(), 'take')
  assert.ok(s.tapes?.stage === 'look')
  me.run(.4)
  play.press()
  me.run(swapping + 1)
  assert.deepEqual([s.deck.by, s.deck.x, s.deck.z, s.deck.a, s.deck.tape], [null, x, z, a, 1])
  assert.ok(playing(s.deck) && s.food === null)
})

test('with reduced motion the change is short', () => {
  const me = person({ reduced: true }), { s, bag, play } = me
  me.look(handle(home))
  play.use()
  assert.ok(!play.more(), 'nothing to choose from')
  bag.buyFood('tape-waltz')
  play.flip(1)
  me.run(.05)
  assert.equal(s.tapesUp, 1)
  play.press()
  me.run(1)
  assert.ok(playing(s.deck) && s.deck.tape === 1)
})

test('nobody reaches the desk from the next room, and the key springs up at the end of a side', () => {
  const me = person()
  me.look(handle(home), [4.9, .4])
  assert.equal(me.play.target(), undefined)
  const deck = { ...fresh(), on: true, at: side - .04 }
  assert.ok(wind(deck, .05))
  assert.deepEqual([deck.on, deck.at], [false, 0])
  assert.ok(!apply(deck, 'stop') && apply(deck, 'play') && !apply(deck, 'play'))
})

test('the bag keeps the cassettes and lends the player, and neither fills it up', () => {
  const store = memory(), me = person({ store }), { s, bag, play } = me
  bag.buyFood('tape-moon')
  bag.note('tapes', 'tape-moon')
  me.look(handle(home))
  play.use()
  assert.ok(!kinds(s, bag).some(i => i.id === deckId || isTape(i.id)))
  assert.ok(fits(s, bag, deckId, ...tapeIds))
  const later = person({ store })
  assert.ok(later.bag.portions('tape-moon') && !later.bag.portions(deckId) && later.bag.noted.tapes.has('tape-moon'))
  assert.ok(later.s.deck.home, 'on the next visit it is on the desk')
})

// ----- Together -----
// A walk with a host and guests. Everything the host says reaches every guest.
function walk(count, more = {}) {
  const people = [], poses = () => people.map((p, i) => ({ slot: i, x: p.s.x, y: floor, z: p.s.z, yaw: p.s.yaw, food: p.s.food, tapes: !!p.s.tapes,
    pack: p.bag.pack, receiver: p.bag.receiver ? p.bag.neural ? 'linked' : 'day' : undefined }))
  const lost = new Set(), others = i => () => people.length ? poses().filter(p => p.slot !== i && !lost.has(p.slot)) : []
  // Questions are on their way for a moment.
  const wire = [], deliver = () => { for (const [text, i] of wire.splice(0)) if (!lost.has(i)) people[0].play.requested(text, poses()[i], i) }
  const join = (i, store) => people[i] = person({
    store, ...more, slot: () => i, friends: others(i), guest: () => i > 0,
    send: text => { for (const [k, p] of people.entries()) if (k && !lost.has(k)) p.play.match(text) },
    ask: text => wire.push([text, i]),
  })
  for (let i = 0; i < count; i++) join(i)
  return { people, join, lost, run(time) {
    for (let t = 0; t < time - 1e-6; t += .05) {
      deliver()
      people.forEach((p, i) => lost.has(i) || p.run(.05))
    }
  } }
}
const same = (a, b) => {
  for (const key of ['tape', 'on', 'by', 'home']) assert.equal(a.s.deck[key], b.s.deck[key], key)
  assert.ok(near(a.s.deck.at, b.s.deck.at, .2), 'at the same place on the tape')
  for (const key of ['x', 'y', 'z']) assert.ok(near(a.s.deck[key], b.s.deck[key], .02), key)
}

test('it plays, stops and changes its cassette in the bag', () => {
  const me = person(), { s, bag, play } = me
  assert.ok(!play.handy() && !play.toggle(), 'it is across the room')
  for (const id of ['tape-waltz', 'tape-cat']) bag.buyFood(id)
  me.look(handle(home))
  me.run(.1)
  // Close by it can be switched on where it stands.
  assert.equal(play.toggle(), 'play')
  me.run(.5)
  assert.equal(play.toggle(), 'stop')
  assert.equal(play.change(1), undefined, 'but not changed from afar')
  play.use()
  me.stand(40, 60, { x: 40, y: floor, z: 20 })
  me.hold(null)
  me.run(.2)
  assert.equal(play.toggle(), 'play')
  me.run(1)
  assert.ok(playing(s.deck) && s.deck.bagged && s.food === null)
  assert.equal(play.toggle(), 'stop')
  me.run(1)
  assert.ok(!playing(s.deck) && play.mine() && s.food === null, 'and the hand stays as it was')
  // The next one, the one before and any other.
  const list = play.choices()
  assert.equal(play.change(1), 'quick')
  assert.ok(!play.handy() && play.change(1) === undefined, 'one at a time')
  me.run(1)
  assert.deepEqual([s.deck.tape, playing(s.deck), s.tapes, s.food], [list[0], true, null, null])
  assert.ok(play.handy())
  assert.equal(play.change(-1), 'quick')
  me.run(1)
  assert.equal(tapeIds[s.deck.tape], 'tape-guitar')
  assert.equal(play.change(1, tapeNumber('tape-cat')), 'quick')
  assert.ok(bag.portions('tape-guitar') && !bag.portions('tape-cat'))
  me.run(1)
  assert.equal(play.change(1, tapeNumber('tape-cat')), undefined, 'that one is in already')
  assert.equal(play.change(1, tapeNumber('tape-moon')), undefined, 'and that one is not here')
  // With it in the hand nothing pops up either.
  me.hold(deckId)
  assert.equal(play.change(1), 'quick')
  me.run(1)
  assert.ok(s.tapes === null && s.food === deckId && play.handy())
})

test('after a slow reply the bag follows the tape and part actually installed', () => {
  for (const first of ['cassette', 'speaker']) {
    const { people: [host, guest], run } = walk(2)
    const { play, bag, s } = guest
    for (const id of ['tape-waltz', 'tape-dance', 'dinamik']) bag.buyFood(id)
    guest.look(handle(home))
    assert.equal(play.use(), 'take')
    run(.1)
    if (first === 'cassette') assert.equal(play.change(1, tapeNumber('tape-waltz')), 'quick')
    else assert.equal(play.refit('dinamik'), 'fit')
    // The controls become available again before the host hears either request.
    guest.run(1.6)
    assert.equal(play.change(1, tapeNumber('tape-dance')), 'quick')
    run(.1)
    same(host, guest)
    const installed = first === 'cassette' ? 'tape-waltz' : 'tape-dance'
    assert.equal(tapeIds[s.deck.tape], installed)
    assert.equal(bag.portions(installed), 0)
    assert.equal(bag.portions('tape-guitar'), 1)
    assert.equal(bag.portions('tape-dance'), Number(first === 'cassette'))
    assert.equal(bag.portions('tape-waltz'), Number(first === 'speaker'))
    assert.equal(bag.portions('dinamik'), Number(first === 'cassette'))
    assert.equal(play.status().fit, first === 'speaker' ? 'dinamik' : null)
  }
})

test('a pickup or a returning gift must settle before the same tape comes out of the player', () => {
  for (const slot of [0, 1]) {
    const { people, run } = walk(2)
    const { s, bag, play, player, hold, look } = people[slot]
    const toss = tossPlay({ s, player, bag, hold, drops: () => new Map() })
    look(handle(home))
    play.use()
    run(.1)
    const item = { k: tapeIds[s.deck.tape], r: 1 }
    bag.buyFood('tape-waltz')
    const release = toss.reserve(item)
    assert.equal(play.change(1), undefined)
    release()
    assert.ok(toss.collect(item, true, true))
    assert.equal(play.change(1), 'quick')
    run(.1)
    assert.equal(tapeIds[s.deck.tape], 'tape-waltz')
    assert.equal(bag.portions(item.k), 1)
  }
})

test('while a guest waits for the old cassette, a second transfer cannot claim its place', () => {
  for (const spare of [false, true]) {
    const { people: [, guest], run } = walk(2)
    const { s, bag, play, player, hold, look } = guest
    const toss = tossPlay({ s, player, bag, hold, drops: () => new Map() })
    look(handle(home))
    play.use()
    run(.1)
    const item = { k: tapeIds[s.deck.tape], r: 1 }
    if (spare) bag.buyFood(item.k)
    bag.buyFood('tape-waltz')
    assert.equal(play.change(1), 'quick')
    guest.run(1.6)
    assert.equal(toss.refuses(item), 'hand')
    assert.ok(!toss.gift(item.k))
    assert.ok(!toss.refuses({ k: 'tape-dance', r: 1 }))
    assert.ok(play.match('no quick 1'))
    if (spare) assert.ok(toss.gift(item.k))
    else assert.ok(!toss.refuses(item))
  }
})

test('a pending cassette or speaker cannot be given away too, even after the controls unlock', () => {
  for (const id of ['tape-waltz', 'dinamik']) {
    const { people: [, guest], run } = walk(2)
    const { play, bag, s, player, hold } = guest
    const toss = tossPlay({ s, player, bag, hold, drops: () => new Map() })
    bag.buyFood(id)
    guest.look(handle(home))
    play.use()
    run(.1)
    const offer = toss.gift(id)
    assert.ok(offer)
    if (isTape(id)) assert.equal(play.change(1), 'quick')
    else assert.equal(play.refit(id, false), 'fit')
    assert.ok(!toss.gift(id))
    guest.run(1.6)
    assert.ok(play.handy())
    assert.equal(person({ store: guest.store }).bag.portions(id), 1, 'the change has not been confirmed')
    if (!isTape(id)) {
      bag.buyFood(id)
      assert.ok(toss.handOver(offer), 'the spare is still free')
      assert.equal(bag.portions(id), 1)
    }
    hold(id)
    assert.ok(!toss.handOver(offer), 'recheck a previous offer')
    assert.equal(toss.put(id), undefined)
    run(.1)
    assert.equal(bag.portions(id), 0)
    assert.equal(s.food, deckId)
    assert.equal(isTape(id) ? tapeIds[s.deck.tape] : play.status().fit, id)
  }
})

test('a coil on its way to the player cannot go into a parcel or the coat lining', () => {
  const { people: [, guest], run } = walk(2)
  const { play, bag } = guest
  assert.ok(collectToken(bag) && bag.installChip())
  bag.tryLayer('coat')
  guest.look(handle(home))
  play.use()
  run(.1)
  bag.buyFood('katushka')
  assert.ok(bag.canDeposit('katushka', 0, true))
  assert.equal(play.refit('katushka', false), 'fit')
  guest.run(1.6)
  assert.ok(!bag.canDeposit('katushka', 0, true))
  assert.ok(!bag.fitCoat('katushka', true))
  bag.buyFood('katushka')
  assert.ok(!bag.canDeposit('katushka', 0, true), 'a parcel takes the whole stack')
  assert.ok(bag.fitCoat('katushka', true), 'a spare coil can line the coat')
  run(.1)
  assert.ok(bag.fitted('coat'))
  assert.equal(play.status().fit, 'katushka')
  assert.equal(bag.portions('katushka'), 0)
})

test('a refusal releases just the named item, and a new host or a fresh town releases the rest', () => {
  for (const end of ['no fit 2', 'adopt', 'fresh']) {
    const { people: [, guest], run } = walk(2)
    const { play, bag, s, player, hold } = guest
    const toss = tossPlay({ s, player, bag, hold, drops: () => new Map() })
    guest.look(handle(home))
    play.use()
    run(.1)
    bag.buyFood('tape-waltz')
    bag.buyFood('dinamik')
    assert.equal(play.change(1), 'quick')
    guest.run(1.6)
    assert.equal(play.refit('dinamik', false), 'fit')
    assert.ok(!toss.gift('tape-waltz') && !toss.gift('dinamik'))
    assert.ok(!play.match('no swap 1') && !toss.gift('tape-waltz'))
    assert.ok(play.match('no quick 1'))
    assert.ok(toss.gift('tape-waltz') && !toss.gift('dinamik') && play.changing)
    if (end === 'adopt') play.adopt(0)
    else if (end === 'fresh') play.fresh()
    else assert.ok(play.match(end))
    assert.ok(toss.gift('dinamik') && !play.changing)
  }
})

test('a repeated tape change cannot restart the swap or unlock the next request', () => {
  const { people: [host, guest], run } = walk(2)
  const { play, bag, s } = guest
  bag.buyFood('tape-waltz')
  bag.buyFood('dinamik', 2)
  guest.look(handle(home))
  play.use()
  run(.1)
  assert.equal(play.change(1), 'quick')
  run(.1)
  const reply = writeDeck(host.s.deck, 'quick')
  run(.2)
  const left = s.deck.swap
  assert.ok(play.match(reply))
  assert.equal(s.deck.old, tapeNumber('tape-guitar'))
  assert.equal(s.deck.swap, left)
  run(1)
  assert.equal(play.refit('dinamik'), 'fit')
  assert.ok(play.match(reply))
  assert.ok(play.changing && !s.deck.swap)
  run(.1)
  const clips = guest.heard.filter(k => k === 'clip').length
  assert.ok(play.match(writeDeck(host.s.deck, 'fit')))
  assert.equal(guest.heard.filter(k => k === 'clip').length, clips)
  assert.equal(bag.portions('dinamik'), 1)
  assert.equal(bag.portions('tape-guitar'), 1)
})

test('a friend hears it stop in a bag, and sees no hands busy with it', () => {
  const { people: [host, guest], run } = walk(2)
  guest.bag.buyFood('tape-waltz')
  guest.look(handle(home))
  guest.play.use()
  run(.1)
  guest.stand(500, 40, { x: 500, y: floor, z: 0 })
  guest.hold(null)
  run(.2)
  guest.play.toggle()
  run(.3)
  assert.ok(playing(host.s.deck) && playing(guest.s.deck))
  guest.play.change(1)
  run(1.5)
  assert.equal(tapeIds[host.s.deck.tape], 'tape-waltz')
  assert.equal(host.play.held({ slot: 1, x: 500, y: floor, z: 40, yaw: guest.s.yaw, food: undefined, tapes: false }), null)
  guest.play.toggle()
  run(.3)
  assert.ok(!playing(host.s.deck) && !playing(guest.s.deck))
  same(host, guest)
})

test('there is one player on a walk: a guest carries it to the beach and everybody hears it', () => {
  const { people: [host, guest], run } = walk(2)
  guest.bag.buyFood('tape-waltz')
  guest.look(handle(home))
  host.look(handle(home), [4.5, 2])
  assert.equal(guest.play.use(), 'take')
  assert.ok(!guest.play.mine(), 'only once the host agrees')
  run(.05)
  assert.ok(guest.play.mine() && guest.s.food === deckId && !host.play.mine() && host.s.deck.by === 1)
  assert.equal(host.play.target()?.act, undefined, 'it is in the hands of somebody else')
  guest.stand(500, 40, { x: 500, y: floor, z: 0 })
  run(.2)
  assert.equal(guest.play.flip(1), 'choose')
  run(.4)
  // The host sees it held up in front of the friend, in both hands.
  const pose = { slot: 1, x: 500, y: floor, z: 40, yaw: guest.s.yaw, food: deckId, tapes: true }
  assert.ok(host.play.held(pose).y > floor + .8 && host.play.hands(pose).length === 2)
  assert.equal(host.play.hands({ ...pose, tapes: false }), null)
  assert.equal(guest.play.press(), 'swap')
  run(swapping + 5)
  same(host, guest)
  assert.ok(playing(host.s.deck) && host.s.deck.tape === 1)
  assert.equal(guest.play.put(), 'put')
  run(.1)
  same(host, guest)
  // Whoever comes along may take it over.
  host.stand(host.s.deck.x + 1.2 * sin(host.s.deck.a), host.s.deck.z + 1.2 * cos(host.s.deck.a), handle(host.s.deck))
  assert.equal(host.play.use(), 'take')
  run(1)
  same(host, guest)
  assert.ok(host.play.mine() && !guest.bag.portions(deckId))
  // Or it is handed over.
  guest.stand(host.s.x + 1, host.s.z, { x: host.s.x, y: floor + 1, z: host.s.z })
  assert.equal(host.play.give(1), 'give')
  assert.ok(guest.play.mine() && guest.bag.portions(deckId) && !host.bag.portions(deckId))
  assert.equal(guest.told.at(-1), 'given')
})

// Somebody whose arm throws the player as well.
function arm(me) {
  const { s, bag, player, hold, play } = me, heard = []
  Object.assign(player, { velocity: () => ({ x: 0, z: 0 }), wallAt: () => false, roofTop: () => -Infinity })
  const toss = tossPlay({ s, player, bag, hold, drops: () => new Map(), sound: kind => heard.push(kind), random: () => .4,
    deck: { ready: () => play.throwable(), fling: at => play.fling(at), put: () => play.put() } })
  return { toss, heard, throwIt(held) {
    toss.press()
    for (let t = 0; t < held; t += .05) toss.step(.05)
    return toss.release()
  } }
}

test('a longer press throws the player, and it lands playing where everybody can take it', () => {
  const { people: [host, guest], run } = walk(2)
  for (const p of [guest, host]) {
    const other = p === host ? guest : host, hand = arm(p)
    p.look(handle(p.s.deck.home ? home : p.s.deck))
    if (!p.s.deck.home) p.stand(p.s.deck.x + 1.2 * sin(p.s.deck.a), p.s.deck.z + 1.2 * cos(p.s.deck.a), handle(p.s.deck))
    assert.equal(p.play.use(), 'take')
    run(1)
    if (!playing(p.s.deck)) p.play.toggle()
    run(.2)
    assert.ok(p.play.mine() && playing(p.s.deck))
    p.stand(500, 40, { x: 500, y: floor, z: 0 })
    p.s.pitch = 0
    run(.2)
    other.stand(503, 36, { x: 500, y: floor, z: 30 })
    assert.equal(hand.throwIt(.9), deckId)
    run(.1)
    assert.equal(p.s.deck.by, null)
    assert.ok(hypot(p.s.deck.x - 500, p.s.deck.z - 40) > 3, 'it flies some way')
    assert.ok(host.s.deck.flight && guest.s.deck.flight, 'both see it in the air')
    same(host, guest)
    p.s.fling = Infinity
    run(2)
    assert.ok(!host.s.deck.flight && !guest.s.deck.flight)
    assert.ok(host.heard.includes('stand') && guest.heard.includes('stand'))
    assert.ok(playing(host.s.deck), 'and it does not miss a note')
    assert.ok(!p.play.mine() && !p.bag.portions(deckId) && p.s.food === null)
    same(host, guest)
  }
})

test('a tap puts the player down, and it stays in the hand while something is done to it', () => {
  const me = person(), { s, play, look, run, bag } = me, hand = arm(me)
  look(handle(home))
  play.use()
  run(1)
  bag.buyFood('tape-waltz')
  assert.equal(play.flip(1), 'choose')
  assert.ok(!play.throwable() && !play.fling({ x: 1, y: floor, z: 1, a: 0 }))
  play.press()
  run(swapping + 5)
  assert.ok(play.throwable())
  me.stand(300, 300, { x: 300, y: floor, z: 290 })
  assert.equal(hand.throwIt(.05), 'put')
  assert.ok(hypot(s.deck.x - 300, s.deck.z - 300) < 1.7 && !s.deck.flight)
})

test('thrown into the lake it is back on its desk, dry', () => {
  const { people: [host, guest], run } = walk(2, { pond: () => ({ level: floor + .4 }) })
  for (const p of [host, guest]) {
    const hand = arm(p)
    p.look(handle(home))
    assert.equal(p.play.use(), 'take')
    run(1)
    p.stand(500, 40, { x: 500, y: floor, z: 0 })
    run(.1)
    assert.equal(hand.throwIt(.9), deckId)
    assert.ok(hand.heard.includes('splash'))
    run(.2)
    assert.ok(host.s.deck.home && !host.s.deck.flight)
    same(host, guest)
    p.s.fling = Infinity
    run(.2)
    assert.ok(!p.bag.portions(deckId))
  }
})

test('a host that does not answer a throw leaves the player with its carrier', () => {
  const { people: [host, guest], run } = walk(2), refuse = host.play.requested
  guest.look(handle(home))
  guest.play.use()
  run(1)
  guest.stand(500, 40, { x: 500, y: floor, z: 0 })
  run(.1)
  host.play.requested = (text, ...more) => !text.startsWith('put') && refuse(text, ...more)
  assert.ok(guest.play.fling({ x: 500, y: floor, z: 30, a: 0 }))
  run(2)
  assert.ok(guest.play.mine() && guest.bag.portions(deckId) && host.s.deck.by === 1)
  host.play.requested = refuse
  const pose = { x: 500, y: floor, z: 40 }
  for (const text of ['put g50000,0,-5000,0', 'put g90000,0,3000,0']) assert.ok(!refuse(text, pose, 1), 'nobody throws that far')
  assert.ok(guest.play.throwable())
})

test('two hands at the same time get one player, and nobody takes it from far away', () => {
  const { people: [host, a, b], run } = walk(3)
  for (const p of [a, b]) p.look(handle(home))
  assert.equal(a.play.use(), 'take')
  assert.equal(b.play.use(), 'take')
  run(2)
  assert.ok(a.play.mine() && !b.play.mine() && !b.bag.portions(deckId) && b.s.food === null)
  const pose = { x: a.s.x, y: floor, z: a.s.z }
  for (const [text, at, by] of [['stop', pose, 2], ['put home', pose, 2], ['swap 3', pose, 2], ['give 2', pose, 2], ['take', pose, 2], ['eject', pose, 1], ['give 7', pose, 1]]) assert.ok(!host.play.requested(text, at, by), text)
  a.stand(200, 200, { x: 200, y: floor, z: 190 })
  run(.1)
  a.play.put()
  run(.1)
  assert.ok(!host.play.requested('take', { x: 200, y: floor + 3, z: 199 }, 2), 'not from another floor')
  assert.ok(!host.play.requested('take', { x: 210, y: floor, z: 199 }, 2))
  assert.ok(!host.play.requested('put g99999,0,0,0', pose, 1))
})

test('whoever joins later hears the same place on the tape, and a refresh changes nothing', () => {
  const party = walk(2), { people, run, join } = party, [host, guest] = people
  guest.bag.buyFood('tape-waltz')
  guest.look(handle(home))
  guest.play.use()
  run(.1)
  guest.play.flip(1)
  guest.play.press()
  run(swapping + 20)
  // A late one gets the whole row, in the middle of the tape and while it is carried.
  const late = join(2)
  assert.ok(late.play.match(host.play.row()))
  run(.1)
  same(host, late)
  assert.ok(playing(late.s.deck) && late.s.deck.by === 1 && !late.play.mine())
  // The host's page is loaded anew and reads the row that it had kept. The friend who has the player
  // walks on, and is only back on the line after a few seconds.
  const row = host.play.row(), again = join(0)
  Object.assign(again.s, { x: host.s.x, z: host.s.z })
  party.lost.add(1)
  assert.ok(again.play.match(row))
  again.run(6)
  assert.equal(again.s.deck.by, 1, 'it is not left anywhere meanwhile')
  guest.stand(guest.s.x + 12, guest.s.z, { x: 0, y: 0, z: 0 })
  guest.run(6)
  party.lost.delete(1)
  party.run(.1)
  same(again, guest)
  assert.ok(playing(again.s.deck) && again.s.deck.by === 1, 'and the friend goes on carrying it')
  // The one who carries it does: it stands there for a moment, and is in the hand again.
  party.lost.add(1)
  again.run(.1)
  assert.ok(again.s.deck.by === null && playing(again.s.deck) && near(again.s.deck.x, guest.s.x))
  party.lost.delete(1)
  const back = join(1)
  Object.assign(back.s, { x: guest.s.x, z: guest.s.z })
  back.play.match(row)
  back.play.match(again.play.row())
  party.run(.2)
  assert.ok(back.play.mine() && back.s.food === deckId && again.s.deck.by === 1)
  same(again, back)
})

test('when somebody leaves it stands where they were, and a new leader carries on', () => {
  const party = walk(3), { people: [host, a, b], run, lost } = party
  a.look(handle(home))
  a.play.use()
  run(.1)
  a.play.press()
  a.stand(700, 300, { x: 700, y: floor, z: 290 })
  run(2)
  lost.add(1)
  run(.1)
  assert.ok(host.s.deck.by === null && playing(host.s.deck) && near(host.s.deck.x, 700) && near(host.s.deck.y, floor))
  same(host, b)
  // Now the host has it and goes, and b leads with the number 2.
  host.stand(host.s.deck.x + 1, host.s.deck.z, handle(host.s.deck))
  host.play.use()
  run(1)
  const heir = person({ slot: () => 2, friends: () => [], guest: () => false })
  Object.assign(heir.s, { x: 690, z: 300 })
  heir.play.match(host.play.row())
  Object.assign(heir.s.deck, { x: 701, z: 300, low: floor })
  heir.play.adopt(0)
  heir.run(.1)
  assert.ok(heir.s.deck.by === null && playing(heir.s.deck) && near(heir.s.deck.x, 701))
  assert.ok(near(heir.s.deck.at, host.s.deck.at, .3))
  heir.stand(701, 301.2, handle(heir.s.deck))
  assert.equal(heir.play.use(), 'take')
  assert.ok(heir.play.mine())
})

test('on a slow page the tape keeps up with the clock', () => {
  let now = 0
  const s = { mode: 'walk', yaw: 0, pitch: 0, stairStep: flatStep, season: 1, x: 0, z: 0, food: null }
  const play = tapePlay({ s, offBy: () => 9, clock: () => now })
  s.deck.on = true
  // Three frames a second, of which the game counts a tenth of a second each.
  for (let i = 0; i < 90; i++) play.step(.1, now += 333)
  assert.ok(near(s.deck.at, 30, .15), String(s.deck.at))
  // Frames that come a little early or late change nothing.
  for (let i = 0; i < 600; i++) { now += 16 + 9 * (i % 2 ? 1 : -1); play.step(.016, now) }
  assert.ok(near(s.deck.at, 39.6, .2), String(s.deck.at))
  // A host in the background makes up for a second in ten steps.
  for (let i = 0; i < 10; i++) play.step(.1, now += 100)
  assert.ok(near(s.deck.at, 40.6, .2), String(s.deck.at))
})

test('whoever does not come back leaves it where they were last seen', () => {
  for (const pond of [undefined, () => ({ level: floor + .5 })]) {
    const { people: [host, guest], run } = walk(2)
    guest.look(handle(home))
    guest.play.use()
    run(.1)
    guest.stand(400, 90, { x: 400, y: floor, z: 0 })
    run(1)
    const back = person({ slot: () => 0, friends: () => [], guest: () => false, pond })
    back.play.match(host.play.row())
    back.run(19)
    assert.equal(back.s.deck.by, 1)
    back.run(2)
    assert.equal(back.s.deck.by, null)
    if (pond) assert.ok(back.s.deck.home, 'nobody finds it in the lake')
    else assert.ok(near(back.s.deck.x, 400) && near(back.s.deck.z, 90) && near(back.s.deck.y, floor))
  }
})

test('after a refresh it is in the hand again, alone too', () => {
  const me = person()
  me.look(handle(home))
  me.play.use()
  me.play.press()
  me.run(5)
  const again = person()
  Object.assign(again.s, { x: me.s.x, z: me.s.z })
  again.play.match(me.play.row())
  again.run(.1)
  assert.ok(again.play.mine() && again.s.food === deckId && playing(again.s.deck) && again.s.deck.at > 4.5)
})

test('a sleeping page catches up, and an answer that never comes does no harm', () => {
  const { people: [host] } = walk(1)
  host.look(handle(home))
  host.play.use()
  host.play.press()
  host.run(2)
  host.skip(20000)
  assert.ok(host.play.requested('give 0', { x: 0, y: 0, z: 0 }, 1) === false)
  assert.ok(near(host.s.deck.at, 22, .3))
  const lonely = person({ guest: () => true, ask: () => true, slot: () => 1 })
  lonely.look(handle(home))
  assert.equal(lonely.play.use(), 'take')
  assert.equal(lonely.play.target(), undefined, 'one press is enough')
  lonely.run(2)
  assert.ok(!lonely.play.mine() && lonely.play.target()?.act === 'take')
})

test('the state survives the wire, and nonsense does not', () => {
  const stands = { ...fresh(), tape: 7, on: true, at: 61.24, home: false, x: -823.12, y: 44.5, z: -1540.07, a: 1.25 }
  const back = readDeck(writeDeck(stands)).deck
  for (const key of ['tape', 'on', 'home', 'by']) assert.equal(back[key], stands[key])
  for (const key of ['at', 'x', 'y', 'z', 'a']) assert.ok(near(back[key], stands[key], .051), key)
  const busy = readDeck(writeDeck({ ...stands, by: 3, swap: 1.4, at: 0 }, 'swap'))
  assert.ok(busy.act === 'swap' && busy.deck.by === 3 && near(busy.deck.swap, 1.4, .051))
  const held = readDeck(writeDeck({ ...stands, by: 2, low: 43.6 })).deck
  assert.ok(held.by === 2 && near(held.low, 43.6) && near(held.x, stands.x))
  assert.ok(readDeck(writeDeck(fresh())).deck.home)
  for (const bad of [undefined, 7, '', '99 1 0', '0 2 0', '0 1 9999', '0 1 10 dance', '0 1', '0 1 10 b99', '0 1 10 b1g2', '0 1 10 g1,2', '0 1 10 gx,1,1,1']) assert.equal(readDeck(bad), undefined, String(bad))
  const at = { home: false, x: 12.3, y: 4.5, z: -6.7, a: .5 }
  for (const [act, what] of [['play'], ['take'], ['give', 4], ['swap', 5], ['put', at], ['put', { home: true, ...home }]]) {
    const deed = readDeed(writeDeed(act, what))
    assert.equal(deed.act, act)
    if (typeof what === 'number') assert.equal(deed.what, what)
  }
  for (const bad of [undefined, '', 'left', 'swap', 'swap 99', 'give x', 'put', 'put here', 'open']) assert.ok(!readDeed(bad), String(bad))
})

// ----- The music -----
test('both pieces keep their place on the shared tape, even on a late arrival', () => {
  for (const { file, seconds } of Object.values(recordings)) {
    const cut = 100 - seconds, first = { duration: cut }, second = { duration: seconds + .024 }
    for (const start of [0, 100, 200]) {
      for (const [time, expected, offset] of [[0, first, 0], [cut - .01, first, cut - .01],
        [cut + .01, second, .01], [72, second, 72 - cut], [99.99, second, seconds - .01]]) {
        const head = tapePosition(start + time, first, second)
        assert.equal(head.buffer, expected, file)
        assert.ok(near(head.offset, offset, .0001), file)
      }
    }
    assert.deepEqual(tapePosition(72, first), { buffer: first, offset: 72 - cut })
    assert.deepEqual(tapePosition(172, undefined, second, { seconds }), { buffer: second, offset: 72 - cut })
    assert.ok(!tapePosition(5, undefined, second, { seconds }).buffer)
  }
})

test('only the chosen recordings load, and a short one can be retried independently', async () => {
  const { waltz, dance } = recordings, requests = []
  const sounds = walkFoley(async file => {
    requests.push(file)
    return { file, duration: requests.length === 1 ? 40 : 50 }
  })
  sounds.prepareMusic(waltz)
  sounds.prepareMusic(waltz)
  assert.equal(sounds.music(waltz), undefined)
  sounds.prepareMusic(dance)
  await new Promise(setImmediate)
  assert.equal(sounds.music(waltz), null)
  assert.equal(sounds.music(dance).file, 'tape-dance')
  sounds.retryMissing()
  sounds.prepareMusic(dance)
  sounds.prepareMusic(waltz)
  await Promise.resolve()
  assert.equal(sounds.music(waltz).file, 'tape-waltz')
  assert.deepEqual(requests, ['tape-waltz', 'tape-dance', 'tape-waltz'])
})

test('only the two most recent recordings stay decoded, including when requests finish out of order', async () => {
  const { waltz, dance, cat, moon } = recordings
  let finish
  const sounds = walkFoley(file => file === waltz.file ? new Promise(resolve => { finish = resolve })
    : Promise.resolve({ file, duration: 55 }))
  sounds.prepareMusic(waltz)
  sounds.prepareMusic(dance)
  sounds.prepareMusic(cat)
  finish({ file: waltz.file, duration: 44 })
  await Promise.resolve()
  assert.ok(!sounds.music(waltz))
  const playing = sounds.music(dance)
  assert.equal(playing.file, dance.file)
  sounds.prepareMusic(dance)
  sounds.prepareMusic(moon)
  await Promise.resolve()
  assert.ok(!sounds.music(cat))
  assert.equal(sounds.music(dance), playing)
  assert.equal(sounds.music(moon).file, moon.file)
  sounds.prepareMusic(cat)
  await Promise.resolve()
  assert.equal(sounds.music(cat).file, cat.file)
})

test('the music is quiet, clean, in time and goes round without a click', () => {
  assert.equal(tunes.length, cassettes.length)
  assert.deepEqual(Object.keys(recordings), tunes)
  assert.equal(new Set(Object.values(recordings).map(r => r.file)).size, tunes.length)
  assert.deepEqual(Object.keys(hidden).length, secretTapes.length)
  for (const [i, name] of tunes.entries()) {
    const run = musicWave(i, hidden)
    // Keep even the denser arrangements in small batches. CPU time per
    // step is measured separately by test:timing on an idle machine.
    let next = run.next(), pauses = 0
    while (!next.done) {
      pauses++
      next = run.next()
    }
    const wave = next.value, seconds = wave.length / musicRate
    assert.ok(pauses >= 8 * seconds, `${name} only paused ${pauses} times`)
    assert.ok(near(seconds + recordings[name].seconds, pairDuration, 1 / musicRate), name)
    let sum = 0, peak = 0, mean = 0
    for (const v of wave) { sum += v * v; mean += v; peak = max(peak, abs(v)) }
    assert.ok(seconds > 45 && seconds < 60, name)
    assert.ok(peak < .7 && peak > .3, name + peak)
    assert.ok(abs(mean / wave.length) < 1e-3, name)
    assert.ok(abs(Math.sqrt(sum / wave.length) - .115) < .01, name)
    // The step over the seam is like any other.
    let step = 0
    for (let k = 1; k < 24000; k++) step = max(step, abs(wave[k] - wave[k - 1]))
    assert.ok(abs(wave[0] - wave.at(-1)) <= step * 1.5 + .01, name)
  }
})

test('it is heard best beside it, dully from other rooms, and fades along the beach', () => {
  const desk = fresh(), at = (x, d, step = flatStep) => deckHeard({ ...spot([x, d]), stairStep: step }, desk)
  const by = at(4.75, 1.9), hall = at(4.8, .3), lounge = at(1.4, 5), kitchen = at(1.5, -4.4)
  assert.ok(by.level > hall.level && hall.level > lounge.level && lounge.level > 0 && kitchen.level < .02)
  assert.ok(by.tone > hall.tone && hall.tone > kitchen.tone && by.level < .3)
  assert.ok(at(20, 1.9).level < .012, 'hardly at all outside the house')
  const out = { ...fresh(), home: false, x: -823, y: 44.4, z: -1520 }, heard = far => deckHeard({ x: -823 + far, z: -1520, stairStep: 0 }, out)
  let before = heard(1)
  assert.ok(before.level > .2 && before.level < .35)
  for (const far of [4, 9, 20, 40, 60]) {
    const now = heard(far)
    assert.ok(now.level < before.level && now.tone < before.tone && now.level > 0, String(far))
    before = now
  }
  assert.ok(heard(25).level > .008 && heard(outOfHearing + 1).level === 0)
  // Through a wall it is dull, whichever side one is on.
  const wall = deckHeard({ x: -820, z: -1520, stairStep: 0 }, out, x => x > -821 ? 'hut' : null)
  assert.ok(wall.level < .4 * heard(3).level && wall.tone < 1200)
})

// ----- The hidden cassettes -----
test('six cassettes are hidden, each with a tune, a name and a place in the badge', () => {
  assert.equal(secretTapes.length, 6)
  assert.deepEqual(tapeSpots.map(it => it.id), secretTapes)
  assert.equal(goals.tapes, 6)
  assert.ok(badges.tapes)
  // The numbers in the list of food are what friends are sent, so new things only come at its end.
  const first = foodIds.indexOf(deckId)
  assert.deepEqual(foodIds.slice(first, first + 1 + tapeIds.length), [deckId, ...tapeIds])
  for (const id of tapeIds) assert.ok(food(id).name.every(Boolean) && food(id).ask.every(Boolean) && cassettes[tapeNumber(id)].title.every(Boolean))
  for (const [i, a] of tapeSpots.entries()) {
    for (const b of tapeSpots.slice(i + 1)) assert.ok(hypot(a.x - b.x, a.z - b.z) > 150, `${a.id} and ${b.id}`)
    for (const [x, z] of hides) assert.ok(hypot(a.x - x, a.z - z) > 6, a.id)
  }
})

test('a hidden cassette is found once by every walker, and is home again on the next visit', () => {
  const bag = pocket(() => {}, () => memory(), null), s = { mode: 'walk', season: 1, pitch: 0, yaw: 0 }, player = { surface: () => 0 }
  const finds = lostPlay({ s, player, bag, ground: () => 0, hidden: tapeSpots.map(it => ({ ...it, y: undefined, up: 0 })) }), it = tapeSpots[0]
  Object.assign(s, { x: it.x, z: it.z + .3 })
  assert.equal(finds.target()?.id, it.id)
  bag.note('tapes', it.id)
  assert.equal(finds.target(), undefined)
  assert.ok(finds.gone(it.id, it) && !finds.gone(tapeSpots[1].id, tapeSpots[1]))
})

// Whether somebody who stands somewhere can walk to where the hand reaches the cassette.
function reached(player, s, spot, y, from, { step = .4, most = 40, level = () => player.surface(s.x, s.z) } = {}) {
  const name = (i, j) => i + ' ' + j, seen = new Set([name(0, 0)]), queue = [[0, 0]], start = [...from]
  const at = (i, j) => [start[0] + i * step, start[1] + j * step]
  const up = (u, v) => player.surface(u, v)
  while (queue.length) {
    const [i, j] = queue.shift(), [x, z] = at(i, j), here = up(x, z)
    if (hypot(x - spot.x, z - spot.z) < 1.9 && abs(y - here) < 1.55) return true
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      const [a, b] = at(u, v)
      if (seen.has(name(u, v)) || hypot(u, v) * step > most || player.blockedAt(a, b, here + .5) || abs(up(a, b) - here) > .45) continue
      seen.add(name(u, v))
      queue.push([u, v])
    }
  }
  return false
}

test('those on the ground and in rooms lie in the open, and one can walk up to them', async () => {
  const { floor: land, terrain, visitor, water, trees } = await import('./land.mjs')
  const [rock, train, fire, , shelf] = tapeSpots
  const heightOf = it => it.y ? it.y(terrain) : land(it.x, it.z) + it.up
  for (const it of [rock, fire]) {
    // From twenty metres away on some side.
    const y = heightOf(it), ways = Array.from({ length: 12 }, (_, k) => [it.x + 20 * sin(k * Math.PI / 6), it.z + 20 * cos(k * Math.PI / 6)])
    const { s, player } = visitor(...ways[0])
    assert.ok(!player.waterAt(it.x, it.z), it.id)
    assert.ok(ways.filter(from => !player.blockedAt(...from, player.surface(...from) + .5) && reached(player, s, it, y, from)).length > 3, `${it.id} cannot be reached`)
  }
  // The view opens below the rock.
  assert.ok(Array.from({ length: 16 }, (_, k) => land(rock.x + 4 * sin(k * Math.PI / 8), rock.z + 4 * cos(k * Math.PI / 8))).some(y => y < heightOf(rock) - 3))
  // Along the train from an open door, and into the old substation from inside its door.
  const entry = railPoint(coaches[1].doors.find(d => d.open).u, express.w), ride = { surface: () => datum + deck, blockedAt: trainBlocked }
  assert.ok(reached(ride, {}, train, heightOf(train), entry, { step: .15 }), 'the train')
  const inside = powerHouse.point(7.6, 1.2), house = visitor(...inside)
  assert.ok(reached(house.player, house.s, shelf, heightOf(shelf), inside, { step: .3 }), 'the substation')
})

// The climb to the two high cassettes is checked with the whole town in test_ladders.mjs.
test('the player stands on what lies about, and comes down with it', () => {
  const thickness = sizeOf('chips-crab').high
  const solid = solidThings(), box = (k, x, y, z) => ({ ...solid.box(k, { x, y, z, a: 0 }), of: { age: 1, time: 0 } })
  const me = person({ pile: () => solid }), { s, play } = me
  me.look(handle(home))
  play.use()
  solid.add(1, box('chips-crab', 40, floor, 59))
  solid.add(2, box('chips-crab', 40, floor + thickness, 59))
  me.stand(40, 60, { x: 40, y: floor + 2 * thickness, z: 59 })
  me.run(.2)
  assert.equal(play.put(), 'put')
  assert.ok(near(s.deck.x, 40) && near(s.deck.z, 59) && near(s.deck.y, floor + 2 * thickness, .001), 'on top of both')
  me.run(1)
  assert.ok(near(s.deck.y, floor + 2 * thickness, .001) && s.deck.by === null)
  // The lower one is taken away, and the upper one has come down.
  solid.remove(1)
  solid.remove(2)
  solid.add(3, box('chips-crab', 40, floor, 59))
  me.run(.2)
  assert.ok(near(s.deck.y, floor + thickness, .001) && s.deck.by === null, String(s.deck.y - floor))
  solid.remove(3)
  me.run(.2)
  assert.ok(near(s.deck.y, floor, .001) && near(s.deck.x, 40), String(s.deck.y - floor))
})

// ----- Parts, in the story -----
playGame('tuesday')
test('only a reachable deck offers its other controls and a choice names the current fitting', () => {
  const me = person(), { s, bag, play } = me
  for (const id of ['ferrit', 'dinamik', 'lampa', 'alenka']) bag.buyFood(id)
  me.hold('alenka')
  me.look(speaker(home))
  const find = () => tapeOffer(play.options(() => true), s.deck)
  const controls = find()
  assert.equal(controls.intent, 'play')
  assert.deepEqual(play.options(() => false), [play.target()])
  const fit = controls.more.find(o => o.intent === 'fit-ferrit')
  assert.ok(fit && controls.more.some(o => o.intent === 'take'))
  assert.ok(!controls.more.some(o => o.intent === 'fit-lampa'))
  assert.equal(s.food, 'alenka')
  me.look(handle(home))
  assert.equal(resolveChoice(find(), fit).what.piece, 'ferrit')
  s.deck.fit = 2
  assert.equal(resolveChoice(find(), fit), undefined, 'a different part would be removed')
  const replace = find().more.find(o => o.intent === 'fit-ferrit')
  assert.match(tapeLabel(replace.what, s.deck.fit, true)[0], /→/)
  bag.eatFood('ferrit')
  assert.equal(resolveChoice(find(), replace), undefined)
  assert.equal(play.use(replace.what), 'refused')
  assert.equal(s.food, 'alenka')
  assert.equal(s.deck.by, null)
  me.look(caseSpots.find(at => !play.taken(at.tape)))
  assert.equal(find().what.act, 'tape')
  assert.ok(!find().more)
  s.stairStep = 0
  assert.equal(find(), undefined)
})

test('fitting from a pocket draws the deck for the change and puts it back again', () => {
  const me = person(), { s, bag, play } = me
  bag.buyFood('dinamik')
  me.look(speaker(home))
  const options = play.options(() => true)
  const part = options.find(o => o.act === 'fit')
  assert.equal(part.piece, 'dinamik')
  assert.equal(play.use(part), 'take')
  assert.ok(play.changing && s.tapes.stage === 'fit' && s.food === deckId)
  assert.equal(bag.portions('dinamik'), 0)
  me.run(3)
  assert.ok(!play.changing && s.deck.home && s.deck.by === null)
  assert.equal(s.deck.fit, 2)
  assert.equal(s.food, null)
})

test('a guest who no longer owns a fitting returns the shared deck unchanged', () => {
  const { people: [host, guest], run } = walk(2)
  guest.bag.buyFood('ferrit')
  guest.look(speaker(home))
  const fit = guest.play.options(() => true).find(o => o.piece === 'ferrit')
  assert.equal(guest.play.use(fit), 'take')
  assert.ok(guest.play.changing)
  guest.bag.eatFood('ferrit')
  run(1)
  same(host, guest)
  assert.equal(host.s.deck.fit, null)
  assert.equal(host.s.deck.by, null)
  assert.ok(host.s.deck.home && !guest.play.changing)
  assert.equal(guest.bag.portions('ferrit'), 0)
})

test('a loose speaker needs room, but it can share the pocket with another part', () => {
  const me = person({ tops: [[home.x, home.z, .3, home.y]] }), { s, bag, play } = me
  bag.buyFood('dinamik')
  me.look(handle(home))
  play.use()
  assert.equal(play.refit('dinamik'), 'fit')
  for (const id of foodIds.slice(0, 20)) bag.buyFood(id)
  assert.equal(inPockets(s, bag).length, 20)
  assert.equal(play.refit(), 'refused')
  assert.ok(!bag.portions('dinamik') && play.status().fit === 'dinamik')
  me.look(home)
  assert.equal(play.put(), 'put')
  me.look(part(home, -.1, .2))
  assert.equal(play.target().act, 'unfit')
  assert.equal(play.use(), 'refused')
  assert.ok(s.deck.home && !play.mine())
  bag.eatFood(foodIds[0], bag.portions(foodIds[0]))
  bag.buyFood('lampa')
  assert.equal(play.use(), 'take')
  me.run(2)
  assert.equal(inPockets(s, bag).length, 20)
  assert.ok(bag.portions('dinamik') && bag.portions('lampa') && play.status().fit === null)
})

test('a guest reserves the last packet for the part until the host replies', () => {
  const { people: [, guest], run } = walk(2)
  const { bag, play } = guest
  guest.look(handle(home))
  play.use()
  run(.1)
  assert.equal(foodCount(bag), 0, 'the shared player is on loan')
  bag.buyFood('dinamik', roomFor)
  assert.equal(play.refit('dinamik'), 'fit')
  run(.1)
  bag.buyFood('dinamik')
  assert.equal(play.refit(), 'refused')
  bag.eatFood('dinamik')
  assert.equal(play.refit(), 'unfit')
  guest.run(2)
  assert.equal(bag.incoming.get('dinamik'), 1)
  assert.ok(!fitsFood(bag, 'dinamik'))
  run(.1)
  assert.ok(!bag.incoming.has('dinamik'))
  assert.equal(bag.portions('dinamik'), roomFor)
  assert.equal(person({ store: guest.store }).bag.portions('dinamik'), roomFor)
})

test('a refused removal or host change frees the reserved radio pocket', () => {
  for (const end of ['refused', 'adopt', 'fresh']) {
    const { people: [, guest], run } = walk(2)
    const { s, bag, play } = guest
    guest.look(handle(home))
    play.use()
    run(.1)
    bag.buyFood('dinamik')
    play.refit('dinamik')
    run(.1)
    for (const id of foodIds.slice(0, 19)) bag.buyFood(id)
    assert.equal(play.refit(), 'unfit')
    assert.ok(!fits(s, bag, foodIds[19]))
    if (end === 'refused') {
      assert.ok(play.match('no'))
      assert.ok(play.handy() && play.status().fit === 'dinamik')
    } else if (end === 'adopt') play.adopt(0)
    else play.fresh()
    assert.ok(!bag.portions('dinamik') && !bag.incoming.size && fits(s, bag, foodIds[19]))
  }
})

test('a part goes into the player on the desk in both hands, and another one takes its place', () => {
  const me = person({ places: () => ({ call: [{ x: 0, z: 0 }] }) }), { s, bag, play } = me
  for (const id of ['ferrit', 'katushka', 'lampa']) bag.buyFood(id)
  me.look(speaker(home))
  me.hold('lampa')
  assert.equal(play.target().act, 'fit')
  assert.equal(play.use(), 'refused')
  assert.ok(s.food === 'lampa' && bag.portions('lampa') && s.deck.home && s.deck.fit === null, 'what does not fit stays in the hand')
  me.hold('ferrit')
  assert.equal(play.use(), 'take')
  assert.ok(s.tapes.stage === 'fit' && s.food === deckId && s.deck.fit === 0 && !bag.portions('ferrit'))
  assert.equal(play.target().act, 'wait')
  me.run(1)
  assert.equal(me.heard.filter(kind => kind === 'clip').length, 1)
  me.run(1)
  assert.ok(!s.tapes && s.deck.home && s.deck.by === null && s.deck.fit === 0 && s.food === null, 'back on the desk')
  // The coil instead. The aerial is in the bag again.
  me.hold('katushka')
  assert.equal(play.use(), 'take')
  assert.ok(s.deck.fit === 1 && bag.portions('ferrit') === 1 && !bag.portions('katushka'))
  me.run(3)
  assert.ok(s.deck.home && !s.tapes)
  // It comes out with the hand empty.
  me.look(part(home, -0.1, 0.2))
  assert.equal(play.target().act, 'unfit')
  play.use()
  me.run(2)
  assert.ok(s.deck.fit === null && s.deck.home && bag.portions('katushka') === 1)
})
test('a click puts a part into the player in the bag, the inventory does it without a look, and a morning leaves it in', () => {
  const me = person({ places: () => ({ call: [{ x: 40, z: 0 }] }) }), { s, bag, play } = me
  for (const id of ['ferrit', 'dinamik', 'lampa']) bag.buyFood(id)
  me.look(handle(home))
  play.use()
  me.stand(40, 60, { x: 40, y: floor, z: 0 })
  play.press()
  me.run(.2)
  assert.ok(s.deck.on)
  me.hold('lampa')
  assert.equal(play.press(), 'refused')
  assert.equal(s.food, 'lampa')
  me.hold('ferrit')
  assert.equal(play.press(), 'fit')
  assert.ok(s.food === deckId && !s.deck.on && s.tapes.stage === 'fit')
  me.run(2)
  assert.ok(!s.tapes && s.deck.by === 0, 'it stays in the hand')
  const ahead = s.deck.air.call
  assert.ok(ahead > .5)
  s.yaw += Math.PI
  me.run(.1)
  assert.ok(s.deck.air.call < ahead / 4)
  for (const lit of [.2, 0]) {
    s.dutyLine = { lit }
    me.run(.05)
    assert.equal(s.deck.air.line, +(lit > 0))
  }
  delete s.dutyLine
  // A tape is louder than whatever is in the air.
  play.press()
  me.run(.1)
  assert.equal(s.deck.air, null)
  assert.equal(play.refit('dinamik'), 'fit')
  assert.ok(!s.tapes && s.deck.on && bag.portions('ferrit') === 1)
  assert.equal(play.refit('lampa'), 'refused')
  assert.equal(play.refit(), 'unfit')
  assert.equal(play.refit(), undefined)
  assert.ok(s.deck.fit === null && bag.portions('dinamik') === 1)
  play.refit('ferrit')
  play.fresh()
  assert.ok(s.deck.home && s.deck.fit === 0 && !bag.portions(deckId), 'the player is on its desk again, and still a receiver')
})

function strappedSave(neural = true) {
  const store = memory()
  store.setItem(ownKey('pocket.v1'), JSON.stringify({ neural, pack: true }))
  return store
}
const distant = () => ({ call: [{ x: 40, z: -800 }] })

function equipAerial(me, run = me.run) {
  me.look(handle(home))
  me.play.use()
  run(.1)
  me.bag.buyFood('ferrit')
  assert.equal(me.play.refit('ferrit'), 'fit')
  run(.1)
}

test('on a strap the receiver has handheld range and volume with free hands, even after a tape change', () => {
  const me = person({ places: distant, store: strappedSave() }), { s, bag, play, hold, run } = me
  equipAerial(me)
  me.stand(40, 60, { x: 40, y: floor, z: 0 })
  run(.1)
  const fromHand = s.deck.air.call, volume = deckHeard(s, s.deck)
  assert.ok(fromHand > 0 && fromHand < .5)
  hold(null)
  run(.1)
  assert.equal(s.deck.air.call, 0)
  assert.ok(deckHeard(s, s.deck).level < volume.level)
  assert.ok(bag.attachReceiver(s.deck.fit))
  run(.1)
  assert.equal(s.deck.air.call, fromHand)
  assert.ok(play.receiver() && s.deck.receiver && play.status().receiver)
  assert.equal(s.food, null)
  bag.buyFood('alenka')
  hold('alenka')
  assert.equal(play.toggle(), 'play')
  run(.1)
  assert.deepEqual(deckHeard(s, s.deck), volume)
  assert.equal(s.deck.air, null)
  bag.buyFood('tape-cat')
  assert.equal(play.change(1, tapeNumber('tape-cat')), 'quick')
  run(1)
  assert.equal(tapeIds[s.deck.tape], 'tape-cat')
  assert.ok(play.receiver() && playing(s.deck) && !s.tapes)
  assert.deepEqual(deckHeard(s, s.deck), volume)
  assert.equal(play.toggle(), 'stop')
  run(.1)
  assert.equal(s.food, 'alenka')
  assert.equal(s.deck.air.call, fromHand)
  hold(deckId)
  assert.equal(play.press(), 'play')
  assert.ok(play.receiver())
  hold(null)
  assert.ok(bag.detachReceiver())
  run(.1)
  assert.ok(!play.receiver() && s.deck.bagged && deckHeard(s, s.deck).level < volume.level)
})

test('only a carried aerial remains attached after a refit, drop, save restoration or new morning', () => {
  const me = person({ store: strappedSave() }), { s, bag, play } = me
  equipAerial(me)
  assert.ok(bag.attachReceiver(s.deck.fit))
  for (const part of ['katushka', 'dinamik']) bag.buyFood(part)
  assert.equal(play.refit('katushka'), 'fit')
  assert.ok(play.receiver())
  assert.equal(play.refit('dinamik'), 'fit')
  assert.ok(!bag.receiver)
  assert.equal(play.refit('ferrit'), 'fit')
  assert.ok(!bag.receiver && bag.attachReceiver(s.deck.fit))
  assert.equal(play.refit(), 'unfit')
  assert.ok(!bag.receiver)
  play.refit('ferrit')
  assert.ok(bag.attachReceiver(s.deck.fit))
  me.stand(40, 60, { x: 40, y: floor, z: 0 })
  assert.equal(play.put(), 'put')
  assert.ok(!bag.receiver && !bag.lent.has(deckId))
  assert.equal(play.use({ act: 'take' }), 'take')
  assert.ok(!bag.receiver && bag.attachReceiver(s.deck.fit))
  me.hold(null)
  play.toggle()
  const loaded = person({ store: me.store })
  loaded.play.fresh()
  loaded.play.match(play.row())
  loaded.run(.1)
  assert.ok(loaded.play.receiver() && loaded.s.food === null)
  loaded.play.fresh(true)
  loaded.bag.nextDay()
  loaded.run(.1)
  assert.ok(loaded.play.receiver() && loaded.s.deck.by === 0 && !loaded.s.deck.home && !loaded.s.deck.on)
  assert.equal(loaded.bag.portions(deckId), 1)
  loaded.play.fresh()
  assert.ok(!loaded.bag.receiver && loaded.s.deck.home && !loaded.bag.portions(deckId))
  const unlinked = person({ store: strappedSave(false) })
  equipAerial(unlinked)
  unlinked.bag.attachReceiver(unlinked.s.deck.fit)
  unlinked.play.fresh(true)
  assert.ok(unlinked.s.deck.home && !unlinked.bag.receiver)
})

test('the host keeps one receiver for a guest at dawn, and a confirmed handoff clears the strap', () => {
  const { people: [host], join, run } = walk(2, { places: distant })
  const guest = join(1, strappedSave())
  equipAerial(guest, run)
  assert.ok(guest.bag.attachReceiver(guest.s.deck.fit))
  guest.hold(null)
  for (const person of [host, guest]) person.stand(40, 60, { x: 40, y: floor, z: 0 })
  run(.1)
  assert.ok(host.s.deck.air.call > 0 && !host.s.deck.bagged)
  assert.equal(host.s.deck.air.call, guest.s.deck.air.call)
  host.play.fresh(true)
  guest.play.match(host.play.row())
  guest.bag.nextDay()
  run(.1)
  same(host, guest)
  assert.equal(host.s.deck.by, 1)
  assert.ok(guest.play.receiver() && !host.bag.portions(deckId) && !host.play.receiver())
  assert.equal(guest.play.give(0), 'give')
  assert.ok(guest.bag.receiver, 'a request is not a handoff')
  run(.1)
  assert.ok(!guest.bag.receiver && !guest.bag.portions(deckId) && host.play.mine())
  assert.equal(host.play.give(1), 'give')
  assert.ok(!guest.bag.receiver && guest.bag.portions(deckId))
  assert.ok(guest.bag.attachReceiver(guest.s.deck.fit))
  guest.play.adopt(0)
  assert.ok(guest.play.receiver())
  guest.play.match(writeDeck({ ...fresh(), by: 0, fit: 0 }))
  assert.ok(!guest.bag.receiver && !guest.bag.portions(deckId))
})

test('a guest without the insert can listen on the strap for the day only', () => {
  const { people: [host], join, run } = walk(2, { places: distant })
  const guest = join(1, strappedSave(false))
  equipAerial(guest, run)
  assert.ok(guest.bag.attachReceiver(guest.s.deck.fit))
  guest.hold(null)
  for (const person of [host, guest]) person.stand(40, 60, { x: 40, y: floor, z: 0 })
  run(.1)
  const wire = (neural, pack = true) => JSON.stringify(position({ x: 1200, z: 80, pitch: 0, yaw: 0, crouch: 0,
    jump: 0, immersion: 0, receiver: true, pack, neural }, { surface: () => 27, climbing: false, onRoof: false }))
  assert.equal(readPosition(passOn(wire(false))).receiver, 'day')
  assert.equal(readPosition(passOn(wire(true))).receiver, 'linked')
  assert.equal(readPosition(passOn(wire(true, false))).receiver, undefined)
  assert.equal(readPosition(wire(false).replace('"day"', '"unknown"')).receiver, undefined)
  assert.ok(!host.s.deck.bagged && host.s.deck.air.call > 0)
  assert.equal(host.s.deck.air.call, guest.s.deck.air.call)
  host.play.fresh(true)
  guest.play.match(host.play.row())
  assert.ok(host.s.deck.home && !guest.bag.receiver && !guest.bag.portions(deckId))
})
