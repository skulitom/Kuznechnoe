import assert from 'node:assert/strict'
import test from 'node:test'
import { catchPrice, fishPrices, mixedBonus } from '../src/fishMarket.js'
import { fishIds } from '../src/fishPlan.js'
import { ownKey, play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const order = ['shchuka', 'okun', 'plotva']
const food = { shchuka: 1, okun: 2, plotva: 1, yorsh: 1 }
function market(crafts, initial = {}) {
  const records = new Map([[ownKey('pocket.v1'), JSON.stringify({ food, crafts, currency: 2, ...initial })]])
  const storage = {
    writes: 0,
    getItem: key => records.get(key),
    setItem(key, data) {
      if (storage.full) throw Error('Full')
      storage.writes++
      records.set(key, data)
    },
  }
  const load = () => pocket(undefined, () => storage, null)
  return { bag: load(), load, storage }
}

test('both creels quote whole prices for each lake fish and nothing from the kitchen or grocery shelf', () => {
  assert.ok(Object.isFrozen(fishPrices))
  assert.deepEqual(Object.keys(fishPrices).sort(), [...fishIds].sort())
  for (const id of fishIds) {
    assert.ok(Number.isSafeInteger(fishPrices[id]) && fishPrices[id] > 0)
    for (const grade of [1, 2]) assert.equal(catchPrice(grade, [id]), fishPrices[id])
  }
  for (const ids of [null, 'okun', [], new Array(1), ['okun', 'plotva'], fishIds, ['okun', 'okun', 'plotva'],
    ['fire-fish'], ['fire-chunks'], ['kilka'], ['__proto__'], ['constructor'], [['shchuka']]]) {
    assert.equal(catchPrice(2, ids), 0)
  }
  assert.equal(mixedBonus, 50)
})

test('a single kept fish pays into the wallet before registration or a ledger, once per fish', () => {
  const { bag, storage, load } = market({ creel: 1 }, { roubles: 7 })
  assert.equal(bag.fishQuote(order), 0)
  assert.equal(bag.sellFish(order), 0)
  assert.equal(bag.fishQuote(['okun']), 40)
  assert.equal(storage.writes, 0)
  assert.equal(bag.sellFish(['okun']), 40)
  assert.equal(storage.writes, 1)
  assert.equal(bag.portions('okun'), 1)
  assert.equal(bag.sellFish(['okun']), 40)
  assert.equal(bag.sellFish(['okun']), 0)
  const saved = load()
  assert.equal(saved.roubles, 87)
  assert.equal(saved.portions('okun'), 0)
  assert.equal(saved.ledger, null)
  assert.equal(saved.recycled, 0)
})

test('a mixed order sells one of each selected species and books the bonus as fish income', () => {
  const { bag, storage, load } = market({ creel: 2, ledger: 1 }, { ledger: { returns: 20 }, roubles: 20 })
  assert.equal(bag.ledger.fish, 0)
  assert.equal(bag.fishQuote(order), 220)
  assert.equal(bag.sellFish([...order].reverse()), 220)
  assert.equal(storage.writes, 1)
  assert.deepEqual(load().state().food, { okun: 1, yorsh: 1 })
  assert.equal(bag.sellFish(order), 0)
  assert.equal(bag.sellFish(['yorsh']), 20)
  bag.nextDay()
  const saved = load()
  assert.equal(saved.roubles, 260)
  assert.equal(saved.ledger.fish, 240)
  assert.equal(saved.ledger.returns, 20)
  assert.equal(saved.ledger.earned, 260)
  assert.equal(saved.ledger.spent, 0)
  assert.equal(saved.hasEarnings, false)
})

test('no sales without a creel or in Explore, even with a stale order or a bad save', () => {
  for (const crafts of [{}, { creel: 3 }, { creel: '2' }]) {
    assert.equal(market(crafts).bag.sellFish(['okun']), 0)
  }
  play('explore')
  const { bag } = market({ creel: 2 })
  assert.equal(bag.craftGrade('creel'), 0)
  assert.equal(bag.sellFish(order), 0)
  assert.equal(bag.sellFish(['okun']), 0)
})

test('an unavailable, lent or already given away fish cancels the whole sale without substituting another species', () => {
  const { bag, load } = market({ creel: 2 })
  assert.equal(bag.fishQuote(order), 220)
  bag.eatFood('plotva')
  assert.equal(bag.sellFish(order), 0)
  bag.borrow('plotva')
  assert.equal(bag.fishQuote(order), 0)
  assert.equal(bag.sellFish(order), 0)
  assert.equal(bag.sellFish(['plotva']), 0)
  assert.equal(bag.sellFish(['shchuka', 'okun', 'okun']), 0)
  assert.equal(bag.roubles, 0)
  assert.deepEqual(load().state().food, { shchuka: 1, okun: 2, yorsh: 1 })
})

test('a failed write restores wallet, ledger, inventory order and quantities together', () => {
  const { bag, load, storage } = market({ creel: 2, ledger: 2 })
  const before = bag.state(), items = bag.foods()
  storage.full = true
  assert.equal(bag.sellFish(order), 0)
  assert.deepEqual(bag.foods(), items)
  assert.deepEqual(bag.state(), before)
  assert.deepEqual(load().state(), before)
  storage.full = false
  assert.equal(bag.sellFish(order), 220)
  assert.equal(storage.writes, 1)
})

test('unsafe credits never reduce the catch or produce a payable quote', () => {
  const limit = Number.MAX_SAFE_INTEGER
  for (const initial of [{ roubles: limit }, { ledger: { recycling: limit } }]) {
    const { bag, storage } = market({ creel: 2, ledger: 1 }, initial)
    assert.equal(bag.fishQuote(order), 0)
    assert.equal(bag.sellFish(order), 0)
    assert.deepEqual(bag.state().food, food)
    assert.equal(storage.writes, 0)
  }
})
