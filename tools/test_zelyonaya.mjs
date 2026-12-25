import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  zelyonayaName, route, laneWidth, laneLength, spot, along, backLane, plotDrive, sideTracks, laneHouses, unmapped, plotSheds, cellar, slab,
  bracedPole, polePlaces, lampPoles, plotFences, plotTrees, woodTrees, oldPoplar, rubble, isLaneHouse, onLanePlots, onPlotFloor, laneThings,
} from '../src/zelyonayaPlan.js'
import { zelyonayaRoad, zelyonayaStreet } from '../src/zelyonayaStreet.js'
import { lanePlan } from '../src/upperPlots.js'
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
const clear = (x, z) => Math.min(...town.roads.map(([line, width]) => distance(x, z, line) - width / 2))
const inside = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
const lots = lanePlan(town.buildings)
const has = (line) => town.roads.some(([other]) => JSON.stringify(other) === JSON.stringify(line))

test('the plan follows the mapped street and its side lanes', () => {
  assert.ok(town.roads.some(([line, w, , name]) => name === zelyonayaName && w === laneWidth && JSON.stringify(line) === JSON.stringify(route)))
  assert.ok(has(backLane) && has(plotDrive))
  for (const key of sideTracks.keys()) assert.ok(town.roads.some(([line, w]) => w === 4 && line[0].join() === key), key)
})

test('every mapped house on the street has a model of its own', () => {
  const near = town.buildings.filter(([, ring]) => {
    const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length
    return x > 540 && x < 683 && z > 400 && z < 720
  })
  assert.equal(near.length, 12)
  for (const [id] of near) assert.ok(isLaneHouse(id), id)
  assert.equal(lots.length, laneHouses.size)
  assert.equal(lots.length, near.length + unmapped.length)
  // The porch is on the wall that the plan names, and the ridge runs where it says.
  for (const { ring, walls, entry, returns, u } of lots) {
    const [x, z] = walls[entry].point(u, .4)
    assert.ok(!inside(x, z, ring) && inside(x, z, returns))
    const heights = ring.map((p) => H(...p))
    assert.ok(Math.max(...heights) - Math.min(...heights) < 3.6, heights)
  }
})

test('houses, sheds and fences keep off the lanes and off each other', () => {
  const rings = [...lots.map(({ id, ring }) => [id, ring]), ...plotSheds.map(({ x, z, ring }) => [`shed ${x}, ${z}`, ring])]
  for (const [name, ring] of rings) for (const p of ring) assert.ok(clear(...p) > .1, `${name} ${clear(...p)}`)
  const corners = (ring) => { const [a, , c] = ring, m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; return ring.map(([x, z]) => [m[0] + (x - m[0]) * .86, m[1] + (z - m[1]) * .86]) }
  for (const [i, [name, ring]] of rings.entries()) for (const [other, against] of rings.slice(i + 1)) {
    // The wing of the red house by the ponds joins its main part.
    if (other === 'shed 537.6, 281.6' && name === 9103) continue
    assert.ok(!corners(ring).some((p) => inside(...p, against)) && !corners(against).some((p) => inside(...p, ring)), `${name} and ${other}`)
  }
  for (const [x, z, a, b] of plotFences) for (let t = 0; t <= 1; t += .05) assert.ok(clear(x + (a - x) * t, z + (b - z) * t) > .2, [x, z, t])
})

test('poles, trees and stones stand beside the road', () => {
  for (const [x, z] of [...polePlaces, ...rubble, ...plotTrees]) assert.ok(clear(x, z) > .1, [x, z, clear(x, z)])
  for (const [x, z] of [...plotTrees, ...woodTrees]) assert.ok(![...lots.map((l) => l.ring), ...plotSheds.map((s) => s.ring)].some((ring) => inside(x, z, ring)), [x, z])
  // The pole and the poplar were placed from two bearings. The poplar is by far the tallest tree.
  assert.ok(Math.hypot(bracedPole[0] - 655.9, bracedPole[1] - 768.2) < 1)
  assert.ok(plotTrees.every((t) => t === oldPoplar || t[2] < oldPoplar[2] - 5))
  // No concrete lamps are left on the street or on the lane behind it.
  const spaced = [...roadLampSites(town.roads)].filter(([x, z]) => distance(x, z, route) < 5 || (distance(x, z, backLane) < 5 && z < 740))
  assert.deepEqual(spaced, [])
  assert.ok(lampPoles.length >= 8)
})

test('a walker can go up the street and to every front door', () => {
  const player = walker(town, {}, true)
  for (let s = 6; s < laneLength - 4; s += 1.5) for (const off of [-1.7, 0, 1.7]) {
    const [x, z] = spot(s, off)
    assert.deepEqual(player.start(x, z, 0), { x, z }, `${s.toFixed(1)} ${off}`)
  }
  for (const { id, walls, entry, depth, u } of lots) {
    assert.ok(player.start(...walls[entry].point(u, depth - .12), 0).error, id)
    for (let t = .6; t < 2.8; t += .2) {
      const [x, z] = walls[entry].point(u, depth + t)
      assert.deepEqual(player.start(x, z, 0), { x, z }, `${id} ${t.toFixed(1)}`)
    }
  }
  for (const { x, z } of [cellar, ...plotSheds]) assert.ok(player.start(x, z, 0).error, [x, z])
  const place = places.find((p) => p.id === 'zelyonaya')
  for (const [x, z] of [place.walk, place.otherWalk.walk]) assert.deepEqual(player.start(x, z, 0), { x, z })
  assert.ok(laneThings.every((ring) => ring.length === 4 && ring.flat().every(Number.isFinite)))
})

test('the surveyed trees give way to the plots, not to the wood', () => {
  for (const [x, z] of [[640, 700], [600, 640], [570, 560], [540, 420], [660, 775]]) assert.ok(onLanePlots(x, z), [x, z])
  for (const [x, z] of [[540, 385], [640, 400], [640, 320], [480, 420], [730, 700]]) assert.ok(!onLanePlots(x, z), [x, z])
  assert.ok(onPlotFloor(slab.x, slab.z) && onPlotFloor(cellar.x, cellar.z) && !onPlotFloor(620, 700))
})

test('the road is laid once, and everything that is drawn has finite places', () => {
  const strips = [], stones = [], kit = { gravel: 'gravel', footway: 'footway', strip: (...a) => strips.push(a), boulder: (...a) => stones.push(a) }
  assert.equal(zelyonayaRoad(route, 'Другая улица', 5.8, kit), false)
  assert.equal(zelyonayaRoad(route, zelyonayaName, 3.45, kit), false)
  const laid = town.roads.filter(([line, w, , name]) => zelyonayaRoad(line, name, w, kit))
  assert.equal(laid.length, 3 + sideTracks.size)
  assert.equal(stones.length, rubble.length)
  const seen = [], put = (...points) => { for (const p of points.flat()) if (p?.isVector3) seen.push(p) }
  const batch = { face: (points) => put(points) }, plants = { trees: [], shrubs: [], meadow: [], grass: [] }
  const frame = (x, y, z, a) => {
    const m = new T.Matrix4().makeRotationY(-a).setPosition(x, y, z), local = (...p) => V(...p).applyMatrix4(m)
    const on = (u, h, v) => { const p = local(u, 0, v); return p.setY(H(p.x, p.z) + h) }
    const box = (u, h, v, w, t, d) => { assert.ok([w, t, d].every((n) => n > 0)); put(local(u, h, v)) }
    return { local, on, box, laid: box, lamp: (a, b) => put(local(...a), local(...b)) }
  }
  zelyonayaStreet({
    H, V, frame, rod: put, cable: put, solid: batch, tops: batch, apron: batch, strip: (...a) => strips.push(a), gravel: 'gravel', plants,
    garageBatches: { boards: batch }, roadLookup: { blocked: (x, z, _, margin = 0) => clear(x, z) < margin },
  })
  assert.ok(seen.length > 1500 && seen.every((p) => [p.x, p.y, p.z].every(Number.isFinite)))
  assert.ok(strips.every(([, points]) => points.flat().every(Number.isFinite)))
  assert.ok(plants.trees.length > 300 && plants.meadow.length / 4 < 7000 && plants.shrubs.length / 8 < 900)
  for (const [x, z] of plants.trees) assert.ok(clear(x, z) > .1, [x, z, clear(x, z)])
  assert.ok(Object.values(plants).flat(2).every(Number.isFinite))
  for (let i = 0; i < plants.meadow.length; i += 4) assert.ok(clear(plants.meadow[i], plants.meadow[i + 2]) > -.2)
  // The front of the cellar stays open.
  for (let i = 0; i < plants.shrubs.length; i += 8) assert.ok(Math.hypot(plants.shrubs[i] - 590.8, plants.shrubs[i + 2] - 716.6) > 2.5)
  assert.ok(along(cellar.x, cellar.z)[1] < -5)
})
