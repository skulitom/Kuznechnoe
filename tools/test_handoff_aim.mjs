import assert from 'node:assert/strict'
import test from 'node:test'
import { handHeight, handoffPair } from '../src/handoffAim.js'
import { handoffAt, handoffTime } from '../src/handoffMotion.js'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b)
function contact(p, hand) {
  return [p.x - Math.sin(hand.yaw) * hand.distance / 2, p.y + handHeight(p) + hand.dy / 2,
    p.z - Math.cos(hand.yaw) * hand.distance / 2]
}

test('both hands meet at the moving midpoint across north, a dip in the snow or a bench', () => {
  const a = { x: 0, y: 10, z: 0, yaw: 0 }, b = { x: -.01, y: 10.2, z: 1.35 }
  for (const stance of [{ crouch: .6 }, { seatYaw: 0 }, { crouch: 0 }]) {
    const donor = {}, recipient = {}, step = handoffPair(donor, recipient, { k: 'cap' })
    step(0, a, b)
    const before = donor.handoff.yaw
    const other = { ...b, x: .04, ...stance }
    step(.1, a, other)
    assert.ok(Math.abs(donor.handoff.yaw - before) < .05, 'no full turn at the angle wrap')
    const moved = { ...a, x: .42, y: 9.92 }
    step(handoffAt - .1, moved, other)
    const from = contact(moved, donor.handoff), to = contact(other, recipient.handoff)
    from.forEach((value, axis) => close(value, to[axis]))
    close(donor.handoff.age, recipient.handoff.age)
    close(donor.handoff.age, handoffAt)
    const yaw = donor.handoff.yaw
    step(.16, a, { ...b, z: -2 })
    assert.equal(donor.handoff.yaw, yaw, 'look stays with the pass while lowering the hand')
    assert.equal(step(handoffTime, moved, other), false)
    assert.equal(recipient.handoff, null)
    assert.equal(donor.handoff, null)
  }
})

test('a departure or slot reuse cannot steer or clear a subsequent handoff', () => {
  const a = { x: 0, y: 10, z: 1, yaw: 0 }, b = { ...a, z: 0 }
  const first = {}, second = {}, third = {}
  const step = handoffPair(first, second, { k: 'roubles' })
  step(0, a, b)
  second.handoff = null
  const next = handoffPair(second, third, { k: 'lens' })
  next(0, b, a)
  step(.2, a, { ...b, x: 1.3 })
  close(first.handoff.yaw, 0)
  step(handoffTime, a, undefined)
  assert.equal(first.handoff, null)
  assert.equal(second.handoff.k, 'lens')
  assert.equal(second.handoff.age, 0)
})
