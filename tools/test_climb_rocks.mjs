import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { climbBlocks, climbDistance, climbFaces, climbLines, climbWood } from '../src/climbPlan.js'
import { cragBlocks, cragFace } from '../src/cragBlocks.js'
import { cragPlan } from '../src/cragPlan.js'
import { eastGrade, eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { openGround } from '../src/outskirts.js'
import { outskirtWoods } from '../src/outskirtWoods.js'
import { places } from '../src/places.js'
import { cragFaces } from '../src/rockWork.js'
import { roadIndex } from '../src/roads.js'
import { walker } from '../src/walk.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const file = readFileSync('public/geo/height.bin')
const raw = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
eastGrade(raw, town)
const H = sampler(raw), crags = cragPlan(climbFaces(H), H), cliff = cragFace(crags, cragBlocks(crags))
const floor = (x, z) => crags.level(x, z, H(x, z)), face = (x, z) => cliff.level(x, z, -Infinity)
const beneath = (x, z) => floor(x, z) > H(x, z) + .05 ? 'stone' : undefined
const roads = roadIndex(town.roads)
const areas = [[1318, 141, 1876, 648], [1920, -205, 2706, 262], [1938, -561, 2623, -242]]

test('granite steps stand in each of the three woods, away from roads, houses and water', () => {
  for (const [west, north, east, south] of areas)
    assert.ok(climbLines.filter((l) => l.every(([x, z]) => x > west - 10 && x < east + 10 && z > north - 10 && z < south + 10)).length >= 8)
  assert.equal(climbLines.filter((l) => areas.some(([w, n, e, s]) => l[0][0] > w - 10 && l[0][0] < e + 10 && l[0][1] > n - 10 && l[0][1] < s + 10)).length, climbLines.length)
  for (const line of climbLines) for (const [x, z] of line) {
    assert.ok(!roads.blocked(x, z, null, 5), `${x}, ${z}`)
    for (const [, ring] of town.buildings) assert.ok(Math.hypot(ring[0][0] - x, ring[0][1] - z) > 22, `${x}, ${z}`)
    for (const [level, ring] of town.lakes) for (const [u, v] of ring) assert.ok(Math.hypot(u - x, v - z) > 9 || floor(x, z) > level + 2, `${x}, ${z}`)
  }
  // The steps are listed at the end, so the cliffs traced before them keep their joints.
  assert.deepEqual(cragFaces(town.crags, H).slice(-climbLines.length), climbFaces(H))
})

test('the open side of every step looks downhill', () => {
  for (const c of crags.columns) assert.ok(H(c.x + c.nx * 9, c.z + c.nz * 9) < H(c.x - c.nx * 9, c.z - c.nz * 9) + .6, `${c.x | 0}, ${c.z | 0}`)
})

test('a visitor can walk up to every step and climb it by hand', () => {
  const numbers = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647
  climbLines.forEach((line, order) => {
    const columns = crags.columns.filter((c) => c.order === order)
    assert.ok(columns.length, `step ${order}`)
    const climbed = columns.some((c) => {
      const far = c.reach + 1.1
      const s = { x: c.x + c.nx * far, z: c.z + c.nz * far, yaw: Math.atan2(c.nx, c.nz), pitch: 0, season: 1, weather: 'clear', mode: 'walk', sunUpper: false, stairStep: 0 }
      if (!openGround(s.x, s.z)) return false
      const w = walker(town, s, true, floor, H, [], undefined, { beneath, face, chance: numbers(11) })
      const y = () => w.surface(s.x, s.z) + s.jump
      for (let t = 0, next = 0; t < 40; t += 1 / 60) {
        if (!w.climbing && !s.jump && t > next) {
          w.jump()
          next = t + .9
        }
        w.step(1 / 60, 0, -1, false)
        if (!s.jump && y() > c.top - .75) return true
      }
      return false
    })
    assert.ok(climbed, `step ${order} at ${line[line.length >> 1]}`)
  })
})

test('the woods east of the old edge are open, and no tree stands in the rock', () => {
  for (const [x, z] of [[2200, 0], [2400, -480], [2600, 200], [climbWood.east - 5, climbWood.south - 5]]) assert.ok(openGround(x, z), `${x}, ${z}`)
  for (const [x, z] of [[climbWood.east + 20, 0], [2400, climbWood.south + 40], [2400, climbWood.north - 40]]) assert.ok(!openGround(x, z), `${x}, ${z}`)
  const plants = { trees: [], shrubs: [], meadow: [] }
  outskirtWoods({ H, plants, clear: () => true })
  const wood = plants.trees.filter((t) => t.length > 4)
  assert.ok(wood.length > 2500 && wood.length < 4500, String(wood.length))
  for (const [x, z, , , , , , own, light, turn] of wood) {
    assert.ok(climbDistance(x, z) >= 4.4 && climbDistance(x, z) < 60)
    // With its own numbers a tree leaves whatever is planted later where it was.
    assert.ok([own, light, turn].every((v) => v >= 0 && v < 1))
  }
})

test('sharp blocks lie at the foot of the steps, not on the rock', () => {
  const blocks = climbBlocks()
  assert.deepEqual(blocks, climbBlocks())
  assert.ok(blocks.length > 120 && blocks.length < 420, String(blocks.length))
  for (const b of blocks) assert.ok(b.r > .2 && b.r < 2 && b.cut > 0 && climbDistance(b.x, b.z) > 2.5, `${b.x}, ${b.z}`)
})

test('both starting points of the place are free and look at a wall', () => {
  const place = places.find((p) => p.id === 'granite-steps')
  for (const { walk: [x, z], heading } of [place, place.otherWalk]) {
    assert.ok(openGround(x, z) && !roads.blocked(x, z, null, .3))
    const a = heading * Math.PI / 180, ahead = Array.from({ length: 30 }, (_, i) => floor(x + Math.sin(a) * i, z - Math.cos(a) * i))
    assert.ok(Math.max(...ahead) > ahead[0] + 4, `${x}, ${z}`)
  }
})
