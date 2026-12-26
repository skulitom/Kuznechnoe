import assert from 'node:assert/strict'
import test from 'node:test'
import { behindDialog } from '../src/frameBudget.js'

test('a mobile dialog leaves five scene draws per second at common screen refresh rates', () => {
  for (const hz of [30, 60, 90, 120]) {
    const wait = behindDialog()
    for (const mode of ['walk', 'aerial']) {
      let draws = 0
      wait(0, mode, false)
      for (let i = 0; i < hz * 10; i++) {
        if (!wait(1000 * i / hz, mode, true)) draws++
      }
      assert.equal(draws, 50)
    }
  }
})

test('the first frame after closing, maps and photos never wait for a covered view', () => {
  const wait = behindDialog()
  assert.equal(wait(10, 'walk', true), false)
  assert.equal(wait(20, 'walk', true), true)
  assert.equal(wait(21, 'walk', false), false)
  assert.equal(wait(22, 'walk', true), false)
  for (const mode of ['map', 'photo', 'map']) assert.equal(wait(23, mode, true), false)
  assert.equal(wait(24, 'aerial', true), false)
  assert.equal(wait(30, 'aerial', true), true)
  assert.equal(wait(40, 'aerial', false), false)
})
