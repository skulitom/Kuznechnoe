import assert from 'node:assert/strict'
import test from 'node:test'
import { clearing, cutGrass } from '../src/cutGrass.js'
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

test('the downhill edges of wide tufts and short blades meet the bank after clearing', () => {
  const [x, z] = [524.3, -123.45]
  const bank = (a, b) => 18 + ((b - z) + (a - x)) * .6
  const height = .61, root = [x, bank(x, z), z, height], level = [x + 200, 18, z, height]
  const free = () => false
  const clear = clearing({ trim() {} }, free, free, bank, bank)
  const cut = cutGrass({ grass: [...root, ...level], flowers: root, meadow: root }, { tufts: [] }, clear)
  for (const [rows, radius, depth] of [
    [cut.grass, .64 * height, .18 * height],
    [cut.grass.slice(8), .56 * height, .18 * height],
    [cut.meadow, .34 * (.68 + .85 * height), .044],
  ]) {
    const d = radius * Math.SQRT1_2
    assert.ok(rows[1] - depth <= bank(x - d, z - d))
    assert.ok(rows[1] + height - depth > bank(x, z))
  }
  assert.equal(cut.grass[11], -height)
  assert.deepEqual(Array.from(cut.grass.slice(4, 8)), level)
  assert.ok(Math.abs(cut.tiles[0].base[1] - cut.grass[1]) < .00001)
})
