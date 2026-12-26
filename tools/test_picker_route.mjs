import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { readHeights, readTown } from './townData.mjs'
import { sockets } from '../src/dialPlan.js'
import { foragePlay } from '../src/forage.js'
import { ripe } from '../src/foragePlan.js'
import { play } from '../src/gameMode.js'
import { sampler } from '../src/landscape.js'
import { mushroomSpots, surveyWoods } from '../src/mushroomPlan.js'
import { partField } from '../src/partField.js'
import { pickerBlocks, pickerGlade, pickerGladeAt, stash, watchPost } from '../src/pickerPlan.js'
import { fitPonds } from '../src/pondPlan.js'
import { roadIndex } from '../src/roads.js'
import { eyeHeight, walker } from '../src/walk.js'

const town = readTown(), raw = readHeights(), H = sampler(raw)
fitPonds(raw, town.lakes, roadIndex(town.roads))

test('the glade yields the same summer crop even without the surrounding forest floor', () => {
  play('tuesday')
  const data = readFileSync('public/geo/trees.bin')
  const woods = surveyWoods(new Uint16Array(data.buffer, data.byteOffset, data.length / 2))
  const nearby = clear => mushroomSpots(woods, H, clear, [pickerGlade])(...pickerGlade, .85)
  const local = nearby(pickerGladeAt)
  assert.deepEqual(local, nearby(() => true))
  assert.equal(local.length, 6)
  assert.ok(local.every(p => p.food === 'lisichka' && Number.isFinite(p.y)))
  assert.deepEqual([0, 1, 2, 3].map(season => local.filter(p => ripe(p, season)).length), [0, 6, 6, 0])
})

test('both posts have a dry approach and the indicated part is in reach', () => {
  play('tuesday')
  const s = { mode: 'walk', season: 1, jump: 0, crouch: 0, bob: 0 }
  const player = walker(town, s, true, H)
  for (const season of [3, 1]) {
    s.season = season
    const { x, z, yaw, board } = watchPost(season)
    for (const spot of [{ x, z }, board]) {
      assert.ok(!player.waterAt(spot.x, spot.z))
      const a = spot.x + 1.3 * Math.sin(yaw), b = spot.z + 1.3 * Math.cos(yaw)
      assert.ok(!pickerBlocks(season, a, b) && !player.start(a, b, 0).error)
    }
  }
  const { x, z, turn } = watchPost(s.season)
  const distance = Math.hypot(stash[0] - x, stash[1] - z) - 1.3
  s.x = x + distance * Math.sin(turn)
  s.z = z + distance * Math.cos(turn)
  assert.ok(!player.start(s.x, s.z, 0).error)
  const more = partField(H)
  const part = more(...stash, .1).find(p => p.food === sockets[2])
  assert.ok(part)
  s.yaw = turn + Math.PI
  s.pitch = Math.atan2(player.surface(s.x, s.z) + eyeHeight(s) - part.y, 1.3)
  const forage = foragePlay({ s, player, plants: [], more, basket: () => true })
  assert.equal(forage.pick(), part.food)
  assert.equal(forage.target(), undefined)
  play('explore')
  assert.deepEqual(partField(H)(...stash, .1), [])
})
