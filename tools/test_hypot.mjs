import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const own = Math.hypot
await import('../src/hypot.js')

test('the quick distance is exactly the one that the browser gives', () => {
  assert.notEqual(Math.hypot, own)
  let seed = 9
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const length = () => (random() - .5) * 10 ** (12 * random() - 6)
  for (let i = 0; i < 3e5; i++) {
    const x = length(), y = length()
    assert.equal(Math.hypot(x, y), own(x, y), `${x}, ${y}`)
  }
  const odd = [0, -0, 1, -3, 5e-324, 1e-200, 1e200, 1.7e308, Infinity, -Infinity, NaN, undefined, null, '4']
  for (const x of odd) for (const y of odd) assert.ok(Object.is(Math.hypot(x, y), own(x, y)), `${x}, ${y}`)
  for (const more of [[], [-7], [1, 2, 3], [3, 4, 12, 84]]) assert.equal(Math.hypot(...more), own(...more))
})

test('the page and its workers change the distance before anything asks for one', () => {
  for (const file of ['main', 'groundWorker', 'paintWorker']) assert.match(readFileSync(`src/${file}.js`, 'utf8'), /^import '.\/hypot.js'\n/, file)
})
