// The granite knolls: what covers the stone, and which plants grow on it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { eastGrade } from '../src/eastRidge.js'
import { readTown } from './townData.mjs'
import { depthOf, jointAt, knollGround, knollShares, rockCrusts, soilDepth } from '../src/knollGround.js'
import { boulderPlants, coverAt, knollField, knollPlant, seamPlants } from '../src/knollPlants.js'
import { sampler } from '../src/landscape.js'
import { bareRock, jointNear, ledgePlants, loversSites, wayDistance } from '../src/loversRockPlan.js'
import { surveyWoods } from '../src/mushroomPlan.js'
import { outcropSurface } from '../src/outcropShape.js'
import { outcropStones } from '../src/outcropStones.js'
import { outlineDistance } from '../src/outline.js'
import { roadIndex } from '../src/roads.js'
import { standAt } from '../src/treeKinds.js'
import { kinds, plantShape } from '../src/wildPlants.js'
import { drift, habits, woodPlants } from '../src/woodPlants.js'

const bytes = path => {
  const raw = readFileSync(path)
  return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)
}
const { abs, floor, hypot } = Math
const woods = surveyWoods(new Uint16Array(bytes('public/geo/trees.bin'))), town = readTown()
const grid = new Int16Array(bytes('public/geo/height.bin'))
eastGrade(grid, town)
const H = sampler(grid), mask = await sharp('public/geo/geology.png').ensureAlpha().raw().toBuffer(), field = knollField(mask, H)
// The barest of the knolls where one can walk.
const knolls = [[-916, -1780], [-784, -1712], [-1512, -1524], [-1696, 1332], [-1732, 1392], [-1712, 1592]]
const around = (plants, x, z, r) => {
  const rows = []
  for (let i = floor((x - r) / 16); i <= floor((x + r) / 16); i++) for (let j = floor((z - r) / 16); j <= floor((z + r) / 16); j++) {
    const found = plants.get(1000 * i + j) ?? []
    for (let k = 0; k < found.length; k += 5) if (hypot(found[k] - x, found[k + 2] - z) < r) rows.push({ x: found[k], y: found[k + 1], z: found[k + 2], size: found[k + 3], kind: kinds[found[k + 4]] })
  }
  return rows
}

test('quarries override natural granite without changing adjacent planting or interpolation', () => {
  const pixels = new Uint8ClampedArray(1401 * 2 * 4)
  pixels.set([255, 59, 0, 255], 0)
  pixels.set([255, 58, 0, 255, 255, 59, 0, 255, 168, 0, 0, 255], 7 * 4)
  const rock = knollField(pixels, H)
  pixels.fill(0)
  assert.equal(rock.stony(-2772, -2800), true)
  assert.equal(rock.stony(-2772, -2800, false), false)
  assert.equal(rock.stony(-2768, -2800, false), true)
  assert.equal(rock.stony(-2764, -2800), false)
  assert.equal(rock.open(-2770, -2800), .5)
  assert.equal(rock.near(-2768, -2800, 0), false)
  assert.equal(rock.near(-2772, -2800, 0), true)
  assert.equal(rock.stony(NaN, -2800), false)
  assert.equal(rock.stony(-2800, -2804), false)
})

test('each cover takes up the share of the rock that it should', () => {
  const depths = []
  for (let i = 0; i < 40000; i++) depths.push(soilDepth(1700 * Math.sin(i * 1.7), 1700 * Math.cos(i * 2.3)))
  assert.ok(depths.every(d => d >= 0 && d <= 1))
  for (const share of [.1, .25, .5, .75, .9]) {
    const found = depths.filter(d => d < depthOf(share)).length / depths.length
    assert.ok(abs(found - share) < .05, `${share} of the ground was asked for and ${found.toFixed(3)} is covered`)
  }
  // Clean stone is a tenth to a half of a level dome, and most of a steep face.
  for (const sheet of [0, .5, 1]) {
    const [stone, soft] = knollShares(1, 0, sheet), [wall] = knollShares(1, .4, sheet)
    assert.ok(stone > .1 && stone < .55 && soft > stone && soft < .95 && wall > stone + .2 && wall <= .9)
    assert.deepEqual(knollShares(0, 0, sheet), [0, 0])
  }
})

test('the shader has the numbers of the page, and no name twice', () => {
  for (const name of ['soilDepth', 'jointAt', 'cushions', 'crusts', 'crusted', 'speck', 'knollFloor']) assert.equal(knollGround.match(new RegExp(`(float|vec2|vec3|vec4) ${name}\\(`, 'g'))?.length, 1, name)
  assert.ok(knollGround.startsWith(rockCrusts) && !/undefined|NaN|\[object/.test(knollGround))
  // GLSL cannot multiply a float by a whole number, so each needs its point.
  assert.equal(knollGround.match(/.{0,20}[*/]\d+(?![\d.]).{0,9}/)?.[0], undefined)
})

test('lichen sits on moss, heather roots in soil, and only cracks hold anything in bare stone', () => {
  const seen = {}
  for (let i = 0; i < 60000; i++) {
    const x = -900 + 300 * Math.sin(i * 1.31), z = -1500 + 300 * Math.cos(i * 2.17), open = .3 + .7 * (i % 7) / 6, steep = i % 5 ? .02 : .3
    const plant = knollPlant(x, z, open, steep, 0, drift), cover = coverAt(x, z, open, steep)
    if (!plant) continue
    const [kind, size] = plant
    assert.ok(kinds.includes(kind) && size > .05 && size < 2, `${kind} ${size}`)
    if (cover === 0) assert.ok(jointAt(x, z) <= .16 && ['hairgrass', 'orpine', 'polypody'].includes(kind) && (kind === 'polypody') === (steep > .22), kind)
    if (kind === 'lichen') assert.ok(cover === 1 && steep < .16)
    if (kind === 'heath' && size > .42) assert.equal(cover, 2)
    seen[kind] = (seen[kind] ?? 0) + 1
  }
  for (const [kind, least] of [['heath', 2000], ['lichen', 1500], ['hairgrass', 1000], ['cowwheat', 100], ['seal', 100], ['polypody', 20], ['orpine', 5], ['juniper', 5], ['pine', 5], ['rowan', 3]]) assert.ok(seen[kind] >= least, `${kind} ${seen[kind]}`)
})

test('the knolls of the map carry these plants, and those of the woods keep to the soil', () => {
  const plants = woodPlants(new Map(), woods, H, () => true, undefined, field)
  for (const [x, z] of knolls) {
    const rows = around(plants, x, z, 27), count = kind => rows.filter(p => p.kind === kind).length
    assert.ok(count('lichen') > 300 && count('heath') > 300 && count('hairgrass') > 100, `at ${x}, ${z}: ${count('lichen')} lichens, ${count('heath')} heather, ${count('hairgrass')} hair-grass`)
    const weight = rows.reduce((sum, p) => sum + plantShape(p.kind).index.count / 3, 0)
    assert.ok(weight < 125000, `${weight} triangles at ${x}, ${z}`)
    for (const p of rows) {
      const open = field.open(p.x, p.z)
      if (p.kind === 'lichen') assert.ok(open > .03)
      if (['lily', 'sorrel', 'bramble', 'bracken', 'maylily', 'oakfern', 'strawberry'].includes(p.kind) && open >= .03) assert.equal(coverAt(p.x, p.z, open, field.steep(p.x, p.z)), 2, p.kind)
    }
  }
  // Away from the rock nothing has changed.
  const with_ = woodPlants(new Map(), woods, H, () => true, undefined, field), without = woodPlants(new Map(), woods, H, () => true)
  let same = 0
  for (let i = -60; i < 60; i += 7) for (let j = -60; j < 60; j += 7) if (!field.near(16 * i, 16 * j, 16)) {
    assert.deepEqual(with_.get(1000 * i + j), without.get(1000 * i + j))
    same++
  }
  assert.ok(same > 100)
})

test('rock is only bare on the map where few trees stand on it', () => {
  let bare = 0, wooded = 0
  for (let x = -1800; x < 1800; x += 12) for (let z = -1800; z < 1800; z += 12) {
    if (field.open(x, z) < .6) continue
    bare++
    if (standAt(woods, x, z, 10).trees > 9) wooded++
  }
  assert.ok(bare > 700 && bare < 2200 && wooded / bare < .1, `${bare} bare spots, ${wooded} of them in closed woods`)
  for (let i = 0; i < 1000; i++) {
    const x = 1800 * Math.sin(i * 3.1), z = 1800 * Math.cos(i * 1.9), open = field.open(x, z)
    assert.ok(open >= 0 && open <= 1 && field.steep(x, z) >= 0 && field.steep(x, z) < 1)
    if (open > .1) assert.ok(field.near(x - 8, z - 8, 16))
  }
})

test('polypody grows on boulders and male fern at their feet', () => {
  const roads = roadIndex(town.roads), strewn = outcropStones(town.outcrops, H, roads, () => undefined), stones = []
  for (let i = 0; i < strewn.length; i += 20) stones.push({ x: strewn[i + 12], z: strewn[i + 14], r: hypot(strewn[i], strewn[i + 2]), cut: strewn[i + 16] })
  // A stone stands as high here as it is wide.
  const near = (x, z) => stones.filter(s => !s.cut && s.r >= .8 && hypot(s.x - x, s.z - z) < s.r + 1.2)
  const top = (x, z) => H(x, z) + Math.max(0, ...near(x, z).map(s => s.r - hypot(s.x - x, s.z - z)))
  const plants = boulderPlants(strewn, H, top, 16, () => true), bare = boulderPlants(strewn, H, top, 16, () => false), seen = { polypody: 0, fern: 0 }
  for (const [x, z] of [[-1050, -1430], [-950, -1290], [-1512, -1524], [1780, 439]]) for (let i = floor(x / 16) - 5; i <= floor(x / 16) + 5; i++) for (let j = floor(z / 16) - 5; j <= floor(z / 16) + 5; j++) {
    for (const [kind, u, y, v, size] of plants(i, j)) {
      seen[kind]++
      assert.ok(near(u, v).length && size > .1 && size < 1)
      assert.ok(kind === 'fern' ? abs(y - H(u, v)) < .02 : y > H(u, v) + .2, `${kind} at ${y - H(u, v)}`)
    }
    assert.ok(bare(i, j).every(([kind]) => kind === 'polypody'))
  }
  assert.ok(seen.polypody > 10 && seen.fern > 5, JSON.stringify(seen))
})

test('tufts of grass and small ferns grow in the seams of Lovers’ Rock, not on the way up', () => {
  const sites = loversSites(H), levels = sites.map(site => outcropSurface(site, H).level), level = (x, z) => levels.reduce((y, rise) => rise(x, z, y), H(x, z))
  const seams = seamPlants(sites.map(({ box }) => box), level, H, sites[0].keep, jointNear, 16), seen = {}
  for (let i = 38; i < 53; i++) for (let j = 23; j < 38; j++) for (const [kind, x, y, z, size] of seams(i, j)) {
    seen[kind] = (seen[kind] ?? 0) + 1
    assert.ok(kinds.includes(kind) && size > .05 && size < .4 && abs(y - level(x, z)) < .03 && wayDistance(x, z) > .9)
    assert.ok(level(x, z) > H(x, z), 'they stand on the rock')
  }
  assert.ok(seen.hairgrass > 200 && seen.polypody > 8 && seen.orpine > 15, JSON.stringify(seen))
  // The moss lies on the lines that the shader draws, more in some stretches than in others.
  const moist = [], { sin } = Math, part = v => v - floor(v)
  for (let n = 0; n < 400; n++) for (const across of [false, true]) {
    const x = 700 + 60 * (n * .7548776662 % 1), z = 430 + 60 * (n * .5698402910 % 1), [u, v, wet] = jointNear(x, z, across)
    const p = .7712 * u - .6365 * v, q = .7712 * v + .6365 * u, a = p + .048 * sin(q * .9) + .021 * sin(q * 2.7 + 1), b = .94 * q + .34 * p + .12 * sin(p * .8)
    const off = across ? 6.4 * abs(part(b / 6.4 + .17 * sin(floor(b / 6.4 + .5) * 2.3)) - .5) : 2.7 * abs(part(a / 2.7 + .5) - .5)
    assert.ok(off < 1e-6 && Math.hypot(u - x, v - z) < (across ? 6.9 : 1.45) && wet >= 0 && wet <= 1, `${x} ${z} ${u} ${v} ${off}`)
    moist.push(wet)
  }
  assert.ok(moist.filter(v => v < .05).length > 150 && moist.filter(v => v > .9).length > 150)
  assert.deepEqual(seams(0, 0), [])
  // The recorded ones stand on that rock or at the foot of it, and all of their kinds can be drawn.
  for (const [kind, x, z, size] of ledgePlants) assert.ok(kinds.includes(kind) && size < 1.2 && bareRock.some(({ ring }) => outlineDistance(ring, x, z) > -9) && wayDistance(x, z) > 1, `${kind} ${x} ${z}`)
})
