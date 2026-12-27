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
