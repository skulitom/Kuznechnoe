import assert from 'node:assert/strict'
import test from 'node:test'
import { advanceChairs, chairPad, chairPoint, chairs, chairTarget, chairValid } from '../src/chairPlan.js'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { halfWidth, rise, stairBay, stairBlocked, stairPoint } from '../src/stairPlan.js'
import { sampler } from '../src/paving.js'
import { nearComputer } from '../src/computer.js'
import { lampInView, lamps } from '../src/flatLamps.js'
import { eyeHeight, walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const H = sampler(readHeights()), town = readTown()
const floor = stairBay.sill + flatStep * rise
const aisle = [[4.8, -2.34], [1.3, 3.82], [2.77, 5.5], [5.26, 2.54], [4.88, 2.52]]
function stand(u, d) {
  const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
  return { x, z, mode: 'walk', yaw: 0, pitch: 0, stairStep: flatStep, season: 1 }
}
function aim(s, p) {
  const eye = (s.seat?.y ?? floor) + eyeHeight(s)
  const look = at => {
    const x = at.x - s.x, z = at.z - s.z
    return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(eye - at.y, Math.hypot(x, z)) }
  }
  Object.assign(s, look(p))
  return chairTarget(s, at => {
    const view = look(at)
    return Math.hypot(view.yaw - s.yaw, view.pitch - s.pitch)
  })
}
for (const [i, c] of chairs.entries()) test(c.name + ' pulls out, takes one sitter facing the desk, and tucks away', () => {
  const s = stand(...aisle[i]), player = walker(town, s, true, H, H)
  Object.assign(s, stand(...aisle[i]))
  assert.ok(!stairBlocked(s.x, s.z, s))
  assert.deepEqual(aim(s, chairPoint(s, i))?.what, { act: 'pull', index: i })
  assert.ok(chairValid(s, s, i, true))
  s[c.open] = true
  advanceChairs(s, .1)
  assert.ok(s[c.at] > 0 && s[c.at] < 1)
  assert.equal(aim(s, chairPoint(s, i)), undefined)
  advanceChairs(s, 1)
  assert.deepEqual(aim(s, chairPoint(s, i))?.what, { act: 'tuck', index: i })
  const pad = chairPad(s, i)
  assert.equal(aim(s, pad), undefined)
  assert.equal(player.seatAction()?.chair, c.name)
  assert.notEqual(player.seatAction([{ ...pad, seatYaw: 0 }])?.chair, c.name)
  const from = { x: s.x, z: s.z }
  assert.ok(player.toggleSeat())
  assert.deepEqual([s.x, s.z], [pad.x, pad.z])
  const ahead = stand(c.x + (c.dx ? 1 : 0), c.d - (c.dd ? 1 : 0))
  assert.ok((-Math.sin(s.yaw) * (ahead.x - s.x) - Math.cos(s.yaw) * (ahead.z - s.z)) > 1)
  assert.ok(!chairValid(s, s, i, false))
  if (i === 0) {
    assert.ok(nearComputer(s), 'the screen is usable immediately after sitting down')
    const [u, y, d] = lamps.desk.key
    aim(s, { ...stand(u, d), y: floor + y })
    assert.equal(lampInView(s, s.seat.y + eyeHeight(s))?.name, 'desk')
    assert.ok(!nearComputer(s))
  }
  assert.ok(player.toggleSeat())
  assert.deepEqual([s.x, s.z], [from.x, from.z])
  assert.ok(!stairBlocked(s.x, s.z, s))
  // The computer or tape player can take the use button when facing the desk.
  aim(s, pad)
  assert.ok(player.toggleSeat())
  player.step(1 / 60, 0, 1, false)
  assert.ok(!s.seat)
  assert.ok(!stairBlocked(s.x, s.z, s))
  assert.ok(!chairValid(s, s, i, false, [{ ...pad, seatYaw: 0 }]))
  assert.ok(chairValid(s, s, i, false))
  s[c.open] = false
  advanceChairs(s, .01, true)
  assert.equal(s[c.at], 0)
})

test('the moving back blocks the aisle and waits if someone steps in, including a floor sleeper', () => {
  const s = stand(...aisle[0]), friend = stand(4.7, -2.77)
  const blocked = () => stairBlocked(friend.x, friend.z, s)
  assert.ok(!blocked())
  assert.ok(!chairValid(s, s, 0, true, [friend]))
  assert.ok(chairValid(s, s, 0, true, [{ ...friend, stairStep: 8 }]))
  assert.ok(!chairValid({ ...s, y: floor + 3 }, s, 0, true))
  assert.ok(!chairValid(stand(4.6, -1), s, 0, true))
  s.sleepers = 4
  assert.ok(!chairValid(s, s, 0, true))
  s.sleepers = 0
  s.chairPulled = true
  advanceChairs(s, .04)
  const before = s.chairSlide
  assert.equal(advanceChairs(s, 1, false, [friend]), false)
  assert.equal(s.chairSlide, before)
  assert.ok(!blocked())
  assert.ok(advanceChairs(s, 1))
  assert.ok(blocked())
  s.chairPulled = false
  advanceChairs(s, 1)
  assert.ok(!blocked())
})

test('a friend can pull the neighbouring chair into the old exit without stranding the sitter', () => {
  const s = stand(5.39, 2.23), player = walker(town, s, true, H, H)
  Object.assign(s, stand(5.39, 2.23), { deskChairPulled: true, deskChairSlide: 1 })
  assert.ok(!stairBlocked(s.x, s.z, s))
  aim(s, chairPad(s, 3))
  assert.ok(player.toggleSeat())
  assert.equal(s.seat.chair, 'deskChair')
  const { x, z } = s.seat.exit
  assert.ok(chairValid(stand(4.88, 2.52), s, 4, true))
  s.spareChairPulled = true
  assert.ok(advanceChairs(s, 1))
  assert.ok(stairBlocked(x, z, s))
  assert.ok(player.toggleSeat())
  assert.ok(!stairBlocked(s.x, s.z, s))
  assert.ok(Math.hypot(s.x - x, s.z - z) < .4)
})
