import assert from 'node:assert/strict'
import test from 'node:test'
import { hearingCutoff } from '../src/ambience.js'
import { climbWood } from '../src/climbPlan.js'
import { crackerPlay } from '../src/crackers.js'
import { fireworks } from '../src/fireworks.js'
import { play } from '../src/gameMode.js'
import { quarryEvents } from '../src/quarry.js'

test('the walk muffles briefly after a blast and still follows a dive and return to the surface', () => {
  const s = {}, clear = hearingCutoff(s)
  s.ringingEars = 8
  const muffled = hearingCutoff(s)
  assert.ok(muffled < clear / 5)
  s.immersion = s.crouch = 1
  assert.ok(hearingCutoff(s) < muffled)
  s.crouch = 0
  assert.equal(hearingCutoff(s), muffled)
  s.ringingEars = 0
  assert.equal(hearingCutoff(s), clear)
})

test('a shared firecracker counts once at detonation even without sound or camera shake', () => {
  const s = { mode: 'walk', x: 0, z: 0, bob: 0, jump: 0, season: 1 }
  const player = { surface: () => 7, waterAt: () => null, snowBlocked: () => false }
  const blasts = []
  const game = crackerPlay({ s, player, reduced: true, ringEars: close => blasts.push(close) })
  const shot = { x: 1, y: 7.04, z: 0, vx: 0, vy: 0, vz: 0, kind: 0, left: .1, seed: 1, at: 0 }
  const bang = changes => {
    game.receive({ ...shot, ...changes })
    game.step(.2)
    game.step(.2)
  }
  bang({})
  assert.deepEqual(blasts, [false])
  bang({ x: 6 })
  bang({ y: 14 })
  assert.deepEqual(blasts, [false])
  bang({ x: 6, kind: 1 })
  assert.deepEqual(blasts, [false, false])
  bang({ kind: 1 })
  assert.deepEqual(blasts, [false, false, true])
  player.room = x => x > .5 ? { name: 'shop', floor: 7, ceiling: 10 } : undefined
  bang({})
  player.room = () => undefined
  player.waterAt = () => ({ level: 7.1, depth: 2 })
  bang({})
  assert.ok(game.blasts.at(-1).wet)
  assert.deepEqual(blasts, [false, false, true])
})

test('rockets affect hearing only near a burst, including a shell that bursts on receipt', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 2000 })
  play('tuesday')
  t.after(() => play('explore'))
  const s = { mode: 'walk', x: 0, z: 0, jump: 0 }
  let rings = 0
  const show = fireworks({ s, player: { surface: () => 9 }, inside: () => false, sound() {}, ringEars: () => rings++ })
  const shot = { x: 0, y: 9, z: 0, yaw: 0, angle: 1.48, seed: 5, at: 0 }
  show.receive(shot)
  show.step(3)
  assert.equal(rings, 0)
  s.x = climbWood.east - .005
  show.receive({ ...shot, x: s.x, at: 1900 })
  assert.equal(rings, 1)
  show.step(3)
  assert.equal(rings, 1)
})

test('a quarry shot reaches the walker once on the air wave, accounting for shelter and distance', () => {
  const state = { mode: 'walk', x: 555, z: -1745 }
  const blasts = []
  const pit = quarryEvents({ state, buildings: [], inside: () => state.inside, feel() {}, hear() {}, send() {}, ringEars: close => blasts.push(close) })
  for (const [distance, sheltered, expected] of [[0, false, 1], [250, false, 1], [350, false, 0], [150, true, 0]]) {
    const before = blasts.length
    state.x = 555 + distance
    assert.ok(pit.trigger(true))
    if (distance) pit.step(pit.event.ground)
    assert.equal(blasts.length, before)
    state.inside = sheltered
    pit.step(1)
    pit.step(10)
    assert.equal(blasts.length - before, expected)
    if (expected) assert.equal(blasts.at(-1), distance < 100)
  }
})
