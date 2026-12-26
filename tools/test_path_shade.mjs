import test from 'node:test'
import assert from 'node:assert/strict'
import { footpaths } from '../src/footpaths.js'
import { pathTiles } from '../src/pathTiles.js'

class Ground {
  vertices = []
  colours = []
  index = []
  uv = []
  finish(scene) {
    scene.push(this)
    this.material = { userData: {} }
    return this
  }
}

test('the same long link leaves the wood, crosses a clearing and picks up needles again', () => {
  const sample = new Set()
  const paths = footpaths((x, z) => {
    assert.ok(!sample.has([x, z].join()))
    sample.add([x, z].join())
    return x < -8 || x > 8
  })
  paths.add([{ x: -30, z: 1 }, { x: 30, z: 1 }], 1.25)
  paths.add([{ x: 8, z: 16 }, { x: 8, z: 1 }], 1.1, true)
  const scene = []
  paths.draw({ scene, H: () => 0, Batch: Ground, assets: {} })
  const [{ vertices, colours }] = scene
  const shade = new Map(), sizes = new Set()
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i], z = vertices[i + 2]
    const count = Math.round(colours[i + 2])
    sizes.add(count)
    assert.equal(count, Math.round(colours[i - i % 12 + 2]))
    const wood = (colours[i + 2] - count) * 4
    if (shade.has(x)) assert.equal(wood, shade.get(x))
    shade.set(x, wood)
    assert.ok(wood >= 0 && wood <= 1, [x, z, wood])
  }
  assert.deepEqual(sizes, new Set([1, 2]))
  assert.deepEqual([-12, -8, -4, 0, 4, 8, 12].map(x => shade.get(x)), [1, .5, 0, 0, 0, .5, 1])
})

test('resampling straight sections leaves unit directions and the same verge clearance on the worker', () => {
  const path = pathTiles()
  path.add([{ x: 0, z: 0 }, { x: 3, z: 4 }, { x: 12, z: 16 }, { x: 4, z: 22 }], 1.24)
  const all = [...new Set([...path.drawn.values()].flatMap(t => t.parts))]
  assert.equal(all.length, 3)
  const cross = (a, b) => (a.dx * b.dz - a.dz * b.dx) * a.invLength * b.invLength
  assert.equal(cross(all[0], all[1]), 0)
  assert.ok(Math.abs(cross(all[1], all[2]) - 1) < .00001)
  const a = [3, 0, 4, .22, 5, 0, 4, .22], b = a.slice()
  path.trim(a)
  pathTiles(undefined, path.ways).trim(b)
  assert.deepEqual(a, [5, 0, 4, .22])
  assert.deepEqual(a, b)
})
