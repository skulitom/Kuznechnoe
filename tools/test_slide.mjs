import assert from 'node:assert/strict'
import { test } from 'node:test'
import { walker } from '../src/walk.js'

// A made-up place of a few walls. `u` runs along the first of them, `w` away from it, and all
// of it is turned by some angle on the map.
function place(degrees, rings, u = 0, w = 1) {
  const a = degrees * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a)
  const at = ([u, w]) => [1000 + c * u - sn * w, sn * u + c * w]
  const [x, z] = at([u, w])
  const s = { x, z, yaw: 0, season: 1 }
  const player = walker({ buildings: rings.map((ring, i) => [`wall ${i}`, ring.map(at)]), lakes: [] }, s, true, () => 0, () => 0)
  const where = () => [c * (s.x - 1000) + sn * s.z, c * s.z - sn * (s.x - 1000)]
  return {
    s, player, where,
    // Walk on for some seconds at an angle to the first wall, with the frames of a usual screen.
    go(toWall, seconds, run = false) {
      const h = a - toWall * Math.PI / 180, from = where()
      s.yaw = Math.atan2(-Math.cos(h), -Math.sin(h))
      for (let i = 0; i < seconds * 60; i++) player.step(1 / 60, 0, -1, run)
      const [u, w] = where()
      return [u - from[0], w - from[1]]
    },
  }
}
const box = (u, w, U, W) => [[u, w], [U, w], [U, W], [u, W]]
const turns = [0, 10, 33, 45, 70, 118, 200, 291]

test('walls slow a walker down by no more than they are in the way, however they stand on the map', () => {
  for (const turn of turns) for (const angle of [8, 30, 60, 80]) for (const run of [false, true]) {
    const p = place(turn, [box(-5, -.5, 60, 0)])
    p.go(angle, 1.5, run)
    const [along] = p.go(angle, 1, run), usual = (run ? 8 : 3.8) * Math.cos(angle * Math.PI / 180)
    assert.ok(Math.abs(along - usual) < .1, `${along} m/s instead of ${usual} at ${angle}° along a wall turned by ${turn}°`)
    const [, w] = p.where()
    assert.ok(w > .42 - 1e-9 && w < .44, `${w} m from the wall`)
  }
})

test('a narrow way between two walls is no harder to walk askew', () => {
  for (const turn of turns) for (const angle of [15, -40, 70]) {
    const p = place(turn, [box(0, -.3, 40, 0), box(0, .86, 40, 1.2)], 1, .43)
    p.go(angle, .5)
    const [along] = p.go(angle, 1)
    assert.ok(along > 3.8 * Math.cos(angle * Math.PI / 180) - .1, `${along} at ${angle}°, turned by ${turn}°`)
  }
})

test('a wall that was touched before does not lead away from the next one', () => {
  // Off the end of one wall, over open ground, and at 30 degrees along another.
  const turned = (degrees, u, w, ring) => ring.map(([a, b]) => {
    const c = Math.cos(degrees * Math.PI / 180), sn = Math.sin(degrees * Math.PI / 180)
    return [u + c * a - sn * b, w + sn * a + c * b]
  })
  for (const turn of turns) for (const angle of [60, 75, 85]) for (const run of [false, true]) {
    const p = place(turn, [box(-5, -.5, 1, 0), turned(30 - angle, 1, -6, box(-9, -.5, 60, 0))])
    p.go(angle, run ? 4 : 8, run)
    const metres = Math.hypot(...p.go(angle, 1, run)), usual = (run ? 8 : 3.8) * Math.cos(Math.PI / 6)
    assert.ok(Math.abs(metres - usual) < .1, `${metres} m/s instead of ${usual} after a wall at ${angle}°, turned by ${turn}°`)
  }
})

test('a corner holds a walker still and lets go at once', () => {
  for (const turn of turns) for (const angle of [20, 45, 65]) {
    const p = place(turn, [box(-9, -.3, 0, 0), box(0, -.3, .3, 9)], -1, 1)
    p.go(angle, 4, true)
    const [u, w] = p.where()
    assert.ok(u <= -.42 + 1e-9 && u > -.45 && w >= .42 - 1e-9 && w < .45, `${u}, ${w}`)
    assert.ok(Math.hypot(...p.go(angle, 1, true)) < .002, 'no trembling')
    const [back] = p.go(180, .5)
    assert.ok(back < -1.4, `${back} on the way out`)
  }
})

test('whoever was put down too close to a wall gets away from it, and not through it', () => {
  for (const turn of turns) {
    for (const angle of [0, -30, -90, -170]) {
      const [u, w] = place(turn, [box(-60, -.5, 60, 0)], 0, .1).go(angle, .5)
      assert.ok(Math.hypot(u, w) > 1.2, `${u}, ${w} at ${angle}°`)
    }
    const p = place(turn, [box(-60, -.5, 60, 0)], 0, .1)
    p.go(50, 2, true)
    assert.ok(p.where()[1] > .1 - 1e-9, `${p.where()}`)
  }
})

test('the end of a wall and a post are walked round', () => {
  for (const turn of turns) {
    const end = place(turn, [box(-4, -.3, 0, 0)], -2, .6)
    end.go(35, 2)
    assert.ok(end.where()[1] < -1, `still at ${end.where()}`)
    const post = place(turn, [box(-.05, -.05, .05, .05)], -2, .1)
    post.go(0, 2.5)
    assert.ok(post.where()[0] > 1.5, `still at ${post.where()}`)
  }
})

test('the frame rate does not change the way along a wall', () => {
  const ends = [240, 144, 90, 60, 40, 25, 10].map(rate => {
    const p = place(33, [box(-5, -.5, 60, 0)])
    p.go(40, 0)
    for (let i = 0; i < 3 * rate; i++) p.player.step(1 / rate, 0, -1, false)
    return p.where()[0]
  })
  assert.ok(Math.max(...ends) - Math.min(...ends) < .06, String(ends))
})
