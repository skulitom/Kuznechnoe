import test from 'node:test'
import assert from 'node:assert/strict'
import { trunkOf } from '../src/elbowRoom.js'
import { northTrack, pondPaths, southTrack } from '../src/forestPondPlan.js'
import { toLine } from '../src/highway.js'
import { outskirtWoods } from '../src/outskirtWoods.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { readTown, readHeights } from './townData.mjs'

test('the eastern pond loop passes the young trees and meets both mapped tracks', () => {
  const line = pondPaths.at(-1)
  assert.deepEqual(line[0], southTrack.at(-1))
  assert.equal(toLine(northTrack, ...line.at(-1)), 0)

  // The outlying wood is planted against mapped roads only. Check these
  // extra footpaths against the stems that actually grow alongside them.
  const roads = roadIndex(readTown().roads)
  const plants = { trees: [], shrubs: [], meadow: [] }
  outskirtWoods({ H: sampler(readHeights()), plants, clear: (x, z, r) => !roads.blocked(x, z, null, r) })
  const nearby = plants.trees.filter(([x, z]) => x > 1975 && x < 2105 && z > 80 && z < 250)
  assert.ok(nearby.some(([x, z]) => Math.hypot(x - 2090.3, z - 195.2) < .1))
  for (const [x, z, h] of nearby) for (const path of pondPaths)
    assert.ok(toLine(path, x, z) > 1.69 / 2 + trunkOf(h) + .35, [x, z])
})
