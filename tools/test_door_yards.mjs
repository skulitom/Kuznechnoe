import { bins as courtBins } from '../src/retailPlan.js'
import { yardBins } from '../src/novostroyekPlan.js'
import { openBins } from '../src/shopPlan.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { approaches } from '../src/okunovka.js'
import { bench, box, doorYards, urn, yardWalks } from '../src/doorYards.js'
import { benchParts, drawDoorYards } from '../src/doorYardModel.js'
import { boxParts, containerParts, scrap, urnParts } from '../src/litterModel.js'
import { collection, container, containers, litter, newBins, newOpenings, parkBench, scraps } from '../src/litterPlan.js'
import { openings } from '../src/bins.js'
import { eastMap } from '../src/eastRidge.js'
import { footpaths } from '../src/footpaths.js'
import { wingId } from '../src/novostroyekPlan.js'
import { outlineDistance } from '../src/outline.js'
import { sampler } from '../src/paving.js'
import { places } from '../src/places.js'
import { roadIndex } from '../src/roads.js'
import { readThing, writeThing } from '../src/tossPlan.js'
import { walker } from '../src/walk.js'

const read = name => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = eastMap(JSON.parse(read('town.json'))), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const yards = doorYards(town), roads = roadIndex(town.roads), bins = newBins(town)
const { level, handrails } = approaches(town, H)
// From one point to another, in the walker's angles.
const towards = (x, z, u, v) => Math.atan2(x - u, z - v)

test('every staircase of the apartment houses has a bench and paving', () => {
  assert.ok(yards.length > 140, yards.length)
  assert.equal(new Set(yards.map(y => y.name)).size, yards.length)
  assert.equal(yards.filter(y => y.id === wingId).length, 6)
  for (const y of yards) {
    assert.ok(y.slabs.length && y.walks.length, y.name)
    assert.ok(y.along || y.paths.length && y.kerbs.length, y.name)
    for (const [line, width] of y.walks) assert.ok(width > .3 && line.flat().every(Number.isFinite), y.name)
  }
  assert.deepEqual(doorYards({ buildings: [] }), [])
})

test('a bin stands only where one was seen, or where every other door of the house had one', () => {
  const houses = {}
  for (const { id, bin } of yards) if (bin) (houses[id] ??= []).push(bin.kind)
  assert.deepEqual(houses, {
    [wingId]: ['green'], 23155801: ['green', 'green', 'green'], 23984016: ['urn'], 23984018: ['red'], 23984021: ['green', 'green', 'green'],
    39472081: ['green', 'green', 'green', 'green'], 39472084: ['urn', 'urn', 'urn'], 40810480: ['red'], 132125886: ['green', 'blue'],
    175525466: ['red'], 183583310: ['green'], 183583320: ['green'], 183583321: ['white'],
  })
  // The dormitory on Ladozhskaya has its own yard, and only gets the urn under its canopy.
  assert.ok(!yards.some(y => y.id === 39472086))
  assert.equal(bins.length, 23 + 5 + 1)
  assert.deepEqual([newBins({ buildings: [] }), newOpenings({ buildings: [] }), litter({ buildings: [] })], [[], [], []])
})

test('benches and bins stand clear of the houses, the roads and one another', () => {
  const things = [...yards.map(y => ({ name: 'bench ' + y.name, ...y.bench })), { name: 'park bench', ...parkBench }, ...bins.map((b, i) => ({ name: `bin ${i}`, ...b })), ...containers.map((c, i) => ({ name: `container ${i}`, ...c }))]
  for (const { name, x, z, ring } of things) {
    for (const [u, v] of ring) assert.ok(!roads.blocked(u, v, null, -.05), `${name} on a road`)
    for (const [id, outline] of town.buildings) {
      if (Math.hypot(outline[0][0] - x, outline[0][1] - z) > 160) continue
      assert.ok(ring.every(([u, v]) => outlineDistance(outline, u, v) < 0), `${name} in house ${id}`)
    }
    for (const other of things) if (other.name !== name && Math.hypot(other.x - x, other.z - z) < 3)
      assert.ok(ring.every(([u, v]) => outlineDistance(other.ring, u, v) < 0), `${name} in ${other.name}`)
  }
})

test('the paving of a door with a drive in front of it leads all the way there', () => {
  for (const { name, along, drive, walks } of yards) {
    // One path ends at the gravel court of the shop, and one turns off along the house.
    if (along || !drive || [wingId + '#5', '60770959#0'].includes(name)) continue
    const [x, z] = walks.at(-1)[0].at(-1)
    assert.ok(roads.blocked(x, z, null, .35), name)
  }
})

test('each bench can be sat on, and the way from the door stays open', () => {
  const s = { x: 0, z: 0, yaw: 0, mode: 'walk', season: 1 }, player = walker(town, s, true, level, H, handrails)
  for (const { name, bench: b, walks, along } of yards) {
    const [[x, z], [u, v]] = walks[0][0]
    for (const t of along ? [] : [.35, .7])
      assert.ok(!player.start(x + t * (u - x), z + t * (v - z), 0)?.error, `${name} way ${t}`)
    const side = [1, -1].map(q => b.point(0, q * .75)).find(p => !player.start(...p, 0)?.error)
    assert.ok(side, `${name} has no room before its bench`)
    Object.assign(s, { x: side[0], z: side[1], yaw: towards(...side, b.x, b.z) })
    const seat = player.seatAction()
    assert.ok(seat && outlineDistance(b.ring, seat.x, seat.z) > -.2, `${name} cannot be sat on`)
  }
  for (const { x, z } of [...bins, ...containers]) assert.ok(player.start(x, z, 0)?.error, `${x}, ${z} can be walked through`)
})

test('litter can go into every new bin and container', () => {
  const holes = openings(H, town.roads, newOpenings(town)), before = openings(H, town.roads)
  // And into the ones that stood there before: by Solnishko, behind the market, at the beach, in the
  // court of the shops, on the sports ground and outside the house of culture.
  assert.equal(holes.length, before.length + bins.length + containers.length + openBins.length + yardBins.length + 1 + courtBins.length + 2)
  assert.deepEqual(holes.slice(0, before.length), before)
  for (const { i, x, y, z } of holes) {
    assert.ok(readThing(writeThing({ x, y, z, k: 'rest-pepsi', r: 1, b: i, s: 7 }))?.b === i, i)
    assert.ok(Math.abs(y - H(x, z)) < 5)
  }
  holes.slice(before.length, before.length + bins.length + containers.length).forEach(({ y, x, z }, i) => assert.ok(Math.abs(y - H(x, z) - (bins[i] ?? container).height) < .13))
})

test('a little litter lies near the bins and containers, outside the houses and their walls', () => {
  const pieces = litter(town), near = (t, reach) => pieces.filter(p => Math.hypot(p.x - t.x, p.z - t.z) < reach)
  assert.equal(litter(town), pieces)
  for (const b of bins) assert.ok(near(b, 1.35).length > 1 && near(b, 1.35).length < 22, `${b.x}, ${b.z}`)
  for (const c of collection) assert.ok(near(c, 2.8).length > 6)
  for (const { x, z, kind, shade } of pieces) {
    assert.ok(scraps.includes(kind) && shade >= 0 && shade < 1)
    for (const t of [...bins, ...containers, ...yards.map(y => y.bench), parkBench]) if (Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3) assert.ok(!t.contains(x, z), kind)
    for (const [id, outline] of town.buildings) if (Math.hypot(outline[0][0] - x, outline[0][1] - z) < 160) assert.ok(outlineDistance(outline, x, z) < 0, `${kind} in house ${id}`)
  }
  // Doors without a bin stay swept.
  for (const y of yards) if (!y.bin && !['183583319#0', '183583318#0', '166152623#2'].includes(y.name)) {
    const [x, z] = y.at(0, 1)
    if (!bins.some(b => Math.hypot(b.x - x, b.z - z) < 4)) assert.equal(near({ x, z }, 2).length, 0, y.name)
  }
})

test('nobody starts a visit on a bench or in a bin', () => {
  for (const place of places) for (const spot of [place.walk, place.otherWalk?.walk]) if (spot)
    for (const t of [...yards.map(y => y.bench), parkBench, ...bins, ...containers]) assert.ok(outlineDistance(t.ring, ...spot) < -.25, `${place.id} ${t.x}, ${t.z}`)
})

test('plants leave the new paving, and nothing is drawn for it as a trodden path', () => {
  const walks = footpaths(), [[a, b], width] = yardWalks(town)[0]
  walks.keepClear([a, b], width)
  const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], rows = [middle[0], 0, middle[1], .2, middle[0] + 40, 0, middle[1], .2]
  walks.trim(rows)
  assert.deepEqual(rows, [middle[0] + 40, 0, middle[1], .2])
  const scene = new T.Scene()
  walks.draw({ scene, H })
  assert.equal(scene.children.length, 0)
  // Plants are still set out during the walk, long after the paths are drawn.
  const again = [middle[0], 0, middle[1], .2], elsewhere = again.slice()
  walks.trim(again)
  assert.equal(again.length, 0)
  footpaths().trim(elsewhere)
  assert.equal(elsewhere.length, 4)
})

test('the furniture keeps its measured size, and the paving faces the sky', () => {
  const size = g => { g.computeBoundingBox(); return g.boundingBox }
  const seat = size(benchParts())
  assert.ok(Math.abs(seat.max.x - seat.min.x - bench.length) < .06 && Math.abs(seat.max.y - bench.height) < .02)
  for (const [g, { width, depth, height }] of [[boxParts('red', box), box], [urnParts('urn', urn), urn], [urnParts('white', urn), urn], [containerParts(container), container]]) {
    const { min, max } = size(g)
    assert.ok(max.y - height > -.03 && max.y - height < .24 && min.y > -.18 && max.x - min.x < width + .28 && max.z - min.z < depth + .1)
  }
  for (const kind of scraps) for (const shade of [0, .35, .7, .99]) {
    const { min, max } = size(scrap(kind, shade))
    assert.ok(min.y > -.04 && max.y < .37 && max.x - min.x < .56 && max.z - min.z < .5, `${kind} ${min.y} ${max.y}`)
  }
  const batch = () => ({ vertices: [], uv: [], colours: [], index: [] }), scene = new T.Scene()
  const kit = { asphalt: batch(), apron: batch(), solid: { face() {} } }
  drawDoorYards({ scene, data: town, H, season: { value: new T.Vector3() }, ...kit })
  const count = name => scene.children.filter(m => m.name === name).reduce((n, m) => n + m.count, 0)
  assert.deepEqual([count('door benches'), count('bins')], [yards.length + 1, bins.length + containers.length])
  assert.ok(scene.children.some(m => m.name === 'litter'))
  for (const { vertices: p, index } of [kit.asphalt, kit.apron]) {
    assert.ok(index.length)
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(j => 3 * index[i + j])
      assert.ok((p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]) > -1e-6)
    }
  }
})
