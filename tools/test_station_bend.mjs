import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { sampler } from '../src/paving.js'
import { readHeights, readTown } from './townData.mjs'
import { roadIndex } from '../src/roads.js'
import { roadLampSites } from '../src/lampPosts.js'
import { localFloor } from '../src/novostroyekPlan.js'
import { shelter } from '../src/townEntrance.js'
import { bendWear, crackRuns, kerbs, stoneFinish } from '../src/bendRoad.js'
import { bendCourse, bendLength, bendPosition, bendSpot, cracks, crazed, edgeLine, holes, inDitch, inPathMouth, onShoulder, platformEnd, shoulderEdge } from '../src/bendRoadPlan.js'
import { bendClearing, bendLamp, bendLift, bendPriority, bendTrees, onBendPaving, platformHeight, railStop, returnSign, sidewalks, stopSign } from '../src/railBendPlan.js'

const H = sampler(readHeights())
const town = readTown()
const near = (a, b, by, note) => assert.ok(Math.abs(a - b) < by, `${note}: ${a} instead of ${b}`)

test('the bend follows the middle line, the edge line and the kerbs measured in the street views', () => {
  for (const [x, z] of [[837, 743.6], [821.4, 750], [814.1, 752.6], [808, 754.5], [802.9, 756], [795.2, 757.2], [789.5, 757.4], [768.1, 755.7]])
    near(bendPosition(x, z)[1], 0, .32, 'middle at ' + x)
  for (const [x, z] of [[816.2, 755.4], [811.3, 757.2], [804.1, 759.2], [797.5, 760.3], [791.3, 760.5]])
    near(bendPosition(x, z)[1], edgeLine, .28, 'edge line at ' + x)
  for (const [x, z] of [[837.6, 739.1], [818, 747.1], [806.7, 751.1], [802.2, 752.2], [792, 753.3], [773.5, 752.2]]) {
    const [s, d] = bendPosition(x, z)
    near(kerbs(s)[0], d, .3, 'town kerb at ' + x)
  }
  for (const [x, z] of [[805.5, 762.7], [801.2, 763.1], [794.8, 764.2], [788.2, 764.1], [780.2, 762.5]]) {
    const [s, d] = bendPosition(x, z)
    near(kerbs(s)[1], d, .3, 'platform kerb at ' + x)
  }
  for (let s = 1; s < bendLength; s += 3.7) for (const d of [-6, -2, 0, 3.4, 8]) {
    const [a, b] = bendPosition(...bendSpot(s, d))
    near(a, s, .12, 'distance')
    near(b, d, .03, 'offset')
  }
  // Short steps and small turns, or the lines would show corners.
  for (let i = 1; i < bendCourse.length; i++) {
    const a = bendCourse[i - 1], b = bendCourse[i]
    assert.ok(b.s > a.s && b.s - a.s < 1.4 && Math.asin(Math.abs(a.dx * b.dz - a.dz * b.dx)) < .04, 'corner at ' + b.s)
  }
})

test('the pavement runs on up the hill and the bus platform ends in bare earth', () => {
  const floor = (x, z) => localFloor(x, z, H(x, z)) - H(x, z)
  for (const [x, z] of [[789.5, 752.2], [811, 748.4], [824, 743.4], [846, 733.2], [857, 726.2]]) near(floor(x, z), platformHeight, .001, 'pavement at ' + x)
  near(floor(806.6, 763.8), platformHeight, .001, 'platform')
  for (const [x, z] of [[808.4, 763], [812, 760], [824, 755], [840, 747.6]]) {
    assert.equal(floor(x, z), 0)
    assert.ok(onShoulder(x, z), 'earth at ' + x)
    assert.ok(onBendPaving(x, z, 0) && !onShoulder(...bendSpot(bendPosition(x, z)[0], shoulderEdge(bendPosition(x, z)[0]) + .3)))
  }
  assert.ok(!onShoulder(...bendSpot(platformEnd - 6, 8)))
  assert.ok(inPathMouth(803, 767.6) && !inPathMouth(803, 763.6) && inDitch(...bendSpot(20, -6.9)) && !inDitch(...bendSpot(20, -5)))
  // Neighbouring pieces share their corners.
  for (let i = 1; i < sidewalks.length; i++) if (!sidewalks[i].start) assert.deepEqual(sidewalks[i].a, sidewalks[i - 1].b)
})

test('sand lies along the kerbs and over the shoulder but not in the lanes, and the ends fade out', () => {
  const data = bendWear(), wide = 1024, high = data.length / 4 / wide
  const at = (s, d) => { const i = Math.min(wide - 1, Math.floor(s / bendLength * wide)), j = Math.floor((d + 6) / 16 * high), k = 4 * (j * wide + i); return [...data.subarray(k, k + 4)] }
  for (let s = 6; s < 105; s += 2.3) {
    for (const d of [-1.7, 1.7]) assert.ok(at(s, d)[1] < 60, 'sand in a lane at ' + s)
    assert.ok(at(s, kerbs(s)[0] + .1)[1] > 128, 'no sand by the kerb at ' + s)
    assert.ok(at(s, 1.7)[3] === 255)
    if (s > 48) assert.ok((s > 96 || at(s, shoulderEdge(s) - .4)[1] > 200) && at(s, shoulderEdge(s) + 1)[3] < 10, 'shoulder at ' + s)
    else if (s < platformEnd) assert.ok(at(s, kerbs(s)[1] - .1)[1] > 128)
  }
  // It only narrows on the way up.
  for (let s = platformEnd; s < bendLength; s++) assert.ok(shoulderEdge(s + 1) <= shoulderEdge(s))
  assert.ok(at(.1, 0)[3] < 10 && at(bendLength - .1, 0)[3] < 10)
  for (const [s, d] of holes) assert.ok(at(s, d)[2] > 150, 'hole at ' + s)
  const runs = crackRuns()
  assert.ok(runs.length > cracks.length + 60)
  let net = 0
  for (const run of runs) for (const [s, d, half] of run) {
    assert.ok(s > -1 && s < bendLength && Math.abs(d) < 6 && half > 0 && half < .09)
    if (s > crazed.from && s < crazed.to && d > 0 && d < 1) net++
  }
  assert.ok(net > 200)
  // Two white stones, then a dark one, along the platform. The town side has lost most of its paint.
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => stoneFinish(1, i, 800)), [1, 0, 0, 1, 0, 0])
  assert.equal(stoneFinish(1, 0, 762), 3)
  assert.ok([...Array(12).keys()].filter((i) => stoneFinish(-1, i, 800) === 2).length >= 6)
})

test('one old lamp and one two-sided sign stand at the platform, clear of the road', () => {
  const lamps = [...roadLampSites(town.roads)].filter(([x, z]) => x > 762 && x < 872 && z > 700 && z < 776)
  assert.deepEqual(lamps, [[...bendLamp, true]])
  assert.ok(!onBendPaving(bendLamp[0], bendLamp[1], .09))
  assert.equal(bendLift(returnSign.x, returnSign.z), platformHeight)
  assert.ok(Math.hypot(returnSign.x - bendLamp[0], returnSign.z - bendLamp[1]) > 3)
  const faces = []
  const frame = (x, y, z, a) => ({ box() {}, local: (u, v, w) => new T.Vector3(x + Math.cos(a) * u - Math.sin(a) * w, y + v, z + Math.sin(a) * u + Math.cos(a) * w) })
  class Batch { face(points) { faces.push(points) } finish() {} }
  shelter({ frame, H, Batch, rod() {}, solid: { face() {} }, tops: { face() {} }, scene: null, surface: () => null }, railStop, [stopSign, returnSign])
  assert.equal(faces.length, 3)
  const normal = ([a, b, c]) => b.clone().sub(a).cross(c.clone().sub(a)).normalize()
  near(normal(faces[1]).x, 1, .01, 'front faces up the road')
  near(normal(faces[2]).x, -1, .01, 'back faces the station')
  const roads = roadIndex(town.roads)
  assert.ok(!roads.blocked(bendPriority.x, bendPriority.z, null, .5))
})

test('the bus signs share one picture per stop name in each town', () => {
  const signs = []
  let paints = 0
  class Batch { face() {} finish(scene, map) { signs.push(map) } }
  const frame = () => ({ box() {}, local: (x, y, z) => new T.Vector3(x, y, z) })
  const town = { frame, H, Batch, rod() {}, solid: { face() {} }, tops: { face() {} },
    scene: new T.Scene(), surface: () => ({ id: ++paints }) }
  const sign = (name, galvanized = false) =>
    shelter(town, railStop, [stopSign], platformHeight, name, 0, galvanized)
  sign('Кузнечное')
  sign('Ровное')
  sign('Кузнечное', true)
  town.scene = new T.Scene()
  sign('Кузнечное')
  assert.equal(paints, 3)
  assert.equal(signs[0], signs[2])
  assert.notEqual(signs[0], signs[1])
  assert.notEqual(signs[0], signs[3])
})

test('the trees by the bend stand clear of the road, the pavement and the way to the rest house', () => {
  const roads = roadIndex(town.roads)
  for (const [x, z, h, r, form] of bendTrees) {
    assert.ok(h > 7 && h < 14 && r < .2 && form.lime === 0)
    assert.ok(!onBendPaving(x, z, .6) && !roads.blocked(x, z, null, .8), 'tree at ' + [x, z])
  }
  // Mapped forest trees keep off the new pavement and the shoulder.
  for (const [s, d] of [[60, -5], [80, 5.2], [98, -5], [50, 7]]) assert.ok(bendClearing(...bendSpot(s, d)))
  assert.ok(!bendClearing(...bendSpot(70, 14)))
})
