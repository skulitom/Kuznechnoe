import assert from 'node:assert/strict'
import test from 'node:test'
import { carbonDoors, carbonLanding, carbonReady, carbonTarget, onCarbonSide } from '../src/carbonDoor.js'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { grandmaStops } from '../src/grandmaPaths.js'
import { grandmaStairs } from '../src/grandmaStairs.js'
import { partySize } from '../src/partyPlayers.js'
import { flatRoom, stairBay, stairBlocked, stairCeiling, stairFloor, stairPoint, stairStep } from '../src/stairPlan.js'
import { spot } from '../src/teaPlan.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { walker } from '../src/walk.js'
import { walkView } from '../src/walkView.js'
import { readHeights, readTown } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const [hall, porch] = carbonDoors
const [x, z] = stairPoint(-.78, 1.31)
const here = door => ({
  mode: 'walk', doorSketch: true, claimMark: 'pine', claimStage: 'sent', neural: true,
  ...(door === hall ? { ...spot([4.72, .18]), stairStep: flatStep } : { x, z, y: stairBay.sill, stairStep: 0 }),
})
const aim = (s, off = 0) => carbonTarget(s, () => s.y + 1.62, () => off)

test('matching the drawings reveals a personal pair of strips before the wearer can travel', () => {
  for (const door of carbonDoors) {
    const s = { ...here(door), neural: false }
    assert.equal(aim({ ...s, doorSketch: false }), undefined)
    for (const claimStage of ['', 'slip', 'posted', 'copy', 'tuned']) assert.ok(!carbonReady({ ...s, claimStage }))
    for (const claimMark of ['', undefined, 'tree']) assert.ok(!aim({ ...s, claimMark }))
    for (const claimStage of ['pending', 'return', 'sent']) {
      for (const claimMark of ['fish', 'moon', 'pine']) {
        const visitor = { ...s, claimStage, claimMark }
        assert.ok(carbonReady(visitor))
        assert.deepEqual(aim(visitor), { kind: 'carbonDoor', what: door, at: door.at, off: 0 })
        assert.equal(carbonLanding(door, visitor, {}), undefined)
      }
    }
  }
  play('explore')
  assert.ok(!carbonReady(here(hall)))
  assert.equal(aim(here(porch)), undefined)
  assert.equal(carbonLanding(hall, here(hall), {}), undefined)
})

test('each strip faces the walker and is reachable only from its own side', () => {
  for (const door of carbonDoors) {
    const s = here(door)
    const { at, yaw } = door
    assert.ok((s.x - at.x) * Math.sin(yaw) + (s.z - at.z) * Math.cos(yaw) > 1)
    assert.ok(aim(s, .05))
    assert.equal(aim(s, .24), undefined)
    for (const patch of [{ mode: 'map' }, { stairStep: 8 }, { seat: {} }, { climb: {} },
      { jump: .5 }, { target: {} }, { hold: true }, { onShoulders: true }])
      assert.equal(aim({ ...s, ...patch }), undefined)
    const remote = { x: s.x, z: s.z, y: s.y, torch: true }
    assert.ok(onCarbonSide(door, remote))
    assert.ok(!onCarbonSide(door, { ...remote, y: s.y + 2.895 }))
    assert.ok(!onCarbonSide(door, { ...remote, roof: true }))
    assert.ok(!onCarbonSide(door, { x: s.x, z: s.z }))
  }
  const study = { ...here(hall), ...spot([5.13, -1.08]) }
  assert.ok(!onCarbonSide(hall, study))
  assert.equal(aim(study), undefined)
  const [a, b] = stairPoint(-.55, -.67)
  const behind = { ...here(porch), x: a, z: b }
  assert.ok(!onCarbonSide(porch, behind))
  assert.equal(aim(behind), undefined)
  assert.equal(aim({ ...here(hall), ...spot([3.5, .1]) }), undefined)
})

test('four independent arrivals clear the swinging doors, furniture and regular stair route', () => {
  const town = readTown(), { H } = walkingTerrain(readHeights(), town)
  const s = { mode: 'walk', weather: 'clear' }, player = walker(town, s, true, H)
  for (const season of [1, 3]) for (const door of carbonDoors) {
    const arrived = []
    const step = door === hall ? 0 : flatStep
    for (let slot = 0; slot < partySize; slot++) {
      Object.assign(s, here(door), { season })
      const at = carbonLanding(door, s, player, [], slot)
      assert.ok(at)
      assert.deepEqual(carbonLanding(door, s, player, arrived, slot), at)
      const { x, z } = at
      assert.equal(at.stairStep, step)
      assert.equal(stairStep(x, z, step), step)
      if (step) assert.equal(flatRoom(x, z), 'hall')
      const y = stairFloor(x, z, step)
      assert.equal(y, step ? spot([0, 0]).y : stairBay.sill)
      assert.ok(stairCeiling(x, z, step) - y > 2)
      for (const p of [...arrived, ...grandmaStairs]) assert.ok(Math.hypot(p.x - x, p.y - y, p.z - z) >= 1)
      for (const outward of [true, false]) for (const swing of [0, .25, .5, .75, 1])
        assert.ok(!stairBlocked(x, z, { stairOut: outward, apartmentOut: outward, stairSwing: swing, apartmentSwing: swing }, step))
      // Check travel's actual placement step too, including the floor reset when leaving walk mode.
      player.reset()
      Object.assign(s, walkView(s, player, { position: at, lens: 65 }))
      assert.deepEqual([s.x, s.z, s.stairStep], [x, z, step])
      assert.equal(player.surface(x, z), y)
      arrived.push({ x, y, z })
    }
  }
})

test('Grandma and incoming walkers reserve floor space even before they are drawn', () => {
  const s = here(porch)
  const player = { start: (x, z) => ({ x, z }) }
  const stops = Array.from({ length: partySize }, (_, slot) => carbonLanding(porch, s, player, [], slot))
  const p = { ...stops[0], told: stops[2] }
  s.grandma = grandmaStops.linen
  assert.deepEqual(carbonLanding(porch, s, player, [p]), stops[3])
  assert.equal(carbonLanding(porch, s, player, [p, stops[3]]), undefined)
  delete s.grandma
  assert.deepEqual(carbonLanding(porch, s, player, [p]), stops[1])
  assert.deepEqual(carbonLanding(porch, s, player, [{ ...stops[0], y: stairBay.sill }]), stops[0])
})

test('never widen the search or accept a shifted landing when all four places are blocked', () => {
  for (const door of carbonDoors) {
    let attempts = 0
    const player = { start(x, z, radius, upper, water, step) {
      assert.deepEqual([radius, upper, water, step], [0, false, false, door === hall ? 0 : flatStep])
      return ++attempts % 2 ? { error: 'blocked' } : { x: x + .25, z }
    } }
    const s = here(door)
    assert.equal(carbonLanding(door, s, player), undefined)
    assert.equal(attempts, partySize)
    assert.equal(carbonLanding(door, { ...s, stairStep: 16 }, player), undefined)
    assert.equal(carbonLanding(door, s, { ...player, onRoof: true }), undefined)
    assert.equal(attempts, partySize)
  }
})

test('two arrivals rerouted around Grandma choose different spare spots', () => {
  const s = here(porch), player = { start: (x, z) => ({ x, z }) }
  const stops = Array.from({ length: partySize }, (_, slot) => carbonLanding(porch, s, player, [], slot))
  s.grandma = { x: (stops[0].x + stops[1].x) / 2, z: (stops[0].z + stops[1].z) / 2 }
  for (const slot of [0, 1]) {
    const friends = [{ ...here(porch), slot: 1 - slot }]
    assert.deepEqual(carbonLanding(porch, s, player, friends, slot), stops[slot + 2])
  }
})

test('when Grandma leaves two places in the hall, a third arrival waits at the handle', () => {
  const player = { start: (x, z) => ({ x, z }) }
  const users = [0, 1, 2].map(slot => ({ ...here(porch), ...carbonLanding(hall, here(hall), player, [], slot), slot }))
  const cross = (s, others) => carbonLanding(porch, { ...s, grandma: grandmaStops.landing }, player, others, s.slot)
  const [first, second, last] = users.map(s => cross(s, users.filter(p => p !== s)))
  assert.ok(first && second && Math.hypot(first.x - second.x, first.z - second.z) >= 1)
  assert.equal(last, undefined)
  // After the others move away, that same traveller can use the spare place.
  assert.ok(cross(users[2], []))
})
