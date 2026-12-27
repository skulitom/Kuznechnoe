import assert from 'node:assert/strict'
import test from 'node:test'
import { moneyBook } from '../src/craftJournal.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

const max = Number.MAX_SAFE_INTEGER
function wallet(initial = {}) {
  let record = JSON.stringify({ currency: 2, ...initial })
  const store = {
    writes: 0,
    getItem: () => record,
    setItem(key, text) {
      if (store.full) throw Error('Full')
      record = text
      store.writes++
    },
  }
  const load = () => pocket(undefined, () => store, null)
  return { load, store, bag: load() }
}

test('a handoff moves exactly the requested roubles, including a full wallet, across saves and dawn', () => {
  const from = wallet({ roubles: 50_000 }), to = wallet({ roubles: 7 })
  assert.equal(to.bag.canReceiveRoubles(50_000), true)
  assert.equal(to.store.writes, 0)
  assert.equal(from.bag.giveRoubles(50_001), false)
  assert.equal(from.store.writes, 0)
  assert.equal(from.bag.giveRoubles(50_000), true)
  assert.equal(to.bag.receiveRoubles(50_000), true)
  assert.equal(from.store.writes, 1)
  assert.equal(to.store.writes, 1)
  assert.equal(from.load().roubles, 0)
  assert.equal(from.load().refundRoubles(50_000), false)
  to.bag.nextDay()
  assert.equal(to.load().roubles, 50_007)
  assert.equal(to.load().ledger, null)
  assert.equal(to.load().hasEarnings, false)
})

test('only Tuesday wallets accept whole positive safe amounts', () => {
  for (const mode of ['tuesday', 'explore']) {
    play(mode)
    const { bag, store } = wallet({ roubles: 200, crafts: { ledger: 1 } })
    const before = bag.state()
    const invalid = [0, -1, 1.5, '50', true, null, undefined, NaN, Infinity, max + 1, 1n, {}]
    if (mode === 'explore') invalid.push(1, 200)
    for (const n of invalid) {
      assert.equal(bag.canReceiveRoubles(n), false)
      assert.equal(bag.receiveRoubles(n), false)
      assert.equal(bag.giveRoubles(n), false)
      assert.equal(bag.refundRoubles(n), false)
    }
    assert.equal(store.writes, 0)
    assert.deepEqual(bag.state(), before)
  }
})

test('balances and notebook totals reject overflow without imposing a smaller limit', () => {
  const { bag, load } = wallet({ crafts: { ledger: 1 } })
  assert.equal(bag.canReceiveRoubles(max), true)
  assert.equal(bag.receiveRoubles(max), true)
  assert.equal(bag.canReceiveRoubles(1), false)
  assert.equal(bag.receiveRoubles(1), false)
  assert.equal(bag.giveRoubles(max), true)
  assert.equal(bag.receiveRoubles(1), false, 'income column is full')
  assert.equal(load().ledger.received, max)
  assert.equal(load().ledger.sent, max)
  assert.equal(bag.refundRoubles(max), true)
  assert.equal(load().roubles, max)
  assert.equal(load().ledger.sent, undefined)
  const full = wallet({ roubles: 1, crafts: { ledger: 1 }, ledger: { fees: max } })
  assert.equal(full.bag.giveRoubles(1), false)
  assert.equal(full.store.writes, 0)
  const plain = wallet({ roubles: 1 }).bag
  assert.ok(plain.giveRoubles(1))
  assert.ok(plain.receiveRoubles(max))
  assert.equal(plain.refundRoubles(1), false)
  assert.equal(plain.roubles, max)
})

test('failed storage leaves no partial debit, credit or refund and allows a retry', () => {
  const { bag, load, store } = wallet({ roubles: 200, crafts: { ledger: 2 }, ledger: { fees: 3, sent: 7 } })
  const before = bag.state()
  store.full = true
  assert.equal(bag.giveRoubles(125), false)
  assert.equal(bag.receiveRoubles(125), false)
  assert.deepEqual(bag.state(), before)
  assert.deepEqual(load().state(), before)
  store.full = false
  assert.equal(bag.refundRoubles(125), false)
  assert.ok(bag.giveRoubles(125))
  assert.ok(bag.receiveRoubles(80))
  const sent = bag.state()
  assert.equal(sent.ledger.spent, 135)
  assert.equal(bag.refundRoubles(124), false)
  store.full = true
  assert.equal(bag.refundRoubles(125), false)
  assert.deepEqual(bag.state(), sent)
  assert.deepEqual(load().state(), sent)
  store.full = false
  assert.equal(bag.refundRoubles(125), true)
  assert.equal(bag.refundRoubles(125), false)
  assert.equal(load().roubles, 280)
  assert.deepEqual(load().ledger, { ...before.ledger, earned: 80, received: 80 })
})

test('making a notebook during a handoff does not turn the reversal into income', () => {
  const { bag, load } = wallet({ roubles: 100, food: { tetrad: 1, 'rest-alenka': 1 } })
  assert.ok(bag.giveRoubles(60))
  assert.ok(bag.craft('ledger', 1, 'rest-alenka', 'tetrad'))
  const empty = bag.ledger
  assert.ok(bag.refundRoubles(60))
  assert.equal(load().roubles, 100)
  assert.deepEqual(load().ledger, empty)
})

test('the ledger shows only used transfer rows in both languages and rebuilds totals on load', () => {
  const { bag, load } = wallet({ crafts: { ledger: 1 }, ledger: { sent: -3, received: '7', spent: 42, fish: 6 } })
  const view = () => moneyBook(bag, () => '')
  assert.doesNotMatch(view(), /Друзьям|От друзей/)
  assert.ok(bag.receiveRoubles(100))
  assert.match(view(), /От друзей<\/dt><dd>100 ₽/)
  assert.doesNotMatch(view(), /Друзьям/)
  assert.ok(bag.giveRoubles(15))
  assert.match(view(), /Друзьям<\/dt><dd>15 ₽/)
  toggleLanguage()
  assert.match(view(), /From friends<\/dt><dd>100 ₽/)
  assert.match(view(), /To friends<\/dt><dd>15 ₽/)
  assert.equal(load().ledger.earned, 106)
  assert.equal(load().ledger.spent, 15)
  bag.nextDay()
  assert.deepEqual(load().ledger, bag.ledger)
})
