import test from 'node:test'
import assert from 'node:assert/strict'
import { pocket, slotOf } from '../src/pocket.js'
import { inspectChoice } from '../src/inspectCycle.js'

function inventory(...ids) {
  let saved
  const bag = pocket(undefined, () => ({ getItem: () => null, setItem: (_, value) => { saved = value } }))
  for (const id of ids) bag.buyFood(id)
  return { bag, read: () => saved }
}

test('inspection starts at the chosen cassette, skips unrelated items and wraps both ways without rebinding', () => {
  const { bag, read } = inventory('tape-rain', 'bely', 'tape-waltz', 'magnitofon', 'tape-eight')
  bag.moveCells(['tapes', 3])
  const before = read()
  assert.deepEqual(inspectChoice(bag, 'tape-waltz'), { id: 'tape-waltz', position: 2, total: 3 })
  assert.deepEqual(inspectChoice(bag, 'tape-eight', 1), { id: 'tape-rain', position: 1, total: 3 })
  assert.deepEqual(inspectChoice(bag, 'tape-rain', -1), { id: 'tape-eight', position: 3, total: 3 })
  assert.equal(bag.itemAt('4'), 'tapes')
  assert.equal(read(), before)
  bag.eatFood('tape-eight')
  assert.deepEqual(inspectChoice(bag, 'tape-rain', -1), { id: 'tape-waltz', position: 2, total: 2 })
})

test('each shared slot shows only distinct owned items, even off the quick row', () => {
  const groups = [
    ['bely', 'lisichka'], ['okun', 'shchuka'], ['plata', 'katushka'],
    ['raketa-iva', 'raketa-buket'], ['rest-pepsi', 'rest-alenka'],
  ]
  const { bag } = inventory(...groups.flat(), 'plata', 'rest-alenka')
  for (const [a, b] of groups) {
    bag.moveCells([slotOf(a), 15])
    assert.equal(bag.slotFor(slotOf(a)), undefined)
    assert.equal(inspectChoice(bag, a, 1).id, b)
    assert.equal(inspectChoice(bag, b, -1).id, a)
    assert.equal(inspectChoice(bag, a).total, 2)
  }
  assert.equal(inspectChoice(bag, 'rest-alenka').position, 1)
  assert.equal(bag.amount('plata'), 2)
})

test('a single variant, identical stack, or worn tool has no other inspection page', () => {
  const { bag } = inventory('tape-train', 'bely', 'bely', 'pepsi')
  for (const id of ['tape-train', 'bely', 'pepsi', 'watch', 'rockets']) {
    assert.deepEqual(inspectChoice(bag, id, -1), { id, position: 1, total: 1 })
  }
})
