import assert from 'node:assert/strict'
import test from 'node:test'
import { centreLift, centrePlatforms, forestStop } from '../src/centrePlan.js'
import { stopPole, stopShelter } from '../src/entrancePlan.js'
import { localFloor } from '../src/novostroyekPlan.js'
import { sampler } from '../src/paving.js'
import { railStop, returnSign, stopSign, platformHeight } from '../src/railBendPlan.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const H = sampler(readHeights()), s = { mode: 'walk', season: 1, x: 0, z: 0 }
const player = walker(readTown(), s, true, (x, z) => localFloor(x, z, H(x, z)), H)
const stops = [[stopShelter, .173], [railStop, platformHeight], ...centrePlatforms.map(({ stop }) => [stop, centreLift])]
const signs = [[stopPole, .173], [stopSign, platformHeight], [returnSign, platformHeight],
  ...centrePlatforms.map(({ stop, pole }) => [pole, stop === forestStop ? centreLift : 0])]

test('all four bus shelters have open fronts, solid low panels and gaps between their side bars', () => {
  for (const [hut, lift] of stops) {
    const y = H(hut.x, hut.z) + lift
    for (const side of [-1, 1]) {
      const [x, z] = hut.point(1.88 * side, .0755), [a, b] = hut.point(1.88 * side, 0)
      for (const hit of [player.wallAt, player.snowBlocked]) {
        assert.ok(hit(x, y + .57, z) && hit(a, y + 1.36, b))
        assert.ok(!hit(x, y + 1.36, z) && !hit(x, y + 3.1, z))
        assert.ok(hit(x, y + 1.98, z))
      }
      assert.ok(player.start(x, z, 0).error)
    }
    assert.ok(!player.start(...hut.point(0, .68), 0).error)
  }
})

test('the roof follows the arch, caps a jump and leaves room to get out to the bus', () => {
  for (const [hut, lift] of stops) {
    const y = H(hut.x, hut.z) + lift
    for (const [v, height] of [[.065, 2.695], [.586, 2.315 + Math.SQRT1_2 * .38], [1.104, 2.306]]) {
      const [x, z] = hut.point(.3, v)
      assert.ok(player.wallAt(x, y + height, z))
      assert.ok(!player.wallAt(x, y + height - .14, z) && !player.wallAt(x, y + height + .14, z))
    }
    const [x, z] = hut.point(.3, .38)
    Object.assign(s, { x, z, yaw: -hut.a })
    player.reset()
    player.jump()
    let peak = -Infinity
    for (let i = 0; i < 75; i++) {
      player.step(1 / 60, 0, 0, false)
      peak = Math.max(peak, player.surface(s.x, s.z) + s.jump + 1.87 - s.crouch - y)
    }
    assert.ok(peak >= 2.48 && peak < 2.67, [hut.x, peak])
    player.step(.6, 0, 1, false)
    assert.ok(Math.hypot(s.x - x, s.z - z) > 1)
  }
})

test('the five blue markers stop a throw at the board or pole and leave air around them', () => {
  for (const [sign, lift] of signs) {
    const y = H(sign.x, sign.z) + lift
    for (const u of [-.29, .29]) {
      const [x, z] = sign.point(u, .038)
      assert.ok(!player.wallAt(x, y + 1.94, z) && player.wallAt(x, y + 2.45, z))
      assert.ok(!player.wallAt(x, y + 3.39, z))
    }
    assert.ok(player.wallAt(sign.x, y + 1, sign.z) && !player.wallAt(sign.x, y + 3.4, sign.z))
  }
})
