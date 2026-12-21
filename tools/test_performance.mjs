import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { packGrid } from './pagesAssets.mjs'
import { channels, restoreGrid, texturePath } from '../src/sceneAssets.js'
import { billboardTiles, propCells, propMesh, edgeDetail } from '../src/spatialBatches.js'
import { graniteField } from '../src/granite.js'
import { yardRoofs } from '../src/yardRoofs.js'
import { indexedNormals } from '../src/meshNormals.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { apartment } from '../src/apartment.js'
import { batch } from '../src/shopBatch.js'
import { waterVisibility } from '../src/waterVisibility.js'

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

test('packed normals match Three on shared vertices and preserve the original stream rim', () => {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([
    0,0,0, 2,0,0, 0,1,0,
    3,0,0, 4,0,0, 3,0,1, 4,2,1, 5,2,1,
  ], 3))
  geo.setIndex([0, 1, 2, 3, 5, 4, 4, 5, 6, 7, 7, 7])
  geo.computeVertexNormals()
  const expected = geo.attributes.normal.array.slice()
  indexedNormals(geo)
  assert.deepEqual(geo.attributes.normal.array, expected)
  const prior = new Float32Array([0,1,0, 0,1,0, 0,1,0])
  indexedNormals(geo, prior, 3)
  expected.set(prior)
  assert.deepEqual(geo.attributes.normal.array, expected)
})

test('prop subdivision preserves every transform and edge detail returns for zoom and shadows', () => {
  const parts = Array.from({ length: 3200 }, (_, i) => [new T.Matrix4().makeTranslation(i % 300, 3, -80), i])
  const groups = Array.from(propCells(parts))
  assert.ok(groups.length > 1)
  assert.deepEqual(groups.flat().map(([, i]) => i).sort((a,b) => a-b), parts.map(([, i]) => i))
  const geo = new T.CylinderGeometry(1, 1, 1, 6)
  const mesh = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), 1)
  const full = geo.index
  const sides = new T.Uint16BufferAttribute(full.array.subarray(0, geo.groups[0].count), 1)
  mesh.computeBoundingSphere()
  edgeDetail(mesh, sides, 100)
  const camera = new T.PerspectiveCamera(72)
  camera.position.z = 240
  mesh.onBeforeRender(null, null, camera)
  assert.equal(geo.index, sides)
  mesh.onBeforeShadow()
  assert.equal(geo.index, full)
  mesh.onBeforeRender(null, null, camera)
  camera.fov = 20
  camera.updateProjectionMatrix()
  mesh.onBeforeRender(null, null, camera)
  assert.equal(geo.index, full)
})

test('a distant prop cell retains spans and colour pairs and restores fittings for zoom, reflections and shadows', () => {
  const renderer = { domElement: { height: 720 } }
  const camera = new T.PerspectiveCamera(90)
  const parts = [
    [new T.Matrix4().makeScale(.15, .15, .15).setPosition(1, 0, 0), 0xff0000],
    [new T.Matrix4().makeScale(.01, 24, .01).setPosition(2, 0, 0), 0x00ff00],
    [new T.Matrix4().makeScale(6, 6, 6).setPosition(3, 0, 0), 0x0000ff],
  ]
  const mesh = propMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), parts)
  const draw = (z, fov) => {
    camera.position.z = z
    camera.fov = fov
    camera.updateProjectionMatrix()
    mesh.onBeforeRender(renderer, null, camera)
    return mesh.count
  }
  assert.equal(draw(400, 90), 2)
  assert.equal(draw(400, 20), 3)
  assert.equal(draw(6000, 90), 1)
  assert.equal(draw(4, 90), 3)
  assert.equal(draw(400, 90), 2)
  renderer.domElement.height = 3600
  assert.equal(draw(400, 90), 3)
  renderer.domElement.height = 720
  assert.equal(draw(6000, 90), 1)
  mesh.onBeforeShadow()
  assert.equal(mesh.count, 3)
  const matrix = new T.Matrix4(), color = new T.Color()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    mesh.getColorAt(i, color)
    assert.equal(color.getHex(), parts[matrix.elements[12] - 1][1])
  }
})

test('shared rods restore both caps and small fittings between distant and close batches', () => {
  const geo = new T.CylinderGeometry(1, 1, 1, 6), full = geo.index
  const camera = new T.PerspectiveCamera(90), renderer = { domElement: { height: 720 } }
  const batch = z => propMesh(geo, new T.MeshLambertMaterial(), [
    [new T.Matrix4().makeScale(.03, 10, .03).setPosition(0, 0, z), 0x555555],
    [new T.Matrix4().makeScale(.01, .01, .01).setPosition(0, 0, z), 0xffffff],
  ])
  const far = batch(-400), near = batch(-10)
  far.onBeforeRender(renderer, null, camera)
  assert.equal(far.count, 1)
  assert.equal(geo.index.count, geo.groups[0].count)
  near.onBeforeRender(renderer, null, camera)
  assert.equal(geo.index, full)
  assert.equal(near.count, 2)
  far.onBeforeRender(renderer, null, camera)
  far.onBeforeShadow()
  assert.equal(far.count, 2)
  assert.equal(geo.index, full)
})

test('distant roofs keep all four sheet corners and restore corrugations at higher resolution', () => {
  const roofs = yardRoofs(), scene = new T.Scene(), camera = new T.PerspectiveCamera(90)
  roofs.cover(new T.Vector3(), new T.Vector3(3, 0, 0), new T.Vector3(0, -1, 3), 0xffffff)
  roofs.finish(scene, {}, {})
  const [mesh] = scene.children, geo = mesh.geometry, full = geo.index
  mesh.computeBoundingSphere()
  camera.position.z = 175
  mesh.onBeforeRender({ domElement: { height: 1080 } }, scene, camera)
  assert.equal(geo.index.count, 6)
  const uv = geo.attributes.uv
  const corners = new Set(Array.from(geo.index.array, i => uv.getX(i) + ',' + uv.getY(i)))
  assert.deepEqual(corners, new Set(['0,0', '0,1', '1,0', '1,1']))
  mesh.onBeforeRender({ domElement: { height: 2160 } }, scene, camera)
  assert.equal(geo.index.count, geo.userData.surfaceCount)
  mesh.onBeforeShadow()
  assert.equal(geo.index, full)
})

test('distant rocks keep a cap and restore full triangles for nearby stones and shadows', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(80)
  const field = graniteField(scene, { outcrops: [] }, () => 0, {}, {}, { blocked: () => false }, [
    [new T.Matrix4().makeScale(.35, .35, .35)],
  ])
  const chip = scene.children.find(m => !m.castShadow)
  const slab = scene.children.find(m => m.castShadow && m.geometry === chip.geometry)
  camera.position.set(5000, 0, 5000)
  field.showRubble(camera.position)
  assert.equal(chip.visible, false)
  slab.onBeforeRender(null, scene, camera)
  const { index, attributes } = slab.geometry
  assert.ok(index.count < attributes.position.count)
  assert.ok(index.array.every(v => v < attributes.position.count))
  slab.onBeforeShadow()
  assert.equal(slab.geometry.index, null)
  slab.onBeforeRender(null, scene, camera)
  camera.position.copy(chip.boundingSphere.center)
  field.showRubble(camera.position)
  chip.onBeforeRender(null, scene, camera)
  assert.ok(chip.visible && chip.count === 1)
  assert.equal(chip.geometry.index, null)
})

test('reflection culling never blocks on the GPU or reuses a hidden view after a large move', () => {
  const visibility = waterVisibility()
  const camera = new T.PerspectiveCamera(70)
  let ready = false, visible = false, issued = 0, ended = 0
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    createQuery: () => ({}),
    beginQuery: () => issued++,
    endQuery: () => ended++,
    getQueryParameter(query, mode) {
      if (mode === 1) return ready
      assert.ok(ready)
      return visible
    },
  }
  const draw = (stream = false) => {
    camera.updateMatrixWorld()
    const reflect = visibility.needsMirror(gl, camera, stream)
    visibility.begin(gl)
    visibility.end(gl)
    return reflect
  }
  assert.ok(draw())
  assert.ok(draw())
  assert.equal(issued, 1)
  ready = true
  assert.equal(draw(), false)
  assert.ok(draw(true))
  camera.position.x = 6
  assert.ok(draw())
  assert.equal(draw(), false)
  camera.rotation.y = 0.4
  assert.ok(draw())
  camera.fov = 35
  assert.ok(draw())
  visible = true
  assert.ok(draw())
  assert.equal(issued, ended)
})

test('late visitors and shared materials use the same display transfer only on screen', () => {
  const scene = new T.Scene(), group = new T.Group(), renderer = {}
  const mat = new T.MeshLambertMaterial()
  scene.add(group)
  const output = sceneOutput(renderer)
  output.attach(scene)
  group.add(new T.Mesh(new T.BoxGeometry(), mat), new T.Mesh(new T.BoxGeometry(), mat))
  const shader = { fragmentShader: '#include <colorspace_fragment>', uniforms: {} }
  mat.onBeforeCompile(shader, renderer)
  assert.equal(renderer.outputColorSpace, T.LinearSRGBColorSpace)
  assert.equal(shader.fragmentShader.match(/uniform bool toScreen/g).length, 1)
  scene.onBeforeRender({ getRenderTarget: () => ({}) })
  assert.equal(shader.uniforms.toScreen.value, false)
  scene.onAfterRender()
  assert.equal(shader.uniforms.toScreen.value, true)
})

test('the flat keeps its own lighting when a shop has already loaded', () => {
  const scene = new T.Scene(), shop = new T.Group(), flat = new T.Group()
  const climate = atmosphere(), renderer = {}
  scene.add(shop, flat)
  sceneOutput(renderer, outdoorMaterials(climate).prepare).attach(scene)
  const stock = batch(shop)
  stock.box(0, 0, 0, 1, 1, 1, 0xffffff)
  stock.finish()
  const shopKey = shop.children[0].material.customProgramCacheKey()
  const update = apartment(flat, () => new T.Texture())
  update({ season: 0, timeOfDay: 'daytime' })
  update({ season: 3, timeOfDay: 'night' })
  const shaders = []
  flat.traverse(({ material }) => {
    if (!material) return
    assert.notEqual(material.customProgramCacheKey(), shopKey)
    const shader = { ...T.ShaderLib.basic, uniforms: {} }
    material.onBeforeCompile(shader, renderer)
    assert.match(shader.fragmentShader, /varying vec3 vFlat/)
    assert.match(shader.fragmentShader, /if \(toScreen\)/)
    assert.equal(shader.uniforms.flashlight, climate.flashlight)
    assert.equal(shader.uniforms.flatDay.value, 0)
    shaders.push(shader)
  })
  assert.ok(shaders.length)
  update({ season: 0, timeOfDay: 'daytime' })
  for (const shader of shaders) assert.equal(shader.uniforms.flatDay.value, 1)
})
