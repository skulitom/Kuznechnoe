import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { batchesFor } from '../src/townBatch.js'
import { drawRoads } from '../src/pavementMaterials.js'
import { paintWith } from '../src/townSurface.js'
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

test('road materials distinguish the yard, packed gravel and asphalt and supply their shader inputs', () => {
  const scene = new T.Scene(), assets = { asphalt_02: new T.Texture(), gravel_road: new T.Texture() }
  const town = paving(), season = { value: new T.Vector3() }
  for (const batch of Object.values(town)) if (batch?.face)
    batch.face([[0, 0, 0], [1, 0, 0], [0, 0, 1]], 0xffffff, [0, 0, 1, 0, 0, 1], [0, 1, 2])
  // Accept the yard mask without painting a canvas in Node.
  paintWith({ order: () => true })
  try {
    drawRoads(scene, town, assets, season)
  } finally {
    paintWith()
  }
  const byFlag = key => scene.children.find(mesh => mesh.material.defines[key])
  assert.equal(byFlag('YARD').material.userData.unpaved, false)
  assert.equal(byFlag('GRAVEL').material.userData.unpaved, true)
  const lane = byFlag('GARDEN_LANE').material
  assert.ok(lane.defines.STATION_ROAD && lane.defines.CITY_ASPHALT)
  assert.equal(lane.map, assets.asphalt_02)
  const trails = []
  for (const { material, geometry } of scene.children) {
    const shader = { ...T.ShaderLib.lambert, uniforms: {} }
    material.onBeforeCompile(shader)
    assert.equal(shader.uniforms.season, season)
    assert.equal(!!shader.uniforms.drive, !!material.defines.YARD)
    assert.equal(shader.vertexShader.includes('attribute vec2 roadSize'), !!geometry.attributes.roadSize)
    assert.ok(!shader.fragmentShader.includes('[object Object]'))
    if (material.defines.TRAIL) trails.push(material.defines.TRAIL)
  }
  assert.deepEqual(trails.sort(), [1, 2, 3, 4, 5])
})
