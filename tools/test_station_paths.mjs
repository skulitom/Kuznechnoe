import assert from 'node:assert/strict'
import test from 'node:test'
import { toLine } from '../src/highway.js'
import { outlineDistance } from '../src/outline.js'
import { sampler } from '../src/paving.js'
import { byTracks } from '../src/railPlots.js'
import { gardenFences, gardenPoint, gardenRoofs, officeApron, playYard, poleBases, stationPaths, tipper } from '../src/stationGardens.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), H = sampler(readHeights())
const state = { mode: 'walk', season: 1, yaw: 0, pitch: 0 }
const player = walker(town, state, true, H)

test('station gravel clears both house corners, the cab, the slide and the garden fences', () => {
  const sites = [...byTracks, ...gardenFences, ...gardenRoofs, ...playYard, ...poleBases, tipper]
  for (const [line, width] of Object.values(stationPaths)) {
    for (const [i, [x, z]] of line.slice(1).entries()) {
      const [a, b] = line[i], dx = x - a, dz = z - b, length = Math.hypot(dx, dz)
      const steps = Math.ceil(length / .15)
      for (let j = 0; j <= steps; j++) {
        const u = a + j * dx / steps, v = b + j * dz / steps
        for (const { ring } of sites)
          assert.ok(outlineDistance(ring, u, v) < -width / 2, `gravel cuts through an obstacle at ${u},${v}`)
        for (const offset of [-.2, 0, .2])
          assert.ok(!player.start(u - dz * offset / length, v + dx * offset / length, 0).error, [u, v])
      }
    }
  }
})

test('the office path meets its apron and the back path reaches the open wicket past the tree', () => {
  assert.ok(outlineDistance(officeApron, ...stationPaths.office[0][0]) > 0)
  for (const point of officeApron) assert.ok(outlineDistance(byTracks[1].ring, ...point) < -.15)
  const [back] = stationPaths.gardens
  assert.deepEqual(back.at(-1), gardenPoint(-8, -111))
  assert.ok(toLine(back, ...gardenPoint(-61.4, -91)) > 1.5)
})

test('all five station footpaths can be walked both ways around the obstacles', () => {
  for (const [line] of Object.values(stationPaths)) {
    for (const way of [line, line.toReversed()]) {
      [state.x, state.z] = way[0]
      player.reset()
      for (const [x, z] of way.slice(1)) {
        const remaining = () => Math.hypot(state.x - x, state.z - z)
        for (let i = 0; i < 400 && remaining() > .2; i++) {
          state.yaw = Math.atan2(state.x - x, state.z - z)
          player.step(.05, 0, -1, true)
        }
        assert.ok(remaining() <= .2, `stopped at ${state.x},${state.z} before ${x},${z}`)
      }
    }
  }
})
