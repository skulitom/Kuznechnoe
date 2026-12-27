import assert from 'node:assert/strict'
import test from 'node:test'
import { sampler } from '../src/paving.js'
import { doorway, outside } from '../src/schoolFrontPlan.js'
import { court, courtPost, field, goalLine, gradeStadium, post, seats, touchLine } from '../src/stadiumPlan.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const grid = readHeights()
gradeStadium(grid)
const H = sampler(grid), s = { mode: 'walk', x: 0, z: 0, yaw: -field.angle, season: 1 }
const player = walker(readTown(), s, true, H, H)
const at = (u, v) => {
  const [x, z] = field.point(u, v)
  Object.assign(s, { x, z, yaw: -field.angle })
  player.reset()
}
const across = () => field.axes(s.x, s.z)[0]
const hit = (site, u, v, height) => {
  const [x, z] = site.point(u, v)
  return player.wallAt(x, site.height + .044 + height, z)
}

test('a walker can duck through the low exercise bars and walk normally through the high ones', () => {
  for (const u of [-4, 6.4]) {
    for (const [v, h] of [[53.425, 1.4], [55.075, 1.75], [56.725, 2.1]]) {
      assert.equal(hit(field, u, v, h - .1), false)
      assert.equal(hit(field, u, v, h), true)
      assert.equal(hit(field, u, v, h + .1), false)
      at(u - 1.2, v)
      player.step(.65, 1, 0, false)
      if (h < 1.87) {
        assert.ok(across() < u - .13 && across() > u - .22, 'stopped at rail height ' + h)
        player.step(.8, 1, 0, false, undefined, true)
      }
      assert.ok(across() > u + .45, 'stuck under the rail at ' + [u, v])
    }
    at(u - 1.2, 55.9)
    player.step(.8, 1, 0, false, undefined, true)
    assert.ok(across() < u - .45, 'walked through an upright')
  }
  for (const u of [.87, 1.53]) {
    assert.ok(hit(field, u, 55, 1.19))
    assert.ok(!hit(field, u, 55, 1.04) && !hit(field, u, 55, 1.34))
  }
})

test('the football goals have open mouths, a low roof and finite posts and ball stops', () => {
  for (const end of [-1, 1]) {
    const v = end * goalLine
    assert.ok(!hit(field, 0, v, 2.3) && hit(field, 0, v, 2.44) && !hit(field, 0, v, 2.55))
    assert.ok(hit(field, post, v, 1.8) && !hit(field, post, v, 2.6))
    assert.ok(hit(field, 0, v + end * 4.5, 4.9) && !hit(field, 0, v + end * 4.5, 5.2))
    for (const side of [-1, 1]) {
      assert.ok(hit(field, side * touchLine, v, 1.5))
      assert.ok(!hit(field, side * touchLine, v, 1.7))
    }
    at(0, v + end * .4)
    player.jump()
    let peak = 0
    for (let i = 0; i < 60; i++) {
      player.step(1 / 60, 0, 0, false)
      peak = Math.max(peak, s.jump)
    }
    assert.ok(peak > .48 && peak < .62, 'jump through the goal roof ' + peak)
  }
})

test('ducking lets a player step farther into the goal without walking through the sloped rear net', () => {
  for (const end of [-1, 1]) {
    at(0, end * (goalLine - 1))
    const depth = () => end * field.axes(s.x, s.z)[1] - goalLine
    player.step(1, 0, end, false)
    const standing = depth()
    assert.ok(standing > .85 && standing < .96)
    player.step(1, 0, end, false, undefined, true)
    assert.ok(depth() > standing + .25 && depth() < 1.3)
    player.step(.3, 0, 0, false)
    assert.ok(s.crouch > .6, 'stood up through the net')
    player.step(1, 0, -end, false)
    assert.ok(depth() < 0 && !s.crouch)
    const rear = end * (goalLine + 1.385)
    assert.ok(!hit(field, 0, rear, .9) && hit(field, 0, rear, 1.22) && !hit(field, 0, rear, 1.5))
    assert.ok(hit(field, post, rear, .9) && !hit(field, post, rear, 1.5))
  }
})

test('throws clear the basketball posts and pass through the middle of each hoop', () => {
  for (const side of [-1, 1]) {
    assert.ok(hit(court, side * courtPost, 0, 3.6) && !hit(court, side * courtPost, 0, 3.7))
    assert.ok(!hit(court, side * 10.91, .6, 2.8) && hit(court, side * 10.91, .6, 3.8))
    assert.ok(!hit(court, side * 10.46, 0, 3.05) && hit(court, side * 10.46, .23, 3.05))
  }
})

test('the stadium seats and backrests match their separate planks', () => {
  for (const v of seats) {
    const height = u => player.surface(...field.point(u, v)) - field.height
    assert.ok(Math.abs(height(34.55) - .505) < .001)
    assert.ok(Math.abs(height(34.77) - 1.018) < .001)
    assert.ok(height(34.1) < .1 && height(35.1) < .1)
  }
})

test('the school portico leaves room to enter and blocks jumps into its concrete canopy', () => {
  const [x, z] = outside(doorway, 1.3), base = H(1016.9, -416.9)
  assert.deepEqual(player.start(x, z, 0), { x, z })
  for (const h of [2.4, 2.64, 3, 4.74, 4.9]) {
    assert.equal(player.wallAt(x, base + h, z), h === 2.64 || h === 4.74, 'height ' + h)
  }
  const [a, b] = outside(doorway + 1.91, 2.2)
  assert.ok(player.wallAt(a, base + 3.7, b) && !player.wallAt(a, base + 4.9, b))
  Object.assign(s, { x, z })
  player.reset()
  player.jump()
  let head = 0
  for (let i = 0; i < 60; i++) {
    player.step(1 / 60, 0, 0, false)
    head = Math.max(head, player.surface(s.x, s.z) + s.jump + 1.87 - base)
  }
  assert.ok(head > 2.45 && head < 2.56, 'head at ' + head)
})
