import assert from 'node:assert/strict'
import test from 'node:test'
import { handHistory } from '../src/items.js'
import { pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'

function hands(seed = {}) {
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(seed), setItem() {} }))
  const s = { mode: 'walk', planted: [] }, snow = snowPlay(s, {})
  const history = handHistory(s, bag)
  function take(item) {
    history.sync()
    snow.takeInHand(item)
    history.sync()
  }
  return { s, bag, history, take, recall: history.recall }
}

test('empty hands swap back and forth with the first item or an explicitly stowed item', () => {
  const { take, recall, s, history } = hands()
  assert.equal(recall(), null)
  take('lens')
  assert.equal(recall(), null)
  take(recall())
  assert.equal(recall(), 'lens')
  take(recall())
  assert.equal(recall(), null)
  s.lens = false // Lowering binoculars with B bypasses the quick slots.
  assert.equal(recall(), 'lens')
  history.clear()
  assert.equal(recall(), null)
})

test('remember two different items on one quick key and ignore repeated pickups', () => {
  const { take, recall, bag } = hands({ food: { 'tape-cat': 1, 'tape-moon': 1 } })
  take('tape-cat')
  take('tape-moon')
  take('tape-moon')
  assert.equal(recall(), 'tape-cat')
  take(recall())
  assert.equal(recall(), 'tape-moon')
  take(null)
  assert.equal(recall(), 'tape-cat')
  assert.equal(bag.slotFor('tapes'), undefined)
})

test('recall skips spent stock even when its quick slot remains visible', () => {
  const { s, take, recall, bag } = hands({ rockets: 1 })
  take('rocket')
  take('lens')
  assert.equal(recall(), 'rockets')
  bag.useRocket()
  s.planted.push({})
  assert.equal(recall(), null)
})
