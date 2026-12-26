import assert from 'node:assert/strict'
import test from 'node:test'
import { flatStep } from '../src/flatPlan.js'
import { grandmaStops } from '../src/grandmaPaths.js'
import { grandmaStairDoor, grandmaStairs as route } from '../src/grandmaStairs.js'
import { sampler } from '../src/paving.js'
import { rise, stairBlocked, stairCeiling, stairEntry, stairFloor, stairPoint, stairStep } from '../src/stairPlan.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

function* samples(direction) {
  for (let i = direction === 1 ? 0 : route.length - 1; route[i + direction]; i += direction) {
    const a = route[i], b = route[i + direction], door = grandmaStairDoor(i, i + direction)
    const count = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / .02)
    for (let j = 0; j <= count; j++) {
      const mix = key => a[key] + (b[key] - a[key]) * j / count
      yield { x: mix('x'), y: mix('y'), z: mix('z'), door, where: `from point ${i} at ${j}/${count}` }
    }
  }
}

test('walk from the hall to the porch and back, landing on every tread', () => {
  const { x, y, z } = grandmaStops.hall
  assert.deepEqual(route[0], { x, y, z })
  assert.deepEqual([route.at(-1).x, route.at(-1).z], stairPoint(stairEntry.x, 1.92))
  const H = sampler(readHeights())
  const s = { x, z, mode: 'walk', season: 1, pitch: 0 }
  const player = walker(readTown(), s, true, H, H)
  for (const direction of [1, -1]) {
    let step = direction === 1 ? flatStep : 0
    for (const { x, y, z, door, where } of samples(direction)) {
      const next = stairStep(x, z, step)
      assert.ok(next === step || next === step - direction, where)
      s.stairStep = step = next
      const floor = stairFloor(x, z, step)
      assert.ok(Math.abs(y - floor) <= rise / 2 + 1e-6, where)
      assert.ok(stairCeiling(x, z, step) - floor >= 2.09, where)
      s.apartmentSwing = Number(door === 'apartment')
      s.stairSwing = Number(door === 'stair')
      assert.ok(!player.blockedAt(x, z, floor + .02), where)
    }
    assert.equal(step, direction === 1 ? 0 : flatStep)
  }
})

test('hold each door across its sweep in either direction, including the top steps', () => {
  for (const direction of [1, -1]) {
    const crossed = new Set()
    let step = direction === 1 ? flatStep : 0
    for (const { x, z, door, where } of samples(direction)) {
      step = stairStep(x, z, step)
      if (stairBlocked(x, z, {}, step)) crossed.add(door)
      for (const out of [true, false]) for (let j = 0; j <= 10; j++) {
        const frame = {
          apartmentOut: out, stairOut: out,
          apartmentSwing: door === 'apartment' ? 1 : j / 10,
          stairSwing: door === 'stair' ? 1 : j / 10,
        }
        assert.ok(!stairBlocked(x, z, frame, step), where)
      }
    }
    assert.deepEqual([...crossed], direction === 1 ? ['apartment', 'stair'] : ['stair', 'apartment'])
  }
})
