import assert from 'node:assert/strict'
import { test } from 'node:test'
import { giftChoices, giveMenu } from '../src/giveMenu.js'

test('players crossing update their distances without swapping rows or the chosen visit', () => {
  const a = { slot: 0, visit: {}, name: 'Alex', distance: .9 }
  const b = { slot: 2, visit: {}, name: 'Alex', distance: 2.6 }
  const closer = { ...b, distance: .4 }, further = { ...a, distance: 2.8 }
  const result = giftChoices([a, b], [closer, further], b)
  assert.deepEqual(result.friends.map(p => p.slot), [0, 2])
  assert.equal(result.friend, closer)
})

test('an absent friend can return but a replacement in the same slot is never selected', () => {
  const chosen = { slot: 0, visit: {}, name: 'Alex' }, other = { slot: 1, visit: {} }
  const left = giftChoices([chosen, other], [other], chosen)
  assert.equal(left.friend, undefined)
  const empty = giftChoices(left.friends, [], chosen)
  assert.deepEqual(empty.friends, [])
  const replacement = { ...chosen, visit: {} }
  const replaced = giftChoices(empty.friends, [replacement], chosen)
  assert.equal(replaced.friend, undefined)
  assert.equal(giftChoices(replaced.friends, [chosen], chosen).friend, chosen)
})

test('the form remains available to update when nobody is nearby yet', () => {
  for (const k of ['roubles', 'alenka']) {
    const html = giveMenu(k)
    assert.match(html, /<select name="recipient"/)
    assert.match(html, /role="status"/)
    assert.match(html, /type="submit"[^>]*disabled/)
    assert.equal(html.includes('name="amount"'), k === 'roubles')
  }
})
