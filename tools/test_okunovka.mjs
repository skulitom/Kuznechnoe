import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PlaneGeometry, Vector3 } from 'three'
import { eastMap, eastGrade } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { northStand } from '../src/northRoad.js'
import { vergeCoord, vergePoint } from '../src/okunovkaVerge.js'
import { roadIndex } from '../src/roads.js'
import { channels } from '../src/streams.js'

test('the Okunovka road overlooks the ice through high pines above the drainage hollow', () => {
  const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
  const data = readFileSync('public/geo/height.bin')
  const grid = new Int16Array(data.buffer, data.byteOffset, data.length / 2)
  eastGrade(grid, town)
  const H = sampler(grid)
  const roads = roadIndex(town.roads)
  const ground = channels(town, H, roads)

  // The finely cut ditch can't act as a solid ridge at survey height.
  // Mark all four corners without changing the terrain the player uses.
  const [cx, cz] = vergePoint(0, 6).map(v => Math.floor((v + 2800) / 4))
  const masked = ground.ridgeGrid(grid)
  for (const delta of [0, 1, 1401, 1402]) {
    const i = cz * 1401 + cx + delta
    assert.equal(masked[i], -32768)
    assert.notEqual(grid[i], -32768)
  }
  assert.equal(masked[0], grid[0])

  // Looking across the road shoulder at the lake in January 2017, the
  // near bank meets the ice about two thirds of the way down the view.
  const x = -651.97, z = -1412.18, eye = H(x, z) + 1.77
  const radians = Math.PI / 180
  const heading = 246.18 * radians
  let top = Infinity
  for (let d = 1; d < 12; d += .05) {
    const u = x + Math.sin(heading) * d, v = z - Math.cos(heading) * d
    const dip = Math.atan2(eye - ground.floor(u, v, H(u, v)), d)
    const row = .5 + .5 * Math.tan(dip - 9.5 * radians) / Math.tan(24 * radians)
    top = Math.min(top, row)
  }
  assert.ok(top > .63 && top < .71, 'projected top of the bank at ' + top)
  const pines = northStand(town.roads).trunks.filter(([u, v]) => {
    const [along, across] = vergeCoord(u, v)
    return along > 0 && along < 6 && across > 0
  })
  assert.ok(pines.length >= 3)
  for (const [u, v, height] of pines) {
    assert.ok(height > 11 && vergeCoord(u, v)[1] > 7)
    assert.ok(!roads.blocked(u, v, null, 1.75))
    assert.ok(Math.abs(ground.floor(u, v, H(u, v)) - ground.treeGround(u, v)) < .002)
  }
})

test('the separately culled Okunovka banks keep every triangle and fit their bounds', () => {
  const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
  const data = readFileSync('public/geo/height.bin')
  const grid = new Int16Array(data.buffer, data.byteOffset, data.length / 2)
  eastGrade(grid, town)
  const H = sampler(grid)
  const ground = channels(town, H, roadIndex(town.roads))
  function tile() {
    const g = new PlaneGeometry(400, 400, 100, 100)
    g.rotateX(-Math.PI / 2)
    g.translate(-600, 0, -1400)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)))
    return g
  }
  const banks = [], parts = tile(), whole = tile()
  ground.carve(3, 5, parts, parts.index, banks)
  ground.carve(3, 5, whole, whole.index)
  assert.ok(banks.length > 1)
  const point = new Vector3()
  let offset = parts.index.count
  assert.deepEqual(parts.index.array, whole.index.array.subarray(0, offset))
  for (const { box, index } of banks) {
    assert.equal(index.array.buffer, parts.index.array.buffer)
    assert.deepEqual(index.array, whole.index.array.subarray(offset, offset + index.count))
    offset += index.count
    for (const i of index.array) {
      point.fromBufferAttribute(parts.attributes.position, i)
      assert.ok(box.containsPoint(point))
    }
  }
  assert.equal(offset, whole.index.count)
  for (const key of ['position', 'wet', 'uv', 'normal'])
    assert.deepEqual(parts.attributes[key].array, whole.attributes[key].array)
})
