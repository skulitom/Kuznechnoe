import test from 'node:test'
import assert from 'node:assert/strict'
import { bank, park, fishingDay, ridePath } from '../src/anglerPath.js'
import { floor, trees, water, visitor } from './land.mjs'

const { sin, cos, abs, hypot } = Math
const { player } = visitor(575, -117)
const fair = { mode: 'walk', x: 575, z: -117, yaw: 1.75, season: 1, timeOfDay: 'daytime', weather: 'clear' }

test('Kolya goes fishing before and after work, and at midday on summer days or weekends', () => {
  for (let day = 0; day <= 6; day++) {
    assert.ok(fishingDay(fair, day))
    assert.equal(fishingDay({ ...fair, season: 2 }, day), day === 0 || day === 6)
    for (const timeOfDay of ['morning', 'evening']) assert.ok(fishingDay({ ...fair, timeOfDay, season: 0 }, day))
    for (const more of [{ season: 3 }, { timeOfDay: 'night' }, { weather: 'rain' }, { weather: 'thunderstorm' }, { weather: 'snow' }])
      assert.ok(!fishingDay({ ...fair, ...more }, day))
  }
})

test('both tyres, the handlebars and the walk to the bank stay on clear dry ground', () => {
  const path = ridePath()
  const free = (x, z) => {
    const at = player.start(x, z, 0)
    assert.ok(!at.error && hypot(x - at.x, z - at.z) < .02 && !water(x, z) && trees.trunk(x, z, 2) > .55, [x, z].join())
  }
  let last = path.sample(0, floor)
  for (let i = 1; i <= 1500; i++) {
    const p = path.sample(i / 1500 * path.duration, floor)
    const { x, y, z, yaw, pitch } = p
    for (const side of [0, -.45, .45]) free(x + side * cos(yaw), z - side * sin(yaw))
    for (const end of [-.52, .52]) {
      const a = x - end * sin(yaw), b = z - end * cos(yaw)
      free(a, b)
      assert.ok(abs(y + end * sin(pitch) - floor(a, b)) < .11)
    }
    assert.ok(hypot(x - last.x, z - last.z) < .17 && abs(sin(yaw - last.yaw)) < .12)
    last = p
  }
  assert.ok(hypot(last.x - park.x, last.z - park.z) < .001 && last.speed < .1)
  for (let z = park.z; z < bank.z + .24; z += .07) free(bank.x, z)
  assert.equal(water(bank.x, bank.z + 7.5).level, bank.level)
})
