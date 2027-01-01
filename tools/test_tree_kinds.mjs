import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { branchAtlas } from '../src/branchAtlas.js'
import { drawnKind, drawnKinds, grownAmongOthers, isLeafy, shapeOf, standAt, treeHeight, treeKind, treeKinds } from '../src/treeKinds.js'
import { nearbyTrees, treeShape } from '../src/treeDetail.js'
import { treeShade } from '../src/treeShade.js'
import { surveyWoods } from '../src/mushroomPlan.js'

import * as T from 'three'
import { ferns, timber, timberMesh } from '../src/undergrowth.js'
import { batchBox, batchReach, billboardTiles, plantCells } from '../src/spatialBatches.js'
import { forestRuins } from '../src/forestRuins.js'

const raw = readFileSync(new URL('../public/geo/trees.bin', import.meta.url))
const rows = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
const known = new Set(Object.values(treeKinds)), woods = surveyWoods(rows)

test('every surveyed tree has a kind that can be drawn', () => {
  const count = {}
  for (let i = 2; i < rows.length; i += 3) {
    const kind = treeKind(rows[i])
    if (!known.has(kind)) assert.fail(`kind ${kind} in row ${(i - 2) / 3}`)
    if (treeHeight(rows[i])) count[kind] = (count[kind] ?? 0) + 1
  }
  const all = Object.values(count).reduce((a, b) => a + b), share = name => count[treeKinds[name]] / all
  // The vegetation survey of the botanists counts twice as much pine wood as spruce wood.
  assert.ok(share('pine') > 1.5 * share('spruce') && share('pine') < 2.5 * share('spruce'), `${share('pine')} ${share('spruce')}`)
  assert.ok(share('birch') > 2 * share('alder') && share('birch') > 2 * share('aspen') && share('rowan') < .06, JSON.stringify(count))
})

test('pines, spruces and birches lead where satellite views show them', () => {
  const part = (x, z, r, kind) => {
    const stand = standAt(woods, x, z, r)
    assert.ok(stand.trees > 20, `${stand.trees} trees at ${x} ${z}`)
    return stand[kind] / stand.trees
  }
  // Granite hills west of the lake road, the hollow west of the town, old fields below the church.
  for (const [x, z, kind] of [[-970, -430, 'pine'], [710, 1690, 'pine'], [-1150, 430, 'spruce'], [1310, -1130, 'spruce'], [830, 550, 'birch'], [1230, 1090, 'birch']]) {
    assert.ok(part(x, z, 60, kind) > .5, `${kind} at ${x} ${z}: ${part(x, z, 60, kind)}`)
  }
  assert.ok(part(-1150, 430, 60, 'leafy') < .15)
})

test('the survey decides how a tree is drawn, and a photograph overrules it', () => {
  const { pine, spruce, birch, alder, aspen, rowan } = treeKinds, dice = [0, 1, 2, 3]
  assert.deepEqual(dice.map(d => drawnKind(pine, false, d)), [0, 0, 0, 0])
  assert.deepEqual(new Set(dice.map(d => drawnKind(spruce, false, d))), new Set([1, 2, 3]))
  assert.deepEqual(new Set(dice.map(d => drawnKind(birch, true, d))), new Set([4, 5]))
  for (const [kind, drawn] of [[alder, drawnKinds.alder], [aspen, drawnKinds.aspen], [rowan, drawnKinds.rowan]])
    for (const d of dice) assert.equal(drawnKind(kind, true, d), drawn)
  // Leaves where the survey has a conifer, and the other way round.
  for (const kind of known) for (const d of dice) {
    assert.ok(drawnKind(kind, true, d) >= 4 && drawnKind(kind, true, d) < 7.5)
    assert.ok(drawnKind(kind, false, d) < 3.5)
  }
  assert.deepEqual([spruce, birch, pine, alder, aspen, rowan].map(isLeafy), [0, 1, 0, 1, 1, 1])
})

test('what grows under the trees can ask which trees they are', () => {
  const list = [[0, 0, 100 + 256 * treeKinds.pine], [30, 0, 120 + 256 * treeKinds.spruce], [0, 40, 90 + 256 * treeKinds.aspen], [400, 0, 90 + 256 * treeKinds.birch], [10, 10, 30 + 256 * treeKinds.birch]]
  const few = surveyWoods(new Uint16Array(list.flatMap(([x, z, tree]) => [28000 + x, 28000 + z, tree])))
  const stand = standAt(few, 0, 0, 10)
  assert.equal(stand.trees, 3)
  assert.deepEqual([stand.pine, stand.spruce, stand.aspen, stand.birch, stand.leafy], [1, 1, 1, 0, 1])
  assert.ok(Math.abs(stand.tall - 31) < 1e-4 && stand.near < .001)
})

test('a tree has the shape of its age and its neighbours', () => {
  const base = [], species = [], add = (x, z, h, kind, variation = .5) => species.push(kind, .5, .5, variation) && base.push(x, 0, z, h) / 4 - 1
  // A wood with a tree every five metres, and the same kinds alone in a field.
  for (let x = 0; x <= 60; x += 5) for (let z = 0; z <= 60; z += 5) add(x, z, 14, drawnKinds.birch)
  const inside = [0, 1, 3, 4, 5, 7.25].map(kind => add(31, 32, 14, kind)), small = [0, 2, 4].map(kind => add(29, 28, 5, kind))
  const alone = [0, 1, 4, 7].map((kind, i) => add(400 + 60 * i, 400, 14, kind))
  const onTrunk = add(33, 28, 14, 1, 2.5), bush = add(30, 30, 9, 9, -1.3)
  grownAmongOthers(base, species)
  const shape = i => shapeOf(species[4 * i])
  assert.deepEqual(inside.map(shape), [0, 11, 11, 14, 14, 12])
  assert.deepEqual(small.map(shape), [13, 1, 2])
  assert.deepEqual(alone.map(shape), [0, 1, 2, 3])
  assert.deepEqual([species[4 * onTrunk], species[4 * bush]], [1, 9], 'a top on its own trunk and a bush keep theirs')
  // Each kind keeps its own bark and leaves, whatever its shape.
  for (const [from, to] of [[0, .5], [1, 3.5], [4, 5.5]]) for (const other of Object.values(drawnKinds)) if (other >= from && other < to) assert.ok(Math.floor(other) >= from)
})

test('old pines carry their needles high, young ones and firs in the open down to the ground', () => {
  const lowest = type => {
    const { position, surface } = treeShape(type).attributes
    let low = 1
    for (let i = 0; i < position.count; i++) if (surface.getZ(i) >= 0) low = Math.min(low, position.getY(i))
    return low
  }
  assert.ok(lowest(0) > .4 && lowest(12) > .38 && lowest(14) > .38, 'pines and slim leafy trees')
  assert.ok(lowest(13) < .12 && lowest(1) < .08, 'young pines and lone spruces')
  assert.ok(lowest(11) > .1 && lowest(11) < .3 && lowest(2) < .3, 'spruces and birches')
})

test('a folded spray shares identical corners and keeps the two heights of a trimmed tip', () => {
  let shared = 0, split = 0
  for (const type of [0, 1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14]) {
    const { index: { array }, attributes: { surface } } = treeShape(type)
    for (let i = 0; i < array.length;) {
      if (surface.getZ(array[i]) < 0) { i += 3; continue }
      // Two triangles on each side, the first touching the foot, the second the tip.
      assert.equal(array[i], array[i + 6])
      assert.equal(surface.getX(array[i]), .5)
      assert.equal(surface.getY(array[i]), 0)
      const left = array[i + 5], right = array[i + 11]
      assert.equal(surface.getX(left), .5)
      assert.equal(surface.getX(right), .5)
      assert.equal(left === right, surface.getY(left) === surface.getY(right))
      if (left === right) shared++
      else split++
      i += 12
    }
  }
  assert.ok(shared > 0 && split > 0)
})

test('the corners of a spray hold every twig, needle and leaf of its picture', () => {
  // Watch the painter's hand instead of the paper.
  const painted = [[], [], []], kept = [], page = globalThis.document
  let shift = [0, 0], from
  const put = (x, y) => { if (!shift[1] && Math.min(x, y) > 4 && Math.max(x, y) < 508) painted[shift[0] / 512]?.push([x / 512, 1 - y / 512]) }
  const pen = {
    save: () => kept.push([...shift]), restore: () => { shift = kept.pop() }, translate: (x, y) => { shift[0] += x; shift[1] += y },
    moveTo: (x, y) => put(...from = [x, y]), lineTo: put,
    quadraticCurveTo(a, b, x, y) {
      const [u, v] = from
      for (const t of [.25, .5, .75, 1]) put((1 - t) ** 2 * u + 2 * t * (1 - t) * a + t * t * x, (1 - t) ** 2 * v + 2 * t * (1 - t) * b + t * t * y)
      from = [x, y]
    },
  }
  const nothing = () => ({ addColorStop() {} })
  globalThis.document = { createElement: () => ({ getContext: () => new Proxy(pen, { get: (its, name) => its[name] ?? nothing, set: () => true }) }) }
  try { branchAtlas() } finally { globalThis.document = page }
  assert.ok(painted.every(({ length }) => length > 30000))
  for (let type = 0; type < 15; type++) {
    const { index: { array }, attributes: { surface } } = treeShape(type), sides = new Map()
    for (let i = 0; i < array.length; i += 6) {
      const tile = surface.getZ(array[i]), corners = [...new Set(array.slice(i, i + 6))].map(k => [surface.getX(k), surface.getY(k)])
      if (tile >= 0 && tile < 3) sides.set(tile + ':' + corners, [tile, corners])
    }
    assert.equal(sides.size % 2, 0)
    for (const [tile, corners] of sides.values()) {
      const right = corners.some(([x]) => x > .5), turn = Math.sign(corners.reduce((sum, [x, y], k) => sum + x * corners[(k + 1) % 4][1] - y * corners[(k + 1) % 4][0], 0))
      // A bush shows either of the two leafy sprays.
      for (const [u, v] of type >= 7 && type < 10 ? [...painted[1], ...painted[2]] : painted[tile]) if (right === u > .5)
        for (const [k, [x, y]] of corners.entries()) {
          const [p, q] = corners[(k + 1) % 4], beyond = -turn * ((p - x) * (v - y) - (q - y) * (u - x)) / Math.hypot(p - x, q - y)
          if (beyond > .5 / 512) assert.fail(`${type}: ${u}, ${v} lies ${beyond * 512} points outside`)
        }
    }
  }
})

test('a turn culls parts of a dense stand while keeping its crowns, distance bands and shadows', () => {
  const source = new T.InstancedBufferGeometry(), bases = [], species = []
  // Three groups in one 560 m square, the first two in the same half.
  for (let i = 0; i < 7200; i++) {
    const band = Math.floor(i / 3) % 3
    bases.push([-550, -420, -10][i % 3], 0, -110 + i % 80, 12)
    species.push(band === 0 ? 8 : 1, i / 8192, .5, band === 1 ? .1 : .8)
  }
  const attr = data => new T.InstancedBufferAttribute(new Float32Array(data), 4)
  source.setAttribute('base', attr(bases))
  source.setAttribute('species', attr(species))
  const material = new T.ShaderMaterial(), tiles = billboardTiles(source, material, 560, true)
  assert.equal(billboardTiles(source, material, 560).length, 1, 'other billboards keep their original tiles')
  const camera = new T.PerspectiveCamera(72, 1.6, .12, 6300)
  function seen(x, direction) {
    camera.position.set(x, 2, -70)
    camera.lookAt(x + direction, 2, -70)
    camera.updateMatrixWorld()
    const view = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    let count = 0
    for (const tile of tiles) if (tile.intersectsFrustum(view)) {
      tile.onBeforeRender(null, null, camera)
      count += tile.geometry.instanceCount
    }
    return count
  }
  assert.equal(seen(-300, 1), 2400)
  assert.equal(seen(-300, -1), 4800)
  assert.equal(seen(-1960, 1), 1600 + 800 + 800, 'only the far band reaches from the last two groups')
  const ids = new Set()
  for (const tile of tiles) {
    tile.onBeforeShadow()
    const { base, species } = tile.geometry.attributes
    for (let j = 0; j < tile.geometry.instanceCount; j++) {
      const i = species.getY(j) * 8192
      assert.equal(base.getX(j), bases[4 * i])
      assert.equal(base.getZ(j), bases[4 * i + 2])
      assert.ok(!ids.has(i))
      assert.ok(batchBox(tile).containsPoint(new T.Vector3(base.getX(j), 12, base.getZ(j))))
      ids.add(i)
    }
  }
  assert.equal(ids.size, 7200)
  assert.equal(seen(-300, 1), 2400)
})

test('a distant grove keeps complete limbs and restores all bark for zoom and shadows', () => {
  const trees = timber()
  // Interleave thin and thick branches. Alternate which end is wider.
  for (let i = 0; i < 120; i++) {
    const r = [.024, .13, .065][i % 3]
    trees.wood(new T.Vector3(i / 10, 0, 0), new T.Vector3(i / 10, 2, 0), i % 2 ? r : .01, i % 2 ? .01 : r, 0x554433)
  }
  const data = trees.buffers(), mesh = timberMesh(data, { rocky_gravel: new T.Texture() })
  const camera = new T.PerspectiveCamera(90, 1), full = mesh.geometry.index
  const at = (z, zoom = 1) => {
    camera.position.z = z
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    mesh.onBeforeRender({ domElement: { height: 1080 } }, null, camera)
    return mesh.geometry.index
  }
  const limbs = at(220), trunks = at(450)
  assert.equal(batchBox(mesh), mesh.geometry.boundingBox)
  assert.equal(new Set(full.array).size, data.positions.length / 3)
  assert.equal(trunks.count, 20 * (12 + 6) * 6)
  assert.equal(limbs.count, trunks.count + 40 * 6 * 6)
  assert.deepEqual(limbs.array, full.array.slice(0, limbs.count))
  assert.deepEqual(trunks.array, full.array.slice(0, trunks.count))
  assert.equal(at(450, 4), full)
  at(600)
  mesh.onBeforeShadow()
  assert.equal(mesh.geometry.index, full)
  assert.equal(at(10), full)
})

test('the clearing keeps every stone up close but skips the grit from Novostroyek crossing', () => {
  const scene = new T.Scene()
  let seed = 37
  forestRuins(scene, () => 20, { value: new T.Vector3() }, { rocky_gravel: new T.Texture() }, { meadow: [] },
    () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296)
  const chips = scene.children.find(mesh => mesh.count === 3150)
  const reach = batchReach(chips), distance = batchBox(chips).distanceToPoint(new T.Vector3(571.4, 20, 835.6))
  assert.ok(reach(1080, 1.4) > 200 && reach(1080, 1.4) < distance)
  assert.ok(reach(1080, 8) > distance)
  assert.equal(chips.count, 3150)
})

test('patches preserve each planted matrix and tint and leave compact stands alone', () => {
  const stand = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 90)
  const matrix = new T.Matrix4(), tint = new T.Color()
  for (let i = 0; i < stand.count; i++) {
    stand.setMatrixAt(i, matrix.makeTranslation(1 + i % 3 * 20, i, 3))
    stand.setColorAt(i, tint.setScalar((i + 1) / 90))
  }
  assert.equal([...plantCells(stand, 60, 72)][0], stand)
  const patches = [...plantCells(stand, 60, 18)]
  assert.equal(patches.length, 3)
  const roots = new Set()
  for (const patch of patches) {
    assert.equal(patch.count, 30)
    for (let i = 0; i < patch.count; i++) {
      patch.getMatrixAt(i, matrix)
      patch.getColorAt(i, tint)
      const root = matrix.elements[13]
      assert.equal(matrix.elements[12], 1 + root % 3 * 20)
      assert.equal(tint.r, Math.fround((root + 1) / 90))
      roots.add(root)
    }
  }
  assert.equal(roots.size, stand.count)
})

test('ferns on opposite banks share detail while the hidden bank is culled', () => {
  const scene = new T.Scene(), page = globalThis.document
  const pen = new Proxy({}, { get: () => () => {} })
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  const roots = Array.from({ length: 128 }, (_, i) => [i % 12, i % 2 ? -160 : 160])
  const season = { value: new T.Vector3(), ferns: [] }
  try { ferns(scene, roots, season, () => .5, () => 0) } finally { globalThis.document = page }
  assert.equal(scene.children.length, 2)
  const [a, b] = scene.children
  assert.equal(a.geometry, b.geometry)
  assert.equal(a.material, b.material)
  assert.deepEqual(season.ferns, [a.material])
  const camera = new T.PerspectiveCamera(70, 1.5, .1, 3000)
  const view = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  assert.equal(scene.children.filter(m => m.intersectsFrustum(view)).length, 1)
  const full = a.geometry.index
  for (const patch of scene.children) {
    assert.equal(patch.count, 64 * 6)
    assert.equal(patch.instanceColor, null)
    assert.ok(patch.receiveShadow)
    camera.position.z = 0
    patch.onBeforeRender({software: true}, scene, camera)
    assert.equal(patch.geometry.index, full)
    camera.position.z = 800
    patch.onBeforeRender({software: true}, scene, camera)
    assert.ok(patch.geometry.index.count < full.count)
    patch.onBeforeShadow()
    assert.equal(patch.geometry.index, full)
  }
})

test('software distant wood keeps every fork and every corner of the same sprays', () => {
  function kept({ index, attributes: { position, normal, surface } }) {
    const starts = new Set(), corners = []
    for (let k = 0; k < index.count; k++) {
      const i = index.getX(k)
      if (surface.getZ(i) >= 0) {
        for (const a of [position, normal, surface]) corners.push(a.getX(i), a.getY(i), a.getZ(i))
      } else if (k % 3 === 0 && surface.getX(i) === 0) starts.add(i)
    }
    return { corners, stems: [...starts].map(i => [position.getX(i), position.getY(i), position.getZ(i)]) }
  }
  for (const type of [0, 1, 2, 3, 7, 8, 9, 10, 11, 12, 13, 14]) {
    const branches = [], twigs = []
    const full = treeShape(type, branches), far = treeShape(type, twigs, false, true)
    assert.deepEqual(twigs, branches)
    assert.deepEqual(kept(far), kept(full))
    assert.ok(far.index.count < full.index.count)
    assert.ok(far.attributes.position.count < full.attributes.position.count)
  }
})

test('software stands keep one tree per root through turns, steps, lens and resolution changes', () => {
  const source = new T.InstancedBufferGeometry(), shade = treeShade()
  const array = (items, size) => new T.InstancedBufferAttribute(Float32Array.from(items), size)
  source.setAttribute('base', array([-1, 0, -8, 8, 0, 0, -48, 8, 0, 0, 48, 8], 4))
  source.setAttribute('species', array([1, .5, .25, .25, 1, .25, .75, .5, 1, .75, .5, .75], 4))
  source.setAttribute('treeLimit', array([76, 76, 76], 1))
  shade.index(source.attributes.base, source.attributes.species)
  const full = treeShape(1).index.count, thin = treeShape(1, null, false, true).index.count
  assert.ok(thin < .8 * full)
  for (const software of [false, true]) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(72, 1.6)
    const light = { treeEye: { value: new T.Vector3() }, detailRadius: { value: 19 } }
    const refresh = nearbyTrees(scene, source, shade, light, null, '', () => 0, () => false,
      { forestCount: 0, range: 76, software })
    function seen(height = 396, fov = 72, yaw = 0, z = 0) {
      camera.position.set(0, 1.7, z)
      camera.rotation.y = yaw
      camera.fov = fov
      camera.updateProjectionMatrix()
      shade.update(camera.position)
      refresh(camera, height)
      const result = []
      for (const { visible, geometry } of scene.children) if (visible)
        for (let i = 0; i < geometry.instanceCount; i++) result.push([geometry.attributes.base.getZ(i), geometry.index.count])
      return result.sort(([a], [b]) => a - b)
    }
    const far = software ? thin : full
    assert.deepEqual(seen(), [[-48, far], [-8, full]])
    assert.deepEqual(seen(396, 72, Math.PI), [[48, far]])
    assert.deepEqual(seen(396, 15), [[-48, full], [-8, full]])
    assert.deepEqual(seen(1440), [[-48, full], [-8, full]])
    assert.deepEqual(seen(), [[-48, far], [-8, full]])
    assert.deepEqual(seen(396, 72, 0, -28), [[-48, far]], 'narrow branches a fraction of a pixel across')
    assert.deepEqual(seen(720, 72, 0, -28), [[-48, full]])
    assert.deepEqual(seen(396, 72, 0, -36), [[-48, full]])
  }
})
