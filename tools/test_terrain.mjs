import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { groundTiles } from '../src/groundTiles.js'
import { terrainSurface } from '../src/terrainSurface.js'
import { terrainMeshes } from '../src/terrainMeshes.js'
import { markCover } from './pagesAssets.mjs'

const n = 12, dim = 14 * n + 1

test('texture coordinates give the shader town metres from the south-west corner', () => {
  const tiles = groundTiles(new Int16Array(29 * 29), { carve: () => null })
  assert.match(terrainSurface, /vec2 m=vMapUv\*5600\.;/)
  assert.match(terrainSurface, /vec2 town=m-vec2\(2800\.\);/)
  for (const { position, uv } of tiles) for (let i = 0; i < uv.length / 2; i++) {
    assert.ok(Math.abs(uv[2 * i] * 5600 - 2800 - position[3 * i]) < .001)
    assert.ok(Math.abs(uv[2 * i + 1] * 5600 - 2800 + position[3 * i + 2]) < .001)
  }
})

test('the cover shortcut leaves every possible mixed sample and the map edges unmarked', () => {
  // Same cell width as the 4096-square map. Even a corner two cells
  // away may be sampled after displacement and bilinear interpolation.
  const width = 4096, height = 13, source = new Uint8Array(width * height).fill(1)
  const at = (x, y) => x + y * width
  source[at(100, 6)] = 11
  for (let y = 0; y < height; y++) source.fill(0, at(512, y), at(512, y) + 25)
  const marked = markCover(source, width, height)
  assert.equal(marked[at(97, 6)], 129)
  assert.equal(marked[at(520, 6)], 128)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = at(x, y)
    assert.equal(marked[i] & 127, source[i])
    if (!(marked[i] & 128)) continue
    assert.ok(x >= 2 && y >= 2 && x < width - 2 && y < height - 2)
    for (const dx of [-2, -1, 0, 1, 2]) for (const dy of [-2, -1, 0, 1, 2])
      assert.equal(source[at(x + dx, y + dy)], source[i])
  }
  assert.throws(() => markCover(Uint8Array.of(128), 1, 1), /cover flag/)
})

function tile(cut = false) {
  const plane = new T.PlaneGeometry(400, 400, n, n).rotateX(-Math.PI / 2)
  const { position, normal, uv } = plane.attributes, faces = plane.index.array
  // The first square belongs to a separate bank on a cut tile.
  return {
    position: position.array, normal: normal.array, uv: uv.array,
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
  for (const key of ['position', 'uv', 'normal', 'wet', 'fillDepth', 'grove'])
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
  assert.equal(draw(650, 30), full, 'binoculars')
  assert.equal(draw(650, 72, .5), full, 'aerial view')
  assert.equal(draw(20), full)
})
