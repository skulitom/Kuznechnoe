import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { eastGrade, eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { channels } from '../src/streams.js'
import { fitPonds, lifeAt, pondBlocks, pondFinder, pondGreens, shoreLine, wildPonds } from '../src/pondPlan.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = eastMap(JSON.parse(read('town.json'))), file = read('height.bin')
const raw = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
eastGrade(raw, town)
const roads = roadIndex(town.roads), before = raw.slice()
fitPonds(raw, town.lakes, roads)
const H = sampler(raw), streams = channels(town, H, roads), ponds = wildPonds(town.lakes)
const blocked = (x, z, gap) => roads.blocked(x, z, null, gap)
const greens = pondGreens(town.lakes, streams.pondGround, blocked)
const near = ([x, z]) => x > -1090 && x < 2130 && z > -2470 && z < 1950
// Every bank a walk can reach, one point in seven.
const banks = ponds.flatMap(([level, ring]) => shoreLine(ring).filter((p, i) => i % 7 === 0 && near(p)).map(([x, z]) => ({ level, x, z })))

test('the wild ponds leave out the lakes that have a plan of their own', () => {
  assert.equal(ponds.length, 37)
  assert.ok(banks.length > 500)
  // Okunovka, the bog, the railway lake and the garden pond.
  for (const [x, z] of [[-1000, -1400], [1500, -630], [240, -270], [1990, 185]])
    assert.ok(!ponds.some(([, ring]) => ring.some(([a, b]) => Math.hypot(a - x, b - z) < 25)), `${x} ${z}`)
})

test('fitting the ground to the water changes little, and no road', () => {
  let changed = 0, most = 0
  for (let i = 0; i < raw.length; i++) if (raw[i] !== before[i]) {
    changed++
    most = Math.max(most, Math.abs(raw[i] - before[i]))
    const x = (i % 1401) * 4 - 2800, z = Math.floor(i / 1401) * 4 - 2800
    if (blocked(x, z, 1.7)) assert.ok(raw[i] - before[i] >= 0, `the road by ${x} ${z} was lowered`)
  }
  assert.ok(changed > 5000 && changed < 25000, `${changed}`)
  assert.ok(most <= 160, `${most} cm`)
})

test('water covers the bed and the bank stands out of it', () => {
  let proud = 0, drowned = 0, count = 0
  for (const { level, x, z } of banks) for (let a = 0; a < 6.28; a += .785) {
    const u = x + 1.2 * Math.cos(a), v = z + 1.2 * Math.sin(a), y = streams.treeGround(u, v)
    if (blocked(u, v, 1)) continue
    count++
    if (streams.inPond(u, v) && y > level + .02) proud++
    if (!streams.inPond(u, v) && y < level - .02) drowned++
  }
  assert.ok(count > 3000)
  assert.ok(proud < count * .01, `${proud} of ${count} points in the water are dry`)
  assert.ok(drowned < count * .03, `${drowned} of ${count} points on the bank are under water`)
})

test('no mud spit stands in the water beside the causeway or below the southern slope', () => {
  for (const [level, x0, x1, z0, z1] of [[16.58, 496, 520, -140, -125], [13.82, 1852, 1880, 700, 724]])
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++)
      if (streams.inPond(x, z) && !blocked(x, z, 1)) assert.ok(streams.treeGround(x, z) < level + .03, `${x} ${z} ${streams.treeGround(x, z)}`)
})

test('a road beside a pond keeps its height', () => {
  let seen = 0
  for (const { x, z } of banks) for (let a = 0; a < 6.28; a += .4) for (const r of [1, 1.8]) {
    const u = x + r * Math.cos(a), v = z + r * Math.sin(a)
    if (!blocked(u, v, 0)) continue
    seen++
    assert.ok(Math.abs(streams.pondGround(u, v) - H(u, v)) < 1e-9, `${u} ${v}`)
  }
  assert.ok(seen > 5, `${seen}`)
})

test('both gravel shoulders have continuous support between the substation and the fork', () => {
  const [line, width] = town.roads.find(([line]) => line.some(([x, z]) => x === 537.7 && z === -120.2))
  const next = line.findIndex(([x]) => x === 537.7)
  for (const j of [next, next + 1]) {
    const [a, b] = line[j - 1], [x, z] = line[j]
    const length = Math.hypot(x - a, z - b), dx = (x - a) / length, dz = (z - b) / length
    for (let d = 0; d < length; d += .25) {
      for (const side of [-1, 1]) {
        const off = side * (width / 2 + .42)
        const u = a + dx * d - dz * off, v = b + dz * d + dx * off
        assert.ok(Math.abs(streams.treeGround(u, v) - H(u, v)) < .001, `unsupported gravel at ${u}, ${v}`)
      }
    }
  }
})

test('boots and plant roots agree with the rendered triangles on the substation bank', () => {
  const tile = new T.PlaneGeometry(400, 400, 100, 100).rotateX(-Math.PI / 2).translate(600, 0, -200)
  const p = tile.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)))
  tile.setIndex(streams.carve(6, 8, tile, tile.index))
  const mesh = new T.Mesh(tile), ray = new T.Raycaster()
  ray.ray.direction.set(0, -1, 0)
  for (const [x, z] of [[508.029, -122.807], [512.517, -122.764], [523.94, -123.93],
    [525.4, -122.384], [525.8, -122.781], [527.19, -123.226], [539.2, -122.245], [558.3, -116.65]]) {
    ray.ray.origin.set(x, 100, z)
    const y = ray.intersectObject(mesh)[0].point.y
    for (const h of [streams.shoreHeight(x, z), streams.pondGround(x, z), streams.floor(x, z, H(x, z))])
      assert.ok(Math.abs(y - h) < .001, `${x}, ${z} is at ${y}, sampled ${h}`)
  }
})

test('sedge stands at the water, bushes and trees on land, and none on a road', () => {
  const { tufts, shrubs, trees, grass } = greens
  assert.ok(tufts.length / 6 > 20000 && tufts.length / 6 < 40000)
  for (let i = 0; i < tufts.length; i += 6) assert.ok(!blocked(tufts[i], tufts[i + 2], .3))
  let wet = 0
  for (let i = 0; i < shrubs.length; i += 8) {
    const [x, y, z, h] = shrubs.slice(i, i + 4)
    assert.ok(!blocked(x, z, .4) && h > 1 && h < 3.3)
    assert.ok(y <= streams.pondGround(x, z), 'a bush floats')
    wet += streams.inPond(x, z)
  }
  for (const [x, z] of trees) wet += streams.inPond(x, z)
  assert.ok(wet < (shrubs.length / 8 + trees.length) * .02, `${wet} stand in the water`)
  let wetGrass = 0
  for (let i = 0; i < grass.length; i += 4) {
    assert.ok(grass[i] > -1110, 'grass where nobody walks')
    wetGrass += streams.inPond(grass[i], grass[i + 2])
  }
  assert.ok(wetGrass < grass.length / 4 * .03, `${wetGrass}`)
})

test('the same ponds grow the same plants on every visit', () => {
  const again = pondGreens(town.lakes, streams.pondGround, blocked)
  assert.deepEqual(again.shrubs.slice(0, 800), greens.shrubs.slice(0, 800))
  assert.equal(again.tufts.length, greens.tufts.length)
  assert.deepEqual(pondBlocks(town.lakes, blocked), pondBlocks(town.lakes, blocked))
})

test('lilies are thick at the west end of the quarry pond and leave the northern pond open', () => {
  const cover = (x0, x1, z0, z1) => {
    let sum = 0, n = 0
    for (let x = x0; x <= x1; x += 5) for (let z = z0; z <= z1; z += 5) if (streams.inPond(x, z)) { sum += lifeAt(x, z, 0); n++ }
    return sum / n
  }
  const west = cover(908, 985, -1408, -1201), north = cover(-188, -98, -1850, -1591)
  assert.ok(west > 3 * north && west > .2, `${west} ${north}`)
})

test('the mirror finds the pond beside the walker', () => {
  const find = pondFinder(town.lakes)
  assert.ok(Math.abs(find(505, 18, -122).level - 16.58) < .02)
  assert.ok(find(505, 18, -122).distance < 12)
  assert.ok(find(-1500, 30, 0).distance > 12)
})

test('the lake chosen for the reflection cannot conceal a smaller shore nearby', () => {
  const large = [12, [[100, -1000], [2100, -1000], [2100, 1000], [100, 1000]]]
  const small = [10, [[8, 0], [9, 0], [9, 1], [8, 1]]]
  const find = pondFinder([large, small])
  assert.deepEqual(find(0, 18, 0), { level: 12, distance: 100, clearance: 4 })
  assert.equal(find(1, 18, 0).clearance, 4, 'includes the cached step and bank extension')
  assert.equal(pondFinder([large])(0, 18, 0).clearance, 96)
})

test('boulders lie at the water’s edge, clear of the roads and of each other', () => {
  const blocks = pondBlocks(town.lakes, blocked)
  assert.ok(blocks.length > 400 && blocks.length < 1200, `${blocks.length}`)
  for (const { x, z, r } of blocks) assert.ok(!blocked(x, z, r + .3) && r < 1.6)
})
