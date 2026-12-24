import assert from 'node:assert/strict'
import test from 'node:test'
import { pathNetwork, junctionSurface } from '../src/pathJunctions.js'
import { pavementLevels, paving, roadSections } from '../src/paving.js'
import { roadCorners, trimCorners } from '../src/roadCorners.js'
import { wornEdges } from '../src/wornEdges.js'

const H = () => 10
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`)
const batch = () => ({ vertices: [], uv: [], colours: [], index: [] })
const grey = { r: .2, g: .2, b: .2 }
function network(lines, wooded) {
  const paths = pathNetwork(wooded)
  for (const [line, width, surface, tone] of lines) paths.add(roadSections(line, width / 2), width, .07, surface, tone)
  return paths
}
// The texture row that the junction shader reads for each arm.
function armRows(joins) {
  let shader
  class Batch {
    constructor() { Object.assign(this, batch()) }
    finish() {
      const material = { userData: {} }
      shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
      queueMicrotask(() => material.onBeforeCompile(shader))
      return { material }
    }
  }
  junctionSurface(joins, { H, Batch, assets: {} })
  return Promise.resolve().then(() => {
    const { data, width } = shader.uniforms.arms.value.image
    return joins.map((join, i) => Array.from({ length: data[i * width * 4] }, (_, j) => [...data.slice((i * width + 2 + 2 * j) * 4, (i * width + 4 + 2 * j) * 4)]))
  })
}

test('gravel stays under the asphalt it meets, whichever is laid first', () => {
  const road = [[0, 0], [60, 0]], lane = [[30, 0], [30, 40]]
  for (const dy of [.07, .072, .066]) {
    let level = pavementLevels()
    const asphalt = level(road, 6, .07, 'hard')
    assert.ok(level(lane, 4, dy, 'soft') < asphalt)
    level = pavementLevels()
    const gravel = level(lane, 4, dy, 'soft')
    assert.ok(level(road, 6, .07, 'hard') > gravel)
  }
  const level = pavementLevels()
  level(road, 6, .07, 'hard')
  near(level([[400, 0], [440, 0]], 4, .072, 'soft'), .072, .001) // too far away to matter
})

test('the corners of two asphalt streets touch both edges', () => {
  const { nodes } = network([[[[0, 0], [0, 40]], 6, 'asphalt'], [[[-40, 0], [0, 0], [40, 0]], 6, 'asphalt']])
  const corners = roadCorners(nodes.values())
  assert.equal(corners.length, 1)
  const [{ arcs, core }] = corners
  assert.equal(arcs.length, 2, 'none on the straight side')
  for (const { x, z, r } of arcs) {
    near(Math.abs(x), 3 + r)
    near(z, 3 + r)
    assert.ok(r > 2 && core > z)
  }
  const plants = { shrubs: [], grass: [3.3, 0, 3.3, .3, 20, 0, 20, .3, 0, 0, -6, .3] }
  trimCorners(corners, plants)
  assert.deepEqual(plants.grass, [20, 0, 20, .3, 0, 0, -6, .3])
})

test('a yard that already fills the corner is left alone', () => {
  const { nodes } = network([[[[0, 0], [0, 40]], 6, 'asphalt'], [[[0, 0], [40, 0]], 6, 'asphalt']])
  assert.equal(roadCorners(nodes.values())[0].arcs.length, 1)
  assert.equal(roadCorners(nodes.values(), () => true).length, 0)
})

test('a lane that stops at a road finds it without sharing its point', async () => {
  const lines = [[[[-40, 0], [40, 0]], 6, 'asphalt'], [[[3, 1], [3, 40]], 4, 'gravel']]
  const joins = network(lines).junctions()
  assert.equal(joins.length, 1)
  assert.deepEqual([joins[0].x, joins[0].z], [3, 1])
  assert.equal(joins[0].arms.filter(arm => arm.past).length, 2)
  const [arms] = await armRows(joins)
  assert.deepEqual(arms.map(arm => arm[7] < 0), [true, true, false], 'the road is cut out before the lane is drawn')
  lines[1][0][0] = [3, 9]
  assert.deepEqual(network(lines).junctions(), [], 'too short to reach it')
})

test('an asphalt lane that ends on gravel is broken back, and a through road is not', async () => {
  const end = network([[[[0, 0], [0, 40]], 5, 'asphalt'], [[[-40, 0], [0, 0], [40, 0]], 5, 'gravel']]).junctions()
  const through = network([[[[0, 0], [0, 40]], 5, 'gravel'], [[[-40, 0], [0, 0], [40, 0]], 5, 'asphalt']]).junctions()
  const [[stub]] = await armRows(end)
  assert.ok(stub[7] < -2)
  const [road] = await armRows(through)
  assert.deepEqual(road.map(arm => arm[7]).slice(0, 2), [-1, -1])
})

test('a path under a forecourt leaves no mark on it', () => {
  const paths = network([[[[0, 0], [0, 20]], 1.35, 'foot'], [[[-40, 0], [0, 0], [40, 0]], 6, 'asphalt']])
  assert.equal(paths.junctions(() => false).length, 1)
  assert.equal(paths.junctions(() => true).length, 0)
})

test('forest paths and quarry roads keep their own colour at a join', async () => {
  const lines = [[[[0, 0], [0, 40]], 1.35, 'foot'], [[[-40, 0], [0, 0], [40, 0]], 4, 'gravel']]
  const earth = async (...from) => (await armRows(network(...from).junctions()))[0].map(arm => arm.slice(4, 7))
  const [path, gravel] = await earth(lines)
  const [shaded] = await earth(lines, () => true)
  assert.ok(shaded.every((c, i) => c < .7 * path[i]))
  lines[1][3] = 0xdee4f8
  const [, granite] = await earth(lines)
  assert.ok(gravel[2] / gravel[0] < .75 && granite[2] / granite[0] > .85)
})

test('only the open sides of a yard are worn', () => {
  const edges = wornEdges([['house', [[-1, -9], [11, -9], [11, -.1], [-1, -.1]]]])
  const asphalt = batch(), gravel = batch()
  edges.collect(asphalt, H, 'asphalt')
  edges.collect(gravel, H, 'gravel')
  paving(asphalt, [[0, 0], [10, 0], [10, 10], [0, 10]], .07, grey, H) // the house stands along the north
  paving(asphalt, [[10, 0], [20, 0], [20, 10], [10, 10]], .07, grey, H) // more of the same to the east
  paving(gravel, [[0, 10], [10, 10], [10, 20], [0, 20]], .066, grey, H) // gravel to the south
  edges.trace()
  const middle = edges.outline.map(({ x, z, dx, dz, style }) => [x + dx / 2, z + dz / 2, style])
  const at = (x, z) => middle.find(([a, b]) => Math.hypot(a - x, b - z) < .6)?.[2]
  assert.equal(at(0, 5), 2, 'grass')
  assert.equal(at(5, 0), undefined, 'wall')
  assert.equal(at(10, 5), undefined, 'the same asphalt')
  assert.equal(at(5, 10), 1, 'a dusty joint with the gravel')
  assert.ok(edges.paved(15, 5) && !edges.paved(5, 15) && !edges.paved(5, 40))
})

test('a lane that stops in the grass gets a ragged end, and one that runs on does not', () => {
  const edges = wornEdges(), asphalt = batch()
  edges.collect(asphalt, H, 'asphalt')
  paving(asphalt, [[40, -5], [50, -5], [50, 5], [40, 5]], .07, grey, H)
  const line = roadSections([[0, 0], [42, 0]], 2)
  edges.strip(line, 4, .07, 'asphalt')
  edges.ends(network([[[[0, 0], [42, 0]], 4, 'asphalt']]).nodes.values())
  assert.equal(edges.outline.length, 1)
  const [{ x, z, dx, dz, style }] = edges.outline
  assert.equal(style, 3)
  near(x + dx / 2, 0)
  near(z + dz / 2, 0)
  near(Math.hypot(dx, dz), 4)
})
