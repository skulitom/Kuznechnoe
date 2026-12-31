import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { contactShade } from '../src/westRoad.js'
import { cullByBox } from '../src/spatialBatches.js'
import { cullCells } from '../src/cellMeshes.js'
import { ridgeCulling } from '../src/ridgeCulling.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { buffersOf, groundTiles } from '../src/groundTiles.js'
import { terrainMeshes } from '../src/terrainMeshes.js'
import { drawStretches, inStrips, measure } from '../src/stretches.js'

// A path that winds through the town, and jumps to another part of it now and then.
const position = [], index = []
for (let i = 0; i < 60000; i++) {
  const t = i / 180, k = position.length / 3
  const x = 200 * Math.sin(t / 9) + 300 * Math.floor(i / 10000) - 700, y = 3 * Math.sin(t), z = 260 * Math.cos(t / 14)
  position.push(x, y, z, x + 1, y, z, x, y, z + 1)
  index.push(k, k + 1, k + 2)
}
const road = (list = index) => new T.Mesh(
  new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(position, 3)).setIndex(list),
  new T.MeshLambertMaterial(),
)

// Draws the scene the way Three does, and returns which part of each shape was drawn.
function painter(scene) {
  const renderer = { target: null, getRenderTarget: () => renderer.target, info: { render: { frame: 0 } } }
  function draw(camera, target = null) {
    const drawn = new Map()
    renderer.target = target
    renderer.info.render.frame++
    for (const mesh of scene.children) {
      const { geometry, material } = mesh, { drawRange } = geometry, as = { ...drawRange }, rest = [renderer, scene, camera, geometry, material, null]
      mesh.onBeforeRender(...rest)
      const { start } = drawRange, end = Math.min(start + drawRange.count, geometry.index.count)
      drawn.set(mesh, { start, end, share: Math.max(0, end - start) / geometry.index.count })
      mesh.onAfterRender(...rest)
      // Whoever looks for a face later finds all of them, and so do the shadows.
      assert.deepEqual({ ...drawRange }, as)
    }
    return drawn
  }
  return { renderer, draw }
}
// Land without a hill to hide anything.
const flat = { revision: 0, hidden: () => assert.fail('nobody walks here') }
function eye(turn, step = 0, look = 0) {
  const camera = new T.PerspectiveCamera(50, 16 / 9, .1, 4000)
  camera.position.set(700 * Math.sin(turn * 2.3) + step, 2 + turn % 7, 260 * Math.cos(turn * 1.9) - step)
  camera.rotation.set(.1 * Math.sin(turn), turn * 1.1 + look, 0, 'YXZ')
  camera.updateMatrixWorld()
  return camera
}
// Whether everything in view was drawn, except what is known to be hidden.
const corner = new T.Vector3(), frustum = new T.Frustum()
function complete(camera, { geometry: { index, attributes: { position } } }, { start, end }, hidden = () => false) {
  frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  for (let i = 0; i < index.count; i++) if (i < start || i >= end)
    if (frustum.containsPoint(corner.fromArray(position.array, 3 * index.array[i]))) assert.ok(hidden(corner), 'a face in view was left out')
}

test('of a long shape only the part that can be in view is drawn, also after a small step or turn', () => {
  // The road, and a dense fence that crosses the view from one side to the other.
  const fence = road(), { array } = fence.geometry.attributes.position
  for (let i = 0; i < array.length; i += 9) for (let k = 0; k < 9; k += 3) array.set([(i / 9 - 30000) * .008 + k / 300, 1 + k % 2, 0], i + k)
  const along = (turn, step = 0, look = 0) => {
    const camera = eye(0)
    camera.position.set(turn * 7.3 % 60 - 30 + 2 * step, 2, 90)
    camera.rotation.set(0, .3 * Math.sin(turn) + look, 0)
    camera.updateMatrixWorld()
    return camera
  }
  for (const [mesh, from] of [[road(), eye], [fence, along]]) {
    const scene = new T.Scene()
    scene.add(mesh)
    const { renderer, draw } = painter(scene)
    drawStretches(renderer, scene, flat)
    let sum = 0
    for (let turn = 0; turn < 40; turn++) {
      const camera = from(turn), part = draw(camera).get(mesh)
      complete(camera, mesh, part)
      assert.ok(part.start === Infinity || part.start % 3 === 0)
      sum += part.share
      // The choice holds for a while, and nothing is missing at the edge of the view.
      for (const [step, look] of [[.49, 0], [-.49, 0], [0, .034], [0, -.034], [.49, -.02]]) {
        const next = from(turn, step, look)
        assert.deepEqual(draw(next).get(mesh), part)
        complete(next, mesh, part)
      }
      const further = from(turn, 0, .1)
      complete(further, mesh, draw(further).get(mesh))
    }
    assert.ok(sum / 40 < .6, `${sum / 40}`)
  }
})

test('only fixed shapes are drawn in parts, one is measured for each picture, and their own hooks stay', () => {
  const scene = new T.Scene(), camera = eye(3), calls = []
  const first = road(), second = road(), moved = new T.Mesh(first.geometry, first.material), changing = road(), short = road(index.slice(0, 6000))
  moved.position.x = 40
  second.onBeforeRender = second.onAfterRender = function (...rest) { calls.push([this, rest.length]) }
  scene.add(first, second, moved, changing, short)
  scene.updateMatrixWorld()
  const { renderer, draw } = painter(scene)
  drawStretches(renderer, scene, flat)
  assert.equal(short.onBeforeRender, T.Object3D.prototype.onBeforeRender)
  const parts = () => { const drawn = draw(camera); return scene.children.map(mesh => drawn.get(mesh).share < 1) }
  assert.deepEqual(parts(), [true, false, false, false, false])
  assert.deepEqual(parts(), [true, true, false, false, false])
  assert.deepEqual(parts(), [true, true, false, true, false])
  assert.deepEqual(calls, Array(6).fill([second, 6]))
  changing.geometry.attributes.position.needsUpdate = true
  second.position.y = 9
  scene.updateMatrixWorld()
  assert.deepEqual(parts(), [true, false, false, false, false])
})

test('a shape that takes another list of faces from further away chooses again', () => {
  const scene = new T.Scene(), mesh = road(), near = mesh.geometry.index, camera = eye(3)
  // Every fifth face.
  const far = new T.BufferAttribute(near.array.filter((_, i) => Math.floor(i / 3) % 5 === 0), 1)
  let list = near
  mesh.onBeforeRender = () => mesh.geometry.setIndex(list)
  scene.add(mesh)
  const { renderer, draw } = painter(scene)
  drawStretches(renderer, scene, flat)
  assert.ok(draw(camera).get(mesh).share < 1)
  for (list of [far, near, far]) {
    const { start, share } = draw(camera).get(mesh)
    assert.ok(share < 1 && (start < list.count || start === Infinity))
  }
})

test('a phone that keeps its shapes on the card draws in parts what was measured before', () => {
  const scene = new T.Scene(), camera = eye(3), known = road(), other = road()
  const box = measure(known.geometry)
  known.geometry.computeBoundingBox()
  assert.ok(box.equals(known.geometry.boundingBox))
  scene.add(other, known)
  const { renderer, draw } = painter(scene)
  drawStretches(renderer, scene, flat)
  for (const { geometry: { index, attributes: { position } } } of [known, other]) for (const holder of [index, position])
    Object.defineProperty(holder, 'array', { get: () => assert.fail('the numbers would have to come back from the card') })
  for (let i = 0; i < 2; i++) {
    const drawn = draw(camera)
    assert.ok(drawn.get(known).share < 1)
    assert.equal(drawn.get(other).share, 1)
  }
})

test('a turn at a bend can leave just a short stretch of the road in view', () => {
  // Two road sections far enough apart to be divided into cells.
  // Only the first 24 triangles of the nearer one are ahead of the camera.
  const vertices = [], faces = []
  for (const x of [0, 800]) {
    const start = vertices.length / 3
    for (const z of [-40, 40]) vertices.push(x - 1, 0, z, x + 1, 0, z, x, 1, z)
    for (let i = 0; i < 4096; i++) {
      const j = i < 24 ? start : start + 3
      faces.push(j, j + 1, j + 2)
    }
  }
  for (const software of [false, true]) {
    const scene = new T.Scene(), shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3)).setIndex(faces)
    const road = new T.Mesh(shape, new T.MeshLambertMaterial())
    road.material.userData.pavement = true
    scene.add(road)
    assert.equal(cullCells(scene, { software }), 2)
    const { renderer, draw } = painter(scene)
    drawStretches(renderer, scene, flat, software)
    const camera = new T.PerspectiveCamera(65, 16 / 9, .1, 1500)
    const forward = draw(camera).get(road)
    complete(camera, road, forward)
    assert.equal(forward.end, 3 * (software ? 64 : 512))
    camera.rotation.y = Math.PI
    camera.updateMatrixWorld()
    complete(camera, road, draw(camera).get(road))
    camera.rotation.y = 0
    camera.updateMatrixWorld()
    assert.deepEqual(draw(camera).get(road), forward)
  }
})

test('the first reflection and street view can skip hidden paving before any measuring turn', () => {
  const scene = new T.Scene(), camera = eye(3), first = road(), path = road(), other = road(), lake = {}
  path.material.transparent = true
  path.material.userData.pavement = true
  scene.add(first, path, other)
  const { renderer, draw } = painter(scene)
  drawStretches(renderer, scene, flat, false, lake)
  // The first use may be a reflection. No CPU copy is left after the upload on a phone.
  for (const holder of [path.geometry.index, path.geometry.attributes.position])
    Object.defineProperty(holder, 'array', { get: () => assert.fail('reading back the path') })
  const reflected = draw(camera, lake)
  assert.ok(reflected.get(path).share < 1)
  assert.equal(reflected.get(first).share, 1)
  const street = draw(camera)
  assert.ok(street.get(path).share < 1)
  assert.ok(street.get(first).share < 1)
  assert.equal(street.get(other).share, 1)
})

test('mirrors get the whole shape, and a warm-up keeps what it has set', () => {
  const scene = new T.Scene(), mesh = road(), camera = eye(3), { drawRange } = mesh.geometry
  scene.add(mesh)
  const { renderer, draw } = painter(scene)
  drawStretches(renderer, scene, flat)
  const { start, end, share } = draw(camera).get(mesh)
  assert.ok(share < 1)
  assert.equal(draw(eye(17), {}).get(mesh).share, 1)
  assert.deepEqual(draw(camera).get(mesh), { start, end, share })
  // It draws one triangle of everything into a picture of its own.
  drawRange.count = 3
  assert.deepEqual(draw(camera, {}).get(mesh), { start: 0, end: 3, share: 3 / index.length })
  assert.equal(mesh.onBeforeShadow, T.Object3D.prototype.onBeforeShadow)
})

test('software lake draws trim to the reflected lens without using the walker’s horizon', () => {
  const scene = new T.Scene(), mesh = road(), lake = {}
  scene.add(mesh)
  const { renderer, draw } = painter(scene)
  // All the road is behind a wall for the walker. The lake sees over it.
  const land = { revision: 1, hidden() { assert.equal(renderer.target, null); return true } }
  drawStretches(renderer, scene, land, true, lake)
  const walker = eye(3)
  assert.equal(draw(walker).get(mesh).share, 0)
  for (let turn = 1; turn < 8; turn++) {
    const mirror = eye(turn)
    mirror.position.y = -3
    mirror.projectionMatrix.elements[6] = .45
    mirror.updateMatrixWorld()
    const span = draw(mirror, lake).get(mesh)
    assert.ok(span.share < 1)
    complete(mirror, mesh, span)
    assert.equal(draw(walker).get(mesh).share, 0)
  }
  assert.equal(draw(walker, {}).get(mesh).share, 1, 'unrelated render targets are untouched')
})

test('a fresh lake reflection trims submerged stretches but leaves room for snow along the waterline', () => {
  for (const software of [false, true]) {
    const scene = new T.Scene(), lake = new Reflector(new T.PlaneGeometry(1, 1))
    lake.rotation.x = -Math.PI / 2
    lake.updateMatrixWorld()
    const camera = new T.PerspectiveCamera(70, 16 / 9, .12, 6300)
    camera.position.y = 1.7
    camera.updateMatrixWorld()
    // At this distance even a small turn allowance would keep both submerged stretches.
    const shape = new T.BufferGeometry(), step = 3 * 1024
    shape.setAttribute('position', new T.Float32BufferAttribute([
      -1, -2, -220, 1, -2, -220, 0, -1, -220,
      -1, 2, -220, 1, 2, -220, 0, 3, -220,
      -1, -.4, -220, 1, -.4, -220, 0, -.2, -220,
    ], 3))
    const runs = [0, 3, 6, 0]
    shape.setIndex(Array.from({ length: runs.length * step }, (_, i) => i % 3 + runs[Math.floor(i / step)]))
    const mesh = new T.Mesh(shape, new T.MeshLambertMaterial())
    scene.add(mesh)
    const { renderer, draw } = painter(scene)
    drawStretches(renderer, scene, flat, software, lake.getRenderTarget())
    let reflected
    Object.assign(renderer, {
      xr: {}, shadowMap: {}, state: { buffers: { depth: { setMask() {} } } },
      setRenderTarget(target) { this.target = target },
      render(scene, mirror) {
        reflected = draw(mirror, this.target).get(mesh)
        complete(mirror, mesh, reflected)
      },
    })
    if (!software) {
      lake.onBeforeRender(renderer, scene, camera)
      assert.equal(reflected.share, 1, 'hardware defers measuring new shapes until a direct draw')
    }
    assert.equal(draw(camera).get(mesh).share, 1)
    lake.onBeforeRender(renderer, scene, camera)
    assert.deepEqual([reflected.start, reflected.end], [step, 3 * step])
    assert.equal(draw(camera).get(mesh).share, 1)
  }
})

test('terrain skips a hidden strip between visible banks, retaining the whole list for other passes', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 400)
  const geo = new T.BufferGeometry(), material = new T.MeshLambertMaterial()
  material.userData.terrain = true
  const mesh = new T.Mesh(geo, material), step = 3 * 512
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -40, 1, 0, -40, 1, 1, -40, -1, 0, 40, 1, 0, 40, 1, 1, 40], 3))
  geo.setIndex(Array.from({ length: 10 * step }, (_, i) => i % 3 + (i >= 2 * step && i < 8 * step ? 3 : 0)))
  scene.add(mesh)
  for (const full of [Infinity, geo.index.count]) {
    const { renderer } = painter(scene)
    let distant = false
    geo.drawRange.count = full
    mesh.onBeforeRender = () => { if (geo.drawRange.count !== 3) geo.drawRange.count = distant ? 0 : full }
    mesh.onAfterRender = T.Object3D.prototype.onAfterRender
    drawStretches(renderer, scene, flat)
    const ranges = []
    renderer.renderBufferDirect = (eye, where, g, mat, item) => {
      assert.ok(eye === camera && where === scene && g === geo && mat === material && item === mesh)
      ranges.push([g.drawRange.start, Math.min(g.index.count - g.drawRange.start, g.drawRange.count)])
    }
    function draw(yaw, target = null) {
      camera.rotation.y = yaw
      camera.updateMatrixWorld()
      renderer.target = target
      renderer.info.render.frame++
      mesh.onBeforeRender(renderer, scene, camera, geo, material, null)
      renderer.renderBufferDirect(camera, scene, geo, material, mesh, null)
      mesh.onAfterRender(renderer, scene, camera, geo, material, null)
      assert.deepEqual(geo.drawRange, { start: 0, count: target ? 3 : distant ? 0 : full })
      return ranges.splice(0)
    }
    const both = [[0, 2 * step], [8 * step, 2 * step]]
    assert.deepEqual(draw(0), both)
    assert.deepEqual(draw(.01), both)
    assert.deepEqual(draw(Math.PI), [[2 * step, 6 * step]])
    assert.deepEqual(draw(0), both)
    distant = true
    assert.deepEqual(draw(0), [[0, 0]])
    distant = false
    geo.drawRange.count = 3
    assert.deepEqual(draw(0, {}), [[0, 3]])
    geo.drawRange.count = full
    assert.deepEqual(draw(0), both)
  }
})

test('distant terrain still trims hidden strips after a phone releases the uploaded positions', () => {
  const dim = 1401
  const [tile] = groundTiles(new Int16Array(dim ** 2), { carve: () => null }, null, true)
  const transfer = buffersOf([tile])
  for (const boxes of [tile.rooms, tile.middleRooms, tile.coarseRooms]) assert.ok(transfer.includes(boxes.buffer))
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 4000)
  const material = new T.MeshLambertMaterial()
  material.userData.terrain = true
  terrainMeshes(scene, dim, [material], [0]).lay(structuredClone([tile], { transfer }))
  const [mesh] = scene.children, { geometry } = mesh, centre = geometry.boundingSphere.center
  const { renderer, draw } = painter(scene)
  drawStretches(renderer, scene, flat)
  const position = geometry.attributes.position, points = position.array
  let drawing = false
  Object.defineProperty(position, 'array', { get() {
    assert.ok(!drawing, 'drawing should not read positions back')
    return points
  } })
  const levels = new Set()
  for (const distance of [810, 1300, 810]) {
    // Aim past the tile centre, leaving its far right corner in the lens
    // and the first strip outside even with the allowance for turns.
    camera.position.copy(centre).add(new T.Vector3(200 + distance / Math.sqrt(3), 2, distance))
    camera.updateMatrixWorld()
    drawing = true
    const part = draw(camera).get(mesh)
    drawing = false
    levels.add(geometry.index)
    assert.ok(part.share > 0 && part.share < 1, `only the edge is visible at ${distance} m`)
    complete(camera, mesh, part)
  }
  assert.equal(levels.size, 2)
})

test('coarse terrain can skip a draw or shorten it, without splitting into two draws', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 400)
  const geo = new T.BufferGeometry(), material = new T.MeshLambertMaterial()
  material.userData.terrain = true
  const mesh = new T.Mesh(geo, material)
  // Two sides of the tile lie outside the view, but their common box crosses it.
  geo.setAttribute('position', new T.Float32BufferAttribute([
    -90, 0, -40, -89, 0, -40, -90, 1, -40,
    90, 0, -40, 91, 0, -40, 90, 1, -40,
    -1, 0, -40, 1, 0, -40, 1, 1, -40,
  ], 3))
  const faces = strips => new T.Uint16BufferAttribute(
    strips.flatMap(k => Array.from({ length: 3 * 128 }, (_, i) => 3 * k + i % 3)), 1,
  )
  const near = faces(Array(20).fill(2))
  geo.setIndex(near)
  let list = faces([0, 0, 0, 0, 1, 1, 1, 1])
  mesh.onBeforeRender = () => geo.setIndex(list)
  scene.add(mesh)
  const { renderer, draw } = painter(scene)
  renderer.renderBufferDirect = () => assert.fail('a second draw for a coarse tile')
  drawStretches(renderer, scene, flat)
  assert.equal(draw(camera).get(mesh).share, 0)
  assert.equal(draw(camera, {}).get(mesh).share, 1)
  camera.rotation.y = Math.PI / 3
  camera.updateMatrixWorld()
  const part = draw(camera).get(mesh)
  assert.equal(part.share, .5)
  complete(camera, mesh, part)
  camera.rotation.y = 0
  camera.updateMatrixWorld()
  list = near
  assert.equal(draw(camera).get(mesh).share, 1)
  list = faces([2, 0, 0, 0, 0, 0, 0, 2])
  assert.equal(draw(camera).get(mesh).share, 1)
})

test('the ground lists each of its squares once, and those that follow each other lie together', () => {
  for (const stride of [1, 2, 4]) {
    const squares = inStrips(100, stride)
    assert.equal(squares.length, (100 / stride) ** 2)
    assert.equal(new Set(squares.map(String)).size, squares.length)
    for (const [x, z] of squares) assert.ok(x >= 0 && x < 100 && z >= 0 && z < 100 && x % stride === 0 && z % stride === 0)
    for (let i = 0; i + 128 <= squares.length; i += 128) for (const k of [0, 1]) {
      const along = squares.slice(i, i + 128).map(square => square[k])
      assert.ok(Math.max(...along) - Math.min(...along) < 33 * stride)
    }
  }
})

test('what lies behind a hill is left out, once the land has been asked about it from this place', () => {
  const scene = new T.Scene(), { geometry: { index: list, attributes }, material } = road(), camera = eye(3), beyond = 100
  const meshes = Array.from({ length: 100 }, () => new T.Mesh(new T.BufferGeometry().setAttribute('position', attributes.position).setIndex(list), material))
  const land = { revision: 0, asked: 0, hidden({ min }, mesh) { assert.ok(meshes.includes(mesh)); this.asked++; return min.x > beyond } }
  for (const mesh of meshes) measure(mesh.geometry)
  scene.add(...meshes)
  const { renderer, draw } = painter(scene)
  const visibility = { slow: false, haze: () => 0 }
  drawStretches(renderer, scene, land, false, null, visibility)
  const open = draw(camera).get(meshes[0]).share
  assert.equal(land.asked, 0)
  for (land.revision = 1; land.revision < 3; land.revision++) {
    const before = land.asked, shares = []
    let last = 0
    for (let i = 0; i < 5; i++) {
      last = land.asked
      shares.push(draw(camera).get(meshes.at(-1)).share)
      assert.ok(land.asked - last <= 300, 'not all at the same time')
    }
    assert.ok(land.asked > before + 300 && land.asked === last, `once from each place, ${land.asked - before}`)
    assert.ok(shares[4] < open && shares[4] <= shares[0], `${shares} of ${open}`)
  }
  complete(camera, meshes[5], draw(camera).get(meshes[5]), ({ x }) => x > beyond)

  // Each new position gets a fresh allowance. A struggling desktop
  // can hide more of the road immediately, then go back to normal.
  for (const slow of [true, false]) {
    visibility.slow = slow
    land.revision++
    const before = land.asked
    const parts = draw(camera)
    const checks = land.asked - before
    if (slow) assert.ok(checks > 300 && checks <= 1500)
    else assert.equal(checks, 300)
    complete(camera, meshes[5], parts.get(meshes[5]), ({ x }) => x > beyond)
  }
})

test('turns can find hills inside a tile without using up the end checks or hiding unknown ground', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 400)
  const material = new T.MeshLambertMaterial(), geo = new T.BufferGeometry(), step = 3 * 256
  material.userData.terrain = true
  // The entire tile fits the lens. A hill hides 100 of 102 patches.
  geo.setAttribute('position', new T.Float32BufferAttribute([
    -1, 0, -40, 1, 0, -40, 1, 1, -40, -1, 0, -80, 1, 0, -80, 1, 1, -80,
  ], 3))
  geo.setIndex(Array.from({ length: 102 * step }, (_, i) => i % 3 + (i >= step && i < 101 * step ? 3 : 0)))
  const mesh = new T.Mesh(geo, material)
  scene.add(mesh)
  let checks = 0
  const land = { revision: 1, hidden: box => { checks++; return land.revision === 1 && box.max.z < -60 } }
  const { renderer } = painter(scene)
  drawStretches(renderer, scene, land)
  const ranges = []
  renderer.renderBufferDirect = () => {
    const { start, count } = geo.drawRange
    ranges.push([start / step, Math.min(count, geo.index.count - start) / step])
  }
  function draw(yaw) {
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    renderer.info.render.frame++
    const args = [renderer, scene, camera, geo, material, null]
    mesh.onBeforeRender(...args)
    renderer.renderBufferDirect()
    mesh.onAfterRender(...args)
    assert.deepEqual(geo.drawRange, { start: 0, count: Infinity })
    return ranges.splice(0)
  }
  const first = draw(0)
  assert.ok(checks < 102 && checks > 10)
  assert.deepEqual(first, [[0, 1], [checks - 1, 103 - checks]])
  assert.deepEqual(draw(0), [[0, 1], [101, 1]])
  assert.equal(checks, 102)
  assert.deepEqual(draw(.12), [[0, 1], [101, 1]])
  assert.equal(checks, 102)
  land.revision++
  assert.deepEqual(draw(.12), [[0, 102]])
})

test('short paving sections leave enough checks for the next hill on the same turn', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 400)
  const { renderer, draw } = painter(scene), step = 64 * 3, visible = []
  // The road goes behind a hill and comes back into sight. The
  // remaining roads are entirely out of sight beyond the ridge.
  const surface = new T.MeshLambertMaterial()
  surface.userData.pavement = true
  for (let i = 0; i < 60; i++) {
    const g = new T.BufferGeometry(), winds = i < 36
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -40, 1, 0, -40, 1, 1, -40, -1, 0, -90, 1, 0, -90, 1, 1, -90], 3))
    const indices = new Uint16Array(125 * step)
    for (let n = 0; n < indices.length; n++) indices[n] = n % 3 + (winds && (n < step || n >= 124 * step) ? 0 : 3)
    g.setIndex(new T.BufferAttribute(indices, 1))
    measure(g, step)
    scene.add(new T.Mesh(g, surface))
  }
  const land = { revision: 1, hidden: box => box.max.z < -60 }
  renderer.renderBufferDirect = (eye, where, g) => visible.push({ ...g.drawRange })
  drawStretches(renderer, scene, land, true)
  const front = [...draw(camera).values()]
  assert.ok(front.slice(0, 36).every(part => part.end === step))
  assert.ok(front.slice(36).every(part => part.share === 0))
  assert.deepEqual(visible, Array(36).fill({ start: 124 * step, count: step }))
})

test('software can skip a hidden middle stretch of several new streets on the first frame', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 400), step = 3 * 1024
  const { renderer, draw } = painter(scene), resumes = []
  for (let i = 0; i < 4; i++) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -40, 1, 0, -40, 1, 1, -40, -1, 0, 40, 1, 0, 40, 1, 1, 40], 3))
    geo.setIndex(Array.from({ length: 6 * step }, (_, j) => j % 3 + (j >= step && j < 5 * step ? 3 : 0)))
    scene.add(new T.Mesh(geo, new T.MeshLambertMaterial()))
  }
  renderer.renderBufferDirect = (eye, where, g) => resumes.push({ ...g.drawRange })
  drawStretches(renderer, scene, flat, true)
  for (const part of draw(camera).values()) assert.deepEqual([part.start, part.end], [0, step])
  assert.deepEqual(resumes, Array(4).fill({ start: 5 * step, count: step }))
  for (const part of draw(camera, {}).values()) assert.equal(part.share, 1, 'full mirror')
  assert.equal(resumes.length, 4)
})

for (const terrain of [false, true]) test(`software skips short hidden stretches of ${terrain ? 'terrain' : 'street'} between visible runs`, () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 400)
  const { renderer, draw } = painter(scene), resumes = [], step = 3 * 256
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -40, 1, 0, -40, 1, 1, -40, -1, 0, 40, 1, 0, 40, 1, 1, 40], 3))
  const visible = [true, false, false, true, false, false, false, true]
  g.setIndex(Array.from({ length: visible.length * step }, (_, i) => i % 3 + (visible[Math.floor(i / step)] ? 0 : 3)))
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial())
  mesh.material.userData.terrain = terrain
  scene.add(mesh)
  renderer.renderBufferDirect = (eye, where, geo) => resumes.push({ ...geo.drawRange })
  drawStretches(renderer, scene, flat, true)
  assert.equal(draw(camera).get(mesh).end, step)
  assert.deepEqual(resumes, [{ start: 3 * step, count: step }, { start: 7 * step, count: step }])
  assert.equal(draw(camera, {}).get(mesh).share, 1)
  assert.equal(resumes.length, 2)
})

test('a winding street keeps every visible crossing and skips the eight longest hidden blocks on software', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 400)
  const { renderer, draw } = painter(scene), step = 3 * 256, ranges = []
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([
    -1, 0, -40, 1, 0, -40, 1, 1, -40, -1, 0, 40, 1, 0, 40, 1, 1, 40,
  ], 3))
  const blocks = [3, 2, 5, 3, 3, 2, 3, 3, 6, 5]
  const patches = [true]
  for (const size of blocks) patches.push(...Array(size).fill(false), true)
  geo.setIndex(Array.from({ length: patches.length * step }, (_, i) => i % 3 + (patches[Math.floor(i / step)] ? 0 : 3)))
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial())
  scene.add(mesh)
  renderer.renderBufferDirect = () => ranges.push([geo.drawRange.start / step, geo.drawRange.count / step])
  drawStretches(renderer, scene, flat, true)
  for (const yaw of [0, .01, Math.PI, 0]) {
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    const { start, end } = draw(camera).get(mesh)
    ranges.unshift([start / step, (end - start) / step])
    assert.equal(ranges.length, yaw === Math.PI ? 1 : 9)
    const sent = ranges.flatMap(([first, n]) => Array.from({ length: n }, (_, k) => first + k))
    assert.ok(sent.every((i, k) => !k || sent[k - 1] < i))
    const facingFront = yaw !== Math.PI
    for (const [i, front] of patches.entries()) if (front === facingFront) assert.ok(sent.includes(i))
    if (yaw !== Math.PI) assert.equal(sent.length, blocks.length + 1 + 4)
    assert.deepEqual(geo.drawRange, { start: 0, count: Infinity })
    ranges.length = 0
  }
})

test('transparent paths, creeks and static contact shading keep their visible runs in order inside a single pass', () => {
  const camera = new T.PerspectiveCamera(60, 1, .1, 400), step = 3 * 256
  const paving = { userData: { pavement: true } }
  const creek = { userData: { still: true }, side: T.DoubleSide, forceSinglePass: true }
  const contact = new T.ShaderMaterial({ transparent: true, depthWrite: false, ...creek })
  const both = { ...paving, side: T.DoubleSide }
  for (const software of [false, true]) for (const options of [paving, creek, contact, both]) {
    const scene = new T.Scene(), geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute([
      -1, 0, -40, 1, 0, -40, 1, 1, -40, -1, 0, 40, 1, 0, 40, 1, 1, 40,
    ], 3))
    // Three visible runs of one, two and three strips, with two long gaps.
    const front = i => i < 1 || (i >= 11 && i < 13) || i >= 22
    geo.setIndex(Array.from({ length: 25 * step }, (_, i) => i % 3 + (front(Math.floor(i / step)) ? 0 : 3)))
    const material = options === contact ? contact : new T.MeshLambertMaterial({ transparent: true, ...options })
    const mesh = new T.Mesh(geo, material), { renderer } = painter(scene), events = []
    scene.add(mesh)
    mesh.onBeforeRender = () => events.push('begin')
    mesh.onAfterRender = () => events.push('end')
    renderer.renderBufferDirect = () => {
      const { start, count } = geo.drawRange
      events.push([start / step, Math.min(geo.index.count - start, count) / step])
    }
    let checks = 0
    drawStretches(renderer, scene, { revision: 1, hidden() { checks++; return false } }, software)
    function draw(yaw, target = null) {
      camera.rotation.y = yaw
      camera.updateMatrixWorld()
      renderer.target = target
      renderer.info.render.frame++
      const args = [renderer, scene, camera, geo, material, null]
      mesh.onBeforeRender(...args)
      renderer.renderBufferDirect(camera, scene, geo, material, mesh, null)
      mesh.onAfterRender(...args)
      assert.deepEqual(geo.drawRange, { start: 0, count: Infinity })
      return events.splice(0)
    }
    const full = ['begin', [0, 25], 'end']
    const forward = options === both ? full : ['begin', [0, 1], [11, 2], [22, 3], 'end']
    assert.deepEqual(draw(0), forward)
    if (!software) assert.equal(checks, 2, 'only the ends ask about hills')
    assert.deepEqual(draw(.01), forward)
    assert.deepEqual(draw(Math.PI, {}), full, 'other render targets keep the whole list')
    if (options !== both) assert.deepEqual(draw(Math.PI), software ? ['begin', [1, 10], [13, 9], 'end'] : ['begin', [1, 21], 'end'])
    assert.deepEqual(draw(0), forward)
  }
})

test('storm hides only the fogged ends of a street and clear weather restores them at rest', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(90, 2, .1, 6200)
  camera.position.set(1100, 12, -450)
  camera.rotation.y = -Math.PI / 2
  camera.updateMatrixWorld()
  const xyz = [], faces = []
  for (const [depth, side] of [[700, 0], [395, 640], [80, 0], [1200, 0]]) {
    for (let i = 0; i < 1024; i++) {
      const k = xyz.length / 3, x = camera.position.x + depth, z = camera.position.z + side
      xyz.push(x, 12, z, x + 1, 12, z, x, 12, z + 1)
      faces.push(k, k + 1, k + 2)
    }
  }
  const shape = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(xyz, 3)).setIndex(faces)
  measure(shape)
  const street = new T.Mesh(shape), cabin = new T.Mesh(shape), ground = new T.Mesh(shape)
  ground.material.userData.terrain = true
  scene.add(street, cabin, ground)
  const { renderer, draw } = painter(scene)
  let fog = 0
  drawStretches(renderer, scene, { revision: 1, hidden: () => false }, false, null,
    { haze: eye => eye === camera ? fog : 0, outdoors: material => material !== cabin.material })
  assert.equal(draw(camera).get(street).share, 1)
  fog = .0064
  const wet = draw(camera)
  assert.deepEqual(wet.get(street), { start: 3072, end: 9216, share: .5 })
  assert.equal(wet.get(cabin).share, 1)
  assert.equal(wet.get(ground).share, 1)
  assert.equal(draw(camera.clone()).get(street).share, 1)
  assert.equal(draw(camera, {}).get(street).share, 1)
  assert.equal(draw(camera).get(street).share, .5)
  fog = 0
  assert.equal(draw(camera).get(street).share, 1)
})

test('only fully faded ground contact patches leave a software walking view', () => {
  for (const software of [true, false]) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(72, 16 / 9, .12, 4000)
    const material = contactShade(), sun = new T.DirectionalLight()
    const renderer = { software, domElement: { height: 396 }, getRenderTarget: () => target }
    let target = null
    camera.position.y = 2
    const patches = [80, 600, 900].map(z => {
      const mesh = new T.Mesh(new T.BoxGeometry(20, .1, 20).translate(0, 1, -z), material)
      mesh.geometry.computeBoundingBox()
      mesh.matrixAutoUpdate = false
      cullByBox(mesh, mesh.geometry.boundingBox)
      scene.add(mesh)
      return mesh
    })
    const update = ridgeCulling(scene, renderer, sun, new Int16Array(201 ** 2))
    const draw = () => {
      camera.updateProjectionMatrix()
      update(camera.near < .2 ? camera.position : null, renderer.domElement.height, camera.projectionMatrix.elements[5])
      material.onBeforeRender(renderer, scene, camera)
      const frustum = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
      return patches.map(mesh => mesh.intersectsFrustum(frustum))
    }
    const all = [true, true, true], wide = [true, true, !software]
    assert.deepEqual(draw(), wide)
    const limit = 1 / material.uniforms.shadeFalloff.value
    assert.ok(software ? limit > 590 && limit < 610 : limit === Infinity)
    target = {}
    assert.deepEqual(draw(), all)
    assert.equal(material.uniforms.shadeFalloff.value, 0)
    target = null
    camera.zoom = 3
    assert.deepEqual(draw(), all)
    assert.equal(material.uniforms.shadeFalloff.value, 0)
    camera.zoom = 1
    renderer.domElement.height = 1080
    assert.deepEqual(draw(), all)
    renderer.domElement.height = 396
    assert.deepEqual(draw(), wide)
    camera.near = .5
    assert.deepEqual(draw(), all)
    assert.equal(material.uniforms.shadeFalloff.value, 0)
  }
})
