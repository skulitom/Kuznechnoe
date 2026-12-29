import assert from 'node:assert/strict'
import test from 'node:test'
import { play, ownKey } from '../src/gameMode.js'
import { garments } from '../src/garments.js'
import { punchOrder } from '../src/imprintPlan.js'
import { cleanupBonus, cleanupGoal, containerRate, pocket, recyclingRate, stampPrice } from '../src/pocket.js'
import { noteValues } from '../src/roublePlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function wallet(initial) {
  const records = new Map([[ownKey('pocket.v1'), JSON.stringify({ currency: 2, ...initial })]])
  const store = {
    writes: 0,
    getItem: key => records.get(key),
    setItem(key, data) {
      if (store.full) throw Error('Full')
      store.writes++
      records.set(key, data)
    },
  }
  return { load: () => pocket(undefined, () => store, null), store }
}

const empty = { banknotes: 0, recycling: 0, returns: 0, fish: 0, refunds: 0, garments: 0, fees: 0, shopping: 0, earned: 0, spent: 0 }
const equipment = { neural: true, issued: true, signed: ['school'], weighbill: 3, tracings: punchOrder,
  layers: ['coat'], wearing: ['coat'], fitted: ['coat'] }

test('the book records successful payments only, separately from the opening balance', () => {
  const opening = 25_000
  const { load } = wallet({ ...equipment, crafts: { ledger: 1 }, roubles: opening, food: { 'rest-goroshek': 1 } })
  const bag = load()
  assert.deepEqual(bag.ledger, empty)
  assert.equal(bag.returnValue, 0)
  assert.equal(bag.returnContainers(), 0)
  assert.equal(bag.takeNote(1, 0), noteValues[0])
  assert.equal(bag.takeNote(1, 0), 0)
  assert.equal(bag.recycleEmpties(), recyclingRate)
  assert.equal(bag.recycle(2), 2 * recyclingRate)
  assert.ok(bag.buyGarment('jeans'))
  assert.equal(bag.buyGarment('jeans'), false)
  assert.equal(bag.buyGarment('puffer'), false)
  assert.ok(bag.purchaseFood('bulochka', 85))
  assert.equal(bag.purchaseFood('tetrad', opening), false)
  bag.buyFood('alenka') // A gift costs nothing.
  assert.ok(bag.stampTop('school', true))
  assert.equal(bag.stampTop('school', true), false)
  assert.ok(bag.punchRoll('286'))
  assert.equal(bag.punchRoll('286'), false)
  assert.equal(bag.redeemHatch('heat'), stampPrice)
  assert.equal(bag.redeemHatch('heat'), 0)
  const earned = noteValues[0] + 3 * recyclingRate + 2 * stampPrice, spent = garments.jeans.price + stampPrice + 85
  const expected = { earned, spent, banknotes: noteValues[0], recycling: 3 * recyclingRate, returns: 0, fish: 0, refunds: 2 * stampPrice,
    garments: garments.jeans.price, fees: stampPrice, shopping: 85 }
  assert.deepEqual(bag.ledger, expected)
  bag.ledger.banknotes = 500
  bag.nextDay()
  assert.deepEqual(load().ledger, expected)
  assert.equal(load().roubles, opening + earned - spent)
  play('tuesday', '123456abcdef')
  assert.equal(load().ledger, null)
})

test('the hundredth bottle survives a reload and is paid for exactly once', () => {
  const { load } = wallet({ crafts: { ledger: 2 }, roubles: 0, food: { 'rest-buratino': 99, buratino: 1 } })
  const bag = load()
  assert.ok(bag.usePortion('buratino', true))
  assert.equal(bag.portions('rest-buratino'), 100)
  const back = load()
  assert.equal(back.portions('rest-buratino'), 100)
  assert.equal(back.returnContainers(), 100 * containerRate)
  assert.equal(load().returnContainers(), 0)
  assert.equal(load().roubles, 100 * containerRate)
})

test('station returns work before registration and count only owned empty bottles, jars and tins', () => {
  const keep = { buratino: 2, 'rest-smetana': 1, 'rest-treugolnik': 1, 'rest-alenka': 1, 'rest-mishka': 1 }
  const { load, store } = wallet({ crafts: { ledger: 2 }, roubles: 3,
    food: { ...keep, 'rest-buratino': 2, 'rest-jam': 1, 'rest-sgush': 3 } })
  const bag = load()
  bag.borrow('rest-pepsi')
  assert.equal(bag.recycleEmpties(), 0)
  assert.equal(containerRate, 20)
  assert.equal(bag.returnValue, 120)
  assert.equal(bag.returnContainers(), 120)
  assert.equal(bag.returnValue, 0)
  assert.equal(bag.returnContainers(), 0)
  assert.equal(store.writes, 1)
  assert.equal(bag.portions('rest-pepsi'), 1)
  assert.deepEqual(load().state().food, keep)
  assert.equal(load().roubles, 123)
  assert.equal(load().recycled, 0)
  assert.deepEqual(load().ledger, { ...empty, earned: 120, returns: 120 })
})

test('only registered bins contribute to daily cleanup and the ledger counts the bonus once per day', () => {
  const { load, store } = wallet({ ...equipment, crafts: { ledger: 2 },
    food: { 'rest-pepsi': 1, 'rest-mishka': 2 } })
  const bag = load()
  assert.equal(cleanupBonus, 2500)
  const first = (cleanupGoal - 1) * recyclingRate
  assert.equal(bag.recycle(cleanupGoal - 1), first)
  assert.equal(bag.returnContainers(), containerRate)
  assert.equal(load().recycled, cleanupGoal - 1)
  assert.equal(bag.recyclingPay(2), 2 * recyclingRate + cleanupBonus)
  const before = bag.state()
  store.full = true
  assert.equal(bag.recycleEmpties(), 0)
  assert.equal(bag.recycle(), 0)
  assert.deepEqual(bag.state(), before)
  assert.deepEqual(load().state(), before)
  store.full = false
  assert.equal(bag.recycleEmpties(), 2 * recyclingRate + cleanupBonus)
  assert.equal(bag.recycle(), recyclingRate)
  const today = first + 3 * recyclingRate + cleanupBonus
  assert.deepEqual(load().ledger, { ...empty, earned: today + containerRate, recycling: today, returns: containerRate })
  bag.nextDay()
  const next = load()
  assert.equal(next.recycled, 0)
  assert.deepEqual(next.earnings, [{ id: 'rest-mishka', count: 2, amount: 2 * recyclingRate }])
  assert.equal(next.earningsBonus, cleanupBonus)
  assert.equal(next.recycle(cleanupGoal), cleanupGoal * recyclingRate + cleanupBonus)
  const total = today + cleanupGoal * recyclingRate + cleanupBonus
  assert.equal(load().ledger.recycling, total)
  assert.equal(load().ledger.earned, total + containerRate)
  assert.equal(load().roubles, total + containerRate)
})

test('a failed write restores the wallet, ledger, order of empties and unclaimed receipts together', () => {
  const { load, store } = wallet({ ...equipment, crafts: { ledger: 2 }, roubles: 25_000,
    food: { 'rest-buratino': 2, 'rest-korovka': 1, 'rest-kakao': 3 } })
  const bag = load()
  assert.equal(bag.takeNote(1, 0), noteValues[0])
  const before = bag.state(), rests = bag.rests()
  store.full = true
  assert.equal(bag.takeNote(1, 1), 0)
  assert.equal(bag.recycleEmpties(), 0)
  assert.equal(bag.returnContainers(), 0)
  assert.equal(bag.returnValue, 100)
  assert.deepEqual(bag.rests(), rests)
  assert.equal(bag.purchaseFood('bulochka', 85), false)
  assert.equal(bag.purchaseFood('thermos', 0), false)
  assert.equal(bag.buyGarment('teal'), false)
  assert.equal(bag.punchRoll('286'), false)
  assert.equal(bag.redeemHatch('cold'), 0)
  assert.equal(bag.stampTop('school', true), false)
  assert.deepEqual(bag.state(), before)
  assert.deepEqual(load().state(), before)
  store.full = false
  assert.ok(bag.purchaseFood('bulochka', 85))
  assert.equal(bag.returnContainers(), 100)
  assert.deepEqual(load().ledger, { ...empty, earned: noteValues[0] + 100, banknotes: noteValues[0],
    returns: 100, shopping: 85, spent: 85 })
})

test('inactive and damaged records never grant money or consume containers', () => {
  const seed = { food: { 'rest-pepsi': 1 }, roubles: Number.MAX_SAFE_INTEGER,
    ledger: { earned: 500, spent: 3, fees: -7, garments: '11', returns: 1.5, refunds: true, banknotes: noteValues[0] } }
  const noBook = wallet(seed).load()
  assert.equal(noBook.ledger, null)
  assert.equal(noBook.state().ledger, undefined)
  assert.equal(noBook.returnContainers(), 0)
  const bag = wallet({ ...seed, crafts: { ledger: 2 } }).load()
  assert.deepEqual(bag.ledger, { ...empty, banknotes: noteValues[0], earned: noteValues[0] })
  assert.equal(bag.returnValue, 0)
  assert.equal(bag.returnContainers(), 0)
  assert.equal(bag.portions('rest-pepsi'), 1)
  play('explore')
  const other = wallet({ ...seed, crafts: { ledger: 2 } }).load()
  assert.equal(other.returnValue, 0)
  assert.equal(other.returnContainers(), 0)
  assert.equal(other.portions('rest-pepsi'), 1)
  assert.equal(other.ledger, null)
  assert.equal(other.roubles, 0)
})

test('a parts roll keeps the right number from each stack at the grocer and the bin', () => {
  const bottle = 'rest-buratino', tin = 'rest-sgush', carton = 'rest-prosto'
  const { load, store } = wallet({ ...equipment, crafts: { roll: 2, ledger: 2 }, partPins: ['wraps', 'tracker'],
    food: { [bottle]: 5, [tin]: 1, [carton]: 6 } })
  const bag = load()
  assert.equal(bag.keptEmpties(), 4)
  assert.equal(bag.keptEmpties(true), 2)
  assert.equal(bag.returnValue, 4 * containerRate)
  assert.equal(bag.returnContainers(), 4 * containerRate)
  assert.equal(bag.returnValue, 0)
  assert.deepEqual(load().state().food, { [bottle]: 2, [carton]: 6 })
  const before = bag.state()
  store.full = true
  assert.equal(bag.recycleEmpties(), 0)
  assert.deepEqual(bag.state(), before)
  store.full = false
  assert.equal(bag.recycleEmpties(), 4 * recyclingRate)
  assert.equal(bag.recycled, 4)
  assert.equal(bag.recycleEmpties(), 0)
  assert.deepEqual(load().state().food, { [bottle]: 2, [carton]: 2 })
  assert.ok(bag.pinProject('wraps', false))
  assert.equal(bag.recycleEmpties(), 2 * recyclingRate + cleanupBonus)
  assert.deepEqual(load().state().food, { [bottle]: 1, [carton]: 1 })
})
