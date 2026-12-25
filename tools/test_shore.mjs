// The edge of lake Okunovka: the belt of soft plants, the lilies on the water and what stands there alone.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { iceHole } from '../src/beachDetails.js'
import { eastGrade, eastMap } from '../src/eastRidge.js'
import { bankDistance, bedGrid, bedTexture, farthest, growOnBed, lakeLilies, lilyRafts } from '../src/lakeBed.js'
import { sampler } from '../src/landscape.js'
import { outlineDistance } from '../src/outline.js'
import { tile } from '../src/plantAtlas.js'
import { fitPonds } from '../src/pondPlan.js'
import { roadIndex } from '../src/roads.js'
import { shoreGrowth, shorePlan } from '../src/shorePlants.js'
import { okunovka, shoreLookout, shoreRock } from '../src/shoreRockPlan.js'
import { channels } from '../src/streams.js'
import { kinds, plantShape } from '../src/wildPlants.js'

const { abs, floor, hypot, max, min } = Math
const file = readFileSync('public/geo/height.bin'), grid = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
const town = eastMap(JSON.parse(readFileSync('public/geo/town.json')))
eastGrade(grid, town)
const H = sampler(grid), roads = roadIndex(town.roads)
fitPonds(grid, town.lakes, roads)
const streams = channels(town, H, roads), [level, ring] = okunovka(town.lakes)
const { plants, cover } = shorePlan(town.lakes, streams, roads)
// Every plant as the woods get it, out of the squares of 16 m round the lake and the one west of it.
const handed = above => {
  const { grown } = shoreGrowth({ plants }, above), all = []
  for (let i = -80; i < -38; i++) for (let j = -100; j < -70; j++) for (const [kind, x, y, z, size] of grown(i, j)) all.push({ kind, x, y, z, size, square: [i, j] })
  return all
}
const all = handed((x, z, y) => y), lake = all.filter(p => p.x > -1100)
const out = p => outlineDistance(ring, p.x, p.z)
const near = (x, z, r, list = all) => list.filter(p => hypot(p.x - x, p.z - z) < r)
const coverAt = (x, z) => {
  const k = 3 * (Math.round((z - bedGrid.north) / bedGrid.step) * bedGrid.cols + Math.round((x - bedGrid.west) / bedGrid.step))
  return [...cover.subarray(k, k + 3)].map(v => v / 255)
}

test('every plant is a finite row and stands in one square, and the worker plans the same as the page', () => {
  assert.ok(plants.length % 5 === 0 && plants.every(Number.isFinite))
  assert.equal(all.length, plants.length / 5)
  for (const { kind, x, z, square } of all) assert.ok(kinds.includes(kind) && floor(x / 16) === square[0] && floor(z / 16) === square[1])
  assert.equal(new Set(all.map(p => p.x + ' ' + p.z)).size, all.length)
  const again = shorePlan(town.lakes, streams, roads)
  assert.deepEqual(again.plants, plants)
  assert.deepEqual(again.cover, cover)
  assert.equal(shorePlan([], streams, roads).plants.length, 0)
})

test('the belt grows where it was photographed, each place with its own plants', () => {
  for (const [place, x, z, r, least] of [
    ['the south-eastern bay', -697, -1189, 12, { bogbean: 400, cinquefoil: 80, calla: 100 }],
    ['the side of the bay', -725, -1235, 8, { bogbean: 100, cinquefoil: 50, calla: 60 }],
    ['the cove west of the granite', -843, -1276, 8, { bogbean: 30, cinquefoil: 15, calla: 20 }],
    ['the west shore', -988, -1405, 8, { bogbean: 0, cinquefoil: 15, calla: 0 }],
    ['the west shore farther south', -948, -1357, 8, { bogbean: 90, cinquefoil: 15, calla: 0 }],
    ['the north-western bay', -1046, -1486, 8, { bogbean: 0, cinquefoil: 40, calla: 5 }],
  ]) for (const [kind, count] of Object.entries(least)) {
    const found = near(x, z, r).filter(p => p.kind === kind).length
    assert.ok(count ? found >= count : !found, `${kind} at ${place}: ${found}`)
  }
  // Bogbean closes over the water of the bay, with dark gaps in it.
  const bay = near(-697, -1196, 4).filter(p => p.kind === 'bogbean').length / (Math.PI * 16)
  assert.ok(bay > 2 && bay < 4, `${bay} plants on a square metre`)
})

test('bogbean and lobelia stand in the water, cinquefoil at its edge and loosestrife on the bank', () => {
  const swamp = p => p.x > -735 && p.x < -674 && p.z > -1243 && p.z < -1174
  for (const p of lake) {
    // The outline of the map lies up to a metre behind the real edge.
    const d = out(p), dry = p.y - level
    assert.ok(abs(p.y - max(level - .03, streams.shoreHeight(p.x, p.z))) < .001, `${p.kind} at ${p.x}, ${p.z} floats or sinks by ${p.y - streams.shoreHeight(p.x, p.z)}`)
    if (p.kind === 'bogbean') assert.ok(d > -.05 && d < 12 || swamp(p) && d > -13 && dry < 1, `bogbean ${d}`)
    if (p.kind === 'calla') assert.ok(d > -.5 && d < 4 || swamp(p) && d > -13 && dry < 1, `calla ${d}`)
    if (p.kind === 'cinquefoil') assert.ok(d > -1.7 && d < 2 && dry < .51, `cinquefoil ${d}`)
    if (p.kind === 'lobelia') assert.ok(d > 2 && d < 10 && dry < 0, `lobelia ${d}`)
    if (p.kind === 'loosestrife') assert.ok(d > -3 && d < .5 && dry > 0 && dry < .5, `loosestrife ${d}`)
  }
})

test('water arum wants low ground, so none grows below the steep banks', () => {
  const arum = lake.filter(p => p.kind === 'calla' && out(p) < 1), high = arum.filter(p => {
    // Uphill from the plant, at two and a half metres.
    const way = i => [p.x + 2.5 * Math.cos(i * Math.PI / 8), p.z + 2.5 * Math.sin(i * Math.PI / 8)]
    const inland = Array.from({ length: 16 }, (_, i) => way(i)).reduce((a, b) => outlineDistance(ring, ...a) < outlineDistance(ring, ...b) ? a : b)
    return streams.shoreHeight(...inland) - level > 1.3
  })
  // The photographed places in front of banks that are too steep in the model are the exception.
  assert.ok(arum.length > 200 && high.every(p => p.x > -740 || hypot(p.x + 843, p.z + 1276) < 12 || hypot(p.x + 1046, p.z + 1486) < 12), JSON.stringify(high.slice(0, 3)))
})

test('the beach, the ice hole, the granite, the lookout and all paths stay open', () => {
  const { bare } = shoreRock(town.lakes)
  assert.equal(near(...iceHole.at, 25).length, 0)
  assert.equal(near(...shoreLookout, 20).length, 0)
  for (const p of all) {
    assert.ok(!(p.x > -870 && p.x < -760 && p.z < -1490), `${p.kind} on the beach`)
    assert.ok(!roads.blocked(p.x, p.z, null, .45), `${p.kind} on a path at ${p.x}, ${p.z}`)
    assert.ok(p.y < level || bare(p.x, p.z) < -.25, `${p.kind} on the granite at ${p.x}, ${p.z}`)
  }
  for (let x = -870; x <= -760; x += 2) for (let z = -1548; z <= -1466; z += 2) assert.ok(coverAt(x, z).every(v => !v), `lilies off the beach at ${x}, ${z}`)
})

test('the plants are as high as they were measured', () => {
  // Metres from the ground to the highest leaf, without the flowers of late May.
  const high = Object.entries({ bogbean: [.22, .36], cinquefoil: [.35, .51], calla: [.15, .28], umbel: [.75, 1], waterhorsetail: [.7, 1.25], loosestrife: [.7, .9], lobelia: [.15, .25] })
  for (const [kind, [low, tall]] of high) {
    const { position: at, surface } = plantShape(kind).attributes
    let top = 0
    for (let i = 0; i < at.count; i++) if (![tile.bogbean + .25, tile.calla + .25].includes(surface.getZ(i))) top = max(top, at.getY(i))
    const sizes = all.filter(p => p.kind === kind).map(p => p.size * top)
    assert.ok(sizes.length && min(...sizes) >= low && max(...sizes) <= tall, `${kind} ${min(...sizes)} to ${max(...sizes)}`)
  }
})

test('what stands alone on the photographs stands alone here', () => {
  const only = kind => all.filter(p => p.kind === kind)
  assert.equal(only('loosestrife').length, 3)
  for (const [x, z, r] of [[-1003, -1393, 21], [-1043, -1494, 4], [-749, -1265, 2]]) assert.equal(near(x, z, r, only('loosestrife')).length, 1)
  assert.equal(only('waterhorsetail').length, 6)
  for (const [x, z, r] of [[-745, -1262, 8], [-683, -1183, 10]]) assert.equal(near(x, z, r, only('waterhorsetail')).length, 3)
  // The stems of lobelia by five, off the west shore, and in the eastern arm of the next lake.
  assert.equal(near(-988, -1413, 6, only('lobelia')).length, 7)
  assert.equal(near(-949, -1355, 9, only('lobelia')).length, 3)
  const beyond = only('lobelia').filter(p => p.x < -1100), [height, other] = town.lakes.find(([, outline]) => outlineDistance(outline, -1206, -1522.5) > 0)
  assert.ok(beyond.length === 3 && beyond.every(p => outlineDistance(other, p.x, p.z) > .5 && abs(p.y - height + .03) < .001))
  assert.ok(only('lobelia').length <= 30 && only('umbel').length > 20 && only('umbel').length < 80)
})

test('a walker has few enough of them around, and the fullest square is quickly set out', () => {
  const triangles = Object.fromEntries([...new Set(all.map(p => p.kind))].map(kind => [kind, plantShape(kind).index.count / 3]))
  const spots = []
  for (let x = -1055; x < -640; x += 5) for (let z = -1550; z < -1170; z += 5) if (abs(outlineDistance(ring, x, z)) < 12) {
    const seen = near(x, z, 27)
    spots.push([seen.length, seen.reduce((sum, p) => sum + triangles[p.kind], 0), x, z])
  }
  // Only the bay in the south-east is a closed carpet.
  for (const [count, faces, x, z] of spots) assert.ok(hypot(x + 697, z + 1200) < 60 ? count < 2300 && faces < 60000 : count < 1100 && faces < 30000, `${count} plants, ${faces} triangles at ${x}, ${z}`)
  spots.sort((a, b) => a[0] - b[0])
  assert.ok(spots[floor(spots.length / 2)][0] < 500)
  const squares = {}
  for (const p of all) squares[p.square] = (squares[p.square] ?? 0) + 1
  assert.ok(max(...Object.values(squares)) < 700)
})

test('nothing grows out of a boulder', () => {
  let asked = 0
  const stone = (x, z, y) => { asked++; return x > -700 ? y + .4 : y + .02 }, open = handed(stone)
  assert.equal(asked, all.length)
  assert.ok(open.length > 1000 && open.every(p => p.x <= -700))
  assert.equal(open.length, all.filter(p => p.x <= -700).length)
})

test('rafts of lilies lie where they were photographed, outside the belt', () => {
  for (const [place, x, z, small, white] of [
    ['off the granite', -757, -1274, .6, 0], ['off the granite', -748, -1277, .6, 0], ['in the cove', -836, -1286, .35, .08],
    ['off the west shore', -988, -1410, .2, 0], ['in the north-western bay', -1044, -1487, .25, .25], ['off the east shore', -673, -1378, .07, 0],
  ]) {
    const [a, b] = coverAt(x, z)
    assert.ok(a >= small && a < small + .15 && b >= white, `${place}: ${a}, ${b}`)
  }
  // The raft of large leaves is only a few steps wide.
  assert.ok(coverAt(-741, -1271)[1] > .7 && coverAt(-741, -1277)[1] < .1)
  assert.ok(coverAt(-698, -1196)[2] > .8)
  let small = 0, white = 0
  for (let k = 0; k < cover.length; k += 3) {
    assert.ok(max(cover[k], cover[k + 1]) + cover[k + 2] <= 256)
    small += 4 * cover[k] / 255
    white += 4 * cover[k + 1] / 255
  }
  // Square metres under leaves, on a lake of about nine hectares.
  assert.ok(small > 400 && small < 900 && white > 50 && white < 150, `${small}, ${white}`)
})

test('the plants on the bed leave the depth of the water as it was', () => {
  const map = bedTexture(town.lakes), { data, width, height } = map.image, before = data.slice(), { version } = map, far = bankDistance(ring)
  assert.deepEqual([width, height, data.length], [bedGrid.cols, bedGrid.rows, 4 * bedGrid.cols * bedGrid.rows])
  assert.ok(before.every((v, i) => v === (i % 4 ? 0 : Math.round(far[i / 4] / farthest * 255))))
  growOnBed(map, cover)
  assert.ok(map.version > version)
  assert.ok(data.every((v, i) => v === (i % 4 ? cover[3 * floor(i / 4) + i % 4 - 1] : before[i])))
})

test('the shader of the lilies is whole on large and small screens', () => {
  for (const code of [lakeLilies(false), lakeLilies(true), lilyRafts]) {
    assert.ok(!/undefined|NaN|\[object/.test(code))
    // GLSL cannot multiply a float by a whole number, so each needs its point.
    assert.equal(code.match(/.{0,20}[*/]\d+(?![\d.]).{0,9}/)?.[0], undefined)
    for (const [open, close] of ['()', '{}', '[]']) assert.equal(code.split(open).length, code.split(close).length)
  }
})
