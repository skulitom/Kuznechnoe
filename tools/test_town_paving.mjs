import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { batchesFor } from '../src/townBatch.js'
import { townPaving } from '../src/townPaving.js'
import { gravelWidth } from '../src/roadSurface.js'

function paving() {
  const H = (x, z) => x * .125 + z * .25
  return townPaving({ areas: [], buildings: [] }, H, batchesFor(H))
}

test('narrow paths join the footpath grid while the rail footbridge keeps a separate surface', () => {
  const { strip, gravel, footway, walks } = paving()
  strip(gravel, [[0, 0], [8, 0]], 1.5, .046, 0xffffff)
  strip(footway, [[270, -104], [278, -104]], 1.5, .046, 0xffffff)
  assert.ok(walks.onTread(4, 0))
  assert.equal(gravel.vertices.length, 0)
  assert.ok(footway.vertices.length > 0)
  assert.ok(!walks.onTread(274, -104))
})

test('clipping a bend to the terrain preserves its full road width and texture length', () => {
  const { strip, gravel, profiles } = paving()
  strip(gravel, [[0, 0], [0, 8], [16, 8]], 3, .05, 0x999999, 4)
  const road = gravel.finish(new T.Scene())
  profiles.get(gravel).attach(road)
  const { position, roadSize, uv } = road.geometry.attributes
  assert.ok(position.count > 8)
  assert.equal(roadSize.count, position.count)
  assert.equal(uv.count, position.count)
  for (let i = 0; i < position.count; i++) {
    assert.equal(roadSize.getX(i), Math.fround(gravelWidth(3)))
    assert.equal(roadSize.getY(i), 6)
    assert.ok(Math.abs(position.getY(i) - position.getX(i) * .125 - position.getZ(i) * .25 - .0505) < 1e-5)
  }
})
