import assert from 'node:assert/strict'
import test from 'node:test'
import { foragePlay } from '../src/forage.js'
import { blueberryPatches, wildSpots } from '../src/foragePlan.js'
import { play } from '../src/gameMode.js'
import { courtFloor, shopAngle, shopPoint } from '../src/shopPlan.js'
import { doorX, sunAction, swingSunDoors, useSunDoor } from '../src/sunPlan.js'
import { eyeHeight, walker } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, roads, terrain, town, trees } from './land.mjs'

test('summer walk from the courtyard through Solnishko to the blueberry patch and back', () => {
  play('tuesday')
  try {
    const s = { mode: 'walk', x: 1204.94, z: 86.38, yaw: 0, season: 1, weather: 'clear',
      shoes: 'street', timeOfDay: 'daytime', watch: { day: 1 } }
    const player = walker(town, s, false, (x, z) => courtFloor(x, z, floor(x, z)), terrain, [], undefined, {
      round(x, z, visit) {
        trees.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
      },
    })
    let seconds = 0
    function step(x, z) {
      while (Math.hypot(s.x - x, s.z - z) > .06) {
        assert.ok(seconds < 90, `Stopped at ${s.x}, ${s.z} towards ${x}, ${z}`)
        s.yaw = Math.atan2(s.x - x, s.z - z)
        player.step(.02, 0, -1, false)
        seconds += .02
        assert.ok(!s.jump && !s.stuck && !s.swimming && !player.climbing)
      }
      player.stop()
    }
    const door = action => {
      s.yaw = -shopAngle
      assert.equal(sunAction(s), action)
      assert.ok(useSunDoor(s))
      swingSunDoors(s, .65, false)
    }
    step(1204, 76)
    step(1193.97, 72.1)
    step(1193.97, 67.5)
    // Walk round the counter and through its lifting flap to reach the shelf.
    const store = [[doorX, 2.14], [doorX, -1.82], [6.65, -2.75], [6.65, -4.13], [6.65, -6.91]]
    for (const [i, point] of store.entries()) {
      step(...shopPoint(...point))
      if (i === 0) door('open')
      if (i === 3) door('raise')
    }
    step(...shopPoint(3.076, -7.288))
    for (const point of store.reverse()) step(...shopPoint(...point))
    step(1193.97, 67.5)
    step(1193.97, 72.1)
    step(1192, 81.3)
    step(1179.6, 81.3)
    step(1131.6, 83.3)

    const patch = blueberryPatches.find(([x, z]) => Math.hypot(s.x - x, s.z - z) < 2)
    const plants = wildSpots((x, z) => Math.hypot(x - patch[0], z - patch[1]) < 2 && !roads.blocked(x, z, null, .12))
    for (const plant of plants) plant.y = floor(plant.x, plant.z)
    const wild = foragePlay({ s, player, plants })
    const first = plants.find(p => p.kind === 'blueberry')
    s.pitch = Math.atan2(player.surface(s.x, s.z) + eyeHeight(s) - first.y - .16, Math.hypot(s.x - first.x, s.z - first.z))
    s.yaw = Math.atan2(s.x - first.x, s.z - first.z)
    for (let i = 0; i < 2; i++) {
      wild.step(.1)
      assert.equal(wild.pick(), 'blueberries')
    }
    assert.equal(s.blueberries, 6)
    s.pitch = 0
    step(1179.6, 81.3)
    step(1201.98, 81.3)
    step(1204.94, 86.38)
  } finally {
    play('explore')
  }
})
