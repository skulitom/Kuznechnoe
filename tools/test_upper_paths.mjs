import test from 'node:test'
import assert from 'node:assert/strict'
import { toLine } from '../src/highway.js'
import { dist, mix } from '../src/lineGeometry.js'
import { sampler } from '../src/paving.js'
import { homes } from '../src/tsentralnayaHomesPlan.js'
import { plotDrives, plotPlan, plotTrees } from '../src/upperPlots.js'
import { walker } from '../src/walk.js'
import { readTown, readHeights } from './townData.mjs'

const town = readTown(), H = sampler(readHeights())

test('the first strides on the garden paths line up with the bottom steps', () => {
  const paths = new Set(plotDrives)
  function check(id, foot, ahead) {
    const line = [...paths].find(([p]) => dist(p, foot) < .03)
    assert.ok(line, [id, foot])
    assert.ok(toLine(line.slice(0, 2), ...ahead) < .1, [id, ahead])
    paths.delete(line)
  }
  for (const { id, ring, walls, entry, u, depth } of plotPlan(town.buildings)) {
    if (id === 223392951) continue // No mapped drive at the isolated house.
    const { point } = walls[entry]
    const y = ring.map(p => H(...p)).sort((a, b) => a - b)
    const rise = (y[1] + y[2]) / 2 + .565 - H(...point(u, depth + 1.43))
    // The upper houses have a landing and one to four narrower treads.
    const treads = Math.min(4, Math.max(1, Math.ceil(rise / .16) - 1))
    const front = depth + .864 + treads * .284
    check(id, point(u, front), point(u, front + .7))
  }
  // The low gable at No. 5 uses the village house's three short steps.
  const { id, x, z, w, a, left } = homes.fiveNorth
  const [offset] = left.find(hole => hole[4] === 'door')
  const out = d => [x - (w / 2 + d) * Math.cos(a) - offset * Math.sin(a),
    z - (w / 2 + d) * Math.sin(a) + offset * Math.cos(a)]
  check(id, out(.86), out(1.56))
  assert.equal(paths.size, 0)
})

test('the full walks from the steps through the garden gates reach a lane', () => {
  const player = walker(town, {}, true, H)
  for (const line of plotDrives) {
    assert.ok(town.roads.some(([road, width]) => toLine(road, ...line.at(-1)) < width / 2), line.at(-1))
    for (const tree of plotTrees) assert.ok(toLine(line, ...tree) > 1.5, [line, tree])
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1], q = line[i], length = dist(p, q), n = Math.ceil(length * 8)
      // Allow a walker to pass a little to either side, including both ends.
      for (let j = 0; j <= n; j++) {
        const [x, z] = mix(p, q, j / n)
        for (const off of [-.35, 0, .35]) {
          const u = x - off * (q[1] - p[1]) / length, v = z + off * (q[0] - p[0]) / length
          assert.ok(!player.start(u, v, 0).error, [u, v])
        }
      }
    }
  }
  for (const post of [[-301.5, -485.6], [-306.1, -484.3]])
    assert.ok(plotDrives.every(path => toLine(path, ...post) > 1.8), post)
})
