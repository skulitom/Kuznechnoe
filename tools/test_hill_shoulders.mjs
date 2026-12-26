import assert from 'node:assert/strict'
import test from 'node:test'
import { readHeights, readTown } from './townData.mjs'
import { toLine } from '../src/highway.js'
import { highwayMetalwork } from '../src/pineRoad.js'
import { gradePineRoad, pineRoad, railPosts } from '../src/pineRoadPlan.js'
import { sampler } from '../src/paving.js'
import { stoneLayby, stoneTread } from '../src/southRoad.js'
import { cobbles, layby, southGrowth, southRoad } from '../src/southRoadPlan.js'

const town = readTown()
const raw = readHeights()
gradePineRoad(raw)
const H = sampler(raw)

test('the pull-off tapers back into the shoulder and stays clear of the trees and bushes', () => {
  const road = southRoad(town), edge = stoneLayby(road)
  const widths = edge.map(p => road.along(...p)[1] + layby.width / 2)
  assert.ok(widths[0] < 4.7 && widths.at(-1) < 4.7)
  assert.ok(Math.abs(Math.max(...widths) - (layby.off + layby.width / 2)) < .01)
  const { trees, bushes } = southGrowth(town)
  for (const [x, z] of [...trees, ...bushes]) assert.ok(toLine(edge, x, z) > layby.width / 2 + .25)
})

test('the six staggered rows beside the town stone lie on the gravel bed', () => {
  const stones = []
  let bed
  stoneTread({
    boulder: (...args) => stones.push(args),
    strip: (_, points, width) => { bed = { points, width } },
  }, () => .5)
  assert.deepEqual(bed.points, cobbles)
  assert.equal(stones.length, 150)
  for (const [x, z] of stones) assert.ok(toLine(bed.points, x, z) < bed.width / 2)
  for (let k = 0; k < stones.length; k += 6) {
    const [x, z] = stones[k], [a, b] = stones[k + 5]
    assert.ok(Math.hypot(x - a, z - b) > 1)
  }
})

test('the two returns share their mitres and the two steel folds face the traffic', () => {
  const road = pineRoad(town.roads), posts = railPosts(road)
  const caps = [], rail = [], bolts = []
  highwayMetalwork(road, {
    H,
    art: { face(points, tint, uv) {
      assert.ok(uv.every(v => v >= 0 && v <= 1))
      if (points.every(p => p.y === points[0].y)) caps.push(points)
    } },
    solid: { face(points) { rail.push(points) } },
    rod(a, b, radius) { if (radius === .019) bolts.push([a, b]) },
  }, () => .5)
  assert.equal(caps.length, 33)
  for (let i = 1; i < caps.length; i++) {
    for (const [a, b] of [[caps[i - 1][1], caps[i][0]], [caps[i - 1][2], caps[i][3]]])
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < .001 && Math.abs(a.y - b.y) < .1)
  }
  assert.equal(bolts.length, posts.length)
  const ribs = rail.filter(([a, , , b]) => Math.abs(toLine(posts, a.x, a.z) - .095) < .001 &&
    Math.abs(toLine(posts, b.x, b.z) - .095) < .001)
  assert.equal(ribs.length, 2 * (posts.length - 1))
  for (const [a] of ribs) assert.ok(toLine(road.line, a.x, a.z) < 4.52)
})
