import assert from 'node:assert/strict'
import test from 'node:test'
import { indoors } from '../src/ambience.js'
import { play } from '../src/gameMode.js'
import { toLine } from '../src/highway.js'
import { litter, newOpenings } from '../src/litterPlan.js'
import { roubleSpots } from '../src/roubleSpots.js'
import { gradeTerrain } from '../src/terrainPlan.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

test('loose roubles sit on open ground with room to approach and look down', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const town = readTown(), { H } = gradeTerrain(readHeights(), town)
  const player = walker(town, { season: 1 }, true, H)
  const scraps = litter(town), bins = newOpenings(town)
  for (const [i, { x, z }] of roubleSpots.entries()) {
    const near = p => Math.hypot(x - p.x, z - p.z)
    assert.ok(roubleSpots.slice(0, i).every(p => near(p) > 8), 'overlapping finds at ' + i)
    assert.ok(scraps.every(p => near(p) > .7) && bins.every(p => near(p) > 1.2), 'litter at ' + i)
    assert.ok(town.rails.every(([line]) => toLine(line, x, z) > 4), 'track at ' + i)
    const y = player.surface(x, z)
    for (const [a, b] of [[x, z], [x + .95, z], [x - .95, z], [x, z + .95], [x, z - .95]]) {
      assert.deepEqual(player.start(a, b, 0), { x: a, z: b }, 'blocked approach at ' + i)
      assert.ok(!indoors(a, b) && Math.abs(player.surface(a, b) - y) < .18, 'uneven or indoor at ' + i)
    }
  }
})
