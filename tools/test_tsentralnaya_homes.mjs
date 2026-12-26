import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  beds, blocks, bushes, byMiddleStreet, canopy, dirtLane, fences, heaps, homeCars, homes, isMiddleHome, kerbs, lanes, manholes, middleObstacles, middleStreet, onMiddleFloor, onMiddlePlots, pavedLane, pillars,
  planks, sheds, solids, street, tarpaulins, thicket, trees, tyres, unfinished, wickets, wings,
} from '../src/tsentralnayaHomesPlan.js'
import { middlePaving, middleRoad, tsentralnayaHomes } from '../src/tsentralnayaHomes.js'
import { powerPoles, sheds as oldSheds } from '../src/centralPlan.js'
import { parked } from '../src/eastLayout.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { cornerPlot, onCorner } from '../src/tsentralnayaPlan.js'
import { plotTrees, plots } from '../src/upperPlots.js'
import { walker } from '../src/walk.js'

const { abs, ceil, cos, hypot, max, min, sin } = Math
const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), file = read('height.bin')
const H = sampler(new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)))
const roads = roadIndex(town.roads), V = (x, y, z) => new T.Vector3(x, y, z)
const spread = (line, step) => line.slice(1).flatMap(([c, d], i) => {
  const [a, b] = line[i], n = max(1, ceil(hypot(c - a, d - b) / step))
  return Array.from({ length: n + 1 }, (_, j) => [a + (c - a) * j / n, b + (d - b) * j / n])
})
const spot = (x, z) => street.along(x, z).slice(0, 2).map((v) => v.toFixed(1)).join(' / ')

test('the plan follows the mapped street, lanes and houses', () => {
  const has = (line) => town.roads.some(([points]) => { const i = points.findIndex(([x, z]) => x === line[0][0] && z === line[0][1]); return i >= 0 && line.every((p, k) => points[i + k]?.[0] === p[0] && points[i + k]?.[1] === p[1]) })
  for (const line of [middleStreet, pavedLane, dirtLane]) assert.ok(has(line), String(line[0]))
  const ids = [223392939, 223392941, 223392946, 223392958, 223392966]
  for (const id of ids) {
    const ring = town.buildings.find((b) => b[0] === id)[1], x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length
    // No. 5 and No. 9 each consist of two parts. One of them stands where the map puts the house.
    assert.ok(isMiddleHome(id) && Object.values(homes).some((h) => h.contains(x, z, 2)), String(id))
    // The plain model of the same house is gone, together with its place in the older list.
    assert.ok(!plots.has?.(id) && !(plots instanceof Array && plots.some((p) => p[0] === id)), String(id))
  }
  assert.ok(!isMiddleHome(223392961) && !isMiddleHome(1))
  assert.ok(Object.values(homes).every((h) => h.rise > 1 && h.eave > 2) && wings.every((w) => homes[w.of] && w.to > w.from && w.high > w.low))
})

test('houses, sheds, trees and fences leave the roads and each other free', () => {
  for (const [i, a] of solids.entries()) {
    assert.ok(!a.ring.some((p) => roads.blocked(...p, null, .05)), `solid ${i} at ${spot(a.x, a.z)}`)
    for (const [x, z] of [...trees, ...thicket, ...powerPoles]) assert.ok(!a.contains(x, z, .15), `solid ${i} and ${spot(x, z)}`)
    for (const [x, z] of oldSheds) assert.ok(!a.contains(x, z, 2), `solid ${i} and an older garage at ${spot(x, z)}`)
  }
  for (const [x, z, h, k] of [...trees, ...thicket]) assert.ok(h > 2.5 && h < 20 && Number.isInteger(k) && k >= -4 && k <= 3 && !roads.blocked(x, z, null, .4), `tree ${spot(x, z)}`)
  for (const [x, z] of trees) assert.ok(byMiddleStreet(x, z) && !cornerPlot(x, z), `tree ${spot(x, z)}`)
  for (const [x, z] of thicket) assert.ok(!onCorner(x, z, .3) && !oldSheds.some(([a, b]) => hypot(x - a, z - b) < 2.9), `birch ${spot(x, z)}`)
  for (const [x, z] of plotTrees) assert.ok(!byMiddleStreet(x, z) && !onMiddleFloor(x, z, .3), `an older tree at ${spot(x, z)}`)
  for (const [x, z] of [...tyres, ...heaps, ...tarpaulins, ...pillars, ...manholes, ...planks, ...beds, ...kerbs.flat()]) assert.ok(!roads.blocked(x, z, null, .05), `thing ${spot(x, z)}`)
  for (const { points } of fences) for (const [x, z] of spread(points, .5)) assert.ok(!roads.blocked(x, z, null, .15), `fence ${spot(x, z)}`)
  for (const [x, z] of powerPoles.slice(3, 10)) assert.ok(!roads.blocked(x, z, null, .1), `pole ${spot(x, z)}`)
  for (const [x, z] of homeCars) assert.ok(parked.some((c) => c[0] === x && c[1] === z) && !solids.some((s) => s.contains(x, z, 1)), `car ${spot(x, z)}`)
})

test('the zones cover the gardens and nothing beyond the street', () => {
  for (const h of Object.values(homes)) assert.ok(onMiddleFloor(h.x, h.z) && onMiddlePlots(h.x, h.z), spot(h.x, h.z))
  for (const [x, z] of [[0, 0], [15.7, -215.1], [-151.4, -437.1], [900, 400], [-60, -120]]) assert.ok(!onMiddleFloor(x, z) && !onMiddlePlots(x, z) && !byMiddleStreet(x, z), [x, z])
  for (const [x, z] of spread(middleStreet, 2)) assert.ok(!onMiddleFloor(x, z), spot(x, z))
  assert.ok(bushes.every(([x, z, h]) => h > .4 && h < 4 && Number.isFinite(x + z)))
})

test('walls and fences stop walkers, and the street and both lanes stay open', () => {
  const player = walker(town, { heightAt: H })
  for (const s of [...Object.values(homes), ...sheds, ...blocks]) assert.ok(player.start(s.x, s.z, 0).error, spot(s.x, s.z))
  for (const [x, z] of pillars) assert.ok(player.start(x, z, 0).error, spot(x, z))
  for (const [x, z] of spread(middleStreet, 3)) if (street.along(x, z)[0] < 350) assert.ok(!player.start(x, z, 0).error, spot(x, z))
  for (const lane of [lanes.paved, lanes.dirt]) for (let s = 1; s < lane.length - 1; s += 3) { const [x, z] = lane.spot(s); assert.ok(!player.start(x, z, 0).error, spot(x, z)) }
  assert.ok(middleObstacles().every((o) => (o.ring ?? o).flat().every(Number.isFinite)))
  assert.ok(wickets.length >= 3 && unfinished.contains(unfinished.x, unfinished.z))
})

test('the street is smooth and narrow, and the lane to the gardens is dusty', () => {
  const laid = [], strip = (batch, line, width) => laid.push([batch, width])
  const kit = { strip, northRoad: 'tar', gravel: 'gravel' }
  assert.ok(middlePaving(middleStreet, kit) && middleRoad(pavedLane, kit) && middleRoad(dirtLane, kit))
  assert.deepEqual(laid.map(([batch]) => batch), ['gravel', 'tar', 'gravel', 'tar', 'gravel'])
  assert.ok(laid.filter(([batch]) => batch === 'tar').every(([, w]) => w >= 3.5 && w <= 4.5))
  assert.ok(!middleRoad(middleStreet, kit) && !middleRoad([[0, 0], [1, 1]], kit) && !middlePaving([[0, 0], [1, 1]], kit))
})

test('the drawing uses its own numbers and stays within a small budget', () => {
  const draw = () => {
    const count = {}, batch = (name) => ({ vertices: [], face(points, colour, uv, index) { count[name] = (count[name] ?? 0) + (index?.length ?? 6) / 3; for (const p of points) { const q = p.isVector3 ? [p.x, p.y, p.z] : p; assert.ok(q.every(Number.isFinite), name) } this.vertices.push(...points) }, finish() { return { geometry: { setAttribute() {} }, material: { userData: {} } } } })
    const gates = blocks.flatMap(b => b.doors.map(([u, width, height]) => ({ at: b.point(u, b.d / 2 + .03), width, height, boxes: [] })))
    const frame = (x, y, z, a) => {
      const local = (u, h, w) => V(x + u * cos(a) - w * sin(a), y + h, z + u * sin(a) + w * cos(a))
      const on = (u, h, w) => { const p = local(u, 0, w); return p.setY(H(p.x, p.z) + h) }
      const gate = gates.find(({ at }) => hypot(at[0] - x, at[1] - z) < .001)
      const box = (...n) => {
        assert.ok(n.slice(0, 6).every(Number.isFinite))
        count.box = (count.box ?? 0) + 1
        if (gate) gate.boxes.push({ centre: local(...n), size: n.slice(3, 6) })
      }
      return { local, on, box, laid: box, lamp() {}, flood() {} }
    }
    const posts = [], logs = []
    const line = (name) => (a, b, radius) => {
      assert.ok([a.x, a.y, a.z, b.x, b.y, b.z].every(Number.isFinite), name)
      count[name] = (count[name] ?? 0) + 1
      if (!canopy.contains(a.x, a.z, .01)) return
      if (b.y - a.y > 1.6) posts.push([a, b])
      if (radius === .107) logs.push([a, b])
    }
    const plants = Object.fromEntries(['trees', 'shrubs', 'meadow', 'grass', 'flowers'].map((k) => [k, []])), petals = batch('petals')
    const boards = batch('boards'), stone = batch('stone'), metal = batch('metal')
    class Batch { constructor() { Object.assign(this, batch('own')) } }
    const garageBatches = { boards, stone, metal, cover(...p) { assert.ok(p.slice(0, 3).every((q) => Number.isFinite(q.x + q.y + q.z))); count.cover = (count.cover ?? 0) + 1 } }
    const surface = () => ({ clone() { return this }, repeat: { set() {} }, offset: { set() {} } })
    tsentralnayaHomes({ H, V, frame, rod: line('rod'), cable: line('cable'), solid: batch('solid'), tops: batch('tops'), gravel: batch('gravel'), strip() {}, plants, petals, garageBatches, roadLookup: roads, Batch, surface, scene: { add() {} } })
    assert.equal(posts.length, 6)
    for (const [a, b] of posts) {
      assert.ok(a.y < H(a.x, a.z))
      assert.ok(b.y >= H(b.x, b.z) + canopy.low)
    }
    assert.equal(logs.length, 36)
    assert.ok(logs.every(([a, b]) => a.y === b.y && a.y - H(a.x, a.z) > .1 && b.y - H(b.x, b.z) > .1))
    for (const { boxes, width, height } of gates) {
      const sill = boxes.find(({ size }) => abs(size[0] - width - .21) < .001)
      const { centre, size } = boxes.find(({ size }) => size[1] > height)
      assert.ok(abs(sill.centre.y + sill.size[1] / 2 - (centre.y - height / 2)) < .001)
      assert.ok(centre.y - size[1] / 2 - H(centre.x, centre.z) < .5, 'doorway floats above its lane')
      assert.equal(boxes.filter(({ size }) => size[0] > width / 3 && size[0] < width / 2).length, 4, 'two battens per leaf')
    }
    return { count, plants }
  }
  const one = draw(), two = draw()
  assert.deepEqual(one, two)
  assert.equal(one.plants.trees.length, trees.length + thicket.length)
  assert.ok(one.count.box < 2600 && one.count.rod < 1600 && one.count.boards < 9000 && one.count.metal < 6000, JSON.stringify(one.count))
  assert.ok(one.plants.meadow.length / 4 > 2500 && one.plants.meadow.length / 4 < 9500, String(one.plants.meadow.length / 4))
  assert.ok(one.plants.shrubs.length / 8 < 380, String(one.plants.shrubs.length / 8))
})
