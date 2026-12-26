import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { readHeights, readTown } from './townData.mjs'
import { toLine } from '../src/highway.js'
import { brickPath, platform, platformLift, workshop, workshopDrive, yardEntry } from '../src/mastPlan.js'
import { mastRoad } from '../src/mastRoad.js'
import { forestShoulders } from '../src/northRoad.js'
import { shoulderLip, vergeCoord, vergePoint, vergeRise } from '../src/okunovkaVerge.js'
import { sampler } from '../src/paving.js'
import { streetLine } from '../src/streetLine.js'
import { walker } from '../src/walk.js'

const H = sampler(readHeights()), noop = () => {}
const frame = (x, y, z, a) => ({
  local: (u, h, w) => new Vector3(x + u * Math.cos(a) - w * Math.sin(a), y + h, z + w * Math.cos(a) + u * Math.sin(a)),
  box: noop, lamp: noop,
})

test('the cleared shoulder stays level up to the lip and rolls into the hollow', () => {
  for (let u = -24; u <= 68; u += .25) {
    const rise = w => vergeRise(...vergePoint(u, w))
    const lip = shoulderLip(u)
    assert.equal(rise(3.46), 0)
    for (let w = 3.46; w < lip; w += .05) assert.ok(rise(w) > -.03 && rise(w) < .08)
    assert.ok(rise(lip + .8) < -.23)
  }
})

test('coarse grass starts on the outer slope and leaves the packed shoulder clear', () => {
  const plants = { trees: [], grass: [], shrubs: [], flowers: [], meadow: [], posts: [] }
  class Batch {
    face() {}
    finish() { return { material: {} } }
  }
  forestShoulders({ roads: readTown().roads, H, plants, frame, Batch, rod: noop, cable: noop, assets: {} })
  let tufts = 0
  for (let i = 0; i < plants.grass.length; i += 4) {
    const [u, w] = vergeCoord(plants.grass[i], plants.grass[i + 2])
    const gap = Math.abs(w) - (w > 0 ? shoulderLip(u) : 4.04)
    assert.ok(gap > .109)
    if (gap < .55) tufts++
  }
  assert.ok(tufts > 170)
})

const pads = [], blocks = [], plants = { trees: [], shrubs: [], grass: [], meadow: [] }
const batch = { face: noop, roof: { face: noop } }
const surface = () => ({ ...batch, vertices: [], colours: [], index: [], uv: [], outline: (points, lift) => pads.push({ points, lift }) })
mastRoad({
  frame: (...p) => ({ ...frame(...p), laid: (...args) => blocks.push(args) }),
  H, plants, asphalt: surface(), gravel: surface(), brick: batch, tops: batch,
  garageBatches: { stone: batch, metal: batch }, strip: noop, rod: noop, cable: noop,
})

test('both returns and the back of the bus platform close inside the walkable outline', () => {
  assert.ok(pads.some(p => p.lift === platformLift))
  assert.ok(blocks.length > 24)
  for (const [u, y, w, width, height, depth] of blocks) {
    assert.ok(Math.abs(u) + width / 2 <= platform.w / 2 + .001)
    assert.ok(Math.abs(w) + depth / 2 <= platform.d / 2 + .001)
    assert.ok(Math.abs(y + height / 2 - platformLift) < .01 && y - height / 2 < 0)
  }
  const back = blocks.filter(([, , w]) => w < -2)
  assert.ok(back.reduce((sum, block) => sum + block[3], 0) > platform.w - .3)
})

test('the gate aprons run under the gravel drive, and the mast shoulder clears the sandy verge', () => {
  const aprons = pads.filter(({ points }) => points.every(([x, z]) => workshop.contains(x, z, 1.7)))
  assert.equal(aprons.length, 3)
  for (const { points, lift } of aprons) {
    assert.ok(lift < .051 && points.slice(0, 2).every(([x, z]) => workshop.contains(x, z, .06)))
    for (const [x, z] of points.slice(2)) assert.ok(toLine(workshopDrive, x, z) < 1.5)
  }
  const gravel = pads.filter(({ points }) => points[0][0] > 1638)
  assert.ok(gravel.length > 5 && gravel.every(({ lift }) => lift > .056 && lift < .08))
})

test('the walk to the brick house and the workshop turn are clear of the scrub', () => {
  for (let i = 0; i < plants.shrubs.length; i += 8) {
    const x = plants.shrubs[i], z = plants.shrubs[i + 2]
    assert.ok(toLine(brickPath, x, z) > .64 && toLine(workshopDrive, x, z) >= 2.55 && toLine(yardEntry, x, z) >= 3)
  }
  for (const [x, z] of plants.trees) assert.ok(toLine(yardEntry, x, z) > 3)
})

test('a walker can follow the worn centre past the concrete stacks and up to the house step', () => {
  const player = walker(readTown(), {}, true, H)
  for (const line of [brickPath, workshopDrive, yardEntry]) {
    const { spot, length } = streetLine(line)
    const steps = Math.ceil(length / .15)
    for (let i = 0; i <= steps; i++) for (const off of [-.25, 0, .25]) {
      const s = length * i / steps
      const [x, z] = spot(s, off)
      assert.deepEqual(player.start(x, z), { x, z })
    }
  }
})
