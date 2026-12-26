import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  annexRing, bankBlocks, cobbles, creeper, flagpole, flowerBeds, footing, hillTrees, isRoadHouse, lampRow, lampRowNorth, layby, longHouses, onRoadPlots, onSouthRoad, plainPoles, porchRing,
  roadFences, roadHouses, roadPoles, roadSheds, roadUnmapped, sheetFences, southGrowth, southObstacles, southRoad, stoneView, townStone, vegetableBeds, yardBushes, yardTrees,
} from '../src/southRoadPlan.js'
import { mappedRoads } from '../src/mappedRoads.js'
import { southRoadside } from '../src/southRoad.js'
import { growth } from '../src/pineRoadPlan.js'
import { roadPlan } from '../src/upperPlots.js'
import { roadLampSites } from '../src/lampPosts.js'
import { places } from '../src/places.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const V = (x, y, z) => new T.Vector3(x, y, z)
const distance = (x, z, line) => Math.min(...line.slice(1).map((b, i) => {
  const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}))
const local = town.roads.filter(([line]) => line.some(([x, z]) => x > -40 && x < 520 && z > -80 && z < 760))
const clear = (x, z) => Math.min(...local.map(([line, width]) => distance(x, z, line) - width / 2))
const inside = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
const road = southRoad(town), lots = roadPlan(town.buildings)
const mapped = new Map(town.buildings.map(([id, ring]) => [id, ring]))

test('every mapped house by the road has a model of its own', () => {
  const near = [132125849, 132125883, 171773605, 171773606, 171779339, 171779342, 171779346, 171779350, 492646543, 492646544, 492646546, 492646547, 492646549, 883918069]
  for (const id of near) assert.ok(mapped.has(id) && isRoadHouse(id), id)
  assert.equal(lots.length, roadHouses.size)
  // The long houses cover their mapped outlines and nothing else.
  for (const h of longHouses) {
    const ring = footing(h), middle = (r) => [0, 1].map((k) => r.reduce((s, p) => s + p[k], 0) / r.length)
    for (const p of mapped.get(h.id)) assert.ok(inside(...p, ring) || distance(...p, [...ring, ring[0]]) < 1.6, `${h.id} ${p}`)
    const [a, b] = [middle(ring), middle(mapped.get(h.id))]
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.6, h.id)
    assert.ok(h.base > Math.max(...ring.map((p) => H(...p))) - .5 && h.base < Math.max(...ring.map((p) => H(...p))) + .9, `${h.id} ${h.base}`)
    // Windows and doors stay under the eaves, inside their wall and clear of each other.
    for (const [holes, long] of [[h.front, h.length], [h.rear, h.length], [h.left, h.depth], [h.right, h.depth]]) {
      const row = [...holes].sort((p, q) => p[0] - q[0])
      for (const [i, [l, r, sill, head]] of row.entries()) assert.ok(l > .1 && r < long - .1 && head < h.eaves && sill < head && (!i || l > row[i - 1][1] + .3), `${h.id} ${l}`)
    }
  }
})

test('the uphill doors are reachable over three low treads, all clear of the lane', () => {
  const houses = longHouses.filter(h => h.steps)
  assert.deepEqual(houses.map(h => h.id).sort((a, b) => a - b), [166152613, 171779340])
  for (const h of houses) {
    assert.ok(isRoadHouse(h.id))
    const [l, r, sill] = h.front.find(([, , y]) => y < .3), u = (l + r) / 2
    const [x, z] = h.at(u, 2.2), state = { x, z, yaw: -h.a, season: 1 }
    const player = walker(town, state, true, H)
    let previous = sill
    for (const step of h.steps) {
      assert.ok(previous > step.y && previous - step.y < .18)
      assert.ok(step.l < l && step.r > r)
      const level = player.surface(...h.at(u, (step.from + step.to) / 2))
      assert.ok(Math.abs(level - h.base - step.y) < 1e-5)
      for (const side of [step.l, step.r]) {
        const point = h.at(side, step.to)
        assert.ok(clear(...point) > .3 && onSouthRoad(...point))
        assert.ok(level > H(...point))
      }
      previous = step.y
    }
    const rise = h.base + previous - H(...h.at(u, h.steps.at(-1).to))
    assert.ok(rise > .08 && rise < .18)
    for (let i = 0; i < 60; i++) player.step(1 / 60, 0, -1, false)
    const [centre, stop] = h.from(state.x, state.z)
    assert.ok(Math.abs(centre - u) < .03 && stop > .3 && stop < .5)
    assert.equal(player.surface(state.x, state.z), h.base + h.steps[0].y)
  }
})

test('houses, sheds and fences keep off the roads and off each other', () => {
  const rings = [
    ...lots.map(({ id, ring }) => [id, ring]), ...longHouses.map((h) => [h.id, footing(h)]), ...roadSheds.map(({ x, z, ring }) => [`shed ${x}, ${z}`, ring]),
    ...town.buildings.filter(([id, ring]) => !isRoadHouse(id) && ring.some(([x, z]) => x > 0 && x < 480 && z > -45 && z < 700)),
  ]
  for (const [name, ring] of rings) if (typeof name === 'string' || isRoadHouse(name) || name > 9200 && name < 9207) for (const p of ring) assert.ok(clear(...p) > .1, `${name} ${clear(...p)}`)
  const corners = (ring) => { const m = [0, 1].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length); return ring.map(([x, z]) => [m[0] + (x - m[0]) * .86, m[1] + (z - m[1]) * .86]) }
  for (const [i, [name, ring]] of rings.entries()) for (const [other, against] of rings.slice(i + 1))
    assert.ok(!corners(ring).some((p) => inside(...p, against)) && !corners(against).some((p) => inside(...p, ring)), `${name} and ${other}`)
  for (const { line } of sheetFences) for (let i = 1; i < line.length; i++) for (let t = 0; t <= 1; t += .05) {
    const p = [0, 1].map((k) => line[i - 1][k] + (line[i][k] - line[i - 1][k]) * t)
    assert.ok(clear(...p) > .2, p)
  }
  for (const [x, z, a, b] of roadFences) for (let t = 0; t <= 1; t += .05) assert.ok(clear(x + (a - x) * t, z + (b - z) * t) > .2, [x, z, t])
  for (const [x, z] of [...cobbles, flagpole, [townStone.x, townStone.z], ...flowerBeds, ...vegetableBeds, ...yardBushes, creeper]) assert.ok(clear(x, z) > .1, [x, z])
})

test('trees leave the road, the walls and the poles free', () => {
  const { trees, bushes } = southGrowth(town), poles = roadPoles(town)
  assert.ok(trees.length > 350 && trees.length < 650 && bushes.length < 700, `${trees.length} ${bushes.length}`)
  assert.equal(poles.length, lampRow.length + lampRowNorth.length + plainPoles.length)
  for (const [x, z] of poles) {
    assert.ok(clear(x, z) > .3, [x, z])
    for (const [a, b, h] of [...trees, ...growth(town).trees]) assert.ok(h < 6 || Math.hypot(a - x, b - z) > 1, [x, z, a, b])
  }
  const walls = [...lots.map((l) => l.ring), ...longHouses.map(footing), ...roadSheds.map((s) => s.ring)]
  for (const [x, z] of [...trees, ...yardTrees]) assert.ok(clear(x, z) > .3 && !walls.some((ring) => inside(x, z, ring)), [x, z])
  // The grove stands behind the stone, with a view past it to the shed.
  for (const [x, z, h] of hillTrees) assert.ok(h > 15 && Math.hypot(x - townStone.x, z - townStone.z) > 5, [x, z])
  assert.ok(stoneView(245, 206) && !stoneView(258, 206))
  // Surveyed trees no longer stand on the lamp posts, but the woods keep theirs.
  for (const [s, off] of [...lampRow, ...lampRowNorth].filter(([s]) => [272, 352, 482, 868].includes(s))) assert.ok(onSouthRoad(...road.spot(s, off).slice(0, 2), 1.4), s)
  for (const [x, z] of [[300, 560], [230, 300], [60, 60], [200, 120]]) assert.ok(!onSouthRoad(x, z, 1.4) && !onRoadPlots(x, z), [x, z])
})

test('the road is unpainted and lit by lamps on timber poles', () => {
  const near = [...roadLampSites(town.roads)].filter(([x, z]) => x > 20 && x < 400 && z > -34 && z < 676 && distance(x, z, road.line) < 6.5)
  assert.deepEqual(near, [])
  const highway = town.roads.find(([line]) => line[0][0] === 577 && line[0][1] === 832.4)
  const paint = {}, northRoad = {}, strips = []
  mappedRoads([highway], { paint, northRoad, strip: (batch, line) => strips.push({ batch, line }) }, { data: town, H })
  assert.ok(strips.some(({ batch, line }) => batch === northRoad && line.some(([x, z]) => x === 184.7 && z === 146.8)))
  assert.ok(!strips.some(({ batch }) => batch === paint))
})

test('boulders sit in the bank, not on top of it', () => {
  const blocks = bankBlocks(town)
  assert.ok(blocks.length > 40)
  for (const { x, z, r, deep } of blocks) assert.ok(clear(x, z) > r && deep > .5 && deep < 1, [x, z, clear(x, z), r])
})

test('a walker can follow the road and reach the stone, but not walk through it', () => {
  const player = walker(town, {}, true)
  for (let s = 230; s < 1090; s += 2) for (const off of [-1.8, 0, 1.8]) {
    const [x, z] = road.spot(s, off)
    assert.deepEqual(player.start(x, z, 0), { x, z }, `${s} ${off}`)
  }
  for (let s = layby.from + 2; s < layby.to; s += 3) { const [x, z] = road.spot(s, layby.off); assert.deepEqual(player.start(x, z, 0), { x, z }, s) }
  for (const [x, z] of [[townStone.x, townStone.z], ...roadSheds.map((s) => [s.x, s.z])]) assert.ok(player.start(x, z, 0).error, [x, z])
  for (const h of longHouses) for (const ring of [h.porch && porchRing(h), h.annex && annexRing(h)].filter(Boolean)) {
    const [x, z] = [0, 1].map((k) => (ring[0][k] + ring[2][k]) / 2)
    assert.ok(player.start(x, z, 0).error, h.id)
  }
  const place = places.find((p) => p.id === 'town-stone')
  for (const [x, z] of [place.walk, place.otherWalk.walk]) assert.deepEqual(player.start(x, z, 0), { x, z })
  for (const { ring } of southObstacles()) assert.ok(ring.length >= 4 && ring.flat().every(Number.isFinite))
})

test('everything that is drawn has a finite place', () => {
  const seen = [], put = (...points) => { for (const p of points.flat()) if (p?.isVector3) seen.push(p) }
  const finite = (list) => list.every(Number.isFinite), strips = [], stones = [], flues = [], slabs = [], drains = []
  const house = longHouses.find(h => h.porch), { l, deep } = house.porch, panels = [], steps = []
  class Batch {
    constructor() { Object.assign(this, { count: 0, vertices: [], uv: [], colours: [], index: [] }) }
    face(points, tint, uv) {
      this.count++; put(points); assert.ok(!uv || finite(uv))
      if (uv && points.every(p => p.isVector3 && house.from(p.x, p.z)[0] >= l - .01 && house.from(p.x, p.z)[0] < l + 1.21)) panels.push(points)
    }
    finish() { return { material: { userData: {} }, geometry: { setAttribute(name, a) { assert.ok(finite([...a.array])) } } } }
  }
  const batch = new Batch(), plants = { trees: [], shrubs: [], meadow: [], grass: [] }
  const frame = (x, y, z, a) => {
    const m = new T.Matrix4().makeRotationY(-a).setPosition(x, y, z), at = (...p) => V(...p).applyMatrix4(m)
    const box = (u, h, v, w, t, d) => {
      assert.ok([w, t, d].every((n) => n > 0), [w, t, d]); put(at(u, h, v))
      if (x === house.x && Math.abs(u - l - .6) < .001 && v > deep && t < .05) steps.push(h + t / 2)
      if (t === .05 && Math.abs(w - 1.62) < 1e-5 && v > 0) slabs.push(at(u, h + t / 2, v))
    }
    return { local: at, on: (u, h, v) => { const p = at(u, 0, v); return p.setY(H(p.x, p.z) + h) }, box, lamp: (p, q) => put(at(...p), at(...q)) }
  }
  southRoadside({
    data: town, H, V, frame, rod(a, b, r, tint) {
      put(a, b)
      if (tint === 0x8b918f && r === .05) drains.push(b)
    }, cable: put, solid: batch, petals: batch, plants, Batch, season: {}, scene: {}, strip: (...a) => strips.push(a), gravel: 'gravel', roads: 'roads',
    tops: Object.assign(new Batch(), { roof: { sheet: put }, flues }), garageBatches: { boards: batch, cover: put }, boulder: (...a) => stones.push(a), surface: () => ({}),
  })
  assert.ok(seen.length > 6000 && seen.every((p) => finite([p.x, p.y, p.z])), seen.length)
  // The new stairs and the stove smoke meet the actual built surfaces.
  const near = (points, x, y, z) => points.some(p => Math.hypot(p.x - x, p.y - y, p.z - z) < 1e-4)
  for (const h of longHouses.filter(h => h.steps)) {
    for (const { l, r, from, to, y } of h.steps) {
      const [x, z] = h.at((l + r) / 2, (from + to) / 2 + .01)
      assert.ok(near(slabs, x, h.base + y, z))
    }
    for (const [u, tall] of h.chimneys) {
      const [x, z] = h.at(u, -h.depth / 2 + .7)
      assert.ok(near(flues, x, h.base + h.ridge + tall + .05, z))
    }
    for (const u of [.2, h.length - .2]) {
      const [x, z] = h.at(u, .34)
      assert.ok(near(drains, x, H(x, z) + .14, z))
    }
  }
  // At No. 6A the steel door must clear the projecting plinth and the two
  // treads must bridge the drop to the lane without a high last step.
  assert.ok(panels.some(points => points.every(p => house.from(p.x, p.z)[1] > .035 && house.from(p.x, p.z)[1] < .09)))
  assert.equal(steps.length, 2)
  const heights = [0, ...steps, H(...house.at(l + .6, deep + .67)) - house.base]
  for (let i = 1; i < heights.length; i++) assert.ok(heights[i - 1] > heights[i] && heights[i - 1] - heights[i] <= .2)
  assert.ok(strips.length && strips.every(([, points]) => finite(points.flat())))
  assert.ok(stones.length > 200 && stones.every((s) => finite(s)))
  assert.ok(Object.values(plants).flat(2).every((v) => v == null || Number.isFinite(v)))
  for (let i = 0; i < plants.meadow.length; i += 4) assert.ok(clear(plants.meadow[i], plants.meadow[i + 2]) > -.2, [plants.meadow[i], plants.meadow[i + 2]])
  assert.ok(plants.meadow.length / 4 < 3000 && plants.shrubs.length / 8 < 1200)
})
