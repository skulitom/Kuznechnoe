import assert from 'node:assert/strict'
import test from 'node:test'
import { handHistory } from '../src/items.js'
import { pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'

function hands(seed = {}) {
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(seed), setItem() {} }))
  const s = { mode: 'walk', planted: [] }, snow = snowPlay(s, {})
  const history = handHistory(s, bag)
  function take(item, temporary = false) {
    history.sync()
    s.laserOn = item === 'laser'
    snow.takeInHand(item)
    history.sync(temporary)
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

test('briefly using a neck tool preserves the selected item, empty hands and the Q pair', () => {
  const { take, history, recall } = hands({ food: { alenka: 1, whistle: 1 }, rockets: 3 })
  take('rocket')
  take('alenka')
  take('lens', true)
  assert.equal(history.temporary, 'lens')
  assert.equal(recall(), 'alenka')
  take(recall())
  assert.equal(history.temporary, null)
  assert.equal(recall(), 'rockets')
  take(null)
  take('whistle', true)
  assert.equal(recall(), null)
  take(recall())
  assert.equal(recall(), 'alenka')
  take('whistle', true)
  take('rocket')
  assert.equal(history.temporary, null)
  assert.equal(recall(), null)
})

test('stowing a glove pointer returns to the original hand and leaves Q alone', () => {
  const { take, history, recall } = hands({ food: { alenka: 1 }, rockets: 3 })
  take('rocket')
  take('alenka')
  take('laser', true)
  assert.equal(history.temporary, 'laser')
  take(recall())
  assert.equal(history.temporary, null)
  assert.equal(recall(), 'rockets')
  take(null)
  take('laser', true)
  assert.equal(recall(), null)
  take(recall())
  assert.equal(recall(), 'alenka')
  take('laser', true)
  take('rocket')
  assert.equal(history.temporary, null)
  assert.equal(recall(), null)
})

test('walking off with a temporary tool commits it to the Q pair', () => {
  const { history, take, recall } = hands({ food: { alenka: 2, whistle: 1 } })
  take('alenka')
  take('whistle', true)
  history.keep()
  assert.equal(history.temporary, null)
  assert.equal(recall(), 'alenka')
  take(recall())
  assert.equal(recall(), 'whistle')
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
