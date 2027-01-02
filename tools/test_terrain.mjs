import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { groundTiles } from '../src/groundTiles.js'
import { groundUV, terrainSurface } from '../src/terrainSurface.js'
import { batchReach } from '../src/spatialBatches.js'
import { terrainMeshes } from '../src/terrainMeshes.js'

const n = 12, dim = 14 * n + 1

test('texture coordinates give the shader town metres from the south-west corner', () => {
  const tiles = groundTiles(new Int16Array(29 * 29), { carve: () => null })
  assert.match(terrainSurface, /vec2 m=vMapUv\*5600\.;/)
  assert.match(terrainSurface, /vec2 town=m-vec2\(2800\.\);/)
  assert.ok(groundUV.includes('#define MAP_UV ((vec2(position.x, -position.z) + 2800.) / 5600.)'))
  for (const { position, uv } of tiles) {
    assert.equal(uv, undefined)
    for (let i = 0; i < position.length; i += 3) {
      const u = Math.fround((position[i] + 2800) / 5600)
      const v = Math.fround((2800 - position[i + 2]) / 5600)
      assert.ok(Math.abs(u * 5600 - 2800 - position[i]) < .001)
      assert.ok(Math.abs(v * 5600 - 2800 + position[i + 2]) < .001)
    }
  }
})

function tile(cut = false, rows = n) {
  const plane = new T.PlaneGeometry(400, 400, n, rows).rotateX(-Math.PI / 2)
  const { position, normal } = plane.attributes, faces = plane.index.array
  // The first square belongs to a separate bank on a cut tile.
  return {
    position: position.array, normal: normal.array,
    box: [-200, -1, -200, 200, 1, 200], sphere: [0, 0, 0, 283],
    index: cut && faces.subarray(6), wet: cut && new Float32Array(position.count),
    banks: cut ? [{ box: [-200, -1, -200, -160, 1, -160], index: faces.subarray(0, 6) }] : [],
  }
}

function lay(...tiles) {
  const scene = new T.Scene()
  const ground = terrainMeshes(scene, dim, [new T.MeshLambertMaterial()], tiles.map(() => 0))
  ground.lay(tiles)
  return { meshes: scene.children, shelter: ground.shelter }
}

function view(mesh, distance, fov = 60) {
  mesh.onBeforeRender(null, mesh.parent, { position: new T.Vector3(distance, 0, 0), fov })
  return mesh.geometry.index
}

// Interior edges occur in opposite directions and cancel out.
function rim({ array }) {
  const edges = new Set()
  for (let i = 0; i < array.length; i += 3) {
    const [a, b, c] = array.subarray(i, i + 3)
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      if (!edges.delete(v + '/' + u)) edges.add(u + '/' + v)
    }
  }
  return edges
}

test('distant tiles shed interior triangles but meet their neighbours along the same edges', () => {
  const { meshes: [plain, next] } = lay(tile(), tile())
  const full = plain.geometry.index
  assert.equal(view(plain, 805), full)
  const middle = view(plain, 806, 50)
  assert.equal(view(plain, 806, 49), full, 'zoom keeps the full grid')
  const coarse = view(plain, 1150)
  assert.ok(full.count > middle.count && middle.count > coarse.count)
  const boundary = rim(full)
  assert.equal(boundary.size, 4 * n)
  assert.deepEqual(rim(middle), boundary)
  assert.deepEqual(rim(coarse), boundary)
  assert.equal(view(next, 1150), coarse)
  assert.equal(view(plain, 0), full)
})

test('a cut tile and its off-centre bank switch together at the far threshold', () => {
  const cut = tile(true)
  const { meshes: [main, bank, next] } = lay(cut, tile())
  const part = bank.geometry, full = main.geometry.index
  assert.equal(full.array, cut.index)
  assert.equal(part.index.array, cut.banks[0].index)
  assert.equal(view(main, 1149), full)
  view(bank, 1149)
  assert.equal(part.drawRange.count, part.index.count)
  assert.equal(view(main, 1150), view(next, 1150))
  view(bank, 1150)
  assert.equal(part.drawRange.count, 0)
  bank.onAfterRender()
  assert.equal(part.drawRange.count, part.index.count, 'a later warm-up sees the full range')
  assert.equal(view(main, 0), full)
  view(bank, 0)
  assert.equal(part.drawRange.count, part.index.count)
  part.drawRange.count = 3
  view(bank, 1150)
  bank.onAfterRender()
  assert.equal(part.drawRange.count, 3, 'leave the one-triangle warm-up alone')
})

test('tiles without infill can share one zero mask even when a stream adds corners', () => {
  const plain = tile(), cut = tile(true, n + 1), local = tile()
  local.fill = new Uint8Array(local.position.length / 3 * 4)
  local.fill[3] = 255
  const { meshes } = lay(plain, cut, local)
  const [first, second, bank, meadow] = meshes.map(mesh => mesh.geometry.attributes.fillDepth)
  assert.equal(first, second)
  assert.equal(second, bank)
  assert.equal(second.count, cut.position.length / 3)
  assert.ok(second.normalized)
  assert.ok(second.array.every(v => v === 0))
  assert.equal(meadow.array, local.fill)
  assert.equal(meadow.getW(0), 1)
})

test('a bank and its tile share their corners and the same grove bytes, with or without a worker', () => {
  const { meshes: [main, bank, next], shelter } = lay(tile(true), tile())
  const cover = new Uint8Array((dim - 1) ** 2)
  cover[0] = 8 // meadow
  shelter(null, [], 0, 1, [], 0, cover)
  const local = main.geometry.attributes.grove
  assert.equal(bank.geometry.attributes.grove, local)
  assert.ok(local.getY(0) > 0 && local.getY(1) === 0)
  const bytes = local.array.slice()
  shelter([bytes, null])
  const { grove } = main.geometry.attributes
  assert.equal(grove.array, bytes)
  assert.ok(grove.normalized)
  assert.equal(next.geometry.attributes.grove, undefined)
  assert.equal(main.geometry.attributes.uv, undefined)
  assert.equal(bank.geometry.attributes.uv, undefined)
  for (const key of ['position', 'normal', 'wet', 'fillDepth', 'grove'])
    assert.equal(bank.geometry.attributes[key], main.geometry.attributes[key], key)
})

test('wide software walks simplify distant ground and banks together while preserving near views', () => {
  const scene = new T.Scene(), cut = tile(true)
  terrainMeshes(scene, dim, [new T.MeshLambertMaterial()], [0, 0], true).lay([cut, tile()])
  const [main, bank, plain] = scene.children, full = main.geometry.index
  const camera = new T.PerspectiveCamera(72, 16 / 9, .12, 6300)
  function draw(distance, fov = 72, near = .12) {
    camera.position.x = distance
    Object.assign(camera, { fov, near })
    for (const m of scene.children) m.onBeforeRender(null, scene, camera)
    assert.equal(bank.geometry.drawRange.count, main.geometry.index === full ? cut.banks[0].index.length : 0)
    bank.onAfterRender()
    return main.geometry.index
  }
  assert.equal(draw(549), full)
  assert.equal(draw(550), plain.geometry.index)
  assert.notEqual(main.geometry.index, full)
  assert.equal(draw(650, 49.99), full)
  assert.notEqual(draw(650, 50), full)
  assert.notEqual(draw(650, 50.01), full)
  assert.equal(draw(650, 30), full, 'binoculars')
  assert.equal(draw(650, 72, .5), full, 'aerial view')
  assert.equal(draw(20), full)
})

test('a dry grid shares its zeros even when there is water on its bank', () => {
  const data = tile(true), first = data.wet.length, count = 4
  const cut = {
    ...data, position: new Float32Array((first + count) * 3), normal: new Float32Array((first + count) * 3),
    wet: new Float32Array(first + count), banks: [{ ...data.banks[0], first, count, index: Uint16Array.of(0, 3, 1) }],
  }
  cut.wet[first + count - 1] = .25
  const trail = tile(true, n + 2)
  const { meshes } = lay(tile(), cut, trail)
  const [plain, grid, bank, path] = meshes.map(m => m.geometry.attributes.wet)
  assert.equal(grid, plain)
  assert.equal(path, plain)
  assert.ok(path.count >= trail.wet.length)
  assert.equal(grid.getX(first - 1), 0)
  assert.equal(bank.array.buffer, cut.wet.buffer)
  assert.deepEqual(bank.array, Float32Array.of(0, 0, 0, .25))
})

test('uploading the distant ground leaves the banks and their shade in their own rows', () => {
  const data = tile(), base = data.position.length / 3
  const parts = [base, 4, 8], count = base + 12
  // Two stream cuts follow the plain grid in the worker's arrays.
  const all = (Type, size) => Type.from({ length: count * size }, (_, i) => (i + 1) % 251)
  const carved = {
    ...data, position: all(Float32Array, 3), normal: all(Float32Array, 3), wet: all(Float32Array, 1), fill: all(Uint8Array, 4),
    index: Uint16Array.from([0, 1, n + 1]),
    banks: [
      { first: base, count: 4, index: Uint16Array.from([0, 3, 1]), box: [-180, -1, -180, -160, 1, -160] },
      { first: base + 4, count: 8, index: Uint16Array.from([1, 7, 6]), box: [160, -1, 160, 180, 1, 180] },
    ],
  }
  // A missing worker makes the page look up the meadow beneath these
  // extra corners. The view may itself start inside a transferred buffer.
  const cover = new Uint8Array((dim - 1) ** 2)
  cover[0] = 8
  const positions = new Float32Array(carved.position.length + 3)
  positions.set(carved.position, 3)
  carved.position = positions.subarray(3)
  for (let i = base; i < count; i++) carved.position[3 * i] = carved.position[3 * i + 2] = -2800
  const { meshes, shelter } = lay(carved)
  shelter(null, [], 0, 1, [], 0, cover)
  for (const { geometry } of meshes.slice(1)) {
    assert.equal(geometry.attributes.grove.count, geometry.attributes.position.count)
    assert.ok(geometry.attributes.grove.getY(0) > 0)
  }
  const shade = all(Uint8Array, 4)
  shelter([shade])
  let first = 0
  for (const [i, { geometry }] of meshes.entries()) {
    const end = first + parts[i]
    assert.ok(geometry.index.array.every(vertex => vertex < parts[i]))
    for (const [key, rows] of Object.entries({ position: carved.position, normal: carved.normal, wet: carved.wet, fillDepth: carved.fill, grove: shade })) {
      const { array, itemSize } = geometry.attributes[key]
      assert.equal(array.buffer, rows.buffer, 'no copy')
      assert.deepEqual(array, rows.subarray(first * itemSize, end * itemSize), key)
    }
    first = end
  }
  assert.equal(first, count)
  const [ground, left, right] = meshes
  assert.equal(batchReach(ground), undefined)
  for (const bank of [left, right]) {
    const reach = batchReach(bank)()
    assert.equal(reach, 1150 + ground.geometry.boundingSphere.radius)
    view(bank, 1149)
    assert.equal(bank.geometry.drawRange.count, bank.geometry.index.count)
    view(bank, 1150)
    assert.equal(bank.geometry.drawRange.count, 0)
  }
})

test('a large bank keeps a 32-bit index even when its grid fits in 16 bits', () => {
  function carve(row, col, geometry, original, banks) {
    if (row || col) return null
    const first = geometry.attributes.position.count, count = 65537
    const last = first + count - 1
    for (const [key, width] of [['position', 3], ['normal', 3], ['wet', 1]]) {
      geometry.setAttribute(key, new T.BufferAttribute(new Float32Array((first + count) * width), width))
    }
    const index = new T.Uint32BufferAttribute([last, first, first + 1], 1)
    banks.push({ first, count, index, box: new T.Box3().setFromBufferAttribute(geometry.attributes.position) })
    return new T.Uint32BufferAttribute([0, 3, 1], 1)
  }
  const [shape] = groundTiles(new Int16Array(29 * 29), { carve })
  assert.deepEqual(shape.index, Uint16Array.of(0, 3, 1))
  assert.deepEqual(shape.banks[0].index, Uint32Array.of(65536, 0, 1))
})
