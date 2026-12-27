import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { batchesFor } from '../src/townBatch.js'
import { streetProps } from '../src/streetProps.js'
import { roadIndex } from '../src/roads.js'
import { gagarinaCourt } from '../src/gagarinaCourt.js'
import { easternHeights } from '../src/eastHomes.js'
import { elevations } from '../src/frontage.js'
import { gagarinaOffice } from '../src/gagarinaOffice.js'
import { ladders } from '../src/ladders.js'
import { sampler } from '../src/paving.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), id = 60382270, H = sampler(readHeights())
const [, ring] = town.buildings.find(b => b[0] === id)
const base = H(...ring[0]), eaves = easternHeights.get(id)
const near = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, `${a} should be near ${b}`)
const skip = () => {}
const walls = elevations(ring, town.architecture[id].entrances).map(side => {
  const images = [], brick = [], steps = [], tubes = [], entries = []
  gagarinaOffice({
    ...side, L: side.length, forward: Math.cos(side.angle) > 0, base, eaves, local: (...v) => v,
    bricks: { face: (points, colour, uv) => brick.push({ points, uv }) }, solid: { face: skip },
    pipe: skip, shadow: skip, box: skip, numberTile: 32, entry: u => entries.push(u),
    tube: (...v) => tubes.push(v), image: (style, u, low, w, h, d) => images.push({ style, u, low, w, h, d }),
  }, { add: (...v) => steps.push(v) })
  return { ...side, images, brick, steps, tubes, entries }
})

test('5A has two storeys of recessed office glass set into continuous brick courses', () => {
  const windows = walls.flatMap(w => w.images.filter(i => i.style < 20))
  assert.equal(windows.length, 70)
  assert.ok(new Set(windows.map(i => i.style % 8)).size > 2)
  assert.equal(walls.flatMap(w => w.entries).length, 1)
  assert.equal(walls.flatMap(w => w.images.filter(i => i.style >= 32)).length, 1)
  for (const { images, brick, length } of walls) {
    const openings = images.filter(i => i.style < 24)
    assert.ok(openings.every(i => i.d < -.1 && i.low + i.h < eaves))
    let area = 0
    for (const { points, uv } of brick) {
      const [[l, y], , [r, top]] = points
      assert.ok(l < r && y < top)
      for (const [i, [x, h, z]] of points.entries()) {
        assert.equal(z, 0)
        near(uv[i * 2] * 10.4, x)
        near(uv[i * 2 + 1] * 2.1, h)
      }
      assert.ok(!openings.some(({ u, w, low, h }) =>
        u + w / 2 > l + .0001 && u - w / 2 < r - .0001 && low < top - .0001 && low + h > y + .0001))
      area += (r - l) * (top - y)
    }
    for (const { w, h } of openings) area += w * h
    near(area, length * (eaves - .585))
  }
})

test('the outside stair reaches the service door and every rung meets the climbable ladder at 5A', () => {
  const { x, z, angle, steps, tubes, images } = walls.find(w => w.steps.length)
  const door = images.find(i => i.style === 21)
  assert.equal(steps.length, 20)
  const [[mid], , width, , y] = steps.at(-1)
  near(y, base + door.low)
  near(steps.at(-2)[4], y)
  assert.ok(Math.abs(door.u - mid) + door.w / 2 <= width / 2)
  const ladder = ladders(H).find(l => Math.hypot(l.x - x, l.z - z) < 5)
  const rungs = tubes.filter(([a, b]) => a[1] === b[1])
  assert.equal(rungs.length, Math.round((ladder.high - ladder.low) / ladder.rise) + 1)
  for (const [i, [a, b]] of rungs.entries()) {
    const u = (a[0] + b[0]) / 2
    near(x + u * Math.cos(angle) - a[2] * Math.sin(angle), ladder.x, .02)
    near(z + u * Math.sin(angle) + a[2] * Math.cos(angle), ladder.z, .02)
    near(b[0] - a[0], ladder.width)
    near(base + a[1], ladder.low + i * ladder.rise, .01)
  }
})

test('the hedge at 5A stops either side of the landing without moving the rest of the court', () => {
  const { x, z, angle, entries } = walls.find(w => w.entries.length)
  const c = Math.cos(angle), s = Math.sin(angle)
  const Batch = batchesFor(H), roadLookup = roadIndex(town.roads)
  function plant(buildings) {
    const b = new Batch(), plants = { shrubs: [], flowers: [], meadow: [] }
    const { frame } = streetProps(new Scene(), H, [])
    gagarinaCourt({
      data: { ...town, buildings }, H, frame, plants, roadLookup, strip: skip, rod: skip, cable: skip,
      solid: b, gravel: b, apron: b, footway: b, asphalt: b,
    })
    return plants
  }
  const { shrubs, meadow } = plant(town.buildings)
  const sides = new Set()
  for (let i = 0; i < shrubs.length; i += 8) {
    const dx = shrubs[i] - x, dz = shrubs[i + 2] - z, height = shrubs[i + 3]
    const u = dx * c + dz * s - entries[0], d = dz * c - dx * s
    if (Math.abs(u) > 6 || d > 4.3 || d < -2) continue
    assert.ok(d >= 0 && Math.abs(u) > 1.17 + height / 2)
    sides.add(Math.sign(u))
  }
  assert.equal(sides.size, 2)
  const without = plant(town.buildings.filter(b => b[0] !== id))
  assert.deepEqual(meadow, without.meadow)
})
