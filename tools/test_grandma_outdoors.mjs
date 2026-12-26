import assert from 'node:assert/strict'
import test from 'node:test'
import { footing } from '../src/footing.js'
import { betweenHouses } from '../src/flowerHeads.js'
import { foragePlay, foragePosition } from '../src/forage.js'
import { ripe } from '../src/foragePlan.js'
import { trackMargin } from '../src/forestPlan.js'
import { grandmaTrail, grandmaPick } from '../src/grandmaOutdoors.js'
import { goodMushrooms, mushroomSpots } from '../src/mushroomPlan.js'
import { stairEntry, stairPoint } from '../src/stairPlan.js'
import { trunkRadius, woodFloor } from '../src/woodFloorPlan.js'
import { floor, roads, town, trees, visitor, water } from './land.mjs'

const { hypot } = Math
const fallen = woodFloor(trees, floor)
const under = footing(town)
const distance = (p, q) => hypot(p.x - q.x, p.z - q.z)

test('walk out from the porch and back without climbing, jumping or squeezing past a trunk', () => {
  const [first] = grandmaTrail
  assert.deepEqual([first.x, first.z], stairPoint(stairEntry.x, 1.92))
  for (const season of [1, 2]) {
    const path = season === 1 ? grandmaTrail : grandmaTrail.toReversed()
    const { s, player } = visitor(path[0].x, path[0].z, 0, { season,
      round(x, z, touch) {
        trees.each(x, z, 1, (a, b, h) => touch(a, b, trunkRadius(h), floor(a, b) + h))
      },
    })
    for (const to of path.slice(1)) {
      const limit = Math.ceil(distance(s, to) * 60) + 60
      for (let i = 0; distance(s, to) > .045; i++) {
        assert.ok(i < limit, 'blocked on the way to ' + JSON.stringify(to))
        s.yaw = Math.atan2(s.x - to.x, s.z - to.z)
        player.step(1 / 60, 0, -1, false)
        assert.ok(!s.jump && !player.climbing && !water(s.x, s.z))
        assert.ok(!fallen.covers(s.x, s.z, .35))
        assert.notEqual(under(s), 'bog')
      }
      player.stop()
    }
  }
})

test('the last turn faces a real russula within reach in summer and autumn', () => {
  const { x, z } = grandmaTrail.at(-1)
  const houses = betweenHouses(town.buildings)
  const plants = mushroomSpots(trees, floor, (a, b) =>
    !roads.blocked(a, b, null, .5) && trackMargin(a, b) > .38 && !fallen.covers(a, b, .12) &&
    houses(a - 12, b, a + 12, b) && houses(a, b - 12, a, b + 12))(x, z, 2)
  const cap = plants.find(p => distance(p, grandmaPick) < .001)
  assert.ok(cap && goodMushrooms.includes(cap.food))
  assert.equal(cap.kind, grandmaPick.kind)
  assert.equal(cap.food, grandmaPick.food)
  assert.deepEqual([0, 1, 2, 3].map(season => ripe(cap, season)), [0, 1, 1, 0])
  const reach = distance(cap, { x, z })
  assert.ok(reach > .44 && reach < .5)
  const { s, player } = visitor(x, z, Math.atan2(x - cap.x, z - cap.z))
  s.pitch = Math.atan2(floor(x, z) + 1.77 - foragePosition(cap).y, reach)
  const walk = foragePlay({ s, player, plants, behind: trees.between })
  assert.equal(walk.target(), cap)
})
