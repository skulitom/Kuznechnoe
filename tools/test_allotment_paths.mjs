import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gardens, gardenEdges, plotPaths, site } from '../src/allotmentPlan.js'
import { trunkOf } from '../src/elbowRoom.js'
import { toLine } from '../src/highway.js'

test('the wicket to polytunnel path clears the surveyed trunks and the plot fences', () => {
  const line = plotPaths[2]
  assert.deepEqual(line[0], [786.21, 16.19])
  assert.deepEqual(line.at(-1), [801.6, 34.81])
  const width = 1.52
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], [u, v] = line[i]
    const strip = site((x + u) / 2, (z + v) / 2, Math.hypot(u - x, v - z), width, Math.atan2(v - z, u - x))
    for (const obstacle of [...gardenEdges, ...gardens])
      assert.ok(!strip.overlaps(obstacle, .1), [i, obstacle.x, obstacle.z])
  }

  const file = readFileSync('public/geo/trees.bin')
  const survey = new Uint16Array(file.buffer, file.byteOffset, file.byteLength / 2)
  for (let i = 0; i < survey.length; i += 3) {
    const x = survey[i] / 10 - 2800, z = survey[i + 1] / 10 - 2800, h = (survey[i + 2] & 255) / 10
    if (!h || x < 783 || x > 805 || z < 13 || z > 38) continue
    assert.ok(toLine(line, x, z) > width / 2 + trunkOf(h) + .45, [x, z, h])
  }
})
