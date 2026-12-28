import assert from 'node:assert/strict'
import test from 'node:test'
import { ownKey, play } from '../src/gameMode.js'
import { grocerOffer, scaleFace, tillFace } from '../src/grocerActions.js'
import { grocerLevel, grocerPoint } from '../src/grocerPlan.js'
import { resolveChoice, sameOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const food = { alenka: 4, okun: 1, 'rest-buratino': 2 }
const crafts = { creel: 2, ledger: 2 }
function shopper(initial = {}) {
  const data = JSON.stringify({ food, crafts, currency: 2, ...initial })
  const store = { getItem: key => key === ownKey('pocket.v1') ? data : null, writes: 0, setItem() { store.writes++ } }
  const bag = pocket(undefined, () => store, null)
  const [x, z] = grocerPoint(8.2, 1.2)
  const s = { x, z, mode: 'walk', food: 'alenka' }
  const look = (aim = scaleFace, height = 1.65, free = true) =>
    grocerOffer(s, bag, () => grocerLevel + height, at => at === aim ? 0 : 1, () => free)
  return { s, bag, store, look }
}

test('the scales and till prefer different books, without committing either sale', () => {
  const { s, store, bag, look } = shopper()
  const before = bag.state()
  const scales = look(), till = look(tillFace)
  assert.equal(scales.what, 'creel')
  assert.equal(scales.more[0].what, 'ledger')
  assert.equal(till.what, 'ledger')
  assert.equal(till.more[0].what, 'creel')
  assert.ok(sameOffer(scales, look()))
  assert.equal(resolveChoice(till, scales.more[0]), undefined)
  assert.equal(resolveChoice(look(), scales.more[0]).what, 'ledger')
  assert.deepEqual(bag.state(), before)
  assert.equal(s.food, 'alenka')
  assert.equal(store.writes, 0)
})

test('books require usable stock, and a stale selection cannot become the other transaction', () => {
  assert.equal(shopper({ crafts: { ledger: 1 } }).look(), undefined)
  assert.equal(shopper({ food: { 'fire-fish': 1, 'rest-korovka': 1 } }).look(), undefined)
  assert.equal(shopper({ crafts: { ...crafts, roll: 2 }, partPins: ['wraps', 'tracker'],
    food: { 'rest-buratino': 2 } }).look(), undefined)
  const { bag, look } = shopper()
  const scales = look()
  bag.lent.add('okun')
  assert.equal(look().what, 'ledger')
  assert.equal(look().more, undefined)
  assert.equal(resolveChoice(look(), scales), undefined)
  assert.equal(resolveChoice(look(), scales.more[0]).what, 'ledger')
  bag.lent.add('rest-buratino')
  assert.equal(look(), undefined)
})

test('aim and reach are limited to a free shopper on the customer side in story mode', () => {
  const { s, look } = shopper()
  assert.equal(look({}), undefined)
  assert.equal(look(scaleFace, 3), undefined)
  assert.equal(look(scaleFace, 1.65, false), undefined)
  s.seat = {}
  assert.equal(look(), undefined)
  s.seat = null
  for (const [x, z] of [[8.2, 2.88], [8.2, -.2], [7.3, .28]].map(p => grocerPoint(...p))) {
    Object.assign(s, { x, z })
    assert.equal(look(), undefined)
  }
  const inStore = shopper()
  play('explore')
  assert.equal(inStore.look(), undefined)
})
