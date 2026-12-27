import assert from 'node:assert/strict'
import test from 'node:test'
import { site } from '../src/allotmentPlan.js'
import { elevations } from '../src/frontage.js'
import { sampler } from '../src/paving.js'
import { gradeVolcano } from '../src/volcanoPlan.js'
import { walker } from '../src/walk.js'
import { twins, vulkan } from '../src/westLayout.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), heights = readHeights()
gradeVolcano(heights)
const H = sampler(heights), state = {}, player = walker(town, state, true, H)

function frontage(id, choose) {
  const [, ring] = town.buildings.find(([key]) => key === id)
  const { x, z, angle, doors } = elevations(ring, town.architecture[id].entrances).find(choose)
  const { point } = site(x, z, 0, 0, angle)
  return {
    doors,
    // Walk perpendicular to this wall and measure where the player's centre stops.
    approach(u, depth) {
      const [x, z] = point(u, depth)
      Object.assign(state, { x, z, yaw: -angle })
      player.reset()
      player.step(.8, 0, -1, false)
      return depth + (state.z - z) * Math.cos(angle) - (state.x - x) * Math.sin(angle)
    },
    hit(u, depth) {
      const [x, z] = point(u, depth)
      return player.wallAt(x, H(x, z) + 1, z)
    },
  }
}

function stopsAt(actual, face) {
  const expected = face + .42
  assert.ok(Math.abs(actual - expected) < .015, `stopped at ${actual}, expected ${expected}`)
}

test('Priozerskoye 14–18 has six clear doorways between the pipe clusters and concrete returns', () => {
  for (const id of twins) {
    const { doors, approach, hit } = frontage(id, side => side.doors.length)
    assert.equal(doors.length, 2)
    for (const { u } of doors) {
      assert.ok(approach(u, 2.54) < .5)
      for (const sign of [-1, 1]) {
        const x = u + sign * 1.07
        stopsAt(approach(x, 2.54), 1.54 + .028)
        for (const dx of [-.097, 0, .097]) assert.ok(hit(x + dx, 1.54))
        assert.ok(hit(x, .4))
        assert.ok(!hit(x, .96), 'open side between the pipes and the wall return')
      }
    }
  }
})

test('the Vulkan shop front stops at the steel post and the downpipe while the door stays accessible', () => {
  const { approach } = frontage(vulkan, side => side.length < 16 && Math.cos(side.angle) < 0)
  stopsAt(approach(3.15, 3.26), 2.26 + .057)
  stopsAt(approach(8.66, 3.26), 2.38 + .045)
  assert.ok(approach(7.32, 3.26) < .5)
})

test('both Vulkan side porches stop a walker but a small throw can pass between individual rails', () => {
  const { approach, hit } = frontage(vulkan, side => side.length > 16 && Math.cos(side.angle) < 0)
  for (const door of [11.37, 20.53]) {
    assert.ok(approach(door, 2.95) < .5)
    for (const sign of [-1, 1]) {
      const u = door + sign * 1.429
      stopsAt(approach(u, 2.95), 1.927 + .024)
      for (let k = 0; k < 9; k++) assert.equal(hit(u, .187 + k * .435 / 2), k % 2 === 0)
    }
  }
})
