import assert from 'node:assert/strict'
import { test } from 'node:test'
import { eyeHeight, walker } from '../src/walk.js'
import { roofField } from '../src/roofWalk.js'
import { grocerId, grocerPoint } from '../src/grocerPlan.js'
import { axis, doorPlanes, shopId as marketId, shopPosition } from '../src/marketPlan.js'
import { shopId as sunId, shopPoint } from '../src/shopPlan.js'
import { railPoint } from '../src/stationPlan.js'
import { doorX } from '../src/sunPlan.js'

const { abs, cos, hypot, max, min, sin, PI } = Math
const level = (ring, y) => ring.map(([x, z]) => [x, y, z])
const box = (x, z, X, Z) => [[x, z], [X, z], [X, Z], [x, Z]]

// Somebody at a place with some houses under flat roofs, canopies, and doors that stand open.
function scene({ x = 0, z = 0, yaw = 0, houses = [], canopies = [], ground = () => 0, ids = [], ...more } = {}) {
  const s = { mode: 'walk', x, z, yaw, season: 1, ...more }, roof = roofField(ground)
  for (const [ring, y] of houses) roof.face(level(ring, y))
  for (const [ring, y] of canopies) roof.face(level(ring, y), undefined, false)
  const buildings = [...houses.map(([ring, , wall = ring], i) => [i + 1, wall]), ...ids.map(id => [id, box(-9, 90, -8, 91)])]
  const player = walker({ buildings, lakes: [], roads: [], rails: [], areas: [] }, s, true, ground, ground, [], roof), feet = () => player.surface(s.x, s.z) + s.jump
  const go = (seconds, { run = false, each } = {}) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      player.step(1 / 60, 0, -1, run)
      each?.()
    }
  }
  return { s, player, feet, eyes: () => feet() + eyeHeight(s), go }
}

// The canopy over an entrance, with the eaves of the house some way above it.
const entrance = (eaves, out, more) => scene({ houses: [[box(-9, -9, 9, out), eaves, box(-9, -9, 9, 0)]], canopies: [[box(-3, 0, 3, 1.42), 2.42]], ...more })

test('a canopy under the eaves carries, keeps heads below it and can be climbed', () => {
  for (const z of [.45, .6, 1.2]) {
    const { player, s, eyes } = entrance(12, .7, { z })
    let high = 0
    player.jump()
    for (let i = 0; i < 60; i++) {
      player.step(1 / 60, 0, 0, false)
      high = max(high, eyes())
    }
    assert.ok(high > 2 && high < 2.42 && !s.jump, `${high} m, ${z} m from the wall`)
  }
  const { player, s, feet, go } = entrance(12, .7, { z: 2.4 })
  player.jump()
  go(1.5)
  assert.ok(player.onRoof && abs(feet() - 2.42) < 1e-6)
  go(1)
  assert.ok(player.onRoof && s.z < .5, 'it goes on under the eaves, up to the wall')
  const friend = player.beside({ x: s.x, z: s.z, y: feet(), yaw: PI / 2, roof: true })
  assert.ok(friend.roof && abs(friend.y - 2.42) < 1e-6 && abs(friend.x - s.x) > 1, 'a friend comes to the canopy too')
  player.reset()
  player.standOnRoof(2.42)
  assert.ok(player.onRoof && abs(feet() - 2.42) < 1e-6, 'and so does whoever comes back from the map')
  const low = entrance(3.9, 1.42, { z: 2.4 })
  low.player.jump()
  low.go(2)
  assert.ok(!low.player.onRoof, 'nobody climbs up where there is no room')
})

test('a low roof over rising ground does not hold whoever walks in under it', () => {
  const { s, go } = scene({ z: 6, canopies: [[box(-4, -9, 4, 2), 3]], ground: (x, z) => .2 * max(0, 4 - z) })
  go(4)
  const { z } = s
  assert.ok(z < 0, `${z}`)
  s.yaw = PI
  go(1)
  assert.ok(s.z > z + 2)
})

test('a gap between two roofs that nobody fits into is walked over, and a wider one lets people out again', () => {
  for (const run of [false, true]) for (const askew of [0, .5, -.9]) for (const gap of [.02, .3, .6, .8, 1.3]) {
    const { s, player, feet, go } = scene({ z: 2, yaw: askew, houses: [[box(-9, .2, 9, 9), 3], [box(-9, -9, 9, .2 - gap), 3]] })
    player.standOnRoof()
    let least = 3
    go(run ? .6 : 1.2, { run, each: () => { least = min(least, feet()) } })
    const what = `${gap} m wide, ${askew} askew: ${least} m up at ${s.z}`
    if (gap < 1) assert.ok(least === 3 && s.z < .2 - gap, what)
    else if (!player.onRoof) {
      s.yaw = PI / 2
      go(4)
      assert.ok(s.x < -9, what)
    }
  }
})

test('whoever falls against the wall of a shop can walk away', () => {
  const [x, z] = grocerPoint(8, -.2), { s, player, go } = scene({ x, z, ids: [grocerId] })
  assert.ok(player.blockedAt(x, z))
  s.jump = 2
  go(1)
  const ways = Array.from({ length: 8 }, (_, i) => {
    const from = [s.x, s.z]
    s.yaw = i * PI / 4
    go(.5)
    return hypot(s.x - from[0], s.z - from[1])
  })
  assert.ok(!player.blockedAt(s.x, s.z) && max(...ways) > 1, `${ways}`)
})

test('no lintel pulls the eyes of a jumper down', () => {
  const doors = {
    market: [marketId, u => shopPosition(axis, doorPlanes[0] + u), { doorOpen: true, doorSlide: 1 }],
    sun: [sunId, u => shopPoint(doorX, u), { sunOpen: true, sunSwing: 1 }],
    train: [138473108, u => railPoint(12.32, 2.18 + u), {}],
  }
  for (const [name, [id, point, open]] of Object.entries(doors)) for (const run of [false, true]) for (let early = 0; early < 3; early += .2) {
    const [x, z] = point(-3.4), [a, b] = point(2)
    const { s, player, eyes } = scene({ x, z, yaw: Math.atan2(x - a, z - b), ids: [id], ...open })
    let last = eyes()
    for (let t = 0, jumped; t < 3 && hypot(s.x - a, s.z - b) > .8; t += 1 / 60) {
      if (!jumped && hypot(s.x - x, s.z - z) > early) jumped = player.jump() ?? true
      const { up } = player.velocity()
      player.step(1 / 60, 0, -1, run)
      assert.ok(last - eyes() < abs(up) / 60 + .13, `${last - eyes()} m in one frame at the ${name}`)
      last = eyes()
    }
    assert.ok(hypot(s.x - a, s.z - b) < 1.6, `through the door of the ${name}`)
  }
})
