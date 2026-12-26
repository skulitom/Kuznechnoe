import test from 'node:test'
import assert from 'node:assert/strict'
import { residentSignals } from '../src/residentSignals.js'

const player = { mode: 'walk', x: 2, z: 9, yaw: 0, wave: {} }
const listener = { x: 2, y: 20, z: 3 }
const outdoors = () => residentSignals(() => true, () => 20)

test('an offered wave reaches both people ahead, once, without teaching guests a local introduction', () => {
  const signals = outdoors()
  signals.begin(player)
  for (const x of [1, 3]) assert.equal(signals.notice({ ...listener, x }).by, 'me')
  for (const [x, z] of [[2, 12], [11, 7], [2, -5]]) assert.ok(!signals.notice({ x, z }))
  signals.end()
  signals.begin(player)
  assert.ok(!signals.notice(listener))
  signals.wave({ ...player, slot: 3 })
  assert.equal(signals.notice(listener).by, 3)
  signals.end()
  signals.whistle({ ...player, slot: 3, roof: true })
  signals.wave({ ...player, upper: true })
  assert.ok(!signals.notice(listener))
})

test('a high five between friends is private', () => {
  const signals = outdoors()
  signals.begin({ ...player, wave: { five: true } })
  assert.equal(signals.notice(listener), undefined)
})

test('a passing bicycle bell reaches either side of a rider and stays where it rang', () => {
  const signals = outdoors()
  for (const slot of [undefined, 2]) {
    const rider = { ...player, slot }
    signals.bell(rider)
    rider.x += 3
    const event = signals.notice(listener)
    assert.equal(event.kind, 'bell')
    assert.equal(event.by, slot ?? 'me')
    assert.equal(event.x, player.x)
    assert.equal(signals.notice({ ...listener, z: 17 }), event)
    assert.equal(signals.notice({ ...listener, z: 22 }), undefined)
    signals.end()
  }
})

test('a hit beside a shoulder beats the whistle, but not a blast, and only in range', () => {
  const signals = outdoors()
  signals.whistle(player)
  signals.disturb({ ...listener, kind: 'impact', y: 21.46, radius: 1.2 })
  assert.equal(signals.notice(listener).kind, 'impact')
  assert.equal(signals.notice({ ...listener, x: 5 }).kind, 'whistle')
  signals.disturb({ ...listener, kind: 'blast', radius: 12 })
  assert.equal(signals.notice(listener).kind, 'blast')
  signals.end()
  signals.disturb({ ...listener, kind: 'paper', radius: 1.8 })
  assert.equal(signals.notice(listener).kind, 'paper')
  assert.ok(!signals.notice({ ...listener, y: 23 }))
  signals.begin({ mode: 'map' })
  assert.ok(!signals.notice(listener))
})

test('walls hide people and small disturbances but an overhead burst still carries', () => {
  const signals = residentSignals(() => false, () => 20)
  signals.begin(player)
  signals.whistle(player)
  signals.disturb({ ...listener, kind: 'impact', radius: 2 })
  assert.ok(!signals.notice(listener))
  signals.disturb({ ...listener, y: 88, kind: 'blast', radius: 80 })
  assert.equal(signals.notice(listener).kind, 'blast')
})
