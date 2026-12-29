import assert from 'node:assert/strict'
import test from 'node:test'
import { cycleAt, cycleLimit, pedal, footingAt, racks, fromRack, swing } from '../src/cyclePlan.js'
import { visitor } from './land.mjs'

const tarmac = { roll: .46, loss: 0, grip: 1 }
const street = { front: () => tarmac, rear: () => tarmac, level: () => 0, stops: () => false }
const bicycle = () => cycleAt(0, { x: 0, z: 0, yaw: 0 }, 0)

test('the shop bikes leave the rail on either side, and the grocer bike clears the door', () => {
  const { s, player } = visitor(...racks[0])
  const ground = { ...street, ...player.sled }
  for (const [id, [x, z, angle]] of racks.entries()) for (const side of id === 2 ? [1] : [-1, 1]) {
    s.x = x - side * 1.3 * Math.sin(angle)
    s.z = z + side * 1.3 * Math.cos(angle)
    player.reset()
    const start = fromRack(id, s)
    const p = cycleAt(id, start, ground.level(start.x, start.z))
    assert.ok(footingAt(ground, p.x, p.z, p.yaw, p.level))
    assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < .8)
    for (let i = 0; i < 50; i++) pedal(p, .05, 0, -1, false, ground)
    assert.ok(Math.hypot(p.x - start.x, p.z - start.z) > 7, String(id))
  }
})

test('pedalling turns the cranks, freewheeling leaves them still, and braking holds a stop', () => {
  const p = bicycle(), sprint = bicycle()
  for (let i = 0; i < 100; i++) {
    pedal(p, .05, 0, -1, false, street)
    pedal(sprint, .05, 0, -1, true, street)
  }
  assert.ok(p.speed > 6 && sprint.speed > p.speed + 2 && p.z < -20)
  const { crank, wheel, speed } = p
  assert.ok(crank > 0 && wheel > crank)
  pedal(p, .5, 0, 0, false, street)
  assert.ok(p.speed < speed && p.speed > 4 && p.wheel > wheel && !p.pedalling)
  assert.equal(p.crank, crank)
  pedal(p, 2, 0, 1, false, street)
  assert.equal(p.speed, 0)
  const stopped = p.z
  pedal(p, .5, 0, 1, false, street)
  assert.equal(p.z, stopped)
  pedal(p, .1, 0, 0, false, street)
  pedal(p, .5, 0, 1, false, street)
  assert.ok(p.z > stopped && p.speed < 0)
})

test('a quicker launch settles into cruising, sprinting or a slow stick pace', () => {
  const normal = bicycle(), sprint = bicycle(), slow = bicycle()
  pedal(normal, 1, 0, -1, false, street)
  pedal(sprint, 1, 0, -1, true, street)
  assert.ok(normal.speed > 3.6 && sprint.speed > 4.8)
  pedal(normal, 8, 0, -1, false, street)
  pedal(sprint, 8, 0, -1, true, street)
  pedal(slow, 9, 0, -.4, false, street)
  assert.ok(normal.speed > 7.5 && normal.speed < 8)
  assert.ok(sprint.speed > 10.5 && sprint.speed < 11.2)
  assert.ok(slow.speed > 3 && slow.speed < 4.5)

  const { crank, speed } = sprint
  pedal(sprint, .25, 0, -1, false, street)
  assert.ok(sprint.speed < speed && sprint.speed > speed - .6)
  assert.equal(sprint.crank, crank)
  assert.equal(sprint.pedalling, false)
})

test('a descent adds speed up to the limit and a held brake keeps the bike still', () => {
  const hill = { ...street, level: (x, z) => .3 * z }
  const bike = bicycle()
  pedal(bike, 8, 0, -1, true, hill)
  assert.equal(bike.speed, cycleLimit)
  pedal(bike, 4, 0, 1, false, hill)
  assert.equal(bike.speed, 0)
  const at = bike.z
  pedal(bike, .5, 0, 1, false, hill)
  pedal(bike, .5, 0, 0, false, hill)
  assert.equal(bike.z, at)
})

test('steering mirrors through both turns and rough or uphill ground costs speed', () => {
  const ride = (turn, ground = street) => {
    const p = bicycle()
    for (let i = 0; i < 90; i++) pedal(p, 1 / 60, turn, -1, false, ground)
    return p
  }
  const left = ride(-1), right = ride(1)
  assert.ok(left.x < -1 && left.lean > 0 && left.yaw > 0)
  assert.equal(left.x, -right.x)
  assert.equal(left.z, right.z)
  const normal = ride(0)
  assert.ok(ride(0, { ...street, rear: () => ({ ...tarmac, grip: .5 }) }).speed < normal.speed)
  assert.ok(ride(0, { ...street, level: (x, z) => -.2 * z }).speed < normal.speed)
})

test('a long frame cannot carry the front wheel through a rail or over a drop', () => {
  for (const ground of [
    { stops: (x, z) => Math.abs(z + 4) < .08 },
    { level: (x, z) => z < -4 ? 1 : 0 },
    { level: (x, z) => z < -4 ? -1 : 0 },
  ]) {
    const p = bicycle()
    p.speed = cycleLimit
    pedal(p, .65, 0, -1, true, { ...street, ...ground })
    assert.ok(p.z > -3.5 && p.z < -3)
    assert.equal(p.speed, 0)
  }
})

test('the rear tyre follows the frame when steering away from a close wall', () => {
  for (const side of [-1, 1]) {
    const p = bicycle()
    const wall = { ...street, stops: x => side * x < -.05 }
    p.speed = 2
    p.steer = -side * .62 / (1 + .045 * p.speed ** 2)
    for (let i = 0; i < 30; i++) {
      pedal(p, 1 / 60, side, -1, false, wall)
      assert.ok(side * (p.x + .52 * Math.sin(p.yaw)) >= 0)
    }
    assert.ok(p.speed > 3 && side * p.x > .3)
  }
})

test('walking back follows stick pressure and stops promptly when released', () => {
  const p = bicycle()
  pedal(p, 1, 0, 1, false, street)
  assert.equal(p.speed, -1.45)
  const end = p.z
  pedal(p, .3, 0, 0, false, street)
  assert.equal(p.speed, 0)
  assert.ok(p.z > end && p.z - end < .2)
  pedal(p, 1, 0, .3, false, street)
  assert.ok(p.speed < -.3 && p.speed > -.5)
  pedal(p, .5, 0, -1, false, street)
  assert.ok(p.speed > 1 && p.pedalling)
  p.speed = .03
  pedal(p, .5, 0, 1, false, street)
  assert.equal(p.speed, 0, 'even a very slow forward roll must brake before backing up')
})

test('a standing bike swings right round on the spot, at the same pace on a slow and a fast screen', () => {
  const round = [20, 144].map(fps => {
    const p = bicycle()
    let time = 0
    while (p.yaw < Math.PI && time < 5) {
      swing(p, 1 / fps, -1, street)
      time += 1 / fps
    }
    assert.ok(Math.hypot(p.x, p.z) < 1e-9 && p.speed === 0 && p.wheel === 0)
    return time
  })
  assert.ok(round[1] > 1.5 && round[1] < 2.2 && Math.abs(round[0] - round[1]) < .08, round.join())
})

test('next to a wall the wheel without room stays and the other one swings out', () => {
  for (const side of [-1, 1]) {
    const p = bicycle()
    const wall = { ...street, stops: x => side * x < -.05 }
    for (let i = 0; i < 90; i++) {
      swing(p, 1 / 60, side, wall)
      const dx = .52 * Math.sin(p.yaw)
      assert.ok(side * (p.x - dx) >= -.0501 && side * (p.x + dx) >= -.0501)
    }
    assert.ok(Math.abs(p.yaw) > 2 && Math.hypot(p.x, p.z) < .8)
  }
})

test('where a hill beats the pedals the bike is pushed up at a walk', () => {
  const p = bicycle(), light = bicycle()
  const bank = { ...street, level: (x, z) => -.5 * z, front: () => ({ roll: .86, loss: .21, grip: .68 }) }
  bank.rear = bank.front
  p.pitch = light.pitch = Math.atan(.5)
  for (let i = 0; i < 240; i++) {
    pedal(p, 1 / 60, 0, -1, false, bank)
    pedal(light, 1 / 60, 0, -.4, false, bank)
  }
  assert.ok(p.speed > 1 && p.speed < 1.3 && p.z < -3.5, `${p.speed} m/s`)
  assert.ok(light.speed > .3 && light.speed < p.speed)
})
