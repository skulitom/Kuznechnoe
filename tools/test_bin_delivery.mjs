import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { food, roomFor } from '../src/foodPlan.js'
import { handful } from '../src/foragePlan.js'
import { partIds } from '../src/partPlan.js'
import { pocket } from '../src/pocket.js'

const a = '18.50:-55.13', b = '16.30:-55.13', c = '21.12:115.53'
const dawn = { gear: false, limit: 1 }
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(initial = {}) {
  let row = JSON.stringify(initial), writes = 0, blocked = false
  const store = { getItem: () => row, setItem(_, value) {
    if (blocked) throw new Error('Storage full')
    writes++
    row = value
  } }
  return {
    load: () => pocket(undefined, () => store, null),
    writes: () => writes,
    block: yes => { blocked = yes },
  }
}

test('an open stack moves as a unit and can only be recalled at its starting point before dawn', () => {
  const { load, writes } = visit({ food: { buratino: 7, alenka: 3 } })
  const bag = load()
  assert.ok(bag.canDeposit('buratino'))
  assert.ok(bag.deposit('buratino', a))
  assert.equal(writes(), 1)
  assert.equal(bag.portions('buratino'), 0)
  assert.deepEqual(bag.parcel, { id: 'buratino', count: 7, source: a, ready: false })
  bag.parcel.count = 100
  bag.state().parcel.ready = true
  assert.equal(bag.parcel.count, 7)
  assert.equal(bag.collect(b), false)
  assert.equal(bag.canDeposit('alenka'), false)
  assert.equal(bag.deposit('alenka', a), false)
  const again = load()
  assert.equal(again.portions('buratino'), 0)
  assert.equal(again.collect(b), false)
  assert.ok(again.collect(a))
  assert.equal(again.collect(a), false)
  assert.equal(writes(), 2)
  assert.deepEqual(load().state().food, { alenka: 3, buratino: 7 })
  assert.equal(load().parcel, null)
})

test('a delivery waits through later mornings and merges once with new supplies', () => {
  const { load } = visit({ food: { alenka: 7, buratino: 1, 'home-tea': 2 } })
  const bag = load()
  assert.ok(bag.mark('home-tea', 1))
  assert.equal(bag.deposit('home-tea', a), false)
  assert.ok(bag.deposit('alenka', a))
  assert.equal(bag.mark('alenka', 1), false)
  bag.nextDay(dawn)
  assert.deepEqual(bag.morning, { kept: ['home-tea'], lost: 1 })
  assert.equal(bag.parcel.ready, true)
  assert.equal(bag.collect(a), false)
  load().nextDay(dawn)
  const later = load()
  later.buyFood('alenka', 3)
  assert.ok(later.collect(c))
  assert.equal(later.portions('alenka'), 10)
  assert.equal(later.collect(b), false)
  assert.equal(load().parcel, null)
  assert.deepEqual(load().protectedItems(1), ['home-tea'])
})

test('fitted parts stay in their sockets, loose parts leave individually despite the shared number', () => {
  const { load } = visit()
  const bag = load()
  assert.equal(bag.installChip(), false)
  assert.ok(bag.takeToken() && bag.installChip())
  bag.takeDial(1)
  assert.equal(bag.deposit('kondensator', a), false)
  for (const id of partIds) bag.buyFood(id)
  for (const id of partIds) assert.ok(bag.canDeposit(id), id)
  assert.ok(bag.deposit('plata', b))
  assert.equal(bag.portions('ferrit'), 1)
  assert.equal(bag.fitDial('plata'), false)
  bag.nextDay(dawn)
  const next = load()
  assert.equal(next.dial, 1)
  assert.ok(next.collect(a))
  assert.ok(next.fitDial('plata'))
  assert.equal(load().dial, 2)
  assert.equal(load().portions('plata'), 0)
})

test('picked supplies keep their exact count through collection and reloading until used or lost', () => {
  const { load } = visit()
  const bag = load(), s = { blueberries: 15, leaves: 4, sticks: 2, burs: 3 }
  bag.bindForage(s)
  assert.equal(bag.canDeposit('burs'), false)
  assert.ok(bag.canDeposit('leaves') && bag.canDeposit('sticks'))
  assert.ok(bag.deposit('blueberries', a))
  assert.equal(s.blueberries, 0)
  bag.nextDay(dawn)
  const next = load(), day = { blueberries: handful.blueberries - 14 }
  assert.equal(next.collect(b), false, 'wait for the forage inventory')
  next.bindForage(day)
  assert.equal(next.collect(b), false, 'no partial withdrawal')
  assert.equal(day.blueberries, handful.blueberries - 14)
  day.blueberries--
  assert.ok(next.collect(b))
  assert.equal(day.blueberries, handful.blueberries)
  day.blueberries -= 3
  next.keepForage()
  load().step() // An autosave can precede the live forage inventory.
  const saved = load(), restored = {}
  saved.bindForage(restored)
  assert.equal(restored.blueberries, handful.blueberries - 3)
  assert.deepEqual(saved.protectedItems(1), [])
  saved.nextDay(dawn)
  assert.equal(restored.blueberries, 0)
  assert.deepEqual(load().morning, { kept: [], lost: 1 })
})

test('the grocery cap refuses the whole stack and a later collection can use an open packet', () => {
  const { load } = visit({ food: { alenka: 2 } })
  const bag = load()
  bag.deposit('alenka', a)
  bag.nextDay(dawn)
  bag.buyFood('buratino', food('buratino').portions * (roomFor - 1))
  bag.buyFood('alenka', 3)
  assert.equal(bag.collect(b), false)
  assert.equal(bag.portions('alenka'), 3)
  assert.equal(load().parcel.count, 2)
  bag.eatFood('alenka')
  assert.ok(bag.collect(b))
  assert.equal(load().portions('alenka'), 4)
})

test('only personal supplies are eligible and corrupt rows cannot create gear, food or invalid destinations', () => {
  const { load } = visit()
  const bag = load()
  for (const id of ['karta', 'pogoda', 'nitka', 'kryuk', 'tape-guitar', 'thermos', 'whistle', 'verevka', 'fire-bread', 'rest-alenka', 'puzyri']) {
    bag.buyFood(id)
    assert.ok(bag.portions(id))
    assert.equal(bag.deposit(id, a), false, id)
  }
  bag.borrow('alenka')
  assert.equal(bag.deposit('alenka', a), false)
  const entry = { id: 'berries', count: 12, source: a, ready: true }
  for (const bad of [{ id: 'karta' }, { id: 'unknown' }, { id: 'burs' }, { ready: 1 }, { count: -1 }, { count: 1.2 },
    { count: 100 }, { source: '' }, { source: {} }, { source: '<em>' }])
    assert.equal(visit({ parcel: { ...entry, ...bad } }).load().parcel, null)
  play('explore')
  const other = visit({ food: { alenka: 4 }, parcel: entry }).load()
  assert.equal(other.parcel, null)
  assert.equal(other.deposit('alenka', b), false)
  assert.equal(other.collect(b), false)
})

test('failed storage writes preserve both sides of the transfer', () => {
  const { load, block } = visit({ food: { alenka: 3 } })
  const bag = load()
  block(true)
  assert.equal(bag.deposit('alenka', a), false)
  assert.equal(bag.portions('alenka'), 3)
  assert.equal(bag.parcel, null)
  block(false)
  assert.ok(bag.deposit('alenka', a))
  block(true)
  assert.equal(bag.collect(a), false)
  assert.deepEqual(load().parcel, bag.parcel)
  assert.equal(bag.portions('alenka'), 0)
  block(false)
  assert.ok(bag.collect(a))
  assert.equal(load().portions('alenka'), 3)
})

test('the destination follows the physical opening across a reordering of the bins', async () => {
  const { binKey, collectionStop, collectionPanel } = await import('../src/collection.js')
  const bins = [{ x: 15.2056, z: -6, i: 4 }, { x: 19, z: -5, i: 5 }, { x: -40, z: 2, i: 8 }]
  const [source, other] = bins
  const player = { x: 16, z: -5 }
  const bag = visit({ food: { alenka: 2 } }).load()
  assert.equal(collectionStop(bins, player), source)
  const panel = at => collectionPanel(at, bag, () => '', 0)
  assert.match(panel(source), /data-send-stack="alenka"/)
  assert.match(panel(source), /<small>2\/4<\/small>/)
  assert.ok(bag.deposit('alenka', binKey(source)))
  source.i = 99
  bins.reverse()
  assert.equal(collectionStop(bins, other, bag.parcel), source)
  assert.match(panel(source), /data-reclaim/)
  assert.doesNotMatch(panel(other), /data-reclaim/)
  bag.nextDay(dawn)
  assert.equal(collectionStop(bins, player, bag.parcel), other)
  assert.equal(collectionStop([source], player, bag.parcel), undefined)
  assert.doesNotMatch(panel(source), /data-reclaim/)
  assert.match(panel(other), /data-reclaim/)
  assert.match(panel(other), /<small>2\/4<\/small>/)
})

test('the first delivery is only recorded when the recipient actually collects', () => {
  const { load, block } = visit({ food: { alenka: 3 } })
  const bag = load()
  assert.ok(bag.deposit('alenka', a) && bag.collect(a))
  assert.equal(load().delivered, false)
  assert.ok(bag.deposit('alenka', a))
  bag.nextDay(dawn)
  block(true)
  assert.equal(bag.collect(c), false)
  assert.equal(bag.delivered, false)
  block(false)
  assert.ok(bag.collect(c))
  assert.ok(load().delivered)
})

test('one early dispatch per day, even after collecting and reopening the bag', () => {
  const { load, writes } = visit({ food: { alenka: 3 } })
  const bag = load()
  assert.equal(bag.expedite(), false)
  assert.equal(bag.expressUsed, false)
  assert.equal(writes(), 0)
  assert.ok(bag.deposit('alenka', a))
  assert.ok(bag.expedite())
  assert.equal(writes(), 2)
  const next = load()
  assert.deepEqual(next.parcel, { id: 'alenka', source: a, count: 3, ready: true })
  assert.equal(next.expressUsed, true)
  assert.equal(next.delivered, false)
  assert.equal(next.collect(a), false)
  assert.ok(next.collect(b))
  const later = load()
  assert.equal(later.delivered, true)
  assert.equal(later.expressUsed, true)
  assert.ok(later.deposit('alenka', b))
  assert.equal(later.expedite(), false)
  assert.equal(later.parcel.ready, false)
  assert.equal(later.collect(c), false)
  assert.ok(later.collect(b))
  assert.ok(later.deposit('alenka', c))
  later.nextDay(dawn)
  const morning = load(), before = writes()
  assert.equal(morning.parcel.ready, true)
  assert.equal(morning.expedite(), false)
  assert.equal(writes(), before)
  assert.equal(morning.expressUsed, false)
  assert.ok(morning.collect(a) && morning.deposit('alenka', a) && morning.expedite())
  morning.nextDay(dawn)
  assert.equal(load().expressUsed, false)
  assert.ok(load().collect(c))
  assert.equal(load().portions('alenka'), 3)
})

test('a failed early dispatch leaves the allowance and the original recall intact', () => {
  const { load, block } = visit({ food: { alenka: 3 } })
  const bag = load()
  assert.ok(bag.deposit('alenka', b))
  block(true)
  assert.equal(bag.expedite(), false)
  assert.equal(bag.expressUsed, false)
  assert.equal(bag.parcel.ready, false)
  assert.deepEqual(bag.state(), load().state())
  block(false)
  assert.ok(bag.collect(b))
  assert.ok(bag.deposit('alenka', a) && bag.expedite())
  block(true)
  assert.equal(bag.collect(c), false)
  assert.equal(bag.delivered, false)
  assert.equal(bag.expressUsed, true)
  assert.equal(bag.parcel.ready, true)
  assert.deepEqual(bag.state(), load().state())
})

test('early dispatch stays in the personal crew bag and is disabled in Explore', () => {
  const rows = new Map(), store = { getItem: key => rows.get(key), setItem: (key, row) => rows.set(key, row) }
  function open(crew) {
    play('tuesday', crew)
    return pocket(undefined, () => store, null)
  }
  const id = 'abcd1234abcd', bag = open(id)
  bag.buyFood('alenka', 3)
  assert.ok(bag.deposit('alenka', a) && bag.expedite())
  for (const other of [open(), open('abcd1234abce')]) {
    assert.equal(other.expressUsed, false)
    assert.equal(other.parcel, null)
  }
  const again = open(id)
  assert.equal(again.expressUsed, true)
  assert.ok(again.collect(b))
  assert.equal(visit({ expressUsed: 'true' }).load().expressUsed, false)
  play('explore')
  const other = visit({ expressUsed: true, parcel: { id: 'alenka', source: a, count: 3, ready: false } }).load()
  assert.equal(other.expressUsed, false)
  assert.equal(other.expedite(), false)
  assert.equal(other.parcel, null)
})
