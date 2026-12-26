import assert from 'node:assert/strict'
import test from 'node:test'
import { pondPaths } from '../src/forestPondPlan.js'
import { trail } from '../src/forestPlan.js'
import { sampler } from '../src/paving.js'
import { surveyCells, terrainHalf, terrainSize } from '../src/terrainGrid.js'
import { gradeTerrain, walkingTerrain } from '../src/terrainPlan.js'
import { readHeights, readTown } from './townData.mjs'

const data = readTown(), before = readHeights(), after = before.slice()
const { H: survey } = gradeTerrain(before, data)
const { landKind, nearHouse } = walkingTerrain(after, data)
const rough = sampler(after), step = terrainSize / surveyCells

test('broad forest rolls stay under the canopy, off the plots and within 28 centimetres of the survey', () => {
  let up = 0, down = 0, biggest = 0
  for (let i = 0; i < after.length; i++) {
    const delta = after[i] - before[i]
    if (!delta) continue
    const x = i % (surveyCells + 1) * step - terrainHalf, z = Math.floor(i / (surveyCells + 1)) * step - terrainHalf
    assert.ok(nearHouse(x, z) >= 22)
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) assert.equal(landKind(x + dx, z + dz), 1)
    if (delta > 0) up++
    else down++
    biggest = Math.max(biggest, Math.abs(delta))
  }
  assert.ok(biggest > 15 && biggest <= 28)
  assert.ok(up > 100000 && down > 100000 && Math.abs(up - down) < .05 * up)
})

test('deep-wood relief keeps roads, small paths, rails and water edges at their original survey levels', () => {
  function check(line) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z
      const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 2))
      for (let j = 0; j <= count; j++) {
        const a = x + dx * j / count, b = z + dz * j / count
        assert.equal(rough(a, b), survey(a, b))
      }
    }
  }
  for (const [line] of [...data.roads, ...data.rails]) check(line)
  for (const line of [...data.streams, ...pondPaths, trail]) check(line)
  for (const [, ring] of data.lakes) check([...ring, ring[0]])
})
