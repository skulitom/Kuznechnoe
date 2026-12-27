import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { openings } from '../src/bins.js'
import { eastMap } from '../src/eastRidge.js'
import { play } from '../src/gameMode.js'
import { drawLitter, weathered } from '../src/litterModel.js'
import { newOpenings } from '../src/litterPlan.js'
import { sampler } from '../src/paving.js'
import { binSpots, openBins, shopPoint } from '../src/shopPlan.js'

const read = name => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const data = eastMap(JSON.parse(read('town.json'))), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))

function lids(mode) {
  play(mode)
  const scene = new T.Scene(), season = { value: new T.Vector3() }
  drawLitter({ scene, data, H, material: weathered(season), season, lay() {} })
  return scene.children.filter(m => m.name === 'bin lids')
}
test.afterEach(() => play('explore'))

test('one small cover per usable bin in story, clear of the opening and facing out', () => {
  const holes = () => openings(H, data.roads, newOpenings(data))
  const before = holes(), nearby = new Set()
  const cells = lids('tuesday')
  assert.deepEqual(holes(), before)
  const matrix = new T.Matrix4()
  for (const mesh of cells) {
    assert.equal(mesh.geometry, cells[0].geometry)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const p = new T.Vector3().setFromMatrixPosition(matrix)
      const normal = new T.Vector3(0, 0, 1).transformDirection(matrix)
      const b = before.find(bin => {
        const x = p.x - bin.x, z = p.z - bin.z
        return Math.hypot(x, z) < .65 && Math.abs(bin.y - p.y) < .12 &&
          Math.abs(normal.x * z - normal.z * x) < .005 && normal.x * x + normal.z * z > bin.wide
      })
      assert.ok(b)
      assert.ok(!nearby.has(b))
      nearby.add(b)
    }
  }
  assert.equal(nearby.size, before.length)
  for (const [i, u] of binSpots.entries()) {
    const [x, z] = shopPoint(u, 49.533)
    assert.equal([...nearby].some(b => b.x === x && b.z === z), openBins.includes(i))
  }
  assert.deepEqual(lids('explore'), [])
})

test('the folded paper, string and pencil can be seen looking down from a step away', () => {
  const [{ geometry, material }] = lids('tuesday')
  const sample = new T.Mesh(geometry, material), eye = new T.Vector3(0, .62, .96)
  function colour(x, y, z) {
    const ray = new T.Raycaster(eye, new T.Vector3(x, y, z).sub(eye).normalize())
    const [hit] = ray.intersectObject(sample)
    assert.ok(hit)
    return new T.Color().fromBufferAttribute(geometry.attributes.color, hit.face.a).getHex()
  }
  assert.equal(colour(-.02, -.045, .041), 0xe1d5b8)
  assert.equal(colour(-.02, -.02, .035), 0xeee3c7)
  assert.equal(colour(.106, -.032, .039), 0xc8ad7d)
  assert.equal(colour(.112, -.092, .036), 0x9b392b)
  assert.equal(colour(.108, -.158, .036), 0xc28425)
  assert.equal(colour(.1016, -.2452, .036), 0x373432)
})
