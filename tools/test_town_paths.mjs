import test from 'node:test'
import assert from 'node:assert/strict'
import { readHeights, readTown } from './townData.mjs'
import { footing } from '../src/footing.js'
import { toLine } from '../src/highway.js'
import { roadLampSites } from '../src/lampPosts.js'
import { brickHouse, brickPath } from '../src/mastPlan.js'
import { monumentLoop, stairAprons, stairways } from '../src/novostroyekPlan.js'
import { sampler } from '../src/paving.js'
import { clubPoint, playPath, squareTrees } from '../src/plazas.js'
import { streetLine } from '../src/streetLine.js'
import { batchesFor } from '../src/townBatch.js'
import { townPaving } from '../src/townPaving.js'
import { walker } from '../src/walk.js'
import { along, half, hedges } from '../src/yubileynayaPlan.js'

const data = readTown()
const state = { mode: 'walk', season: 1, yaw: 0, pitch: 0 }
const player = walker(data, state, true, sampler(readHeights()))
const [loop] = data.roads.find(([line]) => monumentLoop(line))

test('steps follow the drawn earth and gravel up to the edge of a narrow path', () => {
  const H = sampler(readHeights())
  const { strip, footway, gravel, walks } = townPaving(data, H, batchesFor(H))
  strip(footway, playPath, .94, .056, 0x988371)
  strip(gravel, brickPath, 1.07, .041, 0x9c8d79)
  const ground = footing(data, walks.pathSurface)
  for (const [line, offset, surface] of [[playPath, .47, 'earth'], [brickPath, .535, 'gravel']]) {
    const { spot } = streetLine(line)
    for (const side of [-1, 1]) {
      const [x, z] = spot(8, side * (offset - .08))
      assert.equal(ground({ x, z, season: 1 }), surface)
      assert.equal(ground({ x, z }, false, { block: true }), 'concrete')
      assert.equal(walks.pathSurface(...spot(8, side * (offset + .08))), undefined)
    }
  }
  // A cut in the grass alone is not a walked strip.
  walks.keepClear([[1, 1], [3, 1]], 1.2)
  assert.equal(walks.pathSurface(2, 1), undefined)
  strip(footway, [[1, 1], [3, 1]], 1.6, .04, 0x988371)
  strip(gravel, [[2, 0], [2, 2]], 1.1, .04, 0x9c8d79)
  assert.equal(walks.pathSurface(2, 1), 'earth')
  assert.equal(walks.pathSurface(2, .3), 'gravel')
})

function checkWalk(line, offset) {
  const { spot, length } = streetLine(line)
  const steps = Math.ceil(length / .12)
  for (let i = 0; i <= steps; i++) for (const side of [-offset, 0, offset]) {
    const [x, z] = spot(i * length / steps, side)
    assert.deepEqual(player.start(x, z), { x, z })
  }
  for (const way of [line, line.toReversed()]) {
    [state.x, state.z] = way[0]
    player.reset()
    for (const [x, z] of way.slice(1)) {
      const left = () => Math.hypot(x - state.x, z - state.z)
      for (let n = 0; n < 200 && left() > .2; n++) {
        state.yaw = Math.atan2(state.x - x, state.z - z)
        player.step(.05, 0, -1, true)
      }
      assert.ok(left() <= .2, 'blocked on the way to ' + [x, z])
    }
  }
}

test('the Stonemason loop goes outside both stair walls and meets both landings', () => {
  assert.deepEqual(loop[0], loop.at(-1))
  checkWalk(loop, .34)
  for (const [i, flight] of stairways.entries()) {
    const apron = stairAprons[i]
    assert.ok(toLine(loop, ...apron[1]) < .01)
    const { spot, length } = streetLine(apron)
    for (const side of [-1, 1]) {
      const [x, z] = spot(length, side * flight.width / 2)
      assert.ok(data.roads.some(([line, width]) => width > 4 && toLine(line, x, z) < width / 2))
      for (let u = flight.length; u > 4.02; u -= .1) {
        const cap = flight.point(u, side * (flight.width / 2 + .41))
        assert.ok(toLine(loop, ...cap) > .73, cap)
      }
    }
    checkWalk([flight.point(flight.top, 0), ...apron], .55)
  }
})

test('the playground shortcut returns to the verge before the kindergarten hedge', () => {
  checkWalk(playPath, .25)
  // The low flares of the hand-built trunks are wider than their collision posts.
  for (const [u, w] of squareTrees) assert.ok(toLine(playPath, ...clubPoint(u, w)) > 1.1, [u, w])
  for (const [x, z] of roadLampSites(data.roads)) assert.ok(toLine(playPath, x, z) > 1.1, [x, z])
  for (const end of [playPath[0], playPath.at(-1)]) {
    const [, off] = along(...end)
    assert.ok(Math.abs(off + half) < .2)
  }
  const { spot, length } = streetLine(playPath)
  for (let i = 0; i < length; i += .1) {
    const [s, off] = along(...spot(i))
    for (const [a, b, side, depth] of hedges)
      assert.ok(s < a - .47 || s > b + .47 || Math.abs(off - side) > depth / 2 + .47)
  }
})

test('the brick house path finishes at the outer lip of the step clear of the wall', () => {
  checkWalk(brickPath, .23)
  const lip = brickHouse.point(0, brickHouse.d / 2 + .37 + .691 / 2)
  assert.ok(toLine(brickPath, ...lip) < .03)
  for (let u = -brickHouse.w / 2; u <= brickHouse.w / 2; u += .1)
    assert.ok(toLine(brickPath, ...brickHouse.point(u, brickHouse.d / 2)) > 1.07 / 2)
})

test('the path north of Tsentralnaya meets the lane clear of its utility poles', () => {
  const shared = ([x, z]) => x === -21.3 && z === -446.9
  const [poles] = data.lines.find(([line]) => line.some(shared))
  const [lane, width] = data.roads.find(([line, w]) => w === 4 && line.some(shared))
  const [path, tread] = data.roads.find(([line]) => line[1]?.[0] === -3.6 && line[1][1] === -448.1)
  const overlap = width / 2 - toLine(lane, ...path[0])
  assert.ok(overlap > 0 && overlap < .2)
  for (const pole of poles) assert.ok(toLine(path, ...pole) > tread / 2 + .12 + .42)
  checkWalk(path, .3)
})
