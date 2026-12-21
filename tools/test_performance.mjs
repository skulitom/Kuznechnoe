import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { packGrid } from './pagesAssets.mjs'
import { channels, restoreGrid, texturePath } from '../src/sceneAssets.js'
import { billboardTiles } from '../src/spatialBatches.js'

test('Pages restores signed heights and interleaved tree data byte for byte', () => {
  for (const [words, stride] of [
    [new Int16Array([-32768, 32767, -9, 0, 833, 833, -800]), channels.height],
    [new Uint16Array([2, 0, 65535, 1, 65535, 0, 3, 45, 7]), channels.trees],
  ]) {
    const input = Buffer.from(words.buffer)
    const packed = gunzipSync(packGrid(input, stride))
    assert.deepEqual(Buffer.from(restoreGrid(packed, stride)), input)
    assert.throws(() => restoreGrid(packed.subarray(1), stride), /Incomplete/)
  }
  assert.throws(() => restoreGrid(new Uint8Array(4), channels.trees), /Incomplete/)
})

test('editing paths stay separate from the Pages build', () => {
  assert.equal(texturePath('ground', false), 'geo/ground.jpg')
  assert.equal(texturePath('ground', true), 'geo/ground.webp')
  assert.equal(texturePath('spruces', false), 'textures/spruces.png')
  assert.equal(texturePath('spruces', true), 'textures/spruces.webp')
  assert.equal(texturePath('pioner13', true), 'textures/pioner13.jpg')
})

test('culling keeps billboard attributes aligned and includes the tips of crowns', () => {
  const source = new T.InstancedBufferGeometry()
  source.setIndex([0, 1, 2])
  source.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 1, 1, 0], 3))
  const bases = [[-1, 8, 0, 10], [0, 5, 0, 20], [-10, 9, 8, -4], [4, 4, -1, 2]]
  source.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array(bases.flat()), 4))
  source.setAttribute('species', new T.InstancedBufferAttribute(new Uint8Array([0, 1, 2, 3]), 1))
  const material = new T.MeshBasicMaterial()
  const meshes = billboardTiles(source, material, 160)
  assert.equal(meshes.length, 3)
  const seen = []
  for (const { geometry } of meshes) {
    const { base, species } = geometry.attributes
    assert.equal(geometry.index, source.index)
    assert.equal(geometry.attributes.position, source.attributes.position)
    for (let i = 0; i < base.count; i++) {
      const id = species.getX(i)
      seen.push(id)
      const point = new T.Vector4().fromBufferAttribute(base, i)
      assert.deepEqual(point.toArray(), bases[id])
      const crown = new T.Vector3(point.x, point.y + Math.abs(point.w), point.z)
      assert.ok(geometry.boundingSphere.containsPoint(crown))
    }
  }
  assert.deepEqual(seen.sort(), [0, 1, 2, 3])
})
