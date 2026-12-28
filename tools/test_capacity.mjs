import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { foodIds } from '../src/foodPlan.js'
import { pockets, quickItems } from '../src/items.js'
import { changeClip, changeWear, fits, kinds, packedGear, roomToDress, space, tryOnPair } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'

function visit(t, data = {}, game = 'tuesday') {
  play(game)
  t.after(() => play('explore'))
  let saved = JSON.stringify(data)
  const load = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, value) => { saved = value } }), null)
  const bag = load(), s = {}
  const groceries = n => foodIds.slice(0, n).forEach(id => bag.buyFood(id))
  return { bag, load, s, groceries }
}

test('binoculars only use storage and a number while stowed', t => {
  const { bag, load, s } = visit(t)
  assert.deepEqual(kinds(s, bag), [])
  assert.equal(pockets(s, bag)[0].key, undefined)
  bag.assignSlot('lens', '8')
  assert.equal(bag.itemAt('8'), undefined)
  assert.ok(changeClip(s, bag, 'neck', null))
  assert.equal(kinds(s, bag).length, 1)
  assert.equal(bag.slotFor('lens'), '1')
  bag.assignSlot('lens', '8')
  assert.equal(kinds(s, load()).length, 1)
  assert.equal(load().itemAt('8'), 'lens')
  assert.ok(changeClip(s, bag, 'neck', 'lens'))
  assert.equal(kinds(s, bag).length, 0)
  assert.equal(load().itemAt('8'), undefined)
  assert.equal(changeClip(s, bag, 'neck', 'whistle'), false)
  assert.equal(changeClip(s, bag, 'belt', 'lens'), false)
})

test('a mounted cassette player, wrist device and both occupied loops leave all ten numbers free', t => {
  const { s, bag } = visit(t, {
    pack: true, receiver: true, food: { karta: 1, pogoda: 1, kryuk: 1, nitka: 1 },
    clips: { watch: 'pogoda' }, slots: { magnitofon: '1', lens: '2', kryuk: '3', nitka: '4', pogoda: '5', karta: '6' },
  })
  bag.borrow('magnitofon')
  assert.deepEqual(bag.wornTools(), {
    neck: 'lens', watch: 'pogoda', map: 'karta', light: 'light', belt: 'kryuk', hip: 'nitka', strap: 'magnitofon',
  })
  assert.deepEqual(quickItems(s, bag), [])
  assert.equal(bag.state().slots, undefined)
  assert.ok(bag.clip('belt', null))
  assert.deepEqual(quickItems(s, bag).map(i => [i.id, i.key]), [['kryuk', '1']])
})

test('the pouch enlarges pockets and backpack without losing the slot for a stowed pack', t => {
  assert.equal(space({ pack: false }), 20)
  assert.equal(space({ pack: true }), 30)
  for (const [grade, capacity] of [[1, 22], [2, 25]]) {
    const { bag, load, s, groceries } = visit(t, { crafts: { pouch: grade } })
    assert.equal(space(bag), capacity)
    groceries(capacity - 1)
    assert.ok(changeClip(s, bag, 'neck', null))
    assert.equal(kinds(s, bag).length, capacity)
    assert.equal(fits(s, bag, foodIds[capacity]), false)
    assert.ok(fits(s, bag, foodIds[0]), 'another of the same kind still stacks')
    assert.ok(bag.takePack())
    assert.equal(space(load()), capacity + 10)
    assert.equal(changeWear(s, bag, 'back', null), false)
    assert.ok(changeClip(s, bag, 'neck', 'lens'))
    assert.ok(changeWear(s, bag, 'back', null))
    assert.equal(space(load()), capacity)
    assert.equal(kinds(s, load()).length, capacity)
    assert.equal(changeClip(s, bag, 'neck', null), false)
    assert.ok(changeWear(s, bag, 'back', 'backpack'))
    for (const id of foodIds.slice(capacity - 1, capacity + 10)) {
      assert.ok(fits(s, bag, id))
      bag.buyFood(id)
    }
    assert.equal(kinds(s, load()).length, capacity + 10)
    assert.equal(fits(s, bag, foodIds[capacity + 10]), false)
    bag.nextDay()
    assert.equal(space(load()), capacity)
  }
})

test('a full bag allows outfit swaps but has no room for an extra garment', t => {
  const { bag, load, s, groceries } = visit(t, { wardrobe: ['teal', 'puffer'], outfit: { top: 'puffer' } })
  s.mode = 'walk'
  groceries(18)
  assert.equal(kinds(s, bag).length, space(bag))
  assert.equal(roomToDress(s, bag, 'bottom', 'jeans'), false)
  assert.ok(roomToDress(s, bag, 'top', 'starterJacket'))
  assert.equal(roomToDress(s, bag, 'top', 'stripeKnit'), false)
  assert.equal(changeWear(s, bag, 'coat', null), false)
  assert.equal(changeWear(s, bag, 'legs', 'teal'), false)
  assert.equal(changeWear(s, bag, 'coat', 'stripeKnit'), false)
  assert.equal(load().top, 'puffer')
  assert.ok(changeWear(s, bag, 'coat', 'teal'))
  assert.equal(load().top, 'teal')
  assert.equal(kinds(s, bag).length, space(bag))
  bag.nextDay()
  s.swimming = true
  assert.equal(changeWear(s, bag, 'coat', null), false)
  s.swimming = false
  assert.ok(changeWear(s, bag, 'coat', null))
  assert.deepEqual(packedGear(s, load()).map(item => item.id), ['starterJacket', 'teal', 'puffer'])
})

test('hats swap at capacity, keep their counts overnight and never displace a helmet', t => {
  const { bag, load, s, groceries } = visit(t, { hats: { cap: 2, brim: -1, helmet: 1 }, hat: 'bogus' })
  assert.equal(bag.hat, 'pompom')
  assert.deepEqual(packedGear(s, bag), [{ id: 'cap', slot: 'cap', count: 2, wear: 'head' }])
  groceries(19)
  const wear = id => changeWear(s, bag, 'head', id)
  assert.equal(wear(null), false)
  assert.equal(wear('cap'), false, 'the second cap still needs its cell')
  assert.equal(wear('brim'), false, 'only owned hats')
  assert.equal(bag.hat, 'pompom')
  assert.ok(bag.dropHat('cap', true))
  assert.ok(wear('cap'))
  assert.equal(kinds(s, bag).length, space(bag))
  assert.equal(load().hat, 'cap')
  assert.equal(load().hats('pompom'), 1)
  s.helmet = 1
  assert.equal(wear('pompom'), false)
  assert.equal(wear(null), false, 'no space to pack a hard hat')
  bag.nextDay()
  assert.ok(wear(null))
  assert.equal(s.packedHelmet, 1)
  assert.equal(bag.hat, 'cap')
  assert.ok(wear(null))
  assert.equal(load().hat, null)
  assert.equal(load().hats('cap'), 1)
  assert.ok(wear('pompom'))
  assert.equal(load().hats('pompom'), 0)
})

test('free loops work at capacity, and new lightweight devices do not push a rope into the bag', t => {
  const { bag, load, s, groceries } = visit(t)
  groceries(20)
  assert.ok(fits(s, bag, 'verevka'))
  bag.buyFood('verevka')
  assert.equal(bag.wornTools().belt, 'verevka')
  assert.equal(changeClip(s, bag, 'belt', null), false)
  assert.ok(fits(s, bag, 'kryuk', 'nitka', 'karta', 'pogoda'))
  bag.buyFood('kryuk')
  bag.buyFood('nitka')
  assert.deepEqual(load().wornTools(), { watch: 'watch', light: 'light', neck: 'lens', belt: 'verevka', hip: 'kryuk' })
  assert.equal(kinds(s, load()).length, 20)
  assert.equal(changeClip(s, bag, 'belt', 'nitka'), false, 'no storage for the displaced rope')
  assert.ok(changeClip(s, bag, 'hip', 'verevka'), 'exchange the two worn tools')
  assert.deepEqual(load().wornTools(), { watch: 'watch', light: 'light', neck: 'lens', belt: 'kryuk', hip: 'verevka' })
  assert.ok(changeClip(s, bag, 'belt', null), 'the hook also fits when stowed')
  assert.equal(kinds(s, bag).length, 20)
})

test('a full bag cannot accept a rope if the loops are occupied or intentionally empty', t => {
  const { bag, load, s, groceries } = visit(t, { food: { kryuk: 1, nitka: 1 } })
  groceries(20)
  assert.equal(fits(s, bag, 'verevka'), false)
  assert.ok(changeClip(s, bag, 'hip', null))
  assert.equal(fits(s, load(), 'verevka'), false)
  bag.takePack()
  assert.ok(fits(s, bag, 'verevka'))
  bag.buyFood('verevka')
  assert.equal(kinds(s, bag).length, 21)
  assert.ok(changeClip(s, bag, 'hip', 'verevka'))
  assert.equal(kinds(s, bag).length, 20)
})

test('only the first spare pair uses space, and a swap that needs a new slot is refused', t => {
  const { bag, load, s, groceries } = visit(t, { lenses: 0 })
  groceries(20)
  assert.ok(fits(s, bag, 'whistle'))
  bag.buyFood('whistle')
  assert.equal(fits(s, bag, 'lens'), false)
  bag.eatFood('alenka', 99)
  bag.takeLens()
  assert.equal(bag.wornTools().neck, 'whistle')
  assert.ok(changeClip(s, bag, 'neck', 'lens'), 'one pair and the whistle trade places')
  assert.equal(fits(s, bag, 'lens'), false)
  assert.ok(changeClip(s, bag, 'neck', 'whistle'))
  assert.ok(fits(s, bag, 'lens'))
  bag.takeLens()
  assert.equal(changeClip(s, bag, 'neck', 'lens'), false)
  assert.equal(load().wornTools().neck, 'whistle')
  bag.eatFood('babaev', 99)
  assert.ok(changeClip(s, bag, 'neck', 'lens'))
  assert.equal(kinds(s, bag).length, 20)
  assert.ok(changeClip(s, bag, 'neck', null), 'the spare stack already exists')
  assert.equal(kinds(s, bag).length, 20)
  assert.equal(load().lenses, 2)
})

test('Explore saves above the limit can rearrange gear without increasing their storage', t => {
  const { bag, s, groceries } = visit(t, { food: { whistle: 1 } }, 'explore')
  groceries(22)
  assert.equal(kinds(s, bag).length, 23)
  assert.ok(changeClip(s, bag, 'neck', 'whistle'))
  assert.ok(!changeClip(s, bag, 'neck', null))
  assert.ok(fits(s, bag, 'verevka'))
  bag.buyFood('verevka')
  assert.equal(kinds(s, bag).length, 23)
  assert.ok(changeClip(s, bag, 'hip', 'verevka'))
  assert.equal(kinds(s, bag).length, 23)
})

test('an old map clips once, the forecast shares the wrist, and a thermos uses a spare loop', t => {
  const { bag, load, s } = visit(t, { food: { karta: 1, pogoda: 1, thermos: 4, verevka: 1 } })
  assert.equal(bag.wornTools().map, 'karta')
  assert.equal(bag.wornTools().watch, 'watch')
  assert.equal(bag.wornTools().hip, 'thermos')
  assert.equal(bag.wornTools().belt, 'verevka')
  assert.deepEqual(kinds(s, bag), [])
  const mapKey = () => pockets(s, bag).find(i => i.id === 'karta').key
  assert.equal(mapKey(), undefined)
  assert.equal(changeWear(s, bag, 'map', null), true)
  assert.equal(load().wornTools().map, undefined)
  assert.ok(mapKey())
  assert.equal(changeWear(s, bag, 'map', 'pogoda'), false)
  assert.equal(changeWear(s, bag, 'map', 'karta'), true)
  assert.equal(mapKey(), undefined)
  assert.equal(load().slotFor('karta'), undefined)
  assert.equal(changeWear(s, bag, 'watch', 'pogoda'), true)
  assert.equal(changeWear(s, bag, 'hip', null), true)
  assert.deepEqual(kinds(s, load()).map(i => i.id), ['thermos', 'watch'])
  assert.equal(changeWear(s, bag, 'watch', 'watch'), true)
  assert.equal(changeWear(s, bag, 'belt', 'thermos'), true)
  assert.deepEqual(kinds(s, load()).map(i => i.id), ['verevka'])
  assert.equal(load().portions('thermos'), 4)
})

test('gear can change places without taking a second slot, or taking anything away on a failed change', t => {
  const { bag, load, s, groceries } = visit(t, { pack: true, layers: ['hands'], wearing: ['hands'], pairs: ['rubber', 'felt'], shoes: 'felt' })
  s.mode = 'walk'
  s.helmet = 3
  groceries(17)
  assert.equal(space(bag), 30)
  assert.equal(changeWear(s, bag, 'back', null), false)
  bag.eatFood('alenka', 99)
  assert.ok(changeWear(s, bag, 'back', null))
  assert.equal(load().pack, false)
  assert.equal(load().hasPack, true)
  assert.equal(bag.takePack(), false)
  assert.equal(space(bag), 20)
  assert.equal(kinds(s, load()).length, 20)
  assert.ok(changeWear(s, bag, 'feet', 'rubber'))
  assert.deepEqual(packedGear(s, load()).map(i => i.id), ['backpack', 'starterGloves', 'starterBoots', 'felt'])
  for (const slot of ['watch', 'light', 'head', 'hands', 'feet']) assert.equal(changeWear(s, bag, slot, null), false)
  assert.equal(s.helmet, 3)
  assert.equal(load().shoes, 'rubber')
  assert.equal(load().layer('hands'), true)
  assert.ok(changeWear(s, bag, 'back', 'backpack'))
  assert.ok(load().pack)
  assert.ok(changeWear(s, bag, 'head', null))
  assert.equal(s.helmet, undefined)
  assert.equal(s.packedHelmet, 3)
  assert.ok(changeWear(s, bag, 'head', 'helmet'))
  assert.equal(s.helmet, 3)
  assert.equal(s.packedHelmet, undefined)
})

test('new pairs need space for the originals, owned pairs swap even at capacity', t => {
  const { bag, load, s, groceries } = visit(t)
  s.mode = 'walk'
  groceries(20)
  for (const [place, pair, starter, food] of [
    ['hands', 'hands', 'starterGloves', 'alenka'], ['feet', 'rubber', 'starterBoots', 'babaev'],
  ]) {
    assert.equal(bag.wornPair(place), starter)
    assert.equal(changeWear(s, bag, place, null), false)
    assert.equal(tryOnPair(s, bag, place, pair), false)
    assert.equal(changeWear(s, bag, place, pair), false)
    bag.eatFood(food, 99)
    assert.ok(tryOnPair(s, bag, place, pair))
    assert.equal(load().wornPair(place), pair)
    assert.equal(kinds(s, bag).length, space(bag))
    assert.equal(tryOnPair(s, bag, place, pair), false)
    assert.ok(changeWear(s, bag, place, starter))
    assert.equal(load().wornPair(place), starter)
    assert.ok(tryOnPair(s, bag, place, pair))
    assert.equal(kinds(s, bag).length, space(bag))
  }
  assert.ok(bag.layer('hands'))
  assert.equal(bag.shoes, 'rubber')
  assert.ok(changeWear(s, bag, 'hands', 'starterGloves'))
  assert.ok(changeWear(s, bag, 'feet', 'starterBoots'))
  assert.equal(bag.layer('hands'), false)
  assert.equal(bag.shoes, 'street')
})

test('clothing must be found before wearing, stays put while climbing and resets if stowed', t => {
  const { bag, load, s } = visit(t)
  s.mode = 'walk'
  for (const [place, id] of [['coat', 'coat'], ['feet', 'studs'], ['back', 'backpack'], ['head', 'helmet']]) assert.equal(changeWear(s, bag, place, id), false)
  assert.ok(bag.tryLayer('coat') && bag.tryPair('studs') && bag.takePack())
  s.climb = true
  assert.equal(changeWear(s, bag, 'feet', null), false)
  assert.equal(changeWear(s, bag, 'coat', null), false)
  s.climb = false
  for (const place of ['feet', 'coat', 'back']) assert.ok(changeWear(s, bag, place, null))
  const now = load()
  assert.deepEqual(kinds(s, now).map(i => i.id), ['backpack', 'coat', 'starterBoots', 'studs'])
  for (const [place, id] of [['coat', 'coat'], ['feet', 'studs'], ['back', 'backpack']]) assert.ok(changeWear(s, now, place, id))
  assert.deepEqual(kinds(s, now).map(i => i.id), ['starterBoots'])
  assert.ok(collectToken(now) && now.installChip() && now.registerKit())
  for (const place of ['feet', 'coat', 'back']) assert.ok(changeWear(s, now, place, null))
  now.nextDay({ gear: true, limit: 0 })
  assert.deepEqual(kinds(s, load()).map(i => i.id), ['starterBoots'])
  assert.equal(load().socks, true)
  assert.equal(load().hasPack, false)
  assert.equal(load().hasLayer('coat'), false)
  assert.equal(load().hasPair('studs'), false)
})
