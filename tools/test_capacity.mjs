import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { foodIds } from '../src/foodPlan.js'
import { pockets } from '../src/items.js'
import { changeClip, fits, kinds } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'

function visit(t, data = {}, game = 'tuesday') {
  play(game)
  t.after(() => play('explore'))
  let saved = JSON.stringify(data)
  const load = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, value) => { saved = value } }), null)
  const bag = load(), s = {}
  const groceries = n => foodIds.slice(0, n).forEach(id => bag.buyFood(id))
  return { bag, load, s, groceries }
}

test('worn binoculars have a number on a new walk, but need no storage', t => {
  const { bag, load, s } = visit(t)
  assert.deepEqual(kinds(s, bag), [])
  assert.equal(pockets(s, bag)[0].key, '1')
  bag.assignSlot('lens', '8')
  assert.ok(changeClip(s, bag, 'neck', null))
  assert.equal(kinds(s, bag).length, 1)
  assert.equal(kinds(s, load()).length, 1)
  assert.ok(changeClip(s, bag, 'neck', 'lens'))
  assert.equal(kinds(s, load()).length, 0)
  assert.equal(load().itemAt('8'), 'lens')
  assert.equal(changeClip(s, bag, 'neck', 'whistle'), false)
  assert.equal(changeClip(s, bag, 'belt', 'lens'), false)
})

test('free loops work at capacity, and new lightweight devices do not push a rope into the bag', t => {
  const { bag, load, s, groceries } = visit(t)
  groceries(10)
  assert.ok(fits(s, bag, 'verevka'))
  bag.buyFood('verevka')
  assert.equal(bag.wornTools().belt, 'verevka')
  assert.equal(changeClip(s, bag, 'belt', null), false)
  assert.ok(fits(s, bag, 'kryuk', 'nitka', 'karta', 'pogoda'))
  bag.buyFood('kryuk')
  bag.buyFood('nitka')
  assert.deepEqual(load().wornTools(), { neck: 'lens', belt: 'verevka', hip: 'kryuk' })
  assert.equal(kinds(s, load()).length, 10)
  assert.equal(changeClip(s, bag, 'belt', 'nitka'), false, 'no storage for the displaced rope')
  assert.ok(changeClip(s, bag, 'hip', 'verevka'), 'exchange the two worn tools')
  assert.deepEqual(load().wornTools(), { neck: 'lens', belt: 'kryuk', hip: 'verevka' })
  assert.ok(changeClip(s, bag, 'belt', null), 'the hook also fits when stowed')
  assert.equal(kinds(s, bag).length, 10)
})

test('a full bag cannot accept a rope if the loops are occupied or intentionally empty', t => {
  const { bag, load, s, groceries } = visit(t, { food: { kryuk: 1, nitka: 1 } })
  groceries(10)
  assert.equal(fits(s, bag, 'verevka'), false)
  assert.ok(changeClip(s, bag, 'hip', null))
  assert.equal(fits(s, load(), 'verevka'), false)
  bag.takePack()
  assert.ok(fits(s, bag, 'verevka'))
  bag.buyFood('verevka')
  assert.equal(kinds(s, bag).length, 11)
  assert.ok(changeClip(s, bag, 'hip', 'verevka'))
  assert.equal(kinds(s, bag).length, 10)
})

test('only the first spare pair uses space, and a swap that needs a new slot is refused', t => {
  const { bag, load, s, groceries } = visit(t, { lenses: 0 })
  groceries(10)
  assert.ok(fits(s, bag, 'whistle'))
  bag.buyFood('whistle')
  assert.equal(fits(s, bag, 'lens'), false)
  bag.eatFood('alenka', 99)
  bag.takeLens()
  assert.equal(bag.wornTools().neck, 'whistle')
  assert.ok(changeClip(s, bag, 'neck', 'lens'), 'one pair and the whistle trade places')
  assert.equal(fits(s, bag, 'lens'), false)
  assert.ok(changeClip(s, bag, 'neck', 'whistle'))
  assert.ok(fits(s, bag, 'lens'))
  bag.takeLens()
  assert.equal(changeClip(s, bag, 'neck', 'lens'), false)
  assert.equal(load().wornTools().neck, 'whistle')
  bag.eatFood('babaev', 99)
  assert.ok(changeClip(s, bag, 'neck', 'lens'))
  assert.equal(kinds(s, bag).length, 10)
  assert.ok(changeClip(s, bag, 'neck', null), 'the spare stack already exists')
  assert.equal(kinds(s, bag).length, 10)
  assert.equal(load().lenses, 2)
})

test('Explore saves above the limit can rearrange gear without increasing their storage', t => {
  const { bag, s, groceries } = visit(t, { food: { whistle: 1 } }, 'explore')
  groceries(12)
  assert.equal(kinds(s, bag).length, 13)
  assert.ok(changeClip(s, bag, 'neck', 'whistle'))
  assert.ok(!changeClip(s, bag, 'neck', null))
  assert.ok(fits(s, bag, 'verevka'))
  bag.buyFood('verevka')
  assert.equal(kinds(s, bag).length, 13)
  assert.ok(changeClip(s, bag, 'hip', 'verevka'))
  assert.equal(kinds(s, bag).length, 13)
})
