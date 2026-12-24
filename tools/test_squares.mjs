// Tests of whether a place is taken are asked by squares first (bySquares in src/patches.js). That is only
// right as long as more room never finds less, for every single thing in the list. A margin of over 2 m goes
// past the squares, so asking for a hair more than 2 m must give the same answer as asking for 2 m.
import assert from 'node:assert/strict'
import test from 'node:test'
import { onAlmazFloor } from '../src/almazPlan.js'
import { onMilka } from '../src/milkaPlan.js'
import { bySquares } from '../src/patches.js'
import { onShkolnayaFloor } from '../src/shkolnayaPlan.js'
import { onSouthRoad } from '../src/southRoadPlan.js'
import { onMiddleFloor } from '../src/tsentralnayaHomesPlan.js'
import { onLakeFloor } from '../src/zaozyornayaPlan.js'

let seed = 5
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
function compare(ask, [west, east, north, south], count = 30000) {
  let taken = 0
  for (let i = 0; i < count; i++) {
    const x = west + (east - west) * random(), z = north + (south - north) * random(), there = ask(x, z, 2)
    assert.equal(there, ask(x, z, 2 + 1e-9), `${ask.name} at ${x}, ${z}`)
    // Less room finds no more than that.
    if (!there) assert.ok(!ask(x, z, 0) && !ask(x, z, 1.2), `${ask.name} at ${x}, ${z}`)
    taken += there
  }
  assert.ok(taken > count / 200 && taken < count, `${ask.name}: ${taken} of ${count} taken`)
}

for (const [ask, ...regions] of [
  [onAlmazFloor, [-1070, -730, -2900, -2460]], [onShkolnayaFloor, [100, 350, 2605, 2810], [-860, -735, 2605, 2810]],
  [onMiddleFloor, [-210, 25, -480, -240]], [onLakeFloor, [245, 575, 675, 1325], [670, 795, 1980, 2085]],
  [onSouthRoad, [-5, 475, -50, 705]], [onMilka, [200, 280, 765, 845]],
]) test(`${ask.name} gives the same answer by squares`, () => regions.forEach(region => compare(ask, region)))

test('a square without anything near is asked for only once', () => {
  let asked = 0
  const near = bySquares((x, z, margin) => { asked++; return Math.hypot(x, z) < 3 + margin })
  for (let i = 0; i < 100; i++) assert.equal(near(40.1 + .02 * i, 40.1, 1), false)
  assert.equal(asked, 1)
  assert.equal(near(0, 3.9, 1), true)
  assert.equal(near(0, 4.1, 1), false)
  assert.equal(near(-9, 0, 7), true)
})
