import assert from 'node:assert/strict'
import test from 'node:test'
import { routePlants } from '../src/okunovka.js'
import { roadIndex } from '../src/roads.js'
import { readTown } from './townData.mjs'

test('plants shifted beside the substation ponds take their height at the final root position', () => {
  const town = readTown(), roads = roadIndex(town.roads)
  // A tilted surface reveals offsets along either axis. Comparing with a
  // flat one preserves each species' burial and the grass on the gravel.
  const slope = (x, z) => .55 * (x - 575) + 1.05 * (z + 118)
  const flat = routePlants(town, () => 0, roads), bank = routePlants(town, slope, roads)
  for (const [name, stride] of [['grass', 4], ['shrubs', 8]]) {
    let count = 0
    for (let i = 0; i < bank[name].length; i += stride) {
      const x = bank[name][i], z = bank[name][i + 2]
      if (x < 470 || x > 601 || z < -200 || z > -90) continue
      const rise = bank[name][i + 1] - flat[name][i + 1]
      assert.ok(Math.abs(rise - slope(x, z)) < 1e-6, `${name} at ${x}, ${z}`)
      count++
    }
    assert.ok(count > 0)
  }
})
