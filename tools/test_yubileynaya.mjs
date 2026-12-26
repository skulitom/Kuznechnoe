import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  yubileynaya, roadWidth, half, route, spot, along, crossing, bumps, dashes, kerbs, opening, hasKerb, gate, fence, hatch, signs, trees, larches, limes, appleTrees,
  rounds, roses, trunks, planted, trodden, yubileynayaObstacles,
} from '../src/yubileynayaPlan.js'
import { yubileynayaFence, yubileynayaRoad } from '../src/yubileynayaStreet.js'
import { blockShed, laneShop, steelGarage, greyStore, yardHouses } from '../src/yubileynayaYards.js'
import { serviceBooths } from '../src/transformerHouse.js'
import { zebras } from '../src/roadSigns.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const V = (x, y, z) => new T.Vector3(x, y, z)
const clear = (x, z) => Math.min(...town.roads.flatMap(([line, width]) => line.slice(1).map((b, i) => {
  const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - width / 2
})))

test('the plan follows the mapped street from its west end', () => {
  const [line, width] = town.roads.find(([, , , name]) => name === yubileynaya)
  assert.equal(width, roadWidth)
  assert.deepEqual([...line].reverse().slice(0, route.length), route)
  for (const s of [20, 86, 151, 236, 300, 380]) for (const off of [-8, 0, 5]) {
    const back = along(...spot(s, off))
    assert.ok(Math.hypot(back[0] - s, back[1] - off) < .8, [s, off, back])
  }
})

test('trees, signs and the hatch stand clear of roads, drives and houses', () => {
  for (const [s, off] of [...trunks, ...signs.map(({ s, off }) => [s, off])]) {
    const [x, z] = spot(s, off)
    assert.ok(clear(x, z) > .1 && !trodden(x, z), [s, off, clear(x, z)])
  }
  const inside = (ring, x, z) => {
    let odd = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i], [c, d] = ring[j]
      if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) odd = !odd
    }
    return odd
  }
  const [s, off, r] = hatch, spots = [...trees, ...larches, ...limes, ...appleTrees].map(([a, b]) => spot(a, b))
  for (let k = 0; k < 12; k++) spots.push(spot(s + r * Math.cos(k * Math.PI / 6), off + r * Math.sin(k * Math.PI / 6)))
  for (const [x, z] of spots) for (const [id, ring] of town.buildings) assert.ok(!inside(ring, x, z), [id, x, z])
  for (const [s, off, radius] of [roses, ...rounds]) assert.ok(off - radius > half + .4)
})

test('the crossing meets the kindergarten gate, between two humps', () => {
  const at = zebras.map(([x, z]) => along(x, z)).find(([s]) => Math.abs(s - crossing) < .3)
  assert.ok(at && Math.abs(at[1]) < .2)
  assert.ok(crossing > gate[0] && gate[1] > crossing - 1 && crossing > opening[0] && crossing < opening[1])
  assert.ok(bumps[0].s < crossing - 10 && bumps[1].s > crossing + 10)
  for (const { s } of bumps) assert.ok(dashes.every(([from, to]) => s < from || s > to), s)
  for (const [x, z] of zebras) { const [s] = along(x, z); assert.ok(dashes.every(([from, to]) => s + 2 < from || s - 2 > to), s) }
})

test('kerbs leave the openings free and the west end is planted by hand', () => {
  for (const [s, side, kerb] of [[100, 1, true], [121, 1, false], [121, -1, true], [215, 1, false], [390, 1, false], [390, -1, true]])
    assert.equal(hasKerb(...spot(s, side * 3.04)), kerb, [s, side])
  for (const kerb of kerbs) for (const [s, off] of kerb) assert.ok(off > half + .2 && (s < opening[0] || s > opening[1]))
  assert.ok(planted(...spot(110, -8)) && !planted(...spot(110, -20)) && !planted(...spot(180, -8)))
  assert.ok(planted(...spot(250, -6)) && !trodden(...spot(100, 5)))
})

test('people walk from No. 9 over the crossing into the kindergarten yard, but not through its fence', () => {
  const player = walker(town, {}, true, H)
  const free = (s, off) => assert.deepEqual(player.start(...spot(s, off).slice(0, 2), 0), Object.fromEntries(['x', 'z'].map((k, i) => [k, spot(s, off)[i]])), [s, off])
  for (let off = 9.8; off > 3; off -= .4) free(121, off)
  for (let off = 3; off > -12; off -= .4) free(121 - Math.max(0, -off - 3) * .3, off)
  for (let s = 80; s < 148; s += .5) free(s, 9.6)
  for (const s of [92, 104, 131, 150]) assert.ok(player.start(...spot(s, -8.05).slice(0, 2), 0).error, s)
  assert.ok(player.start(...spot(hatch[0] + hatch[2], hatch[1]).slice(0, 2), 0).error)
  assert.ok(yubileynayaObstacles().every(({ ring }) => ring.flat().every(Number.isFinite)))
})

test('paint, bare earth and the gutter are laid once, on this street only', () => {
  const strips = [], batch = () => ({ vertices: [], uv: [], colours: [], index: [] }), roads = batch(), asphalt = batch()
  const kit = { roads, asphalt, H, strip: (...a) => strips.push(a) }
  yubileynayaRoad('Другая улица', kit)
  assert.equal(strips.length + roads.vertices.length, 0)
  yubileynayaRoad(yubileynaya, kit)
  assert.ok(strips.filter(([, , width]) => width === .12).length === dashes.length && roads.vertices.length > 100)
  assert.ok(strips.every(([to, points]) => [roads, asphalt].includes(to) && points.length > 1 && points.flat().every(Number.isFinite)))
})

test('the fence joins the one that was there, and the old generic houses have their own models', () => {
  const posts = []
  yubileynayaFence({ H, V, rod: (a) => posts.push(a), net: { face: (points) => assert.equal(points.length, 4) } })
  assert.ok(posts.every(({ x, y, z }) => [x, y, z].every(Number.isFinite)))
  const [s, off] = fence.at(-1).at(-1)
  assert.ok(Math.abs(s - 154.7) < .1 && Math.abs(off + 7.8) < .1)
  for (const id of [blockShed, laneShop, steelGarage, greyStore]) assert.ok(yardHouses.has(id) && town.buildings.some(([other]) => other === id), id)
  for (const id of serviceBooths) assert.ok(town.buildings.some(([other]) => other === id), id)
})
