import assert from 'node:assert/strict'
import test from 'node:test'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { grandmaPath, grandmaStops as stops, grandmaTraffic, isGrandmaPosition } from '../src/grandmaPaths.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { spot } from '../src/teaPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const dt = .05
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function visit(stop, from, guest = false) {
  const visitor = spot(from)
  const s = Object.assign(guest ? {} : visitor, { mode: guest ? 'aerial' : 'walk',
    stairStep: flatStep, timeOfDay: 'morning', weather: 'clear' })
  const grandma = grandmaPlay({ s, sound() {}, friends: () => guest ? [{ ...visitor, slot: 1 }] : [] })
  const g = s.grandma
  assert.ok(grandma.match(stop))
  function step() {
    const before = { x: g.x, z: g.z }
    grandma.step(dt)
    assert.ok(isGrandmaPosition(g))
    assert.ok(distance(g, before) < .06)
    return distance(g, before)
  }
  step()
  return { g, visitor, step }
}

test('step to one side of the bed exit, hall, lounge and kitchen for local and visiting walkers', () => {
  for (const guest of [false, true]) {
    for (const [stop, from, to] of [
      ['bedroom', [4.5, -2.7], [4.5, .4]],
      ['landing', [2.6, .2], [5.5, .2]],
      ['rug', [1.37, .15], [1.31, 3.35]],
      ['cupboard', [2.63, .21], [2.61, -3.7]],
    ]) {
      const { g, visitor, step } = visit(stop, from, guest)
      const steps = Math.ceil(distance(spot(from), spot(to)) / (2.2 * dt))
      for (let i = 1; i <= steps; i++) {
        Object.assign(visitor, spot(from.map((v, j) => v + (to[j] - v) * i / steps)))
        step()
        assert.ok(distance(g, visitor) > .7, stop)
      }
      for (let i = 0; i < 70; i++) step()
      assert.ok(distance(g, visitor) > 1)
      assert.notEqual(g.stop, stop)
      const settled = { x: g.x, z: g.z, yaw: g.yaw }
      for (let i = 0; i < 70; i++) step()
      assert.deepEqual({ x: g.x, z: g.z, yaw: g.yaw }, settled)
    }
  }
})

test('a passing wave continues through the study door without following the visitor', () => {
  const { g, visitor, step } = visit('bedroom', [1.1, 7.1])
  for (let i = 0; i < 300 && g.stop !== 'landing'; i++) step()
  assert.equal(g.stop, 'landing')
  Object.assign(visitor, spot([5.66, .22]))
  let waving = 0
  for (let i = 0; i < 90; i++) {
    const moved = step()
    if (g.act === 'wave') {
      waving++
      assert.ok(moved > 0)
    }
  }
  assert.ok(waving > 5)
  assert.ok(distance(g, visitor) > 2.5)
})

test('two occupied aisles pause a trip until one walker steps aside', () => {
  const traffic = grandmaTraffic()
  const route = () => grandmaPath('lounge', 'window', undefined, traffic.open)
  const besideDesk = { ...spot([1.8, 3.94]), slot: 1 }
  traffic.update([besideDesk, { ...stops.shelves, slot: 2 }], dt)
  assert.deepEqual(route(), [])
  traffic.update([besideDesk], dt)
  assert.deepEqual(route(), [stops.shelves, stops.sofa, stops.window])
  traffic.update([], dt)
  assert.equal(route()[0], stops.desk)
})
