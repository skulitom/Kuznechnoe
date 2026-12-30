import test from 'node:test'
import assert from 'node:assert/strict'
import { choiceIndex, stackPress, stepAlong } from '../src/stackInput.js'

test('a grouped shortcut is either a tap or a hold, never both, including on a slow frame', () => {
  const queue = [], actions = []
  const keys = stackPress({ schedule: f => queue.push(f), clear() {} })
  const press = key => keys.start(key, () => actions.push('tap ' + key), () => actions.push('hold ' + key))
  press('Digit2')
  keys.release('ShiftLeft')
  assert.deepEqual(actions, [])
  keys.release('Digit2')
  queue.shift()()
  assert.deepEqual(actions, ['tap Digit2'])
  press('lb')
  queue.shift()()
  keys.release('lb')
  assert.deepEqual(actions, ['tap Digit2', 'hold lb'])
  // Unrelated releases, late callbacks and repeated presses cannot fire
  // the old shortcut after a blur, a dialog, or a different selection.
  press('Digit1')
  press('rb')
  queue.shift()()
  keys.release('Digit1')
  keys.cancel()
  queue.shift()()
  keys.release('rb')
  assert.deepEqual(actions, ['tap Digit2', 'hold lb'])
})

test('a cancelled finger cannot interrupt a newer key, bumper or second finger', () => {
  for (const key of ['KeyE', 'Digit3', 'lb', 22]) {
    const keys = stackPress(), events = []
    const press = id => keys.start(id, () => events.push('tap'), () => events.push('hold'), 0)
    press(11)
    press(key)
    keys.cancel(11)
    keys.release(key)
    press(key)
    keys.cancel(11)
    keys.frame(300)
    keys.release(key)
    press(key)
    keys.cancel(key)
    keys.frame(300)
    keys.release(key)
    assert.deepEqual(events, ['tap', 'hold'])
  }
})

test('a missed frame cannot turn a released bumper into a hold', () => {
  const keys = stackPress(), events = []
  const press = at => keys.start('rb', () => events.push('tap'), () => events.push('picker'), at)
  press(0)
  keys.release('rb')
  keys.frame(900)
  assert.deepEqual(events, ['tap'])
  press(920)
  keys.frame(1169)
  assert.deepEqual(events, ['tap'])
  keys.frame(1170)
  keys.frame(1200)
  keys.release('rb')
  assert.deepEqual(events, ['tap', 'picker'])
})

test('wheel and shoulder steps include one empty hand, variant steps stay inside the slot', () => {
  const all = Array.from({ length: 5 }, (_, n) => ({ id: n, held: false }))
  for (let at = -1; at < all.length; at++) {
    for (const item of all) item.held = item.id === at
    for (const by of [-23, -2, -1, 1, 2, 23]) {
      const ring = [undefined, ...all]
      assert.equal(stepAlong(all, by, true), ring[(ring.length * 4 + at + 1 + by) % ring.length])
      if (at >= 0) assert.equal(stepAlong(all, by), all[(all.length * 5 + at + by) % all.length])
    }
  }
  assert.equal(stepAlong([], 1, true), undefined)
  assert.equal(stepAlong([], 1), undefined)
})

test('visual navigation respects ragged last rows and crosses pages without missing a choice', () => {
  for (const n of [2, 8, 9, 10, 11, 24, 43]) {
    for (const columns of [2, 3, 4]) {
      const go = (at, d) => choiceIndex(at, n, columns, d)
      assert.equal(go(n - 1, 'home'), 0)
      assert.equal(go(0, 'end'), n - 1)
      assert.equal(go(0, 'left'), 0)
      assert.equal(go(n - 1, 'right'), n - 1)
      for (let i = 0; i < n; i++) {
        if (i > 0) assert.equal(go(i - 1, 'right'), i)
        if (i < n - 1) assert.equal(go(i + 1, 'left'), i)
        assert.equal(go(i, 'up'), i >= columns ? i - columns : i)
        const down = go(i, 'down')
        assert.ok(down >= i && down < n)
        if (i + columns < n) assert.equal(go(down, 'up'), i)
      }
    }
  }
  assert.equal(choiceIndex(8, 10, 3, 'down'), 9)
  assert.equal(choiceIndex(7, 11, 3, 'down'), 10)
})
