import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Vector3 } from 'three'
import { freightTraffic, placeTrain } from '../src/freight.js'
import { play } from '../src/gameMode.js'
import { pressBoard, pressExit, pressPoint } from '../src/pressSidingPlan.js'
import { callShunter, stopMark, wagonPlace } from '../src/pressTrain.js'
import { footRails } from '../src/railFootpath.js'
import { throughRoute } from '../src/railRoute.js'
import { trackRuns } from '../src/railTrack.js'
import { throughTrainModel } from '../src/throughTrainModel.js'
import { terrain as H, town } from './land.mjs'

const { beds } = footRails(town, H)
const route = throughRoute(trackRuns(town.rails, beds, H), beds)
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function service(direction, quiet = false) {
  const watch = { day: 1, minutes: 410, duration: 900 }
  const s = { mode: 'walk', ...pressPoint(direction > 0 ? pressBoard : pressExit, .45, 0, 1),
    watch, freightFriends: [], shunt: callShunter(direction, 1) }
  const crossing = { update() {}, blocked: () => false }
  const train = freightTraffic(new Scene(), { route, crossing }, () => {}, null, quiet)
  const horns = []
  function step() {
    train.step(s, .1, { freightHorn: p => horns.push(p.clone()) })
    if (s.seat && train.perch(0)) Object.assign(s, train.perch(0))
    return train.status()
  }
  function until(phase, max = 900) {
    for (let i = 0; i < max; i++) {
      const p = step()
      if (s.shunt?.phase === phase) return p
    }
    assert.fail('Did not reach ' + phase)
  }
  return { s, watch, train, step, until, horns }
}

test('four passengers stay on the actual steel lip in both directions through the bend', () => {
  for (const d of [1, -1]) {
    const cars = throughTrainModel(d)
    for (let i = 0; i <= 530; i += 5) {
      const head = stopMark(d) + d * i
      placeTrain(cars, route, head, d)
      const seen = []
      for (let slot = 0; slot < 4; slot++) {
        const at = wagonPlace(route, head, d, slot)
        const seat = cars[1].worldToLocal(new Vector3().copy(at))
        assert.ok(Math.abs(seat.z + 1.445) < .005)
        assert.ok(Math.abs(seat.y - 3.9) < .08)
        assert.ok(Math.abs(seat.x) < 3.25 && seen.every(v => v.distanceTo(seat) > 2))
        seen.push(seat)
      }
    }
  }
})

test('the diesel waits to board, rolls a full 530 m, and holds for the last passenger', () => {
  for (const direction of [1, -1]) {
    const { s, watch, train, until, step, horns } = service(direction)
    const first = until('boarding', 110)
    assert.equal(first.speed, 0)
    assert.equal(first.head, stopMark(direction))
    assert.equal(first.cargo, direction === 1 ? 'gravel' : 'empty')
    assert.equal(train.blocked(s.x, s.z), false)
    s.seat = { wagon: true }
    watch.minutes = 434.99
    for (let i = 0; i < 90; i++) assert.equal(step().speed, 0)
    until('rolling', 20)
    for (let i = 0; i < 180; i++) step()
    watch.minutes = 435
    const mid = step()
    assert.equal(horns.length, 2)
    assert.equal(mid.direction, direction)
    assert.ok(mid.speed > 10 && Math.abs(mid.head - first.head) > 150)
    assert.ok(train.blocked(s.x, s.z))
    const last = until('arrived', 400)
    assert.equal(last.head, stopMark(direction, true))
    assert.equal(last.speed, 0)
    for (let i = 0; i < 40; i++) assert.equal(step().speed, 0)
    s.seat = null
    assert.ok(until('leaving', 2).speed > 0)
  }
})

test('a friend on the rails can stop the loaded train, then let it through', () => {
  const { s, until, step, train } = service(1)
  until('boarding')
  s.seat = { wagon: true }
  const p = route.sample(4580, new Vector3())
  s.freightFriends.push(p)
  until('rolling')
  // The brakes ease off on approach. Wait for a full stop and verify
  // that the train holds the gap while the track is occupied.
  for (let i = 0; i < 450 && step().speed > 0; i++) {}
  for (let i = 0; i < 20; i++) step()
  const held = train.status()
  assert.equal(held.speed, 0)
  assert.ok(Math.abs(held.head - 4575) < .2)
  assert.equal(s.shunt.phase, 'rolling')
  s.freightFriends.length = 0
  assert.equal(until('arrived').speed, 0)
})

test('a new dawn clears the rails, and quiet play runs only the requested train', () => {
  const { s, watch, step, until, train } = service(1, true)
  const order = s.shunt
  s.shunt = null
  watch.minutes = 670
  assert.equal(step(), null)
  s.shunt = order
  until('boarding')
  watch.day++
  watch.minutes = 360
  assert.equal(step(), null)
  assert.equal(train.perch(0), undefined)
  assert.equal(train.blocked(s.x, s.z), false)
})

test('two callers get the same boarding window despite different ambient traffic', () => {
  const both = [service(1), service(1, true)]
  for (const { s, watch, step } of both) {
    s.shunt = null
    watch.minutes = 600
    s.freightFriends = [pressPoint(pressBoard, -.65, 0, 1.08)]
    for (let i = 0; i < 232; i++) step()
  }
  assert.ok(both[0].train.status())
  assert.equal(both[1].train.status(), null)
  for (const { s } of both) s.shunt = callShunter(1, 1)
  for (let i = 0; i < 250; i++) {
    const [a, b] = both.map(({ step }) => step())
    assert.equal(a.head, b.head)
    assert.equal(both[0].s.shunt.phase, both[1].s.shunt.phase)
  }
  assert.equal(both[0].s.shunt.phase, 'rolling')
})
