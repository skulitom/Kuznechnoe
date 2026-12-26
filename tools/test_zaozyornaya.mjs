import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  zaozyornayaName, lane, northLane, southLane, farDrive, longDrive, lanes, spot, gradeZaozyornaya, corridor, shoulders, corridorTrees, lakeHouses, lakeUnmapped,
  lakeSheds, glasshouses, beds, meterPole, willow, timberPair, farPole, northPoles, lanePoles, lampPoles, nameBoard, mappedWire, isLaneWire, lakeFences, rubble,
  plotTrees, mintHouse, mintId, isLakeHouse, onLakeFloor, onLakePlots, lakeThings,
} from '../src/zaozyornayaPlan.js'
import { zaozyornayaRoad, zaozyornayaStreet } from '../src/zaozyornaya.js'
import { lakePlan } from '../src/upperPlots.js'
import { upperHouses } from '../src/upperHouses.js'
import { roadLampSites } from '../src/lampPosts.js'
import { places } from '../src/places.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { streetLine } from '../src/streetLine.js'
import { walker } from '../src/walk.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const survey = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), graded = survey.slice()
gradeZaozyornaya(graded)
const H = sampler(graded), before = sampler(survey)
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
const lots = lakePlan(town.buildings)
const mapped = (line) => town.roads.some(([other]) => JSON.stringify(other) === JSON.stringify(line))
const highway = town.roads.filter(([line, w]) => w === 7.5 && line.some(([x, z]) => x > 290 && x < 460 && z > 940 && z < 1900)).map(([line]) => line)

test('the plan follows the lanes, the drives and the power line of the map', () => {
  assert.equal(highway.length, 4)
  for (const line of [lane, northLane, southLane]) assert.ok(town.roads.some(([other, w, , name]) => name === zaozyornayaName && w === 5.8 && JSON.stringify(other) === JSON.stringify(line)))
  assert.equal(town.roads.filter(([, w, , name]) => name === zaozyornayaName && w === 5.8).length, 3)
  assert.ok(mapped(farDrive) && mapped(longDrive))
  assert.deepEqual(town.lines.filter(([line]) => isLaneWire(line)).map(([line, high]) => [line, high]), [[mappedWire, false]])
})

test('both gravel shoulders stay beside the highway all the way round the bends', () => {
  const player = walker(town, {}, true, H)
  for (const side of [-1, 1]) {
    let end = 46
    for (const { width, points } of shoulders.filter(p => p.side === side)) {
      const line = streetLine(points), offset = side * (3.55 + width / 2)
      assert.ok(Math.abs(corridor.along(...points[0])[0] - end) < .01)
      end = corridor.along(...points.at(-1))[0]
      for (let s = 0; s < line.length; s += .4) for (const edge of [-width / 2, 0, width / 2]) {
        const [x, z] = line.spot(s, edge)
        assert.ok(Math.abs(corridor.along(x, z)[1] - offset - edge) < .15, [x, z])
        assert.deepEqual(player.start(x, z, 0), { x, z })
      }
    }
    assert.ok(Math.abs(end - (corridor.length - 60)) < .01)
  }
  const gravel = roadIndex(shoulders.map(p => [p.points, p.width]))
  assert.ok(!gravel.blocked(348.7, 981.7, null, .5))
  const [tree] = corridor.along(348.7, 981.7)
  for (let s = tree - 4; s < tree + 4; s += .1) for (const off of [-3.8, -4.1, -4.5]) assert.ok(gravel.underfoot(...corridor.spot(s, off)))
})

test('both southern mouths are level with the highway, and nothing changes on it', () => {
  // The survey has a hump of pine crowns at each of them. The views of 2025 show level ground that falls a little.
  for (const [street, to, from] of [[lanes[0], 400, 495], [lanes[2], 3, 110]]) {
    let steep = 0
    for (let s = to; s < from; s += 2) steep = Math.max(steep, Math.abs(H(...street.spot(s + 2).slice(0, 2)) - H(...street.spot(s).slice(0, 2))) / 2)
    assert.ok(steep < .17, [to, steep])
  }
  assert.ok(before(...lanes[0].spot(460).slice(0, 2)) - H(...lanes[0].spot(460).slice(0, 2)) > 6)
  for (const line of highway) for (let i = 1; i < line.length; i++) for (let t = 0; t < 1; t += .1) for (const off of [-3, 0, 3]) {
    const [a, b] = line[i - 1], [c, d] = line[i], l = Math.hypot(c - a, d - b), x = a + (c - a) * t - (d - b) / l * off, z = b + (d - b) * t + (c - a) / l * off
    assert.ok(Math.abs(H(x, z) - before(x, z)) < .06, [x, z, H(x, z) - before(x, z)])
  }
  // Away from the lanes, and wherever the ground was lower, the survey stays.
  assert.ok(graded.every((h, i) => h <= survey[i]))
  for (const [x, z] of [[700, 1400], [200, 1200], [500, 900], [620, 1100], [330, 1700]]) assert.equal(H(x, z), before(x, z))
  // The wood climbs away from the lane without a wall beside it.
  for (let s = 60; s < 380; s += 8) for (const side of [-1, 1]) {
    const [x, z] = spot(s, side * 4), [a, b] = spot(s, side * 9)
    assert.ok(H(a, b) - H(x, z) < 2.4, [s, side, H(a, b) - H(x, z)])
  }
})

test('every mapped house on the street has a model of its own', () => {
  const near = town.buildings.filter(([, ring]) => {
    const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length
    return (x > 390 && x < 570 && z > 1000 && z < 1320) || (x > 700 && x < 800 && z > 1980 && z < 2090) || (x > 260 && x < 300 && z > 680 && z < 880)
  })
  assert.equal(near.length, 13)
  for (const [id] of near) assert.ok(isLakeHouse(id), id)
  assert.equal(lots.length, lakeHouses.size)
  assert.equal(new Set(lots.map((l) => l.id)).size, lots.length)
  for (const { ring, walls, entry, returns, u } of lots) {
    const [x, z] = walls[entry].point(u, .4)
    assert.ok(!inside(x, z, ring) && inside(x, z, returns))
    const heights = ring.map((p) => H(...p))
    assert.ok(Math.max(...heights) - Math.min(...heights) < 3.6, heights)
  }
  // From the mouth of the lane the mint house stands 7 degrees north of east-south-east, 105 m away.
  const dx = mintHouse.x - 319.4, dz = mintHouse.z - 1014.1
  assert.ok(Math.abs(Math.atan2(dx, -dz) * 180 / Math.PI - 104.7) < 1.5 && Math.abs(Math.hypot(dx, dz) - 105.7) < 4)
})

test('houses, sheds and fences keep off the lanes and off each other', () => {
  const rings = [...lots.map(({ id, ring }) => [id, ring]), ...[...lakeSheds, ...glasshouses].map(({ x, z, ring }) => [`shed ${x}, ${z}`, ring])]
  for (const [name, ring] of rings) for (const p of ring) assert.ok(clear(...p) > .1, `${name} ${clear(...p)}`)
  const corners = (ring) => { const [a, , c] = ring, m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; return ring.map(([x, z]) => [m[0] + (x - m[0]) * .86, m[1] + (z - m[1]) * .86]) }
  for (const [i, [name, ring]] of rings.entries()) for (const [other, against] of rings.slice(i + 1))
    assert.ok(!corners(ring).some((p) => inside(...p, against)) && !corners(against).some((p) => inside(...p, ring)), `${name} and ${other}`)
  for (const [x, z, a, b] of lakeFences) for (let t = 0; t <= 1; t += .05) {
    const p = x + (a - x) * t, q = z + (b - z) * t
    assert.ok(clear(p, q) > .2, [x, z, t])
    assert.ok(!rings.some(([, ring]) => inside(p, q, ring)), [x, z, t])
  }
})

test('poles, trees and stones stand beside the road', () => {
  const poles = [meterPole, timberPair.pole, timberPair.brace, farPole, ...northPoles, ...lanePoles, [nameBoard.x, nameBoard.z]]
  for (const [x, z] of [...poles, ...rubble, ...plotTrees, [willow.x, willow.z]]) assert.ok(clear(x, z) > .1, [x, z, clear(x, z)])
  for (const [x, z] of [...poles, ...plotTrees, ...corridorTrees]) assert.ok(![...lots, ...lakeSheds, ...glasshouses].some(({ ring }) => inside(x, z, ring)), [x, z])
  // No concrete lamps are left on the lanes, or on the highway between the level crossing and the lake.
  const sites = [...roadLampSites(town.roads)]
  assert.deepEqual(sites.filter(([x, z]) => lanes.some(({ line }) => distance(x, z, line) < 6) || (x < 512 && z > 868)), [])
  assert.ok(sites.some(([x, z]) => Math.hypot(x - 543, z - 856) < 2))
  assert.equal(lampPoles.length, 5)
  // The view from the mouth over the meadow to the mint house stays open.
  for (const [x, z] of [...plotTrees, ...corridorTrees]) {
    const dx = x - 319.4, dz = z - 1014.1, away = Math.hypot(dx, dz), turn = Math.atan2(dx, -dz) * 180 / Math.PI
    assert.ok(!(away > 3 && away < 94 && Math.abs(turn - 104.7) < 2.6), [x, z])
  }
})

test('a walker can go along the lanes and to every front door', () => {
  const player = walker(town, {}, true)
  for (const { spot: at, length } of [lanes[0], lanes[1]]) for (let s = 6; s < length - 4; s += 1.5) for (const off of [-1.7, 0, 1.7]) {
    const [x, z] = at(s, off)
    assert.deepEqual(player.start(x, z, 0), { x, z }, `${s.toFixed(1)} ${off}`)
  }
  for (const { id, walls, entry, depth, u } of lots.filter((l) => l.ring[0][1] < 1900)) {
    assert.ok(player.start(...walls[entry].point(u, depth - .12), 0).error, id)
    for (let t = .6; t < 2.4; t += .2) {
      const [x, z] = walls[entry].point(u, depth + t)
      assert.deepEqual(player.start(x, z, 0), { x, z }, `${id} ${t.toFixed(1)}`)
    }
  }
  for (const { x, z } of [...lakeSheds, ...glasshouses].filter((s) => s.z < 1900)) assert.ok(player.start(x, z, 0).error, [x, z])
  const place = places.find((p) => p.id === 'zaozyornaya')
  for (const [x, z] of [place.walk, place.otherWalk.walk]) assert.deepEqual(player.start(x, z, 0), { x, z })
  assert.ok(lakeThings.every((o) => (o.ring ?? o).length === 4 && (o.ring ?? o).flat().every(Number.isFinite)))
})

test('the surveyed trees give way to the plots, not to the wood', () => {
  for (const [x, z] of [[360, 1025], [430, 1110], [455, 1140], [530, 1235], [340, 880], [745, 2050]]) assert.ok(onLakePlots(x, z), [x, z])
  for (const [x, z] of [[340, 1090], [420, 1260], [560, 1100], [470, 1350], [480, 1240], [250, 900], [600, 1960]]) assert.ok(!onLakePlots(x, z), [x, z])
  assert.ok(onLakeFloor(mintHouse.x, mintHouse.z) && onLakeFloor(beds[0][0], beds[0][1]) && !onLakeFloor(360, 1020))
})

test('the lanes are laid once, and everything that is drawn has finite places', () => {
  const strips = [], stones = [], kit = { gravel: 'gravel', footway: 'footway', asphalt: 'asphalt', strip: (...a) => strips.push(a), boulder: (...a) => stones.push(a) }
  assert.equal(zaozyornayaRoad(lane, 'Другая улица', 5.8, kit), false)
  const laid = town.roads.filter(([line, w, , name]) => zaozyornayaRoad(line, name, w, kit))
  assert.equal(laid.length, 5)
  assert.equal(stones.length, rubble.length)
  const seen = [], put = (...points) => { for (const p of points.flat()) if (p?.isVector3) seen.push(p) }
  const batch = { face: (points) => put(points) }, plants = { trees: [], shrubs: [], meadow: [], grass: [] }
  const frame = (x, y, z, a) => {
    const m = new T.Matrix4().makeRotationY(-a).setPosition(x, y, z), local = (...p) => V(...p).applyMatrix4(m)
    const on = (u, h, v) => { const p = local(u, 0, v); return p.setY(H(p.x, p.z) + h) }
    const box = (u, h, v, w, t, d) => { assert.ok([w, t, d].every((n) => n > 0)); put(local(u, h, v)) }
    return { local, on, box, laid: box, lamp: (a, b) => put(local(...a), local(...b)) }
  }
  class Batch { face(points) { put(points) } finish() { return { material: { userData: {} } } } }
  zaozyornayaStreet({
    Batch,
    H, V, frame, rod: put, cable: put, solid: batch, tops: batch, petals: { face: (points) => put(points.map((p) => V(...p))) }, strip: (...a) => strips.push(a), gravel: 'gravel', plants,
    garageBatches: { boards: batch, cover: (...points) => put(points.slice(0, 3)) }, roadLookup: { blocked: (x, z, _, margin = 0) => clear(x, z) < margin },
  })
  assert.ok(seen.length > 5000 && seen.every((p) => [p.x, p.y, p.z].every(Number.isFinite)))
  assert.ok(strips.every(([, points]) => points.flat().every(Number.isFinite)))
  assert.ok(plants.trees.length > 380 && plants.trees.length < 640 && plants.meadow.length / 4 < 10500 && plants.shrubs.length / 8 < 1700, [plants.trees.length, plants.meadow.length / 4, plants.shrubs.length / 8])
  for (const [x, z] of plants.trees) assert.ok(clear(x, z) > .1, [x, z, clear(x, z)])
  assert.ok(Object.values(plants).flat(4).every(Number.isFinite))
  for (let i = 0; i < plants.meadow.length; i += 4) assert.ok(clear(plants.meadow[i], plants.meadow[i + 2]) > -.2)
  assert.ok(corridorTrees.every(([x, z]) => Math.abs(corridor.along(x, z)[1]) > 6))
})

test('the mint porch closes against the burgundy roof and its sides interrupt the gutter', () => {
  const lot = lots.find(({ id }) => id === mintId)
  const sheets = [], drains = []
  class Batch {
    face(points, colour) { if (colour === lot.paint) sheets.push(points) }
    finish() { return { material: new T.MeshLambertMaterial() } }
  }
  const frame = (x, y, z, a) => {
    const m = new T.Matrix4().makeRotationY(-a).setPosition(x, y, z)
    return { local: (...p) => V(...p).applyMatrix4(m) }
  }
  const face = lot.walls[lot.entry]
  const over = (p) => {
    const dx = p.x - face.x, dz = p.z - face.z
    return [dx * Math.cos(face.angle) + dz * Math.sin(face.angle), dz * Math.cos(face.angle) - dx * Math.sin(face.angle)]
  }
  upperHouses({
    data: { buildings: town.buildings.filter(([id]) => lakeHouses.has(id)) },
    Batch, H, frame, surface: () => new T.Texture(), assets: {}, tops: {}, contacts: { face() {} },
    glazing: { face() {} }, parts: { at: () => () => {} }, atlas: { uv() {}, ids: new Set() }, steps: { add() {} },
    rod(a, b, radius) {
      if (radius === .074 && Math.abs(over(a)[1] - .485) < .001) drains.push([over(a)[0], over(b)[0]])
    },
  })
  const [porch, lap] = sheets.filter(([p]) => mintHouse.contains(p.x, p.z, 2))
  assert.deepEqual(lap.slice(0, 2), [porch[3], porch[2]])
  const y = lot.ring.map(p => H(...p)).sort((a, b) => a - b)
  const eave = Math.max((y[1] + y[2]) / 2 + .565, y[3] + .16) + lot.eave
  for (const p of lap.slice(2)) {
    const d = over(p)[1]
    assert.ok(d < 0 && Math.abs(p.y - (eave - d * lot.rise * 2 / mintHouse.d)) < .001)
  }
  assert.equal(drains.length, 2)
  assert.ok(drains[0][1] <= lot.l && drains[1][0] >= lot.r)
})
