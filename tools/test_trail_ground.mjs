import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { houseDistance, landCover } from '../src/fieldPlan.js'
import { footpaths, pathLift } from '../src/footpaths.js'
import { trail } from '../src/forestPlan.js'
import { pondPaths } from '../src/forestPondPlan.js'
import { deckSpot, trailSpot } from '../src/hikePlan.js'
import { batchBox } from '../src/spatialBatches.js'
import { channels } from '../src/streams.js'
import { surveyCells, terrainHalf, terrainSize, tilesAcross } from '../src/terrainGrid.js'
import { gradeTerrain } from '../src/terrainPlan.js'
import { batchesFor } from '../src/townBatch.js'
import { indexedNormals } from '../src/meshNormals.js'
import { trailGround } from '../src/trailGround.js'
import { readHeights, readTown } from './townData.mjs'

const data = readTown()
const { H: survey, paved, roads } = gradeTerrain(readHeights(), data)
const kind = landCover(data.areas), house = houseDistance(data.buildings)
const streams = channels(data, survey, roads, cut => trailGround(data, paved, kind, house, cut))
const H = streams.terrain

const west = [-255.1, -65.05], mapped = roads.underfoot(...west)
const routes = [
  [mapped.line, mapped.width, west],
  [trail, 1.44 * 1.19, [1162.43, 134.985]],
  [pondPaths[0], 1.69, [2006.14, 127.94]],
]

test('the mapped trail, the path to the ruins and the pond loop are worn into the ground', () => {
  for (const [, , [x, z]] of routes) {
    assert.ok(H(x, z) < survey(x, z) - .03, [x, z])
    assert.equal(streams.treeGround(x, z), H(x, z))
    assert.equal(streams.floor(x, z, H(x, z)), H(x, z))
  }
})

test('the woodland cuts leave paved streets, the footbridge and the lake outlet alone', () => {
  const plain = channels(data, survey, roads)
  for (const [x, z] of [[997.15, 55.7], [-651.97, -1412.18], deckSpot(37), [-691, -1442.4]]) {
    assert.equal(H(x, z), survey(x, z))
    assert.equal(streams.treeGround(x, z), plain.treeGround(x, z))
    assert.equal(streams.floor(x, z, H(x, z)), plain.floor(x, z, survey(x, z)))
  }
})

test('the worker can recover the same tread and uneven verges from the transferred samples', () => {
  const copy = channels({ ...data, trails: structuredClone(streams.trails) }, survey, roads)
  const verges = []
  for (let s = 65; s < 125; s += 1.3) {
    for (const off of [-1, 0, 1]) {
      const [u, v] = trailSpot(s, off)
      assert.equal(copy.terrain(u, v), H(u, v))
      assert.equal(copy.treeGround(u, v), streams.treeGround(u, v))
      if (off) verges.push(H(u, v) - survey(u, v))
    }
  }
  assert.ok(Math.max(...verges) - Math.min(...verges) > .01)
})

function groundTile(x, z) {
  const width = terrainSize / tilesAcross, count = surveyCells / tilesAcross
  const col = Math.floor((x + terrainHalf) / width), row = Math.floor((z + terrainHalf) / width)
  const g = new T.PlaneGeometry(width, width, count, count).rotateX(-Math.PI / 2)
  g.translate((col + .5) * width - terrainHalf, 0, (row + .5) * width - terrainHalf)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, survey(p.getX(i), p.getZ(i)))
  g.setIndex(streams.carve(row, col, g, g.index))
  return new T.Mesh(g)
}

test('boots, ground triangles and the thin path surface agree between sample points', () => {
  const scene = new T.Scene(), paths = footpaths()
  for (const [line, width] of routes) paths.add(line.map(([x, z]) => ({ x, z })), width)
  paths.draw({ scene, H, Batch: batchesFor(H), assets: {} })
  const detailed = scene.children.filter(mesh => batchBox(mesh))
  assert.ok(detailed.length >= routes.length)
  assert.equal(new Set(scene.children.map(mesh => mesh.material)).size, 1)
  for (const mesh of detailed) {
    const box = batchBox(mesh)
    assert.ok(Math.max(box.max.x - box.min.x, box.max.z - box.min.z) <= terrainSize / tilesAcross)
  }
  const ray = new T.Raycaster()
  ray.ray.direction.set(0, -1, 0)
  for (const [, , [x, z]] of routes) {
    const surface = groundTile(x, z)
    for (const [u, v] of [[x, z], [x + .17, z - .23], [x - .18, z + .13]]) {
      ray.ray.origin.set(u, 100, v)
      const ground = ray.intersectObject(surface)[0], path = ray.intersectObject(scene)[0]
      assert.ok(ground && Math.abs(ground.point.y - H(u, v)) < .0001, [u, v])
      assert.ok(path && Math.abs(path.point.y - H(u, v) - pathLift) < .0001, [u, v])
    }
  }
})

test('every subdivided square joins its neighbours without a step, even across different resolutions', () => {
  const { keys, steps, mm } = streams.trails, cell = terrainSize / surveyCells
  let start = 0, fine = 0, coarse = 0, deepest = 0, highest = 0
  for (const [i, key] of keys.entries()) {
    const x = key % surveyCells * cell - terrainHalf, z = Math.floor(key / surveyCells) * cell - terrainHalf
    const n = steps[i]
    if (n === 8) fine++
    else if (n === 4) coarse++
    for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) {
      const delta = mm[start++]
      highest = Math.max(highest, delta)
      deepest = Math.min(deepest, delta)
      if (j && k && j < n && k < n) continue
      // Half a metre along a fine side may be a midpoint on the other side.
      const a = x + k * cell / n, b = z + j * cell / n
      const u = a + (k === n ? .00001 : k ? 0 : -.00001)
      const v = b + (j === n ? .00001 : j ? 0 : -.00001)
      if (Math.abs(H(u, v) - survey(u, v) - delta * .001) >= .00002)
        assert.fail('open edge at ' + [a, b])
    }
  }
  assert.equal(start, mm.length)
  assert.ok(fine > 0 && coarse > fine)
  assert.ok(mm.length < keys.length * 50, 'keep most of the outer forest floor on the metre grid')
  assert.ok(deepest < -90 && deepest >= -155 && highest > 85 && highest < 245)
})

test('fine path tiles drop only the empty verge, after computing the normals of the whole slope', () => {
  const scene = new T.Scene(), paths = footpaths()
  const slope = (x, z) => .12 * Math.sin(x * 1.7) + .05 * z * z
  slope.trailSteps = () => 8
  const lines = [[-8, -.1, 9, .2, .82], [-2, -5, .4, .1, 1.85]]
  for (const [x, z, u, v, width] of lines) paths.add([{ x, z }, { x: u, z: v }], width)
  paths.draw({ scene, H: slope, Batch: batchesFor(slope), assets: {} })
  let total = 0, kept = 0
  for (const mesh of scene.children) {
    const { geometry } = mesh, { position, normal } = geometry.attributes
    const original = [], index = geometry.index.array
    let next = 0
    for (let base = 0; base < position.count; base += 81) {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        const k = base + i * 9 + j
        const square = [k, k + 1, k + 9, k + 9, k + 1, k + 10]
        original.push(...square)
        total++
        if (index[next] === k) {
          assert.deepEqual(Array.from(index.subarray(next, next + 6)), square)
          next += 6
          kept++
        } else {
          const centre = new T.Vector2(position.getX(k) + .25, position.getZ(k) + .25)
          for (const [x, z, u, v, width] of lines) {
            const p = centre.clone().sub(new T.Vector2(x, z))
            const axis = new T.Vector2(u - x, v - z)
            const t = T.MathUtils.clamp(p.dot(axis) / axis.lengthSq(), 0, 1)
            const distance = p.addScaledVector(axis, -t).length()
            assert.ok(distance > width / 2 + .42 + .115 + .085 * Math.SQRT2 + .25 * Math.SQRT2)
          }
        }
      }
    }
    assert.equal(next, index.length)
    const ground = new T.BufferGeometry().setAttribute('position', position).setIndex(original)
    indexedNormals(ground)
    assert.deepEqual(normal.array, ground.attributes.normal.array)
  }
  assert.ok(kept > 0 && kept < total * .8, [kept, total])
})
