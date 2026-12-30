import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { foodIds } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { garments, wornGarment } from '../src/garments.js'
import { carried, pockets } from '../src/items.js'
import { changeWear, fits, kinds, roomToDress, space, usedPockets } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'
import { flingTime, askFor, isThing, readThing, writeThing } from '../src/tossPlan.js'
import { tossPlay } from '../src/toss.js'
import { installCanvas } from './pageParts.mjs'
import { collectToken } from './tokenFixture.mjs'

installCanvas()
const { thingModel } = await import('../src/thingView.js')
const { bodyShape } = await import('../src/bodyShape.js')
const { garmentArt } = await import('../src/equipmentPortrait.js')
const { pocketMirror } = await import('../src/pocketMirror.js')

afterEach(() => play('explore'))

const flat = { surface: () => 0, wallAt: () => false, roofTop: () => -Infinity, climbing: false, onRoof: false,
  velocity: () => ({ x: 0, z: 0 }), waterAt() {}, snowGround: () => 0, dropPoint: () => ({ x: 0, y: 0, z: -.9 }) }

// A walker with a real save, bag, hand and throw. `load` reopens the game.
function walker(data, { game = 'explore', slot = 0, rims = [] } = {}) {
  play(game)
  let file = data && JSON.stringify(data), full = false, write = true
  const store = { getItem: () => file, setItem(_, value) {
    if (!write) throw Error('quota')
    file = value
  } }
  const load = () => pocket(undefined, () => store, null, undefined, () => slot)
  const bag = load(), lying = new Map()
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .3, crouch: 0, jump: 0, bob: 0, season: 1, get hat() { return bag.hat } }
  const snow = snowPlay(s, flat)
  const hold = item => {
    snow.takeInHand(item)
    toss.changed()
  }
  let next = 0, pending
  const toss = tossPlay({ s, bag, hold, player: flat, bins: rims, random: () => .37, drops: () => lying, fits: id => fits(s, bag, id),
    send(item) {
      if (full) return false
      const thing = readThing(writeThing(item))
      assert.ok(thing, writeThing(item))
      pending = item
      lying.set(++next, thing)
      return true
    } })
  hold(null)
  const run = time => { for (let t = 0; t < time; t += 1 / 60) toss.step(1 / 60) }
  // The last thing on the ground goes back into a bag.
  const lift = (who = { toss }) => {
    const [id, thing] = [...lying].at(-1)
    const got = who.toss.collect(thing)
    if (got) lying.delete(id)
    return got
  }
  return { s, bag, load, toss, lying, hold, run, lift,
    get pending() { return pending },
    changeSlot(next) { slot = next },
    throwIt(held = .4) {
      toss.press()
      run(held)
      return toss.release()
    },
    saved: () => JSON.parse(file ?? '{}'), fill(on = true) { full = on }, quota(on = true) { write = !on } }
}
const outfit = bag => [wornGarment(bag, 'top'), wornGarment(bag, 'bottom'), bag.wornPair('hands'), bag.wornPair('feet')]
const undressed = [undefined, undefined, null, null]
const original = ['starterJacket', 'starterTrousers', 'starterGloves', 'starterBoots']
const summer = ['summerTee', 'starterTrousers', null, 'trainers']
const places = { starterJacket: 'coat', summerTee: 'coat', starterTrousers: 'legs', starterGloves: 'hands', starterBoots: 'feet', trainers: 'feet' }
const loose = id => id === 'starterJacket' ? 'jacketBlue' : id
const morning = { homeKit: 'summer', hat: null, bareHands: true, outfit: { top: 'summerTee' }, shoes: 'trainers' }

test('every starter piece can be dropped off the body, stays gone after a reload and can be worn again', () => {
  for (const [game, data, pieces] of [['explore', undefined, original], ['tuesday', undefined, summer.filter(Boolean)], ['tuesday', {}, original]]) {
    const t = walker(data, { game }), { bag, toss, lying, load, s } = t
    assert.deepEqual(outfit(bag).filter(Boolean), pieces)
    const picked = []
    for (const id of pieces) {
      assert.equal(toss.put(id), loose(id), id)
      assert.equal(toss.put(id), undefined, 'there is only one')
      assert.deepEqual(kinds(s, load()), [], 'it is not in the pockets either')
    }
    assert.equal(lying.size, pieces.length)
    for (const it of [bag, load()]) {
      assert.deepEqual(outfit(it), undressed)
      assert.deepEqual([it.top, it.bottom, it.socks, it.bareHands], ['baseTop', 'baseBottom', true, true])
      for (const id of pieces) assert.equal(changeWear(s, it, places[id], id), false, 'it cannot be put back on from nowhere')
    }
    while (lying.size) picked.push(t.lift().item)
    assert.deepEqual(picked.sort(), [...pieces].sort())
    assert.deepEqual(kinds(s, load()).map(i => i.id).sort(), picked)
    for (const id of pieces) assert.ok(changeWear(s, bag, places[id], id))
    assert.deepEqual(outfit(load()).filter(Boolean), pieces)
    assert.deepEqual(kinds(s, load()), [])
  }
})

test('a starter piece in the hand is thrown with the same button as anything else', () => {
  for (const id of original) {
    const t = walker(), { s, bag, hold, lying, load } = t
    assert.ok(changeWear(s, bag, places[id], null))
    hold(id)
    assert.deepEqual(t.toss.inHand(), { k: loose(id) })
    assert.equal(t.throwIt(.9), loose(id))
    assert.equal(s.apparel, id, 'it leaves with the swing of the arm')
    assert.equal(t.toss.inHand(), undefined, 'and only once')
    t.run(flingTime + .1)
    assert.equal(s.apparel, null)
    assert.ok(Math.hypot(lying.get(1).x, lying.get(1).z) > 3, id)
    assert.ok(!kinds(s, load()).length)
    assert.deepEqual(t.lift(), { item: id, equipped: false, gained: { [id]: 1 } })
    assert.deepEqual(kinds(s, load()).map(i => i.id), [id])
  }
})

test('a held hat can be thrown too, and the next one of a stack comes to hand', () => {
  const t = walker({ hats: { cap: 2 } }), { s, bag, hold } = t
  hold('cap')
  assert.equal(t.throwIt(), 'cap')
  t.run(flingTime + .1)
  assert.equal(s.apparel, 'cap')
  assert.equal(bag.hats('cap'), 1)
  assert.equal(t.throwIt(), 'cap')
  t.run(flingTime + .1)
  assert.equal(s.apparel, null)
  assert.equal(bag.hat, 'pompom')
})

test('clothes go into a bin, are worth nothing there and can be taken out again', () => {
  const rim = { i: 0, x: 0, y: .6, z: -1.1, r: .34, deep: .25, wide: .1 }
  for (const game of ['explore', 'tuesday']) {
    const t = walker({}, { game, rims: [rim] }), { s, bag, hold, lying } = t
    // The bins that pay for empties do not pay for these.
    if (game === 'tuesday') {
      assert.ok(collectToken(bag) && bag.installChip())
      s.overnight = { gear: true }
    }
    const before = bag.roubles
    assert.ok(changeWear(s, bag, 'coat', null))
    hold('starterJacket')
    s.pitch = .6
    assert.equal(t.toss.put(), 'jacketBlue')
    assert.equal(lying.get(1).b, 0)
    t.run(3)
    assert.equal(bag.roubles, before)
    assert.equal(bag.recycled, 0)
    assert.equal(s.apparel, null)
    assert.equal(t.lift().item, 'starterJacket')
  }
})

test('saves from before have all their clothes, and only a change is written down', () => {
  for (const [game, data, pieces] of [
    ['explore', {}, original],
    ['explore', { shoes: 'socks', bareHands: true, outfit: { top: 'baseTop' } }, original],
    ['tuesday', { hat: null }, original],
    ['tuesday', morning, ['starterTrousers', 'summerTee', 'trainers']],
    ['tuesday', { ...morning, homeKit: 'both' }, [...original, 'summerTee', 'trainers']],
    ['explore', { clothes: { starterBoots: -1, starterJacket: 'none', teal: 3, bogus: 1 } }, original],
  ]) {
    const { bag, saved, s } = walker(data, { game })
    const has = ['starterJacket', 'starterTrousers', 'starterGloves', 'starterBoots', 'summerTee', 'trainers'].filter(id => bag.packed(id) || bag.wears(id))
    assert.deepEqual(has.sort(), [...pieces].sort())
    assert.equal(bag.ownsGarment('teal'), false)
    bag.save()
    assert.equal(saved().clothes, undefined)
    assert.ok(bag.dropWear('starterTrousers', !bag.wears('starterTrousers')))
    assert.deepEqual(saved().clothes, { starterTrousers: 0 })
    assert.ok(bag.takeWear('starterTrousers', false))
    assert.equal(saved().clothes, undefined)
    assert.ok(kinds(s, bag).some(i => i.id === 'starterTrousers'))
  }
})

test('midnight and the coat rack never bring back what was thrown away', () => {
  const { bag, load, s } = walker(undefined, { game: 'tuesday' })
  for (const id of ['summerTee', 'trainers']) assert.ok(bag.dropWear(id, false))
  bag.nextDay(s)
  assert.deepEqual(outfit(load()), [undefined, 'starterTrousers', null, null])
  assert.ok(bag.takeHallKit('original'))
  assert.deepEqual(kinds(s, load()).map(i => i.id).sort(), ['pompom', 'starterBoots', 'starterGloves', 'starterJacket'])
  for (const id of ['starterBoots', 'starterGloves', 'starterJacket']) assert.ok(bag.dropWear(id, true))
  for (const it of [bag, load()]) {
    it.nextDay(s)
    assert.equal(it.hallKit, undefined)
    assert.equal(it.takeHallKit('original'), false)
    assert.deepEqual(kinds(s, it).map(i => i.id), ['pompom'])
    assert.deepEqual(outfit(it), [undefined, 'starterTrousers', null, null])
  }
})

test('borrowed gear that expires overnight does not grow back a thrown out pair', () => {
  const { bag, load, s } = walker({}, { game: 'tuesday' })
  assert.ok(bag.tryLayer('hands'))
  assert.ok(bag.tryPair('felt'))
  assert.deepEqual(kinds(s, bag).map(i => i.id).sort(), ['starterBoots', 'starterGloves'])
  for (const id of ['starterBoots', 'starterGloves']) assert.ok(bag.dropWear(id, true))
  assert.deepEqual(outfit(load()).slice(2), ['hands', 'felt'])
  bag.nextDay(s)
  assert.deepEqual(outfit(bag).slice(2), [null, null])
  assert.deepEqual(outfit(load()).slice(2), [null, null])
})

test('a bought top stays on when the original jacket is thrown out of the pocket', () => {
  const { bag, load, toss, s } = walker({ wardrobe: ['teal'], outfit: { top: 'teal' } })
  assert.equal(toss.put('starterJacket'), undefined, 'it is not the one on the body')
  assert.equal(toss.put('starterJacket', true), 'jacketBlue')
  assert.equal(load().top, 'teal')
  assert.ok(changeWear(s, bag, 'coat', null))
  assert.equal(load().top, 'baseTop')
  assert.equal(toss.put('teal', true), undefined, 'paid clothes stay in the wardrobe')
  assert.ok(bag.ownsGarment('teal'))
})

test('nobody undresses in the water or out of a full world', () => {
  const t = walker(), { s, toss, bag } = t
  s.swimming = true
  for (const id of original) assert.equal(toss.put(id), undefined)
  s.swimming = false
  t.fill()
  for (const id of original) assert.equal(toss.put(id), 'full')
  assert.deepEqual(outfit(bag), original)
})

test('a jacket keeps the colour of its owner and only your own colour becomes yours', () => {
  const blue = walker(undefined, { slot: 0 }), amber = walker(undefined, { slot: 1 })
  assert.equal(blue.toss.put('starterJacket'), 'jacketBlue')
  assert.equal(amber.toss.put('starterJacket'), 'jacketAmber')
  assert.equal(blue.lift(amber).item, 'jacketBlue')
  assert.equal(amber.lift(blue).item, 'jacketAmber')
  for (const [t, id, slot] of [[blue, 'jacketAmber', 0], [amber, 'jacketBlue', 1]]) {
    assert.ok(changeWear(t.s, t.bag, 'coat', id))
    assert.equal(t.load().top, id)
    assert.deepEqual(kinds(t.s, t.load()), [])
    // Everybody sees the very jacket the other one used to wear.
    const colours = shape => Array.from(shape.geometry.attributes.color.array).join()
    assert.equal(colours(bodyShape(slot, { hat: null, bareHands: true, top: id })) === colours(bodyShape(slot, { hat: null, bareHands: true })), false)
    assert.equal(garmentArt(id, slot), garmentArt('starterJacket', 1 - slot))
    assert.equal(t.toss.put(id), id)
  }
  assert.equal(blue.lift(amber).item, 'starterJacket')
  assert.equal(amber.lift(blue).item, 'starterJacket')
  for (const t of [blue, amber]) {
    assert.ok(changeWear(t.s, t.bag, 'coat', 'starterJacket'))
    assert.deepEqual(outfit(t.load()), original)
    assert.equal(t.saved().clothes, undefined)
  }
})

test('after leaving a party the matching jacket stays in its own pocket when the other is dropped or thrown', () => {
  for (const action of ['drop', 'throw']) for (const id of ['starterJacket', 'jacketBlue']) {
    const guest = walker(undefined, { slot: 1 })
    guest.toss.collect({ k: 'jacketBlue' })
    assert.ok(changeWear(guest.s, guest.bag, 'coat', null))
    guest.bag.moveCells(['starterJacket', 4], ['jacketBlue', 7])
    // Home alone, the original jacket is blue too.
    const t = walker(guest.saved()), other = id === 'jacketBlue' ? 'starterJacket' : 'jacketBlue'
    t.hold(action === 'drop' ? other : id)
    assert.equal(action === 'drop' ? t.toss.put(id, true) : t.throwIt(), 'jacketBlue')
    assert.equal(t.toss.inHand()?.k, action === 'drop' ? 'jacketBlue' : undefined)
    t.run(flingTime + .1)
    assert.equal(t.s.apparel, action === 'drop' ? other : null)
    const again = walker(t.saved(), { slot: 1 }).bag
    assert.equal(again.packed(id), 0)
    assert.equal(again.packed(other), 1)
    assert.equal(again.slotFor(other), other === 'starterJacket' ? '5' : '8')
  }
})

test('a refused jacket remembers its owner across a change of slot, without sharing pocket details', () => {
  for (const packed of [true, false]) {
    const t = walker(undefined, { slot: 1 }), id = 'starterJacket'
    if (packed) {
      assert.ok(changeWear(t.s, t.bag, 'coat', null))
      t.bag.moveCells([id, 6])
    }
    assert.equal(t.toss.put(id, packed), 'jacketAmber')
    assert.equal(t.lying.get(1).cell, undefined)
    const release = t.toss.reserve(t.pending)
    t.changeSlot(0)
    release()
    assert.equal(t.toss.collect(t.pending, true).equipped, !packed)
    const again = t.load()
    assert.equal(again.packed('jacketAmber'), 0)
    assert.equal(again.wears(id), !packed)
    if (packed) assert.equal(again.slotFor(id), '7')
  }
})

test('two pairs alike share a pocket and are told apart by their number', () => {
  const t = walker({ clothes: { starterBoots: 3 } }), { s, bag, toss, load } = t
  assert.deepEqual(kinds(s, bag).map(i => [i.id, i.count]), [['starterBoots', 2]])
  bag.moveCells(['starterBoots', 7])
  assert.ok(changeWear(s, bag, 'feet', null))
  assert.deepEqual(kinds(s, bag).map(i => [i.id, i.count]), [['starterBoots', 3]])
  assert.ok(changeWear(s, bag, 'feet', 'starterBoots'))
  assert.equal(bag.slotFor('starterBoots'), '8', 'the pocket is still theirs')
  for (const n of [1, null]) {
    assert.equal(toss.put('starterBoots', true), 'starterBoots')
    assert.deepEqual(kinds(s, load()).map(i => i.count), n ? [null] : [])
  }
  assert.equal(load().wornPair('feet'), 'starterBoots')
})

test('with full pockets a found piece goes straight on a bare body and nothing else fits', () => {
  for (const id of original) {
    const t = walker(), { s, bag, toss, load } = t, k = loose(id)
    assert.equal(toss.put(id), k)
    for (const food of foodIds.slice(0, 40)) if (kinds(s, bag).length < space(bag)) bag.buyFood(food)
    assert.equal(kinds(s, bag).length, space(bag))
    assert.equal(fits(s, bag, id), false)
    assert.ok(!toss.refuses({ k }))
    const release = toss.reserve({ k })
    assert.equal(toss.refuses({ k }), 'bag', 'one body, one place')
    release()
    assert.deepEqual(t.lift(), { item: null, equipped: true, gained: { [id]: 1 } })
    assert.deepEqual(outfit(load()), original)
    assert.equal(toss.refuses({ k }), 'bag')
    s.swimming = true
    assert.equal(toss.refuses({ k }), 'bag')
  }
})

test('a pickup or return confirmed mid-jump can still use the empty place reserved for it', () => {
  for (const id of original) for (const returned of [false, true]) {
    const t = walker(), { s, bag, toss } = t
    for (const k of foodIds.slice(0, 40)) if (kinds(s, bag).length < space(bag)) bag.buyFood(k)
    const item = { k: toss.put(id) }
    assert.ok(!toss.refuses(item))
    const incoming = returned ? t.pending : item
    const release = toss.reserve(incoming)
    s.jump = .3
    assert.equal(toss.refuses(item), 'bag', 'the reserved place can only hold one piece')
    release()
    assert.equal(toss.refuses(item), 'bag', 'a new pickup has to wait for landing')
    assert.ok(toss.collect(incoming, returned).equipped, id)
    const again = t.load()
    assert.ok(again.wears(id), id)
    assert.equal(kinds(s, again).length, space(again))
  }
})

test('two pickups of the same piece can share the last real pocket even in mid-jump', () => {
  const { s, bag, toss, load } = walker()
  const item = { k: toss.put('starterBoots') }
  for (const k of foodIds.slice(0, 40)) if (kinds(s, bag).length < space(bag) - 1) bag.buyFood(k)
  const first = toss.reserve(item)
  s.jump = .3
  assert.ok(!toss.refuses(item))
  const second = toss.reserve(item)
  for (const release of [second, first]) {
    release()
    assert.equal(toss.collect(item).equipped, false)
  }
  const again = load()
  assert.equal(again.packed(item.k), 2)
  assert.equal(kinds(s, again).length, space(again))
})

test('a refused throw shares its stack, and wearing the other copy still needs room for the old outfit', () => {
  const cases = [
    ['head', 'cap', { hat: 'ushanka', hats: { cap: 2 } }],
    ['coat', 'jacketAmber', { clothes: { jacketAmber: 2 } }],
    ['legs', 'starterTrousers', { clothes: { starterTrousers: 2 }, wardrobe: ['jeans'], outfit: { bottom: 'jeans' } }],
    ['hands', 'starterGloves', { clothes: { starterGloves: 2 }, layers: ['hands'], wearing: ['hands'] }],
    ['feet', 'trainers', { clothes: { trainers: 2 } }],
  ]
  for (const [place, id, saved] of cases) for (const spare of [0, 1]) {
    const t = walker(saved, { game: 'tuesday' }), { s, bag, toss } = t
    const used = space(bag) - spare
    for (const k of foodIds.slice(0, 40)) if (kinds(s, bag).length < used) bag.buyFood(k)
    assert.equal(kinds(s, bag).length, used)
    assert.equal(toss.put(id, true), id)
    const release = toss.reserve(t.pending)
    assert.equal(kinds(s, bag).length, used, id)
    assert.equal(changeWear(s, bag, place, id), !!spare, id)
    release()
    assert.ok(toss.collect(t.pending, true))
    const again = t.load()
    assert.equal(again.packed(id), 2 - spare, id)
    assert.equal(again.wears(id), !!spare, id)
    assert.equal(kinds(s, again).length, space(again), id)
  }
})

test('a returning copy joins its stack when another pickup needs the empty place', () => {
  for (const [id, found, saved] of [
    ['cap', 'ushanka', { hat: 'cap', hats: { cap: 1 } }],
    ['starterJacket', 'jacketAmber', { clothes: { starterJacket: 2 } }],
    ['starterBoots', 'trainers', { clothes: { starterBoots: 2 } }],
  ]) for (const spare of [0, 1]) for (const first of ['return', 'pickup']) {
    const t = walker(saved, { game: 'tuesday' }), { s, bag, toss } = t
    for (const k of foodIds.slice(0, 40)) if (kinds(s, bag).length < space(bag) - spare) bag.buyFood(k)
    assert.ok(toss.put(id))
    const release = toss.reserve(t.pending), item = { k: found }
    assert.ok(!toss.refuses(item))
    const free = toss.reserve(item)
    const replies = [[release, t.pending, true], [free, item, false]]
    if (first === 'pickup') replies.reverse()
    for (const [done, piece, returned] of replies) {
      done()
      assert.ok(toss.collect(piece, returned))
    }
    const again = t.load()
    assert.ok(again.wears(spare ? id : found))
    assert.equal(again.packed(id), 2 - spare)
    assert.equal(again.packed(found), spare)
    assert.equal(kinds(s, again).length, space(again))
  }
})

test('a refused drop goes back under the coat or gaiters without taking a pocket', () => {
  for (const [id, part, cover, next] of [
    ['starterJacket', 'top', 'coat', 'teal'], ['summerTee', 'top', 'coat', 'teal'],
    ['starterTrousers', 'bottom', 'legs', 'jeans'],
  ]) for (const spare of [0, 1]) {
    const data = { ...(id === 'summerTee' ? morning : {}), layers: [cover], wearing: [cover] }
    const t = walker(data, { game: 'tuesday' }), { s, bag, toss } = t
    for (const k of foodIds.slice(0, 40)) if (kinds(s, bag).length < space(bag) - spare) bag.buyFood(k)
    const k = toss.put(id), release = toss.reserve(t.pending)
    assert.equal(usedPockets(s, bag), space(bag))
    assert.equal(toss.refuses({ k }) === 'bag', !spare)
    assert.equal(roomToDress(s, bag, part, next), !!spare)
    release()
    assert.equal(toss.refuses({ k }) === 'bag', !spare, 'a fresh pickup cannot go under a layer')
    assert.ok(toss.collect(t.pending, true).equipped)
    const again = t.load()
    assert.ok(again.wears(id) && again.layer(cover))
    assert.equal(kinds(s, again).length, space(again) - spare)
  }
})

test('a throw that comes back goes where it came from', () => {
  for (const id of original) {
    const { bag, s, toss, load } = walker(), k = loose(id)
    assert.ok(bag.dropWear(id, false))
    assert.equal(toss.collect({ k }, true).equipped, true, 'off the body and on again')
    assert.deepEqual(outfit(load()), original)
    assert.ok(changeWear(s, bag, places[id], null))
    bag.moveCells([id, 7])
    const cell = { key: bag.slotFor(id), pos: bag.position(id) }
    assert.ok(bag.dropWear(id, true))
    assert.equal(toss.collect({ k, cell }, true).equipped, false)
    assert.equal(load().slotFor(id), '8')
  }
})

test('a write that fails neither copies nor loses a piece', () => {
  for (const id of original) for (const packed of [false, true]) {
    const t = walker(), { bag, s, load } = t
    if (packed) assert.ok(changeWear(s, bag, places[id], null))
    bag.save()
    const before = [outfit(bag), kinds(s, bag).map(i => i.id)], state = it => [outfit(it), kinds(s, it).map(i => i.id)]
    t.quota()
    assert.equal(bag.dropWear(id, packed, true), false)
    assert.deepEqual(state(bag), before)
    assert.equal(bag.takeWear(id, false, true), false)
    assert.deepEqual(state(bag), before)
    t.quota(false)
    assert.deepEqual(state(load()), before)
  }
})

test('every loose piece has words, a size and a shape of its own on the ground', () => {
  const ids = [...original.slice(1), 'summerTee', 'trainers', 'jacketBlue', 'jacketAmber', 'jacketPink', 'jacketGreen'], seen = new Set()
  assert.equal(isThing('starterJacket'), false, 'a jacket on the ground has a colour')
  for (const k of ids) {
    assert.ok(isThing(k))
    for (const word of askFor(k)) {
      assert.ok(!seen.has(word), word)
      seen.add(word)
    }
    assert.notEqual(askFor(k)[1], 'rocket')
    const { half, long, aside } = thingModel({ k, a: 0, s: 1 }).userData
    for (const size of [half, long, aside]) assert.ok(size > .03 && size < .2, k + ' ' + size)
    const at = { x: 0, y: 0, z: 0, a: 0, s: 1, k }
    assert.equal(readThing(writeThing(at)).k, k)
    assert.equal(readThing(writeThing({ ...at, n: 2 })), undefined)
    assert.equal(readThing(writeThing({ ...at, r: 1 })), undefined)
  }
  const dye = k => {
    let first
    thingModel({ k, a: 0, s: 1 }).traverse(o => { if (o.isMesh) first ??= Array.from(o.geometry.attributes.color.array).join() })
    return first
  }
  assert.equal(new Set(ids.slice(-4).map(dye)).size, 4)
})

test('the mirror and the pockets offer to drop starter clothes and only them', () => {
  const { s, bag } = walker({ wardrobe: Object.keys(garments), outfit: { bottom: 'jeans' } })
  const view = () => pocketMirror({ s, bag, icon: () => '', slot: 0, used: 0 })
  assert.deepEqual(Array.from(view().matchAll(/data-put="(\w+)" *>/g), m => m[1]).sort(), ['pompom', 'starterBoots', 'starterGloves', 'starterJacket'])
  s.swimming = true
  assert.match(view(), /data-put="starterJacket" disabled/)
  s.swimming = false
  for (const id of ['starterBoots', 'starterGloves', 'starterJacket']) assert.ok(bag.dropWear(id, false))
  assert.doesNotMatch(view(), /data-put="starter|data-piece="starterJacket"|data-shoes="starterBoots"/)
  assert.ok(!pockets(s, bag, carried(s, bag)).some(i => original.slice(2).includes(i.id)))
})
