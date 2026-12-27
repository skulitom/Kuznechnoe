import assert from 'node:assert/strict'
import test from 'node:test'
import { sampler } from '../src/paving.js'
import { gradePineRoad, hall, parking } from '../src/pineRoadPlan.js'
import { longHouses } from '../src/southRoadPlan.js'
import { gradeTsentralnaya } from '../src/tsentralnayaPlan.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const heights = readHeights()
gradeTsentralnaya(heights)
gradePineRoad(heights)
const H = sampler(heights), state = {}, player = walker(readTown(), state, true, H)
const house = longHouses.find(h => h.id === 171779346)
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < .01, `${actual} expected near ${expected}`)

function walk(place, u, w, turn = 0) {
  const [x, z] = place.at(u, w)
  Object.assign(state, { x, z, yaw: turn - place.a })
  player.reset()
  const levels = []
  for (let i = 0; i < 75; i++) {
    player.step(1 / 60, 0, -1, false)
    levels.push(player.surface(state.x, state.z) - place.base)
  }
  const [along, out] = place.from(state.x, state.z)
  return { along, out, levels }
}

test('No. 6А has two usable steps and a raised passage to the steel door', () => {
  for (const u of [16.1, 16.2, 16.3]) {
    const { out, levels } = walk(house, u, 4)
    assert.ok(out > .3 && out < .5)
    near(levels.at(-1), .008)
    const down = walk(house, u, .52, Math.PI)
    assert.ok(down.out > 4)
    for (const route of [levels, down.levels.reverse()]) {
      const treads = [-.2825, -.1325, .008].map(y => route.findIndex(h => Math.abs(h - y) < .0001))
      assert.ok(treads[0] >= 0 && treads[1] > treads[0] && treads[2] > treads[1])
    }
  }
})

test('the boarded bay, posts and low rail still enclose the No. 6А porch', () => {
  near(walk(house, 17.5, 4).out, 2.3 + .42)
  for (const u of [15.6, 16.8, 18.4]) near(walk(house, u, 4).out, 2.35 + .42)
  near(walk(house, 16.2, 1.4, -Math.PI / 2).along, 16.8 - .42)
  near(walk(house, 16.2, 1.4, Math.PI / 2).along, 15.6 + .07 + .13)
  const [x, z] = house.at(15.6, 1.4)
  assert.ok(player.wallAt(x, house.base + .9, z))
  assert.ok(!player.wallAt(x, house.base + 1.05, z))
  near(walk(house, 23.8, 4).out, 1.5 + .035 + .42)
})

test('No. 10 has a level step between two solid canopy supports', () => {
  for (const u of [5.2, 7.45]) near(walk(hall, u, 4).out, 1.38 + .045 + .42)
  const { out, levels } = walk(hall, 6.5, 4)
  assert.ok(out > .3 && out < .5)
  near(levels.at(-1), .03)
  near(player.surface(...hall.at(6.5, 1.4)), hall.base + .03)
})

test('the parking sign beside the gym leaves space to walk past on the lane', () => {
  const [x, z] = parking
  for (const dx of [0, -.65]) {
    Object.assign(state, { x: x + dx, z: z - 1.5, yaw: Math.PI })
    player.reset()
    player.step(.8, 0, -1, false)
    if (dx === 0) near(z - state.z, .035 + .42)
    else assert.ok(state.z > z + 1)
  }
})

test('jumping meets the lintel at No. 6А and the sloping roof above each entry', () => {
  for (const [place, u, w, low, high] of [
    [house, 16.2, 2.3, 1.98, 2.05],
    [house, 16.2, 1.4, 2.39, 2.56],
    [hall, 6.5, 1.48, 2.48, 2.56],
    [hall, 6.5, .56, 2.84, 3.02],
  ]) {
    const [x, z] = place.at(u, w)
    Object.assign(state, { x, z, yaw: -place.a })
    player.reset()
    player.jump()
    let peak = -Infinity
    for (let i = 0; i < 75; i++) {
      player.step(1 / 60, 0, 0, false)
      peak = Math.max(peak, player.surface(x, z) + state.jump + 1.87 - state.crouch - place.base)
    }
    assert.ok(peak > low && peak < high, [u, w, peak])
    assert.equal(state.jump, 0)
  }
})

test('throws pass above the line stake and signpost, below the sign and around the gym downpipes', () => {
  const [x, z] = house.at(23.8, 1.5)
  assert.ok(player.wallAt(x, house.base + 1.86, z) && !player.wallAt(x, house.base + 2, z))
  const angle = hall.a + Math.PI / 2 + .2, base = H(...parking)
  const [a, b] = parking, c = Math.cos(angle), s = Math.sin(angle)
  const X = a + .26 * c - .045 * s, Z = b + .26 * s + .045 * c
  assert.ok(!player.wallAt(a, base + 2.9, b))
  assert.ok(!player.wallAt(X, base + 1.9, Z) && player.wallAt(X, base + 2.4, Z))
  assert.ok(!player.wallAt(X - .08 * s, base + 2.4, Z + .08 * c))
  for (const u of [.22, 13.9, hall.length - .22]) {
    const [x, z] = hall.at(u, .12), [a, b] = hall.at(u, .32)
    assert.ok(player.wallAt(x, hall.base + 1.5, z) && !player.wallAt(a, hall.base + 1.5, b))
  }
})
