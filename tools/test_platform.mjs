import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { commuterInterior } from '../src/commuterInterior.js'
import { fittings } from '../src/coachFittings.js'
import { hangLamp } from '../src/lampPosts.js'
import { platformLighting } from '../src/platform.js'
import { snowBanks, showSnowBanks } from '../src/snowBanks.js'
import { batchesFor } from '../src/townBatch.js'
import { coaches, datum, deck, express, lower, nameBoards, platformApron, railPoint,
  stationFloor, stationSurface, wirePosts } from '../src/stationPlan.js'
import { lampField } from '../src/streetLighting.js'
import { stationBoards } from '../src/streets.js'

const noop = () => {}
const surface = () => new T.Texture()

test('the station drifts and the thaw on the hill use ordinary snow in different seasons', () => {
  const scene = new T.Scene(), season = { value: new T.Vector3(), banks: [] }
  const H = () => 10, ctx = { scene, season, H, Batch: batchesFor(H) }
  snowBanks(ctx, [[798, 1089, 1.7, .6, 0, .35]])
  snowBanks(ctx, [[1168, 393, 1.4, .6, 0, .08]], true)
  const [platform, hill] = scene.children.map(mesh => mesh.material)
  for (const snow of [platform, hill]) {
    assert.equal(snow.userData.unpainted, true)
    assert.equal(snow.customProgramCacheKey(), new T.MeshLambertMaterial().customProgramCacheKey())
  }
  for (const [x, y, z] of [[0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
    season.value.set(x, y, z)
    showSnowBanks(season)
    assert.equal(platform.visible, !!z)
    assert.equal(hill.visible, !!x)
  }
})

test('the low platform slopes to the path and tapers at both ends', () => {
  const height = (u, w) => stationFloor(...railPoint(u, w), datum)
  for (let i = 1; i < platformApron.length; i++) {
    const [a, b] = platformApron[i - 1], [c, d] = platformApron[i]
    const u = (a + c) / 2, edge = (b + d) / 2
    assert.equal(height(u, edge - .01), datum)
    let last = height(u, -2)
    assert.equal(last, datum + lower)
    for (let w = -2.07; w > edge; w -= .1) {
      const next = height(u, w)
      assert.ok(last > next && last - next < .012)
      last = next
    }
  }
  assert.ok(height(74, -6.57) - datum < .04)
  assert.equal(stationSurface(105, -2.1), 0)
})

test('the overhead line poles illuminate the waiting area in the town lamp field', () => {
  const lamps = []
  function local(u, h, w) {
    const [x, z] = railPoint(u, w)
    return new T.Vector3(x, datum + h, z)
  }
  const lamp = (a, b, size) => hangLamp(lamps, noop, local(...a), local(...b), size)
  platformLighting({ local, box: noop, lamp }, noop, noop)
  assert.equal(lamps.length, wirePosts.length)
  const { map, box } = lampField(lamps)
  for (const [u] of wirePosts) {
    const [x, z] = railPoint(u, 0)
    const i = Math.floor(x - box.x) + map.image.width * Math.floor(z - box.y)
    assert.ok(map.image.data[2 * i] > 50)
    assert.ok(map.image.data[2 * i + 1] > (datum + deck + 16) * 2)
  }
})

test('both sides of both kinds of sign read outwards in one draw', () => {
  const panels = []
  let batches = 0
  class Batch {
    face([a, b, c], colour, uv) {
      assert.ok(uv[2] > uv[0] && uv[5] > uv[1])
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      panels.push({ normal, uv })
    }
    finish(scene, atlas, options) {
      batches++
      assert.equal(options.side, T.FrontSide)
      return new T.Mesh()
    }
  }
  const frame = () => ({ box: noop, local: (...coords) => new T.Vector3(...coords) })
  stationBoards({ Batch, frame, rod: noop, surface, tops: { face: noop } })
  assert.equal(batches, 1)
  assert.equal(panels.length, nameBoards.length * 4)
  for (let i = 0; i < panels.length; i += 2) {
    assert.deepEqual(panels[i].uv, panels[i + 1].uv)
    assert.ok(panels[i].normal.dot(panels[i + 1].normal) < -.999)
    assert.ok((i % 4 ? panels[i].normal.x : panels[i].normal.z) < -.999)
  }
  assert.notDeepEqual(panels[0].uv, panels[2].uv)
})

test('coach fittings retain their instances with distance and zoom, still doors skip uploads', () => {
  class Batch {
    face() {}
    finish() { return new T.Mesh() }
  }
  const scene = new T.Scene()
  const update = commuterInterior(scene, surface, Batch)
  const group = scene.children[0], saloon = group.children[0], doors = group.children.at(-1)
  const move = (u, lens = 1) => {
    const [x, z] = railPoint(u, express.w)
    update({ x, y: datum + deck + 1.65, z }, { timeOfDay: 'daytime' }, lens)
    assert.ok(saloon.visible)
    return saloon.children.reduce((sum, m) => sum + m.geometry.index.count * m.count / 3, 0)
  }
  const car = coaches[0], centre = (car.a + car.b) / 2
  const full = move(centre)
  const instances = saloon.children.map(m => m.instanceMatrix)
  const version = doors.instanceMatrix.version
  assert.equal(move(centre + 1), full)
  assert.equal(doors.instanceMatrix.version, version)
  assert.equal(move(car.a), full)
  assert.equal(doors.instanceMatrix.version, version + 1)
  assert.ok(move(car.hi + 30) < full * .7)
  assert.equal(move(car.hi + 30, 4), full)
  for (const [i, m] of saloon.children.entries()) assert.equal(m.instanceMatrix, instances[i])
})

test('the distant seats keep a closed bevel, backrest rake and upholstery dimensions', () => {
  const shapes = fittings()
  for (const part of ['base', 'cushion', 'shell', 'vinyl']) {
    const near = shapes[part], far = shapes.distant[part]
    near.computeBoundingBox()
    far.computeBoundingBox()
    assert.ok(far.index.count < 54 * 3, part)
    for (const end of ['min', 'max']) assert.ok(far.boundingBox[end].distanceTo(near.boundingBox[end]) < .004, part)
    const centre = far.boundingBox.getCenter(new T.Vector3()), edges = new Set()
    const at = i => new T.Vector3().fromBufferAttribute(far.attributes.position, i)
    const index = far.index.array
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = index.subarray(i, i + 3)
      const triangle = new T.Triangle(at(a), at(b), at(c))
      assert.ok(triangle.getNormal(new T.Vector3()).dot(at(a).sub(centre)) > 0, part)
      for (const [u, v] of [[a, b], [b, c], [c, a]]) edges.add(u + ',' + v)
    }
    assert.equal(edges.size, index.length, part)
    for (const edge of edges) assert.ok(edges.has(edge.split(',').reverse().join(',')), part)
  }
})
