import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { pocket, slotOf } from '../src/pocket.js'
import { carried, handHistory, pockets, quickItems } from '../src/items.js'
import { kinds } from '../src/lostPlan.js'
import { inspectionTarget } from '../src/inventoryGrid.js'
import { inspectChoice } from '../src/inspectCycle.js'

function inventory(data = {}, game = 'explore') {
  play(game)
  let record = JSON.stringify(data), writes = 0
  const store = {
    getItem: () => record,
    setItem(_, next) { writes++; record = next },
  }
  const load = () => pocket(undefined, () => store, null)
  const bag = load(), s = { mode: 'walk', planted: [] }
  const front = (slot, source = bag) => quickItems(s, source).find(item => item.slot === slot)
  return { s, bag, load, front, writes: () => writes }
}

const groups = [
  ['bely', 'lisichka'], ['okun', 'shchuka'], ['plata', 'katushka'],
  ['raketa-iva', 'raketa-buket'], ['rest-pepsi', 'rest-alenka'], ['tape-moon', 'tape-rain'],
]

test('ready picks are exact, follow stacks through moves and reloads, and never disturb browsing order', () => {
  const { s, bag, front, load, writes } = inventory()
  for (const id of groups.flat()) bag.buyFood(id)
  for (const [a, b] of groups) {
    const slot = slotOf(a)
    const order = front(slot).items.map(i => i.id)
    const id = order[1], digit = front(slot).key
    assert.deepEqual(new Set(order), new Set([a, b]))
    assert.ok(bag.rememberItem(id))
    const count = writes()
    assert.equal(bag.rememberItem(id), false)
    assert.equal(front(slot).id, id)
    assert.equal(inspectionTarget(pockets(s, bag), slot), id)
    assert.deepEqual(front(slot).items.map(i => i.id), order)
    assert.equal(front(slot).key, digit)
    assert.equal(writes(), count)
    s.food = order[0]
    assert.equal(front(slot).id, order[0], 'always show what is actually held')
    s.food = null
    bag.moveCells([slot, 11])
    assert.equal(front(slot).key, undefined)
    bag.assignSlot(slot, digit)
    assert.equal(front(slot, load()).id, id)
  }
})

test('consumption, new finds and corrupted preferences never expose missing items or move another key', () => {
  const { bag, load, front } = inventory({
    food: { bely: 1, lisichka: 1, alenka: 1 },
    stackPicks: { mushrooms: 'fake', fish: 'bely', alenka: 'alenka', rests: 'rest-hacked', tapes: 1 },
  })
  assert.equal(bag.state().stackPicks, undefined)
  assert.equal(bag.rememberItem('missing'), false)
  assert.equal(bag.rememberItem('alenka'), false)
  assert.equal(bag.rememberItem('okun'), false)
  const key = front('mushrooms').key
  bag.rememberItem('lisichka')
  bag.buyFood('ryzhik')
  assert.equal(front('mushrooms').id, 'lisichka')
  bag.eatFood('lisichka')
  assert.equal(front('mushrooms').id, 'bely')
  assert.equal(front('mushrooms', load()).key, key)
  bag.eatFood('bely')
  bag.eatFood('ryzhik')
  assert.equal(front('mushrooms'), undefined)
  assert.equal(bag.itemAt(key), undefined)
  assert.equal(front('mushrooms', load()), undefined)
})

test('different empties remain individually reachable without using extra space or duplicating inspection pages', () => {
  const { bag, s, front } = inventory()
  const before = kinds(s, bag).length
  for (const id of ['rest-buratino', 'rest-pepsi', 'rest-pepsi', 'rest-alenka']) bag.buyFood(id)
  const cell = front('rests')
  assert.equal(kinds(s, bag).length, before + 1)
  assert.deepEqual(cell.items.map(i => i.id), bag.rests())
  assert.equal(cell.count, 4)
  assert.equal(new Set(cell.items.map(i => i.source)).size, 3)
  assert.equal(cell.items.find(i => i.id === 'rest-pepsi').count, 2)
  assert.equal(inspectionTarget([cell], 'rests', null, 'rest-buratino'), 'rest-buratino')
  const total = inspectChoice(s, bag, cell.id).total
  assert.equal(new Set(Array.from({ length: total }, (_, n) => inspectChoice(s, bag, cell.id, n).id)).size, total)
})

test('paper preferences do not read sheets or merge the fax, and Q still recalls two exact items in one slot', () => {
  const { bag, s, front, load } = inventory({ papers: ['fax', 'summitCopy', 'workOrder'] }, 'tuesday')
  const history = handHistory(s, bag)
  front('papers')
  assert.equal(bag.rememberItem('fax'), false)
  assert.ok(bag.rememberItem('workOrder'))
  assert.equal(front('papers', load()).id, 'workOrder')
  assert.equal(bag.paperSeen('workOrder', false), false)
  assert.notEqual(front('fax').key, front('papers').key)
  s.paper = 'summitCopy'
  history.sync()
  s.paper = 'workOrder'
  assert.equal(history.recall(), 'summitCopy')
  assert.equal(carried(s, bag).find(i => i.held).id, 'workOrder')
})
