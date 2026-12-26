import assert from 'node:assert/strict'
import test from 'node:test'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { grandmaFarm } from '../src/grandmaFarm.js'
import { grandmaStops as stops } from '../src/grandmaPaths.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(slot = 0) {
  const s = { ...stops.study, mode: 'walk', stairStep: flatStep, grandma: { ...stops.bedroom } }
  const log = { changes: 0, people: [], guest: slot !== 0, sent: [], asked: [] }
  const farm = grandmaFarm({ s, guest: () => log.guest, friends: () => log.people, slot: () => slot,
    send: text => log.sent.push(text), ask: text => !!log.asked.push(text), changed: () => log.changes++ })
  return { s, farm, log }
}

test('Grandma picks ripe fruit, waters and plants, then waits for growth even as the walker goes outside', () => {
  const { s, farm, log } = visit()
  assert.deepEqual(farm.state(), { day: 1, plots: [1, 2, 3], harvest: 0 })
  assert.ok(farm.ready() && farm.tend())
  assert.deepEqual(farm.state(), { day: 1, plots: [1, 2, 0], harvest: 1 })
  assert.ok(farm.tend())
  assert.deepEqual(farm.state().plots, [2, 2, 0])
  assert.ok(farm.use(2))
  assert.ok(farm.use(2))
  assert.ok(!farm.ready() && !farm.tend() && !farm.use(2))
  s.stairStep = 0
  s.x = 5
  assert.ok(!farm.step(64))
  assert.ok(farm.step(1))
  assert.deepEqual(farm.state().plots, [3, 2, 2])
  assert.ok(farm.step(10))
  assert.deepEqual(farm.state().plots, [3, 2, 3])
  assert.ok(farm.step(10))
  assert.deepEqual(farm.state().plots, [3, 3, 3])
  assert.ok(!farm.use(0))
  assert.ok(farm.tend())
  assert.equal(farm.state().harvest, 2)
  assert.equal(log.changes, 8)
  assert.deepEqual(log.sent, [])
})

test('save partial growth and harvest, discard broken rows and start a new day cleanly', () => {
  const { farm } = visit(), back = visit()
  farm.use(2)
  farm.step(83.125)
  const saved = farm.row()
  assert.ok(back.farm.match(saved))
  assert.ok(back.farm.match(saved))
  assert.equal(back.log.changes, 1)
  assert.equal(back.farm.row(), saved)
  assert.deepEqual(back.farm.state(), farm.state())
  for (const bad of [undefined, 3, '', 'null', '{}', '[1,2,3]', ' '.repeat(81) + saved,
    '[0,1,2,3,1,0,0]', '[0,1,2,3,0,85000,0]', '[0,1,2,3,0,-1,0]', '[0,1.5,2,3,0,0,0]',
    '[0,1,2,"3",0,0,0]', '[0,1,2,1000000000,0,0,0]']) assert.ok(!back.farm.match(bad))
  assert.equal(back.farm.row(), saved)
  assert.ok(!back.farm.step(1.75))
  assert.ok(back.farm.step(.125))
  back.farm.state().plots.fill(0)
  assert.deepEqual(back.farm.state(), { day: 1, plots: [1, 3, 0], harvest: 1 })
  back.farm.fresh()
  assert.deepEqual(back.farm.state(), { day: 1, plots: [1, 2, 3], harvest: 0 })
})

test('only watered beds ripen overnight and the counter survives a reload', () => {
  const { farm } = visit(), friend = visit(1), back = visit()
  assert.ok(friend.farm.use(0))
  farm.use(2)
  farm.step(5)
  farm.nextMorning()
  assert.deepEqual(farm.state(), { day: 2, plots: [1, 3, 0], harvest: 1 })
  assert.ok(!farm.requested(friend.log.asked[0], friend.s, 1))
  assert.ok(back.farm.match(farm.row()))
  back.farm.nextMorning()
  assert.deepEqual(back.farm.state(), { day: 3, plots: [1, 3, 0], harvest: 1 })
  back.farm.fresh()
  assert.equal(back.farm.state().day, 1)
})

test('friends can work different plots together, but one crop only counts once even after replanting', () => {
  const host = visit(), a = visit(1), b = visit(2)
  host.log.people.push(a.s, b.s)
  assert.ok(a.farm.use(2) && b.farm.use(2) && b.farm.use(0))
  assert.equal(a.farm.state().harvest, 0)
  const pick = a.log.asked[0]
  assert.ok(host.farm.requested(pick, a.s, 1))
  assert.ok(!host.farm.requested(b.log.asked[0], b.s, 2))
  assert.ok(host.farm.requested(b.log.asked[1], b.s, 2))
  for (const text of host.log.sent) {
    assert.ok(a.farm.match(text))
    assert.ok(b.farm.match(text))
  }
  assert.deepEqual(a.farm.state(), { day: 1, plots: [2, 2, 0], harvest: 1 })
  assert.deepEqual(a.farm.state(), b.farm.state())
  assert.equal(host.log.sent.length, 2)
  assert.ok(host.farm.use(2) && host.farm.use(2))
  for (let i = 0; i < 600; i++) host.farm.step(.1)
  assert.equal(host.log.sent.length, 4)
  assert.ok(host.farm.step(30))
  assert.equal(host.log.sent.length, 5)
  assert.ok(!host.farm.requested(pick, a.s, 1))
  host.farm.nextMorning()
  assert.ok(!host.farm.requested(pick, a.s, 1))
})

test('only walkers on the same floor and in sight may help, and only the host may apply a request', () => {
  const { farm, s } = visit(), guest = visit(1)
  assert.ok(guest.farm.use(0))
  const request = guest.log.asked[0]
  for (const p of [null, {}, stops.passage, stops.cactus, { ...s, y: s.y - 3 }, { ...s, hid: true },
    { ...s, lying: true }, { ...s, busy: 'away' }]) assert.ok(!farm.requested(request, p, 1))
  for (const by of [0, -1, null, 4]) assert.ok(!farm.requested(request, s, by))
  for (const bad of [null, 0, request + ' 1', farm.row(), '0 1 2']) assert.ok(!farm.requested(bad, s, 1))
  for (const i of [-1, 3, .5, null, '0', 1]) assert.ok(!farm.use(i))
  assert.ok(!guest.farm.requested(request, s, 0))
  assert.ok(!guest.farm.tend())
  assert.ok(farm.requested(request, stops.study, 1))
  delete s.y
  assert.ok(farm.use(2))
})

test('growth pauses without walkers, survives host handover, and stays out of Explore', () => {
  const { s, log, farm } = visit(1)
  const saved = farm.row()
  s.mode = 'map'
  farm.step(90)
  log.people.push(stops.study)
  farm.step(80)
  assert.equal(farm.row(), saved)
  farm.adopt(0)
  log.guest = false
  assert.ok(!farm.step(4))
  assert.ok(farm.step(1))
  assert.equal(log.sent.length, 1)
  assert.equal(farm.state().plots[1], 3)
  play('explore')
  assert.ok(!farm.match(saved))
  assert.ok(!farm.tend() && !farm.ready() && !farm.step(100))
})
