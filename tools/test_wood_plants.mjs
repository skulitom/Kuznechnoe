// The low plants of the forest, set out only where somebody goes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { surveyWoods } from '../src/mushroomPlan.js'
import { atlasRows, tile } from '../src/plantAtlas.js'
import { kinds, onArrival, partPlants, plantShape, wildPlants } from '../src/wildPlants.js'
import { drift, habits, plantingHeight, woodPlants } from '../src/woodPlants.js'
import { treeKinds } from '../src/treeKinds.js'
import { floraRecords } from '../src/floraRecords.js'

const raw = readFileSync('public/geo/trees.bin')
const woods = surveyWoods(new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)))
const forest = [...Object.keys(habits), 'fir', 'rowan', 'juniper']
const key = (x, z) => Math.floor(x / 16) * 1000 + Math.floor(z / 16)
// All rows of the corners around a place.
function around(plants, x, z, r = 4) {
  const rows = []
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    const found = plants.get(key(x + 16 * i, z + 16 * j)) ?? []
    for (let k = 0; k < found.length; k += 5) rows.push({ x: found[k], y: found[k + 1], z: found[k + 2], size: found[k + 3], kind: kinds[found[k + 4]] })
  }
  return rows
}

test('every kind of forest plant grows somewhere, and horsetail only where it is damp', () => {
  const plants = woodPlants(new Map(), woods, () => 3, () => true, x => x > 1500), seen = {}
  for (const [x, z] of [[1500, 300], [0, 1300], [1300, -900], [-700, 400]]) for (const p of around(plants, x, z)) {
    seen[p.kind] = (seen[p.kind] ?? 0) + 1
    assert.ok(forest.includes(p.kind) && p.y > 3 && p.size > .1 && p.size < 2.7)
    if (p.kind === 'horsetail') assert.ok(p.x > 1496)
  }
  for (const kind of forest) assert.ok(seen[kind] > 20, `${kind}: ${seen[kind]}`)
})

// A wood of one kind of tree, 160 m across, with a tree every six metres.
function pure(kind) {
  const rows = []
  for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) rows.push(28000 + 60 * i + 25 * Math.sin(7 * i + 3 * j), 28000 + 60 * j + 25 * Math.cos(5 * i - 4 * j), 150 + 256 * treeKinds[kind])
  return woodPlants(new Map(), surveyWoods(new Uint16Array(rows)), () => 0, () => true)
}

test('what comes up depends on the trees: lilies under aspens, sorrel on the needles, tall herbs under alders', () => {
  const found = {}
  for (const kind of ['pine', 'spruce', 'birch', 'aspen', 'alder']) {
    const seen = found[kind] = { all: 0 }
    for (const p of around(pure(kind), 80, 80)) {
      seen[p.kind] = (seen[p.kind] ?? 0) + 1
      if (!['fir', 'rowan', 'juniper'].includes(p.kind)) seen.all++
    }
  }
  const most = name => Object.keys(found).reduce((a, b) => (found[a][name] ?? 0) > (found[b][name] ?? 0) ? a : b)
  for (const [name, kind] of Object.entries({ hairgrass: 'pine', reed: 'pine', maylily: 'spruce', oakfern: 'spruce', sorrel: 'spruce', sward: 'birch', bracken: 'aspen', lily: 'aspen', fern: 'alder', meadowsweet: 'alder', bramble: 'alder' }))
    assert.equal(most(name), kind, name + ' ' + JSON.stringify(found))
  // Cow-wheat grows under all but alders. A birch wood has next to no lilies, a spruce wood hardly any grass.
  assert.ok(['pine', 'spruce', 'birch', 'aspen'].every(kind => found[kind].cowwheat > 5 * (found.alder.cowwheat ?? 0) + 50), JSON.stringify(found))
  assert.ok((found.birch.lily ?? 0) < .3 * found.aspen.lily && (found.spruce.sward ?? 0) < .2 * found.birch.sward, JSON.stringify(found))
  assert.ok(!found.pine.fern && !found.pine.oakfern && !found.alder.juniper && !found.birch.fir)
  assert.ok(found.pine.juniper > 5 && found.birch.rowan > found.pine.rowan)
})

test('plants grow where visitors photographed them, junipers and rowans with their own height', () => {
  const plants = woodPlants(new Map(), woods, () => 0, () => true)
  for (const [kind, places] of Object.entries(floraRecords)) for (const [x, z, tall] of places) {
    const near = around(plants, x, z, 1).filter(p => p.kind === kind && Math.hypot(p.x - x, p.z - z) < 2.5)
    if (habits[kind]) assert.ok(near.length >= habits[kind][2], `${kind} at ${x}, ${z}: ${near.length}`)
    else assert.ok(near.some(p => p.x === x && p.z === z && Math.abs(p.size - Math.min(3.2, tall / 115)) < .01), `${kind} at ${x}, ${z}`)
  }
  // Where a path runs over the spot, the plant stands beside it.
  const [x, z] = floraRecords.juniper[0], path = woodPlants(new Map(), woods, () => 0, (a, b, r) => Math.abs(a - x) > 3 + r)
  assert.ok(around(path, x, z, 1).some(p => p.kind === 'juniper' && Math.abs(p.x - x) > 3 && Math.hypot(p.x - x, p.z - z) < 5))
})

test('they stay where they are, whichever way one comes, and are worked out only once', () => {
  let asked = 0
  const one = woodPlants(new Map(), woods, () => 0, () => ++asked > 0), other = woodPlants(new Map(), woods, () => 0, () => true)
  around(other, 1560, 340)
  assert.deepEqual(around(one, 1500, 300), around(other, 1500, 300))
  const before = asked
  around(one, 1500, 300)
  assert.equal(asked, before)
  // West and north of the middle of the map the corners have numbers below zero.
  assert.ok(around(one, -1100, -500).every(p => Math.abs(p.x + 1100) < 90 && Math.abs(p.z + 500) < 90))
  assert.ok(around(one, -1100, -500).length > 50)
})

test('spare steps prepare just the next ring of forest for turns and diagonal crossings', () => {
  for (const radius of [2, 3]) {
    let asked = 0, started = 0
    const patches = new Map(), plants = woodPlants(patches, woods, () => 0, () => ++asked > 0, undefined, undefined, () => {
      started++
      return []
    })
    const direct = woodPlants(new Map(), woods, () => 0, () => true)
    around(plants, 1500, 300, radius)
    const visible = patches.size, before = started
    const step = () => plants.ahead(1500, 300, radius + 1)
    assert.equal(step(), false)
    assert.equal(started, before + 1)
    let calls = 1
    while (!step()) assert.ok(++calls < 1000)
    assert.equal(started - before, 8 * (radius + 1))
    assert.equal(patches.size, visible)
    const warmed = asked
    for (const dx of [-16, 16]) for (const dz of [-16, 16]) {
      const visit = forest => around(forest, 1500 + dx, 300 + dz, radius)
      assert.deepEqual(visit(plants), visit(direct))
    }
    assert.equal(asked, warmed)
  }
})

test('they join the plants already there and leave room where they are told to', () => {
  const town = new Map([[key(1500, 300), new Float32Array([1501, 7, 301, .5, 0])]])
  const plants = woodPlants(town, woods, () => 0, x => x < 1502), rows = around(plants, 1500, 300, 0)
  assert.equal(rows[0].kind, 'clover')
  assert.ok(rows.length > 1 && rows.every(p => p.x < 1502))
  assert.equal(around(woodPlants(new Map(), woods, () => 0, () => false), 1500, 300).length, 0)
  const [p] = rows.slice(1).filter(p => p.size > .2)
  partPlants(plants, p.x, p.z, .3)
  assert.ok(around(plants, 1500, 300, 0).find(q => q.x === p.x && q.z === p.z).size < .14)
})

test('the outer patches show trees without growing distant herbs, then add the herbs on approach', () => {
  for (const [small, x, z] of [[true, 32.1, 32.1], [false, 48.1, 8]]) {
    const pine = [x, 1, z, 1, kinds.indexOf('pine')], grass = [x, 1, z, .5, kinds.indexOf('grass')]
    const patch = key(x, z), full = [], scene = new T.Scene()
    const plants = onArrival(k => {
      full.push(k)
      if (k === patch) return [...pine, ...grass]
    }, k => k === patch ? pine : undefined)
    const stream = wildPlants(scene, plants, { value: new T.Vector3() }, { value: 0 }, { value: 0 }, small, null)
    const see = name => {
      const { visible, geometry } = scene.getObjectByName(name)
      if (visible) {
        const { root } = geometry.attributes
        const count = geometry.instanceCount * root.itemSize
        assert.ok(count > 0 && count < root.array.length)
        assert.deepEqual(root.updateRanges, [{ start: 0, count }])
      }
      return visible
    }
    stream({ position: new T.Vector3(.1, 1, .1) })
    assert.equal(full.length, small ? 21 : 25)
    assert.ok(!full.includes(patch) && see('pine') && !see('grass'))
    stream({ position: new T.Vector3(16, 1, .1) })
    assert.ok(full.includes(patch) && see('pine') && see('grass'))
    stream({ position: new T.Vector3(15, 1, .1) })
    assert.ok(see('pine') && !see('grass'))
    assert.equal(full.filter(k => k === patch).length, 1)
  }
})

test('a clearing still shortens the trees and herbs when the first view is distant', () => {
  const tree = [8, 1, 8, 1, kinds.indexOf('pine')]
  for (const seen of [false, true]) {
    const plants = onArrival(() => [...tree, 8, 1, 8, .5, kinds.indexOf('grass')], () => tree)
    if (seen) assert.equal(plants.get(0, true), tree)
    partPlants(plants, 8, 8, .3)
    const rows = plants.get(0, true)
    assert.equal(rows[3], .13)
    assert.equal(rows[8], .13)
    assert.equal(plants.get(0), rows)
  }
})

test('the new plants have finite shapes of a modest size, drawn on their own pictures', () => {
  const most = {
    bracken: 320, horsetail: 20, lily: 60, sorrel: 30, fir: 330, fern: 60, cowwheat: 12, reed: 36, bramble: 48, maylily: 30,
    oakfern: 64, hairgrass: 8, sward: 10, rowan: 80, juniper: 170, strawberry: 16, seal: 40, meadowsweet: 24,
  }
  // Those of the lake shore grow in closed carpets, so there the limits are what they have now.
  const shore = { bogbean: 28, cinquefoil: 16, calla: 24, loosestrife: 6, lobelia: 120, waterhorsetail: 170, umbel: 168 }
  Object.assign(most, shore)
  for (const kind of [...forest, ...Object.keys(shore)]) {
    const g = plantShape(kind), at = g.attributes.position, surface = g.attributes.surface
    assert.ok(Array.from(at.array).every(Number.isFinite), kind)
    assert.ok(g.index.count / 3 <= most[kind], `${kind} has ${g.index.count / 3} triangles`)
    for (let i = 0; i < at.count; i++) assert.ok(Math.hypot(at.getX(i), at.getZ(i)) < 1.6 && at.getY(i) < (kind === 'reed' ? 2 : 1.35) && at.getY(i) > -.35, `${kind} ${at.getY(i)}`)
    for (let i = 0; i < surface.count; i++) assert.ok(surface.getZ(i) < 4 * atlasRows)
  }
  assert.equal(new Set(Object.values(tile)).size, Object.keys(tile).length)
  assert.ok(Math.max(...Object.values(tile)) < 4 * atlasRows)
})

test('the drifts run smoothly from one side of the forest to the other', () => {
  for (let x = -300; x < 300; x += .25) {
    const a = drift(x, 40, 9, 13), b = drift(x + .25, 40, 9, 13)
    assert.ok(a >= 0 && a <= 1 && Math.abs(a - b) < .08)
  }
})

test('checking a spot and planting its roots share one height, only at that spot', () => {
  let surveys = 0, checks = 0
  const soil = (x, z) => x * .2 - z * .3
  const height = plantingHeight((x, z) => { surveys++; return soil(x, z) })
  for (const [x, z] of [[0, 0], [1, 0], [1, -.01], [0, 0]]) {
    assert.equal(height(x, z), soil(x, z))
    assert.equal(height(x, z), soil(x, z))
  }
  assert.equal(surveys, 4)
  surveys = 0
  const at = key(1500, 300)
  const roots = woodPlants(new Map(), woods, height, (x, z) => {
    checks++
    return height(x, z) === soil(x, z)
  }).get(at)
  assert.ok(roots?.length && checks > 0)
  assert.deepEqual(roots, woodPlants(new Map(), woods, soil, () => true).get(at))
  assert.ok(surveys <= checks)
})

test('tentative forest growth shares unfinished work and commits rows only on arrival', () => {
  const town = new Map(), where = key(1500, 300)
  let asked = 0
  const plants = woodPlants(town, woods, () => 0, () => ++asked > 0)
  const direct = woodPlants(new Map(), woods, () => 0, () => true)
  let steps = 0
  while (!plants.further(where)) steps++
  assert.ok(steps >= 6)
  assert.equal(town.size, 0)
  const before = asked
  assert.deepEqual(plants.get(where), direct.get(where))
  assert.equal(asked, before)
  assert.ok(plants.get(where)?.length)
  assert.equal(plants.further(where + 1), false)
  assert.deepEqual(plants.get(where + 1), direct.get(where + 1))
  assert.equal(plants.further(where + 1), true)
})

test('selecting more places keeps only one view of unvisited forest rows', () => {
  const town = new Map(), started = []
  const plants = woodPlants(town, { each() {} }, () => 0, () => true, undefined, undefined, (i, j) => {
    started.push(1000 * i + j)
    return []
  })
  for (let n = 0; n < 50; n++) while (!plants.further(n));
  assert.equal(town.size, 0)
  assert.equal(started.length, 50)
  for (let n = 1; n < 50; n++) plants.get(n)
  assert.equal(started.length, 50)
  plants.get(0)
  assert.equal(started.length, 51)
})
