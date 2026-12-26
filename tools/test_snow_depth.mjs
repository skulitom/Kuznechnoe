import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Scene, Raycaster, Vector3 } from 'three'
import { pathLift } from '../src/footpaths.js'
import { bankWalks } from '../src/novostroyekAscent.js'
import { pathTiles } from '../src/pathTiles.js'
import { snowDrifts } from '../src/snowDrifts.js'
import { roadIndex } from '../src/roads.js'
import { packedDepth, snowCatch, snowField } from '../src/snowDepth.js'
import { batchesFor } from '../src/townBatch.js'
import { townPaving } from '../src/townPaving.js'

test('the same open field has wind-scoured stretches and knee-deep snow, with a loose layer that can melt away', () => {
  const state = { season: 3, freshSnow: 0 }
  const depth = snowField(() => 7, () => 1)
  depth.weather(state)
  const values = []
  for (let z = -24; z <= 24; z++) for (let x = -24; x <= 24; x++) values.push(depth(x, z))
  assert.ok(values.filter(v => v < .06).length > values.length * .1)
  assert.ok(values.filter(v => v > .4).length > values.length * .1)
  const old = depth(-4.3, 5.1)
  state.freshSnow = 1
  assert.ok(depth(-4.3, 5.1) > old)
  assert.ok(depth(-4.3, 5.1) <= .65)
  state.freshSnow = 0
  assert.equal(depth(-4.3, 5.1), old)
  state.season = 0
  state.freshSnow = 1
  assert.equal(depth(-4.3, 5.1), 0)
  assert.equal(depth.surface(-4.3, 5.1), 7)
})

test('cleared streets, buildings and water stay bare, paths stay easy even in fresh snow', () => {
  const walks = pathTiles()
  walks.add([{ x: -30, z: 0 }, { x: 30, z: 0 }], 1.3)
  const cover = snowCatch({
    trodden: roadIndex([[[[-30, 10], [30, 10]], 4]]),
    walks,
    clear: (x, z) => x > 20 || z < -10,
    landKind: x => x < -15 ? 1 : 8,
  })
  const depth = snowField(() => 0, cover)
  depth.weather({ season: 3, freshSnow: 1 })
  for (let x = -24.5; x < 19; x += .5) {
    assert.equal(depth(x, 9.3), 0)
    assert.equal(depth(x, -12.4), 0)
    assert.ok(depth(x, .6) > 0 && depth(x, .6) < .055)
  }
  assert.equal(depth(25, 2), 0)
  assert.ok(cover(-18, 5) < cover(18, 5))
  const cliff = snowField(x => x, cover)
  cliff.weather({ season: 3 })
  assert.equal(cliff(18, 5), 0)
})

test('settled and fresh snow stay below both edges of the shortcuts at the Forty Steps', () => {
  const H = (x, z) => 21 - .06 * (x - 1220) + .15 * (z - 9)
  const { walks, strip, footway } = townPaving({ areas: [], buildings: [] }, H, batchesFor(H))
  for (const [line, width] of bankWalks) strip(footway, line, width, .044, 0xb29983, 3.1)
  const depth = snowField(H, snowCatch({ walks, trodden: roadIndex([]), clear: () => false, landKind: () => 8 }))
  assert.ok(packedDepth < pathLift)
  for (const freshSnow of [0, 1]) {
    depth.weather({ season: 3, freshSnow })
    for (const [line, width] of bankWalks) for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z
      const len = Math.hypot(dx, dz), n = Math.ceil(len / .1)
      for (let j = 0; j <= n; j++) for (const side of [-1, 0, 1]) {
        const off = side * (width / 2 + .1) / len
        const X = x + dx * j / n - dz * off, Z = z + dz * j / n + dx * off
        assert.ok(depth(X, Z) <= packedDepth, [X, Z, freshSnow])
        assert.ok(depth.surface(X, Z) < H(X, Z) + pathLift)
      }
    }
  }
})

test('the snow grid respects a narrow tread across tile boundaries and follows its half-metre hollow', () => {
  const walks = pathTiles()
  walks.add([{ x: -2, z: -.5 }, { x: -2, z: -5 }], .7)
  walks.keepClear([[1, -2], [3, -2]], 1)
  assert.equal(walks.pavingDistance(-2, .75, 2), .9)
  assert.ok(walks.pavingDistance(-.8, -2, 2) < 1)
  assert.ok(walks.pavingDistance(4, -2, 2) < .5)
  const H = (x, z) => 10 - .065 * Math.max(0, 1 - 2 * Math.abs(z + .5))
  const depth = snowField(H, snowCatch({ walks, trodden: roadIndex([]), clear: () => false, landKind: () => 8 }))
  depth.weather({ season: 3, freshSnow: 1 })
  assert.equal(depth.surface(-2, -.5), H(-2, -.5) + depth(-2, -.5))
  assert.ok(depth(-2, 4) > packedDepth)
})

test('samples follow both triangles on sloping ground across zero and cache wraps', () => {
  let surveys = 0
  const depth = snowField((x, z) => 12 + x * .14 - z * .03, () => { surveys++; return 1 })
  const state = { season: 3, freshSnow: .57 }
  depth.weather(state)
  const at = (x, z) => {
    const p = depth.vertex(x, z)
    return p.y + p.bed + p.loose * state.freshSnow
  }
  const a = at(-1, 0), b = at(0, 0), c = at(-1, 1), d = at(0, 1)
  assert.ok(Math.abs(depth.surface(-.8, .3) - (.5 * a + .2 * b + .3 * c)) < 1e-9)
  assert.ok(Math.abs(depth.surface(-.3, .9) - (.6 * d + .1 * b + .3 * c)) < 1e-9)
  const count = surveys, old = depth(-.4, .7)
  state.freshSnow = .34
  depth(-.1, .8)
  assert.equal(surveys, count)
  depth(127.6, -127.3)
  state.freshSnow = .57
  assert.equal(depth(-.4, .7), old)
  for (const x of [-128, -1, -.5, 0, 1, 128]) {
    assert.ok(Math.abs(depth(x - 1e-6, .5) - depth(x + 1e-6, .5)) < 1e-6)
  }
})

test('a ray hits the same snow that carries the feet, even after moving and fresh snowfall', () => {
  const scene = new Scene(), depth = snowField((x, z) => 4 + .11 * z, () => 1)
  const draw = snowDrifts(scene, depth, null, {})
  const mesh = scene.children[0], state = { season: 2, mode: 'walk' }, eye = { x: -4.1, z: 6 }
  draw(state, eye)
  assert.ok(!mesh.visible)
  state.season = 3
  for (const [x, z, freshSnow] of [[-4.2, 1.75, 0], [-2.6, 5.35, .4], [5.3, 6.5, 1]]) {
    draw(Object.assign(state, { freshSnow }), { x, z })
    assert.ok(mesh.visible)
    const ray = new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0))
    const hit = ray.intersectObject(mesh)[0]
    assert.ok(hit.normal.y > .9)
    assert.ok(Math.abs(hit.point.y - depth.surface(x, z)) < .00001)
  }
  const before = mesh.geometry.attributes.position.version
  draw(state, { x: 7, z: 7 })
  assert.equal(mesh.geometry.attributes.position.version, before)
  state.mode = 'aerial'
  draw(state, eye)
  assert.ok(!mesh.visible)
})
