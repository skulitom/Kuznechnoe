import assert from 'node:assert/strict'
import test from 'node:test'
import { remainder } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { combineChoices, joinPair, receiverName } from '../src/inspectCombine.js'
import { containerRate, pocket } from '../src/pocket.js'
import { noteValues } from '../src/roublePlan.js'

test.afterEach(() => play('explore'))

const [carton, cup, bottle, packet, foil, tin] = ['prosto', 'smetana', 'buratino', 'kirieshki', 'alenka', 'sgush'].map(remainder)
const recipes = [
  ['tracker', carton, cup, bottle],
  ['guide', 'tetrad', packet, bottle],
  ['ledger', 'tetrad', foil, tin],
]

function desk(mode, pages = 2) {
  play(mode)
  let record = JSON.stringify({ food: { tetrad: pages, [carton]: 1, [cup]: 1, [bottle]: 2, [packet]: 1, [foil]: 1, [tin]: 1 } })
  const store = { getItem: () => record, setItem(_, value) {
    if (store.full) throw Error('Storage full')
    record = value
  } }
  const load = () => pocket(undefined, () => store, null)
  const bag = load(), s = { mode: 'walk', x: 0, z: 0, planted: [] }
  const combine = { craft: (...args) => bag.craft(...args) }
  const pick = (a, b) => combineChoices(s, bag, a, combine).find(row => row.id === b)
  const join = (a, row) => joinPair(s, bag, a, row, combine)
  return { s, bag, load, store, pick, join }
}

// No visits, discoveries, delivered items or other story flags are required
// or granted by a successful combination.
function progress(bag) {
  const { food, crafts, ledger, ...rest } = bag.state()
  return rest
}

for (const mode of ['explore', 'tuesday']) for (const reverse of [false, true]) {
  test(mode + ' makes both grades through Inspect starting with the ' + (reverse ? 'material' : 'base'), () => {
    const { s, bag, load, pick, join } = desk(mode)
    const before = progress(bag)
    let pages = 2
    for (const [id, base, first, second] of recipes) {
      if (mode === 'explore' && id === 'ledger') {
        assert.equal(pick(base, first).action, undefined)
        assert.equal(pick(first, base).action, undefined)
        assert.equal(bag.craft(id, 1, first, base), false)
        assert.equal(bag.portions('tetrad'), pages)
        assert.equal(bag.portions(first), 1)
        continue
      }
      for (const [grade, host, material] of [[1, base, first], [2, id, second]]) {
        const [a, b] = reverse ? [material, host] : [host, material]
        const row = pick(a, b), quantity = bag.portions(material)
        assert.equal(row.action, 'craft')
        assert.deepEqual([row.project, row.fit, row.base, row.part], [id, grade, host, material])
        assert.ok(row.effect && !row.effect.includes('%'))
        assert.ok(join(a, row))
        assert.equal(join(a, row), false)
        assert.equal(receiverName(s, id, bag), row.result)
        if (host === 'tetrad') pages--
        const saved = load()
        assert.equal(saved.portions('tetrad'), pages)
        assert.equal(saved.portions(material), quantity - 1)
        assert.equal(saved.craftGrade(id), grade)
        assert.deepEqual(progress(saved), before)
      }
    }
    assert.equal(bag.portions(carton), 0)
    assert.equal(bag.portions(bottle), 0)
    const made = bag.state().crafts
    bag.nextDay()
    assert.deepEqual(load().state().crafts, made)
  })
}

test('the first sheet starts tracking new payments, then the tin unlocks sales without wiping the book', () => {
  const { bag, load, pick, join } = desk('tuesday', 1)
  assert.equal(bag.takeNote(1, 0), noteValues[0])
  assert.equal(bag.ledger, null)
  assert.ok(join('tetrad', pick('tetrad', foil)))
  assert.equal(load().ledger.earned, 0)
  assert.equal(bag.takeNote(1, 2), noteValues[2])
  assert.equal(bag.returnValue, 0)
  assert.ok(join(tin, pick(tin, 'ledger')))
  assert.equal(bag.portions(tin), 0)
  const payout = 2 * containerRate
  assert.equal(bag.returnValue, payout)
  assert.equal(bag.returnContainers(), payout)
  const saved = load()
  assert.equal(saved.ledger.banknotes, noteValues[2])
  assert.equal(saved.ledger.earned, noteValues[2] + payout)
  assert.equal(saved.roubles, noteValues[0] + saved.ledger.earned)
})

test('two open previews cannot spend the last sheet twice or spend a borrowed page', () => {
  const { bag, load, pick, join } = desk('tuesday', 1)
  const guide = pick(packet, 'tetrad'), ledger = pick('tetrad', foil)
  assert.ok(join(packet, guide))
  assert.equal(join('tetrad', ledger), false)
  assert.equal(load().portions('tetrad'), 0)
  bag.borrow('tetrad')
  assert.equal(join('tetrad', ledger), false)
  assert.equal(bag.portions(foil), 1)
  assert.equal(bag.ledger, null)
})

test('a failed fit at either grade restores every ingredient, the tool and the order of empties', () => {
  const { bag, store, load, pick, join } = desk('tuesday')
  for (const [id, base, first, second] of recipes) {
    for (const [a, b] of [[base, first], [second, id]]) {
      const row = pick(a, b), before = bag.state(), order = bag.rests()
      store.full = true
      assert.equal(join(a, row), false)
      assert.deepEqual(bag.state(), before)
      assert.deepEqual(bag.rests(), order)
      assert.deepEqual(load().state(), before)
      store.full = false
      assert.ok(join(a, row))
    }
  }
})
