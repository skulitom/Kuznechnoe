import assert from 'node:assert/strict'
import test from 'node:test'
import { remainder } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { inventoryGrid } from '../src/inventoryGrid.js'
import { carried, pockets } from '../src/items.js'
import { gearCells } from '../src/pocketMirror.js'
import { pocket, slotKeys } from '../src/pocket.js'

function kit(t, data = {}, mode = 'explore') {
  play(mode)
  t.after(() => play('explore'))
  let record = JSON.stringify({ crafts: { organizer: 2 }, clips: { neck: null }, rockets: 1, ...data }), fail = false
  const storage = () => ({ getItem: () => record, setItem(_, text) {
    if (fail) throw Error('Storage unavailable')
    record = text
  } })
  const s = { mode: 'walk', planted: [] }
  function load() {
    const bag = pocket(undefined, storage, null)
    carried(s, bag)
    return bag
  }
  return { s, load, bag: load(), block() { fail = true } }
}

test('a sheet and tin save one key set, a cup unlocks the second without forgetting the first', t => {
  const { s, bag, load } = kit(t, { crafts: {} })
  const tin = remainder('sgush'), cup = remainder('smetana')
  assert.equal(bag.saveKeySet(1), false)
  for (const id of ['tetrad', tin]) bag.buyFood(id)
  assert.ok(bag.craft('organizer', 1, tin, 'tetrad'))
  assert.equal(bag.portions('tetrad'), 11)
  carried(s, bag)
  assert.ok(bag.saveKeySet(1))
  assert.equal(bag.saveKeySet(2), false)
  const one = bag.keySet(1)
  assert.deepEqual(one, { lens: '1', rockets: '2', tetrad: '3' })
  bag.assignSlot('lens', '2')
  assert.equal(bag.activeKeySet, 0)
  bag.buyFood(cup)
  assert.ok(bag.craft('organizer', 2, cup))
  assert.ok(bag.saveKeySet(2))
  const two = bag.keySet(2)
  assert.deepEqual(two, { lens: '2', rockets: '1', tetrad: '3' })
  const back = load()
  for (const n of [1, 2, 1]) {
    assert.ok(back.recallKeySet(n))
    assert.deepEqual(back.state().slots, n === 1 ? one : two)
    assert.equal(load().activeKeySet, n)
    assert.deepEqual(back.keySet(1), one)
    assert.deepEqual(back.keySet(2), two)
  }
})

test('a missing stack frees the key, only the active upgraded set reclaims it on return', t => {
  for (const organizer of [1, 2]) {
    const { s, bag, load } = kit(t, { crafts: { organizer } })
    assert.ok(bag.saveKeySet(1))
    bag.useRocket()
    bag.takeSparklers(3)
    carried(s, bag)
    assert.equal(bag.itemAt('2'), 'sparklers')
    assert.ok(bag.recallKeySet(1))
    assert.equal(bag.itemAt('2'), 'sparklers')
    assert.equal(bag.rockets, 0)
    const back = load()
    back.takeRockets(2)
    carried(s, back)
    assert.equal(back.itemAt('2'), organizer === 2 ? 'rockets' : 'sparklers')
    assert.equal(back.itemAt('3'), organizer === 2 ? 'sparklers' : 'rockets')
    assert.ok(back.recallKeySet(1))
    assert.equal(back.itemAt('2'), 'rockets')
    assert.equal(back.itemAt('3'), 'sparklers')
    assert.equal(back.sparklers, 3)
    assert.equal(load().rockets, 2)
  }
})

test('a saved number stays available while its binoculars are worn', t => {
  const { s, bag, load } = kit(t)
  assert.ok(bag.saveKeySet(1))
  assert.equal(bag.keySet(1).lens, '1')
  assert.ok(bag.clip('neck', 'lens'))
  bag.takeSparklers(1)
  carried(s, bag)
  bag.assignSlot('lens', '2')
  assert.equal(bag.activeKeySet, 1)
  assert.ok(bag.recallKeySet(1))
  assert.deepEqual(load().state().slots, { sparklers: '1', rockets: '2' })
  assert.equal(bag.wornTools().neck, 'lens')
})

test('manual drags and key changes take priority until the player recalls a set again', t => {
  const { bag, load } = kit(t, { layers: ['coat'] }, 'tuesday')
  assert.ok(bag.saveKeySet(1))
  bag.moveCells(['coat', 18])
  assert.equal(bag.activeKeySet, 0)
  bag.moveCells(['rockets', 19], ['coat', 1])
  const back = load()
  assert.equal(back.activeKeySet, 0)
  assert.equal(back.position('rockets'), 19)
  assert.equal(back.itemAt('2'), 'coat')
  const worn = back.wornTools()
  assert.ok(back.recallKeySet(1))
  assert.deepEqual(back.wornTools(), worn)
  assert.equal(back.position('coat'), undefined)
  assert.equal(back.position('rockets'), undefined)
  assert.equal(back.itemAt('2'), 'rockets')
  assert.equal(gearCells({}, back, 0).filter(i => i.id === 'coat').length, 1)
  back.assignSlot('lens', '0')
  assert.equal(load().itemAt('0'), 'lens')
  assert.equal(load().activeKeySet, 0)
})

test('with all ten keys filled, a displaced stack stays visible and empties keep their shared key', t => {
  const { s, bag } = kit(t)
  const tin = remainder('sgush'), bottle = remainder('buratino')
  bag.buyFood(tin)
  Object.assign(s, { berries: 1, sticks: 3, leaves: 2, clocks: 1, burs: 1, blueberries: 2, raspberries: 2 })
  carried(s, bag)
  assert.ok(bag.saveKeySet(1))
  const saved = bag.keySet(1)
  assert.equal(Object.keys(saved).length, 10)
  assert.ok(saved.rests)
  bag.eatFood(tin)
  bag.takeSparklers(4)
  carried(s, bag)
  assert.equal(bag.slotFor('sparklers'), saved.rests)
  bag.buyFood(bottle)
  const items = pockets(s, bag)
  assert.equal(bag.slotFor('rests'), saved.rests)
  assert.deepEqual(new Set(Array.from(slotKeys, bag.itemAt)), new Set(Object.keys(saved)))
  const grid = inventoryGrid(items, 20, bag)
  assert.equal(grid.filter(i => i?.slot === 'sparklers').length, 1)
  assert.equal(grid.filter(Boolean).length, items.length)
  assert.equal(bag.portions(bottle), 1)
  assert.equal(bag.portions(tin), 0)
})

test('a new morning keeps the plan and never restores spent or lost supplies', t => {
  const { s, bag, load } = kit(t, {}, 'tuesday')
  bag.buyFood('alenka')
  carried(s, bag)
  assert.ok(bag.saveKeySet(1))
  const saved = bag.keySet(1)
  bag.nextDay()
  const back = load()
  assert.deepEqual(back.keySet(1), saved)
  assert.ok(back.recallKeySet(1))
  assert.equal(back.rockets, 0)
  assert.equal(back.portions('alenka'), 0)
  assert.deepEqual(back.state().slots, { lens: saved.lens })
  back.buyFood('alenka')
  carried(s, back)
  assert.equal(back.slotFor('alenka'), saved.alenka)
})

test('bad save data, out-of-range requests and edits of returned objects cannot alter shortcuts', t => {
  const bad = { 1: { lens: '0', rockets: '0', sparklers: 1, junk: '3', backpack: '4' }, 2: { rockets: '1' } }
  const { bag } = kit(t, { crafts: { organizer: 1 }, keySets: bad, activeKeySet: 2 })
  assert.equal(bag.activeKeySet, 0)
  bag.keySet(1).lens = '8'
  bag.state().keySets[1].lens = '7'
  assert.deepEqual(bag.keySet(1), { lens: '0', backpack: '4' })
  for (const n of ['1', 1.5, 0, 2, NaN, '__proto__']) {
    assert.equal(bag.saveKeySet(n), false)
    assert.equal(bag.recallKeySet(n), false)
    assert.equal(bag.keySet(n), null)
  }
  const empty = kit(t, { lenses: 0, rockets: 0 }).bag
  assert.equal(empty.saveKeySet(1), false)
  assert.equal(empty.recallKeySet(1), false)
})

test('failed saves restore the prior sets, active choice and every grid position', t => {
  const { bag, load, block } = kit(t)
  assert.ok(bag.saveKeySet(1))
  bag.moveCells(['rockets', 14])
  assert.ok(bag.saveKeySet(2))
  const before = bag.state()
  block()
  assert.equal(bag.saveKeySet(1), false)
  assert.deepEqual(bag.state(), before)
  assert.equal(bag.recallKeySet(1), false)
  assert.deepEqual(bag.state(), before)
  assert.deepEqual(load().state(), before)
})

test('each set remembers its own ready choice on the same number, independently of the hand and later moves', t => {
  const { bag, s, load } = kit(t, { food: { bely: 1, lisichka: 2, openok: 1, 'rest-pepsi': 1, 'rest-buratino': 1 } })
  const key = bag.slotFor('mushrooms')
  s.food = 'openok'
  const empty = bag.rests()[0]
  assert.ok(bag.saveKeySet(1))
  assert.equal(bag.keyPicks(1).get('mushrooms'), 'bely')
  assert.equal(bag.keyPicks(1).get('rests'), empty)
  bag.rememberItem('lisichka')
  bag.rememberItem('rest-pepsi')
  assert.ok(bag.saveKeySet(2))
  bag.keyPicks(1).set('mushrooms', 'openok')
  bag.state().keyPicks[2].mushrooms = 'openok'
  const back = load()
  back.moveCells(['mushrooms', 12])
  assert.ok(back.recallKeySet(1))
  assert.equal(back.slotFor('mushrooms'), key)
  assert.equal(back.rememberedItem('rests'), empty)
  assert.equal(back.rememberedItem('mushrooms'), 'bely')
  const drawn = () => pockets(s, back).find(i => i.slot === 'mushrooms').id
  assert.equal(drawn(), 'openok', 'applying a set never changes hands')
  s.food = null
  assert.equal(drawn(), 'bely')
  assert.ok(back.recallKeySet(2))
  assert.equal(drawn(), 'lisichka')
  assert.equal(load().rememberedItem('rests'), 'rest-pepsi')
  back.rememberItem('openok')
  assert.equal(drawn(), 'openok', 'automatic number assignment respects later manual picks')
  assert.equal(load().rememberedItem('mushrooms'), 'openok')
  assert.ok(back.recallKeySet(2))
  assert.equal(drawn(), 'lisichka')
})

test('old, damaged and unavailable set choices leave working items alone and cannot grant stock', t => {
  const { s, bag, load } = kit(t, {
    food: { bely: 1, lisichka: 1 }, stackPicks: { mushrooms: 'lisichka' },
    keySets: { 1: { mushrooms: '5' }, 2: { mushrooms: '6', fish: '7' } },
    keyPicks: { 2: { mushrooms: 'openok', rests: 'rest-pepsi', fish: 'bely' }, 3: { mushrooms: 'bely' } },
  })
  assert.ok(bag.recallKeySet(1))
  assert.equal(bag.rememberedItem('mushrooms'), 'lisichka')
  assert.ok(bag.recallKeySet(2))
  assert.deepEqual(bag.state().keyPicks, { 2: { mushrooms: 'openok' } })
  assert.equal(load().rememberedItem('mushrooms'), 'lisichka')
  assert.equal(bag.slotFor('mushrooms'), '6')
  assert.equal(bag.amount('openok'), 0)
  assert.equal(bag.amount('rest-pepsi'), 0)
  bag.buyFood('openok')
  carried(s, bag)
  assert.ok(bag.recallKeySet(2))
  assert.equal(bag.rememberedItem('mushrooms'), 'openok')
  bag.moveCells(['mushrooms', 14])
  assert.ok(bag.saveKeySet(2))
  assert.equal(load().state().keyPicks, undefined)
})

test('a failed overwrite or recall rolls back both pictures and keys', t => {
  const { bag, load, block } = kit(t, { food: { bely: 1, lisichka: 1 } })
  assert.ok(bag.saveKeySet(1))
  bag.rememberItem('lisichka')
  bag.assignSlot('mushrooms', '7')
  assert.ok(bag.saveKeySet(2))
  const before = bag.state()
  block()
  assert.equal(bag.saveKeySet(1), false)
  assert.deepEqual(bag.state(), before)
  assert.equal(bag.recallKeySet(1), false)
  assert.deepEqual(bag.state(), before)
  assert.deepEqual(load().state(), before)
})
