import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { food, foodCount, foodIds, roomFor } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { pockets, quickItems } from '../src/items.js'
import { changeClip, changeWear, collectRockets, fits, fitsDecoration, inPockets, kinds, packedGear, roomToDress, space, tryOnLayer, tryOnPair } from '../src/lostPlan.js'
import { inventoryGrid } from '../src/inventoryGrid.js'
import { pocket } from '../src/pocket.js'
import { rareIds } from '../src/rarePlan.js'
import { ropeId } from '../src/ropePlan.js'
import { ropePlay } from '../src/ropes.js'
import { kitchenCarton } from '../src/teaPlan.js'

function visit(t, data = {}, game = 'tuesday') {
  play(game)
  t.after(() => play('explore'))
  let saved = JSON.stringify(data)
  const load = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, value) => { saved = value } }), null)
  const bag = load(), s = {}
  const groceries = n => foodIds.slice(0, n).forEach(id => bag.buyFood(id))
  return { bag, load, s, groceries }
}

test('a fitting cannot occupy the only place left for a pending pickup', t => {
  for (const [piece, tryOn] of [
    ['starterJacket', (s, bag) => roomToDress(s, bag, 'top', 'teal')],
    ['starterTrousers', (s, bag) => roomToDress(s, bag, 'bottom', 'jeans')],
    ['starterGloves', (s, bag) => tryOnPair(s, bag, 'hands', 'hands')],
    ['starterBoots', (s, bag) => tryOnPair(s, bag, 'feet', 'rubber')],
    ['starterJacket', (s, bag) => tryOnLayer(s, bag, 'coat')],
    ['starterTrousers', (s, bag) => tryOnLayer(s, bag, 'legs')],
  ]) {
    const { s, bag, groceries } = visit(t)
    s.mode = 'walk'
    groceries(space(bag))
    assert.ok(bag.dropWear(piece, false))
    const release = bag.reserve(piece)
    assert.equal(tryOn(s, bag), false, piece)
    bag.eatFood('alenka', 99)
    assert.ok(tryOn(s, bag), piece)
    release()
    assert.ok(bag.takeWear(piece, false))
    assert.equal(kinds(s, bag).length, space(bag))
  }
})

test('putting on a layer from the bag frees a pocket for a returning jacket', t => {
  const { s, bag, groceries, load } = visit(t, { layers: ['coat'] })
  s.mode = 'walk'
  groceries(space(bag) - 1)
  assert.ok(bag.dropWear('starterJacket', false))
  const release = bag.reserve('starterJacket')
  assert.ok(tryOnLayer(s, bag, 'coat'))
  assert.ok(bag.layer('coat'))
  release()
  assert.ok(bag.takeWear('starterJacket', false))
  assert.equal(kinds(s, load()).length, space(bag))
  assert.equal(tryOnLayer(s, bag, 'coat'), false)
})

test('empties share a visible stack without taking a pocket, even in transit', t => {
  const { s, bag, load, groceries } = visit(t)
  groceries(space(bag))
  const { food: id, packKey } = kitchenCarton
  const meals = foodPlay({ s, bag, fits: id => fits(s, bag, id) })
  assert.ok(meals.stow(id, packKey))
  assert.ok(load().swept(packKey))
  const release = bag.reserve('rest-buratino')
  assert.equal(inPockets(s, bag).length, space(bag))
  assert.equal(kinds(s, bag).length, space(bag) + 1)
  release()
  bag.buyFood('rest-buratino')
  assert.ok(fits(s, bag, 'rest-alenka'))
  assert.ok(!fits(s, bag, foodIds[20]))
  assert.equal(inPockets(s, bag).length, space(bag))
  assert.equal(kinds(s, bag).filter(i => i.slot === 'rests').length, 1)
  assert.equal(inPockets(s, load()).length, space(bag))
  const wrappers = quickItems(s, bag).filter(item => item.slot === 'rests')
  assert.equal(wrappers.length, 1)
  assert.equal(wrappers[0].items.length, 2)
  assert.equal(load().portions(id), 1)
})

function folding(t, pages) {
  const { s, bag, load, groceries } = visit(t, { food: { tetrad: pages } })
  Object.assign(s, { mode: 'walk', food: 'tetrad' })
  let refused = 0
  const meals = foodPlay({ s, bag, player: {}, fits: id => fits(s, bag, id),
    refuse() { refused++ },
    hold(id) { s.food = id; meals.held() } })
  meals.held()
  return { s, bag, load, groceries, meals, refused: () => refused }
}

test('a paper plane needs a pocket unless it replaces the last page or joins a stack', t => {
  for (const [pages, planes, allowed] of [[2, 0, false], [1, 0, true], [2, 1, true]]) {
    const { s, bag, load, groceries, meals, refused } = folding(t, pages)
    if (planes) bag.buyFood('samolyotik')
    groceries(space(bag) - 1 - planes)
    assert.equal(kinds(s, bag).length, space(bag))
    meals.press()
    meals.step(5)
    meals.step(5)
    assert.equal(refused(), Number(!allowed))
    assert.equal(bag.portions('samolyotik'), planes + Number(allowed))
    assert.equal(load().portions('tetrad'), pages - Number(allowed))
    assert.equal(s.mealMore, false)
    assert.ok(kinds(s, bag).length <= space(bag))
  }
})

test('a last page cannot free a pocket twice or overflow a saved stack of planes', t => {
  const { bag, groceries, meals } = folding(t, 1)
  groceries(space(bag) - 1)
  const release = bag.reserve('tetrad', 12)
  assert.ok(!meals.press())
  release()
  assert.ok(meals.press())
  meals.step(5)
  assert.equal(bag.portions('samolyotik'), 1)

  const old = folding(t, 1)
  old.bag.buyFood('samolyotik', roomFor)
  old.meals.press()
  old.meals.step(5)
  assert.equal(old.bag.portions('tetrad'), 1)
  assert.equal(old.bag.portions('samolyotik'), roomFor)
  assert.equal(old.load().portions('tetrad'), 1)
})

test('a fold checks the packet limit again when a pickup starts during the animation', t => {
  const { bag, meals } = folding(t, 2)
  bag.buyFood('alenka', food('alenka').portions * (roomFor - 2))
  assert.ok(meals.press())
  const release = bag.reserve('buratino', food('buratino').portions)
  meals.step(5)
  assert.equal(foodCount(bag), roomFor)
  assert.equal(bag.portions('tetrad'), 2)
  release()
  assert.ok(meals.press())
  meals.step(5)
  assert.equal(foodCount(bag), roomFor)
  assert.equal(bag.portions('samolyotik'), 1)
})

test('a rope in transit keeps the last pocket and cannot be collected or handed over twice', t => {
  for (const outcome of ['yes gone 1', 'no', 'leave', 'all', 'adopt']) {
    const { s, bag, load, groceries } = visit(t)
    groceries(space(bag) - 1)
    let guest = true
    const asks = []
    const ropes = ropePlay({ s, bag, guest: () => guest, ask: text => asks.push(text), gain: () => bag.buyFood(ropeId) })
    const meals = foodPlay({ s, bag, fits: id => fits(s, bag, id) })
    ropes.receive('all')
    assert.ok(meals.hasRoom(ropeId))
    assert.equal(ropes.act({ act: 'untie', id: 1 }), 'untie')
    for (const dt of [0, 4]) {
      ropes.step(dt)
      assert.equal(meals.hasRoom(ropeId), false)
      assert.equal(meals.hasRoom(foodIds[21]), false)
      assert.ok(meals.hasRoom(foodIds[0]), 'can still add to an existing stack')
      assert.equal(changeWear(s, bag, 'watch', null), false)
      assert.ok(!ropes.act({ act: 'untie', id: 2 }))
      assert.equal(bag.portions(ropeId), 0)
    }
    assert.deepEqual(asks, ['take 1'])
    assert.equal(kinds(s, load()).length, space(bag) - 1, 'no phantom pickup in a save')
    if (outcome === 'leave') {
      guest = false
      ropes.step(.1)
    } else if (outcome === 'adopt') ropes.adopt()
    else ropes.receive(outcome)
    const taken = outcome === 'yes gone 1'
    assert.equal(bag.incoming.size, 0)
    assert.equal(meals.hasRoom(foodIds[21]), !taken)
    assert.equal(bag.portions(ropeId), Number(taken))
    assert.equal(load().portions(ropeId), Number(taken))
  }
})

test('a returning rope counts towards the shopping limit until the host settles the request', t => {
  for (const reply of ['yes', 'no', 'silent', 'all']) {
    const { s, bag, load } = visit(t)
    bag.buyFood('alenka', (roomFor - 1) * food('alenka').portions)
    bag.buyFood(ropeId)
    const ropes = ropePlay({ s, bag, guest: () => true, ask: () => true, gain: () => bag.buyFood(ropeId) })
    const meals = foodPlay({ s, bag, fits: id => fits(s, bag, id) })
    if (reply !== 'silent') ropes.receive('all')
    assert.ok(ropes.use({ x: 0, y: 12, z: -3, yaw: 3, length: 30 }))
    bag.eatFood(ropeId)
    assert.equal(meals.hasRoom('alenka'), false)
    assert.equal(foodCount(bag), roomFor)
    ropes.step(3)
    if (reply !== 'silent') {
      assert.equal(bag.portions(ropeId), 0, 'slow reply from a host that knows ropes')
      ropes.receive(reply)
    }
    assert.equal(bag.incoming.size, 0)
    assert.equal(meals.hasRoom('alenka'), reply === 'yes')
    assert.equal(load().portions(ropeId), Number(reply !== 'yes'))
  }
})

test('snowman decorations need space in their stack as well as a pocket', t => {
  const { s, bag } = visit(t)
  s.blueberries = 97
  assert.ok(fitsDecoration(s, bag, 'blueberries', 2))
  assert.equal(fitsDecoration(s, bag, 'blueberries', 3), false)
  s.sticks = 29
  const release = bag.reserve('sticks')
  assert.equal(fitsDecoration(s, bag, 'sticks', 1), false)
  release()
  assert.ok(fitsDecoration(s, bag, 'sticks', 1))
  bag.buyFood('ledyanka')
  assert.equal(fitsDecoration(s, bag, 'ledyanka', 1), false)
  bag.buyFood('alenka', (roomFor - 1) * food('alenka').portions)
  assert.equal(fitsDecoration(s, bag, 'carrot', 1), false)
})

test('standing rockets stay put until there is room to take them back', t => {
  const { bag, load, s, groceries } = visit(t)
  const first = {}, second = { rare: 1 }, third = { rare: 2 }
  s.planted = [first, second, third]
  groceries(space(bag))
  assert.equal(collectRockets(s, bag, first), false)
  assert.equal(collectRockets(s, bag), false)
  assert.deepEqual(s.planted, [first, second, third])
  assert.equal(bag.rockets, 0)
  bag.eatFood(foodIds[0], bag.portions(foodIds[0]))
  assert.equal(collectRockets(s, bag), false, 'one pocket cannot take both kinds')
  assert.deepEqual(collectRockets(s, bag, first), { rockets: 1 })
  assert.deepEqual(s.planted, [second, third])
  assert.equal(collectRockets(s, bag, first), false, 'the old target is gone')
  assert.equal(collectRockets(s, bag), false)
  bag.eatFood(foodIds[1], bag.portions(foodIds[1]))
  assert.deepEqual(collectRockets(s, bag), { [rareIds[0]]: 1, [rareIds[1]]: 1 })
  assert.deepEqual(s.planted, [])
  assert.equal(kinds(s, bag).length, space(bag))
  const saved = load()
  assert.equal(saved.rockets, 1)
  for (const id of rareIds.slice(0, 2)) assert.equal(saved.portions(id), 1)
})

test('a full bag can still recover every rocket into existing stacks', t => {
  const { bag, load, s, groceries } = visit(t, { rockets: 1 }, 'explore')
  groceries(space(bag) - 2)
  bag.buyFood(rareIds[0])
  s.planted = [{}, {}, { rare: 1 }, { rare: 1 }, { rare: 2 }]
  assert.equal(kinds(s, bag).length, space(bag))
  assert.deepEqual(collectRockets(s, bag), { rockets: 2, [rareIds[0]]: 2, [rareIds[1]]: 1 })
  assert.equal(collectRockets(s, bag), false)
  const saved = load()
  assert.equal(saved.rockets, 3)
  assert.equal(saved.portions(rareIds[0]), 3)
  assert.equal(saved.portions(rareIds[1]), 1)
  assert.equal(kinds(s, saved).length, space(saved))
})

test('a stack that cannot survive a reload leaves the entire row of rockets outside', t => {
  for (const data of [{ rockets: Number.MAX_SAFE_INTEGER }, { food: { [rareIds[0]]: roomFor } }]) {
    const { bag, s } = visit(t, data)
    s.planted = [{}, { rare: 1 }]
    const before = bag.state()
    assert.equal(collectRockets(s, bag), false)
    assert.deepEqual(s.planted, [{}, { rare: 1 }])
    assert.deepEqual(bag.state(), before)
  }
})

test('rare rockets share the shopping bag limit, ordinary rockets do not', t => {
  const { bag, s } = visit(t)
  bag.buyFood('alenka', (roomFor - 1) * food('alenka').portions)
  const first = { rare: 2 }, second = { rare: 2 }, regular = {}
  s.planted = [first, second, regular]
  assert.equal(collectRockets(s, bag), false)
  assert.deepEqual(collectRockets(s, bag, first), { [rareIds[1]]: 1 })
  assert.deepEqual(collectRockets(s, bag, regular), { rockets: 1 })
  assert.equal(collectRockets(s, bag, second), false)
  assert.deepEqual(s.planted, [second])
})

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

test('a mounted cassette player, map and wrist device leave the numbers to what is in the pockets', t => {
  const { s, bag } = visit(t, {
    pack: true, receiver: true, food: { karta: 1, pogoda: 1 },
    clips: { watch: 'pogoda' }, slots: { magnitofon: '1', lens: '2', pogoda: '5', karta: '6' },
  })
  bag.borrow('magnitofon')
  assert.deepEqual(bag.wornTools(), {
    neck: 'lens', watch: 'pogoda', map: 'karta', light: 'light', strap: 'magnitofon',
  })
  assert.deepEqual(quickItems(s, bag).map(i => i.id), ['watch'], 'the watch came off for the wrist device')
  assert.deepEqual(bag.state().slots, { watch: '1' })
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

test('handheld tools use ordinary pockets and shortcuts, even with old belt and hip assignments', t => {
  const { bag, load, s } = visit(t, {
    food: { verevka: 1, thermos: 4, kryuk: 1, nitka: 1 },
    clips: { belt: 'kryuk', hip: 'nitka', watch: 'watch' },
    slots: { verevka: '4', thermos: '7' },
  })
  assert.deepEqual(bag.wornTools(), { neck: 'lens', light: 'light', watch: 'watch' })
  const tools = ['kryuk', 'nitka', 'thermos', 'verevka']
  assert.deepEqual(kinds(s, bag).map(i => i.id).sort(), tools)
  const keys = Object.fromEntries(quickItems(s, bag).map(i => [i.id, i.key]))
  assert.deepEqual(keys, { verevka: '4', thermos: '7', kryuk: '1', nitka: '2' })
  for (const item of tools) {
    for (const slot of ['belt', 'hip', 'neck', 'watch', 'map', 'light']) assert.equal(changeWear(s, bag, slot, item), false)
  }
  const next = load()
  assert.deepEqual(next.state().clips, { watch: 'watch' })
  assert.equal(next.portions('thermos'), 4)
  for (const id of tools) assert.equal(next.itemAt(keys[id]), id)
})

test('all four handheld tools need space, but an older overfull save keeps every item accessible', t => {
  const { bag, s, groceries } = visit(t, { clips: { belt: 'verevka', hip: 'thermos' }, food: { verevka: 1, thermos: 4 } })
  groceries(18)
  assert.equal(kinds(s, bag).length, space(bag))
  assert.ok(fits(s, bag, 'karta', 'pogoda'))
  for (const id of ['kryuk', 'nitka']) assert.equal(fits(s, bag, id), false)
  groceries(20)
  assert.equal(kinds(s, bag).length, 22)
  const cells = inventoryGrid(quickItems(s, bag), space(bag), bag)
  assert.equal(new Set(cells.map(cell => cell.id)).size, 22)
  assert.ok(fits(s, bag, 'alenka'))
  assert.equal(fits(s, bag, 'kryuk'), false)
  assert.ok(bag.takePack())
  assert.ok(fits(s, bag, 'kryuk', 'nitka'))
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
  for (const id of ['verevka', 'thermos']) assert.equal(fits(s, bag, id), false)
  assert.ok(bag.takePack())
  bag.buyFood('verevka')
  assert.equal(kinds(s, bag).length, 24)
  assert.equal(changeClip(s, bag, 'hip', 'verevka'), false)
})

test('an old map clips once and the forecast shares the wrist without moving pocket tools', t => {
  const { bag, load, s } = visit(t, { food: { karta: 1, pogoda: 1, thermos: 4, verevka: 1 } })
  assert.equal(bag.wornTools().map, 'karta')
  assert.equal(bag.wornTools().watch, 'watch')
  assert.deepEqual(kinds(s, bag).map(i => i.id).sort(), ['thermos', 'verevka'])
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
  assert.deepEqual(kinds(s, load()).map(i => i.id).sort(), ['thermos', 'verevka', 'watch'])
  assert.equal(changeWear(s, bag, 'watch', 'watch'), true)
  assert.deepEqual(kinds(s, load()).map(i => i.id).sort(), ['thermos', 'verevka'])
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
