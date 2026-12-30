import test from 'node:test'
import assert from 'node:assert/strict'
import { food, foodIds, isRest, single } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { fits, kinds, lost, lostPlay, space } from '../src/lostPlan.js'
import { offerTime, palPlay, signs, strikeTime } from '../src/pals.js'
import { pocket } from '../src/pocket.js'
import { tossPlay } from '../src/toss.js'
import { along, passes, readThing, writeThing } from '../src/tossPlan.js'
import { passOn, poseActions, position, readPosition } from '../src/walkParty.js'

const shelf = () => {
  const kept = new Map()
  return { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
}
const walker = (x = 0, z = 0, yaw = 0) => ({ mode: 'walk', x, z, yaw, pitch: .1, jump: 0, crouch: 0, immersion: 0, season: 1, fov: 60, bob: 0, burs: 0, worn: [] })
const player = { surface: () => 5, climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }), wallAt: () => false, blockedAt: () => false, snowBlocked: () => false, roofTop: () => -Infinity, waterAt: () => undefined, seatAction: () => undefined }
const friend = more => ({ slot: 1, x: 0, y: 5, z: -1.4, crouch: 0, burs: 0, ...more })

test('pockets hold twenty different things and the backpack adds ten, and nobody loses anything', () => {
  const store = shelf(), bag = pocket(() => {}, () => store), s = walker(), goods = foodIds.filter(id => !isRest(id) && !single(id))
  for (const id of goods.slice(0, 20)) bag.buyFood(id)
  assert.equal(kinds(s, bag).length, 20)
  assert.equal(space(bag), 20)
  assert.ok(!fits(s, bag, goods[20]) && !fits(s, bag, 'rockets', 'sparklers'), 'a twenty-first thing does not fit')
  assert.ok(fits(s, bag, goods[3]) && fits(s, bag, 'snowball'), 'more of the same and snowballs still fit')
  assert.ok(!fits(s, bag, 'lens'), 'the first spare pair needs a pocket')
  assert.ok(fits(s, bag, 'rest-buratino'), 'an empty bottle never gets in the way')
  bag.takePack()
  assert.equal(space(bag), 30)
  assert.ok(fits(s, bag, goods[20], goods[21]))
  // Everybody keeps what an earlier visit left them with.
  for (const id of goods.slice(0, 40)) bag.buyFood(id)
  const again = pocket(() => {}, () => store)
  assert.ok(again.pack)
  assert.equal(again.foods().length, 40)
  assert.ok(!fits(s, again, goods[60]) && fits(s, again, goods[39]))
})

test('there is one backpack, one whistle and one thermos for each player', () => {
  const store = shelf(), bag = pocket(() => {}, () => store), s = walker(), finds = lostPlay({ s, player, bag, ground: () => 5 })
  assert.deepEqual(lost.map(it => it.id), ['backpack', 'whistle', 'thermos', 'sanki', ...Array(5).fill('ledyanka'), 'karta', 'pogoda', 'kryuk', 'kryuk', 'nitka'])
  // The discs on the hills are only there in winter, and one is enough as well.
  const [disc, second] = finds.spots.filter(it => it.id === 'ledyanka')
  Object.assign(s, { season: 1, x: disc.x, z: disc.z + 1.2, yaw: 0, pitch: Math.atan2(1.5, 1.2) })
  assert.equal(finds.target(), undefined)
  s.season = 3
  for (const it of finds.spots.slice(0, 5)) {
    // Look at it from a step away.
    Object.assign(s, { x: it.x, z: it.z + 1.2, yaw: 0, pitch: Math.atan2(1.55 - it.up - it.tall, 1.2) })
    assert.equal(finds.target()?.id, it.id)
    s.yaw = Math.PI
    assert.equal(finds.target(), undefined)
    s.yaw = 0
    if (it.id === 'backpack') {
      const release = bag.reserve(it.id)
      assert.equal(finds.target(), undefined, 'already reaching for a backpack')
      release()
      assert.equal(finds.target()?.id, it.id)
      bag.takePack()
    } else bag.buyFood(it.id)
    assert.equal(finds.target(), undefined, `one ${it.id} is enough`)
  }
  Object.assign(s, { x: second.x, z: second.z + 1.2, pitch: Math.atan2(1.5, 1.2) })
  assert.equal(finds.target(), undefined)
  const again = pocket(() => {}, () => store)
  assert.ok(again.pack && again.portions('whistle') === 1 && again.portions('thermos') === 7, 'kept after a refresh')
  const toss = tossPlay({ s, player, bag, rooms: null, hold: () => {}, drops: () => new Map(), send: () => true })
  assert.ok(toss.refuses({ k: 'whistle' }) && toss.refuses({ k: 'thermos', r: 3 }))
})

test('nobody is offered a second disc, or anything while they ride', () => {
  const s = Object.assign(walker(), { food: 'ledyanka', foodLeft: 1 }), bag = pocket(() => {}, shelf)
  let near = friend()
  const play = palPlay({ s, player, bag, friends: () => [near], tosses: () => ({ inHand: () => ({ k: s.food, r: 1 }) }), sign: () => {} })
  assert.equal(play.target()?.act, 'give')
  near = friend({ food: 'ledyanka' })
  assert.equal(play.target(), undefined)
  near = friend({ seatYaw: 0, ride: 1, food: 'sanki' })
  assert.equal(play.target(), undefined)
})

test('a whistle is blown again and again, and a thermos runs out of tea but stays', () => {
  const bag = pocket(() => {}, shelf), s = walker(), heard = [], sounds = []
  const play = foodPlay({ s, player, bag, inside: () => false, blow: () => heard.push(s.mealAge),
    sound: name => sounds.push(name), hold: id => { s.food = id; play.held() } })
  bag.buyFood('whistle')
  s.food = 'whistle'
  play.held()
  for (let i = 0; i < 3; i++) {
    assert.ok(play.press())
    play.release()
    for (let t = 0; t < 2; t += .05) play.step(.05)
  }
  assert.equal(heard.length, 3)
  assert.deepEqual(sounds, [], 'no eating sounds while blowing the whistle')
  assert.equal(bag.portions('whistle'), 1)
  bag.buyFood('thermos', food('thermos').portions)
  s.food = 'thermos'
  play.held()
  play.press()
  for (let t = 0; t < 20; t += .05) play.step(.05)
  assert.equal(s.food, 'thermos')
  assert.equal(s.foodLeft, 1)
  assert.equal(bag.portions('thermos'), 1)
  assert.ok(!play.press(), 'nothing left to drink')
})

function pair(me = {}, other = {}, options = {}) {
  const s = { ...walker(), ...me }, sent = [], offered = [], signed = [], met = [], others = [friend(other)], bag = pocket(() => {}, shelf)
  const drops = new Map()
  const tosses = tossPlay({ s, player, bag, rooms: null, hold: id => { s.food = id }, drops: () => drops, friends: () => others, send: item => { sent.push(item); return true } })
  const pals = palPlay({ s, player, bag, friends: () => others, slot: () => 0, tosses: () => tosses, give: (...a) => offered.push(a), pour: slot => offered.push([slot, 'pour']), sign: (...a) => signed.push(a), sound: k => met.push(k), pick: () => { s.burs++ }, ...options })
  return { s, bag, sent, offered, signed, met, others, pals, tosses }
}

test('a pocket leaf can treat a sore hand but never gets in the way of a reply', () => {
  const { pals, others, signed, s } = pair({ leaves: 1 }, { sore: 1 })
  const choices = () => pals.options(() => true)
  assert.deepEqual(choices().map(o => o.act), ['leaf', 'five'])
  assert.deepEqual(pals.options(() => false).map(o => o.act), ['five'])
  others[0].up = 'five'
  assert.deepEqual(choices().map(o => o.act), ['five'])
  delete others[0].up
  others[0].sore = 3
  assert.deepEqual(choices().map(o => o.act), ['five'])
  others[0].sore = 1
  s.leaves = 0
  assert.deepEqual(choices().map(o => o.act), ['five'])
  s.leaves = 1
  assert.equal(pals.use(choices()[0]), 'leaf')
  assert.deepEqual(signed, [['leaf', 1]])
  const blocked = pair({ leaves: 1 }, { sore: 1 }, { player: { ...player, snowBlocked: () => true } })
  assert.ok(!blocked.pals.options(() => true).some(o => o.act === 'leaf'))
})

test('what is in the two hands decides what E does with a friend', () => {
  assert.equal(pair().pals.target().act, 'five')
  assert.equal(pair({}, { apparel: 'pompom' }).pals.target(), undefined, 'their hand is full')
  assert.equal(pair({ yaw: 2 }).pals.target(), undefined, 'only somebody in front')
  assert.equal(pair({}, { z: -3.2 }).pals.target(), undefined, 'and close')
  // Someone who has just joined stands a few steps away. E walks up to them.
  const apart = pair({}, { z: -2.65 }), steps = []
  Object.assign(player, { stepTo: to => steps.push(to) })
  assert.equal(apart.pals.use(), 'five')
  assert.ok(steps.length === 1 && Math.abs(steps[0].z + 1.3) < .01 && Math.abs(steps[0].x) < .01)
  // Through a shop window they only wave.
  Object.assign(player, { blockedAt: (x, z) => z < -.6 && z > -1 })
  assert.equal(apart.pals.use(), 'five', 'lower the raised hand')
  assert.equal(apart.pals.use(), 'five')
  assert.equal(steps.length, 1)
  Object.assign(player, { blockedAt: () => false })
  assert.equal(pair({}, { y: 8 }).pals.target(), undefined, 'and on the same level')
  assert.equal(pair({}, { food: 'alenka', left: 3 }).pals.target(), undefined, 'no high five with full hands')
  assert.equal(pair({}, { seatYaw: 0 }).pals.target().act, 'five', 'somebody on a bench can be greeted')
  assert.equal(pair({}, { seatYaw: 0, lying: true }).pals.target(), undefined, 'and somebody lying down is left alone')
  assert.equal(pair({}, { burs: 2 }).pals.target().act, 'bur')
  assert.equal(pair({}, { burs: 2, up: 'five' }).pals.target().act, 'five', 'a raised hand is answered first')
  assert.equal(pair({ food: 'alenka', foodLeft: 3 }, { up: 'five' }).pals.target().act, 'five', 'whatever is in mine')
  const drink = pair({ food: 'buratino', foodLeft: 3, mealAge: Infinity }, { food: 'home-tea', left: 2 })
  assert.equal(drink.pals.target().act, 'clink')
  drink.others[0].left = 0
  drink.others[0].food = 'rest-buratino'
  assert.deepEqual([drink.pals.target().act, drink.pals.target().k], ['give', 'buratino'])
  const flask = pair({ food: 'thermos', foodLeft: 4, mealAge: Infinity })
  assert.equal(flask.pals.target().act, 'pour')
  flask.s.foodLeft = 1
  assert.equal(flask.pals.target().act, 'give', 'an empty one can only be handed over')
})

test('a free place next to somebody on a bench goes first, with full hands too', () => {
  const place = {}, { seatAction } = player
  player.seatAction = others => others.length ? place : undefined
  try {
    const drink = { food: 'buratino', foodLeft: 3, mealAge: Infinity }, tea = { food: 'home-tea', left: 2 }, sits = { seatYaw: 0 }
    for (const [mine, theirs] of [[{}, {}], [drink, {}], [drink, tea], [{ food: 'thermos', foodLeft: 4, mealAge: Infinity }, {}], [{}, { burs: 2 }]]) {
      assert.equal(pair(mine, { ...theirs, ...sits }).pals.target(), undefined)
      assert.ok(pair(mine, theirs).pals.target(), 'somebody standing is not on a bench')
    }
    assert.equal(pair({}, { ...sits, up: 'five' }).pals.target().act, 'five', 'a raised hand is still answered')
    assert.equal(pair(drink, { ...tea, ...sits, up: 'clink' }).pals.target().act, 'clink', 'and so is a raised bottle')
    // Once both sit, there is no place to take and the hands decide again.
    player.seatAction = () => undefined
    const beside = { seat: { yaw: 0 } }
    assert.equal(pair({ ...drink, ...beside }, { ...tea, ...sits }).pals.target().act, 'clink')
    assert.equal(pair({ ...drink, ...beside }, sits).pals.target().act, 'give')
  } finally {
    player.seatAction = seatAction
  }
})

test('a high five needs both hands, and happens once', () => {
  const { s, pals, signed, met, others } = pair()
  assert.equal(pals.use(), 'five')
  for (let t = 0; t < 1; t += .05) pals.step(.05)
  assert.equal(s.offer, 'five')
  assert.equal(signed.length, 0)
  others[0].up = 'five'
  for (let t = 0; t < 1; t += .05) pals.step(.05)
  assert.deepEqual(signed, [['five', 1]])
  assert.deepEqual(met, ['clap'])
  assert.equal(s.offer, null)
  assert.equal(s.wave, null)
  // Nobody answers for a while: the hand goes down again.
  others[0].up = undefined
  pals.use()
  for (let t = 0; t < offerTime + 1; t += .05) pals.step(.05)
  assert.equal(s.offer, null)
  assert.equal(signed.length, 1)
  assert.ok(strikeTime < offerTime && signs.includes('five'))
})

test('a raised hand follows the chosen visit among a group, never a stranger in that slot', () => {
  let chosen = {}
  const { s, pals, signed, met, others } = pair({}, {}, { visit: slot => slot === 1 ? chosen : slot })
  const other = friend({ slot: 2, x: .7, up: 'five', upTo: 0 })
  others.unshift(other)
  pals.use()
  assert.equal(s.offerTo, 1)
  pals.step(.2)
  assert.equal(pals.met('five', other), false)
  assert.equal(pals.met('clink', others[1]), false)
  assert.deepEqual(signed, [])
  others[1] = friend({ x: -.08 })
  assert.ok(pals.target().cancel, 'new position, same visit')
  chosen = {}
  others[1] = friend({ up: 'five', upTo: 0 })
  assert.ok(!pals.target().cancel)
  pals.step(.3)
  assert.equal(s.offerTo, null)
  assert.deepEqual(met, [])
  others[1].upTo = 2
  assert.equal(pals.target(), undefined, 'the hand was raised for someone else')
  delete others[1].upTo
  assert.equal(pals.target(), undefined, 'unaddressed old gesture in a group')
  others[1].upTo = 0
  assert.ok(pals.target().back)
  pals.use()
  pals.step(.02)
  assert.deepEqual(signed, [['five', 1]])
})

test('cancel, timeout, busy hands and separation all close the invitation', () => {
  for (const stop of [
    ({ pals }) => { assert.ok(pals.target().cancel); pals.use() },
    ({ pals }) => pals.step(offerTime),
    ({ s }) => { s.handoff = { k: 'roubles' } },
    ({ s }) => { s.food = 'alenka' },
    ({ others }) => { others[0].busy = 'bag' },
    ({ others }) => { others[0].told = { x: 0, y: 5, z: -4 } },
    ({ others }) => { others[0].upTo = 2; others[0].up = 'five' },
    ({ others }) => { others.splice(0) },
  ]) {
    const game = pair()
    const { s, pals, signed, met, others } = game, selected = others[0]
    pals.use()
    pals.step(.1)
    stop(game)
    pals.step(.02)
    assert.equal(s.offer, null, String(stop))
    assert.equal(s.offerTo, null)
    assert.equal(pals.met('five', selected), false, 'a late reply cannot lift our hand')
    pals.step(.5)
    assert.deepEqual([signed, met], [[], []])
  }
})

test('clink once as the glasses meet and finish lowering even if the other player is quicker', () => {
  const game = pair({ food: 'buratino', foodLeft: 3, mealAge: Infinity }, { slot: 0, food: 'thermos', left: 2 }, { slot: () => 1 })
  const { s, pals, met, signed, others } = game
  pals.use()
  assert.equal(s.offerTo, 0)
  assert.equal(pals.target().cancel, true)
  pals.step(offerTime - .1)
  assert.ok(pals.met('clink', others[0]), 'the sign arrived before the pose')
  assert.equal(pals.met('clink', others[0]), false)
  pals.step(strikeTime / 2 - .01)
  assert.equal(pals.target(), undefined)
  assert.deepEqual(met, [])
  pals.step(.011)
  assert.deepEqual(met, ['cheers'])
  assert.ok(s.strike > .99 && s.strikeAge > strikeTime / 2)
  pals.step(strikeTime / 2)
  assert.equal(s.offer, null)
  assert.equal(s.strikeAge, Infinity)
  assert.deepEqual(signed, [], 'only the lower slot announces the meeting')
  assert.deepEqual([s.foodLeft, others[0].left], [3, 2])
  for (const change of [{ foodLeft: 0 }, { mealAge: .2 }, { food: 'thermos' }]) {
    Object.assign(s, { food: 'buratino', foodLeft: 3, mealAge: Infinity })
    pals.use()
    Object.assign(s, change)
    pals.step(.04)
    assert.equal(s.offer, null)
  }
})

test('approach before touching and do not clap again while waiting for a late lowering pose', () => {
  const { pals, others, signed, met } = pair({}, { z: -1.75, up: 'five', upTo: 0 }, { player: { ...player, stepTo() {} } })
  pals.use()
  pals.step(.2)
  assert.deepEqual(signed, [])
  others[0].z = -1.6
  pals.step(.2)
  assert.equal(signed.length, 1)
  pals.step(.3)
  assert.deepEqual(met, ['clap'])
  assert.equal(pals.target(), undefined)
  others[0].up = undefined
  pals.step(.1)
  assert.equal(pals.target().act, 'five')
})

test('a held leaf and a burr cannot be used through the wall that stops a pocket leaf', () => {
  for (const [mine, theirs, act] of [[{ leaves: 1, finds: 'leaves' }, { sore: 1 }, 'leaf'], [{}, { burs: 1 }, 'bur']]) {
    let closed = true
    const { pals, signed } = pair(mine, theirs, { player: { ...player, snowBlocked: (x, y, z) => closed && Math.abs(z + .7) < .1 } })
    assert.equal(pals.target(), undefined)
    pals.use()
    assert.deepEqual(signed, [])
    closed = false
    assert.equal(pals.use(), act)
    assert.deepEqual(signed, [[act, 1]])
  }
})

test('a wall between the players stops their hands from meeting', () => {
  const { pals, signed, met } = pair({}, { up: 'five', upTo: 0 }, { player: { ...player, snowBlocked: () => true } })
  pals.use()
  pals.step(.3)
  assert.deepEqual([signed, met], [[], []])
})

test('both gestures carry their recipient through a relay and send an update on a change of mind', () => {
  const s = walker(), changed = poseActions()
  changed(s, player)
  for (const offer of ['five', 'clink']) {
    for (const offerTo of [0, 3, 1]) {
      Object.assign(s, { offer, offerTo })
      assert.ok(changed(s, player))
      assert.ok(!changed(s, player))
      const raw = JSON.stringify(position(s, player))
      const pose = readPosition(passOn(raw))
      assert.deepEqual([pose.up, pose.upTo], [offer, offerTo])
    }
  }
  for (const upTo of [4, -1, .2, '0', null]) {
    const pose = readPosition(JSON.stringify({ ...position(s, player), upTo }))
    assert.equal(pose.up, undefined)
    assert.equal(pose.upTo, undefined)
  }
  s.offer = 'hand'
  assert.ok(changed(s, player))
  assert.equal(position(s, player).upTo, undefined)
  s.offer = null
  assert.ok(changed(s, player))
})

test('things are handed over in one piece, and tea is poured from the thermos', () => {
  const { s, bag, sent, offered, pals, tosses } = pair({ food: 'buratino', foodLeft: 3, mealAge: Infinity })
  bag.buyFood('buratino', 3)
  assert.equal(pals.use(), 'give')
  assert.deepEqual(offered, [[1, 'buratino']])
  assert.equal(bag.portions('buratino'), 3, 'kept until the other player is ready')
  assert.equal(sent.length, 0, 'a direct handoff creates no ground item')
  // A directed throw from an older client still has its original flight.
  tosses.give(friend())
  assert.equal(bag.portions('buratino'), 0)
  const item = readThing(writeThing({ ...sent[0], by: 0 }))
  assert.deepEqual([item.k, item.r, item.to, item.by], ['buratino', 3, 1, 0])
  // It goes to their chest, and on to their feet if they have no room.
  const chest = along(item, item.legs[0][6], {}), end = along(item, 9, {})
  assert.ok(Math.abs(chest.y - 6.12) < .05 && Math.hypot(chest.x, chest.z + 1.4) < .5)
  assert.equal(end.y, 5)
  assert.ok(passes(item, friend()) && !passes(item, { x: 9, y: 5, z: 9 }))
  assert.equal(readThing(JSON.stringify({ ...JSON.parse(writeThing(item)), to: 7 })), undefined)
  const tea = pair({ food: 'thermos', foodLeft: 4, mealAge: Infinity })
  tea.bag.buyFood('thermos', 4)
  assert.equal(tea.pals.use(), 'pour')
  assert.deepEqual(tea.offered, [[1, 'pour']])
  assert.deepEqual(tea.sent, [])
  assert.deepEqual([tea.s.foodLeft, tea.bag.portions('thermos'), tea.s.food], [4, 4, 'thermos'])
  tea.s.handoff = { k: 'flask-tea', age: 0 }
  assert.equal(tea.pals.target(), undefined)
  assert.equal(s.fling < Infinity, true)
})

test('a friend catches what is thrown to them with empty hands and open eyes', () => {
  const thrown = { k: 'buratino', r: 2, x: 0, y: 5, z: 1, a: 0, s: 5, by: 0, legs: [[0, 1.4, -5, 0, 2, 7, .8], [0, .3, .6, 0, 0, 0, .25]] }
  function catcher(more = {}) {
    const s = { ...walker(0, 0, 0), ...more }, taken = [], item = readThing(writeThing(thrown)), drops = new Map([[7, item]]), bag = pocket(() => {}, shelf)
    const tosses = tossPlay({ s, player, bag, rooms: null, hold: () => {}, drops: () => drops, send: () => true, self: () => 1, take: id => taken.push(id) })
    for (let t = 0; t < 1.6; t += .02) tosses.step(.02)
    return taken
  }
  assert.deepEqual(catcher(), [7])
  assert.deepEqual(catcher({ yaw: Math.PI }), [], 'not behind their back')
  assert.deepEqual(catcher({ x: 3 }), [], 'not from afar')
  assert.deepEqual(catcher({ finds: 'berries', berries: 2 }), [], 'not with something in the hand')
})

test('friends see the backpack and a hand held out', () => {
  const s = { ...walker(), pack: true, offer: 'clink', food: 'thermos', foodLeft: 7, mealAge: Infinity, fling: Infinity }
  const pose = readPosition(JSON.stringify(position(s, player)))
  assert.deepEqual([pose.pack, pose.up, pose.food, pose.left], [true, 'clink', 'thermos', 7])
  assert.equal(readPosition(JSON.stringify({ ...position(s, player), up: 'boo' })).up, undefined)
  assert.equal(readPosition(JSON.stringify(position(walker(), player))).pack, undefined)
})

test('a seated playground rider has both hands on the grips until they get off', () => {
  const { pals, others } = pair()
  others[0].play = { key: 'hillLeft', seat: 0, q: .13 }
  assert.deepEqual(pals.options(), [])
  delete others[0].play
  assert.equal(pals.target().act, 'five')
})
