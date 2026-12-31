import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { eastGrade, eastMap } from '../src/eastRidge.js'
import { inRing } from '../src/edgeField.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { channels } from '../src/streams.js'
import { creekLogs, creekStones, creekWood, eastGrove, grove, groveBox, groveGLSL, laneEdge, logHeight } from '../src/creekWood.js'
import { Scene, Vector3 } from 'three'
import { findPond } from '../src/forestPondPlan.js'
import { reedCanopy } from '../src/railReeds.js'
import { marshLevel, railwayLake } from '../src/railMarsh.js'
import { programKind } from '../src/warmUp.js'
import { waterLilies } from '../src/waterLilies.js'
import * as mat from '../src/railMat.js'
import { railReeds, reedPlots, wetWood } from '../src/railReedPlan.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = eastMap(JSON.parse(read('town.json'))), file = read('height.bin')
const raw = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
eastGrade(raw, town)
const H = sampler(raw), roads = roadIndex(town.roads), streams = channels(town, H, roads)
const blocked = (x, z, gap) => roads.blocked(x, z, null, gap)
const empty = () => ({ trees: [], shrubs: [], meadow: [], flowers: [], grass: [] })
const plan = railReeds(town), plots = reedPlots(plan, mat, H, blocked)
const tufts = plots.flatMap(p => {
  const rows = p.make()
  return Array.from({ length: rows.length / 6 }, (_, i) => rows.slice(6 * i, 6 * i + 6))
})
// Metres to the nearest side of an outline.
const toLine = (ring, x, z) => Math.min(...ring.map(([p, q], i) => {
  const [u, v] = ring[(i + 1) % ring.length], dx = u - p, dz = v - q
  const t = Math.max(0, Math.min(1, ((x - p) * dx + (z - q) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - p - t * dx, z - q - t * dz)
}))
const around = empty()
wetWood(plan, H, blocked, around)

test('the first view of the lilies and reeds uses the vertex layout prepared during loading', () => {
  const scene = new Scene(), season = { value: new Vector3() }
  const lilies = waterLilies(scene, season, { value: 0 }, findPond(town.lakes), railwayLake(town.lakes))
  const reeds = reedCanopy(scene, plan, H, season, { value: 0 })
  const layout = mesh => Object.entries(mesh.geometry.attributes).map(([name, a]) => [name, a.itemSize])
  assert.equal(scene.children.length, 3)
  const before = scene.children.map(mesh => {
    assert.ok(!mesh.visible && !mesh.geometry.index)
    for (const a of Object.values(mesh.geometry.attributes)) assert.equal(a.count, 3)
    return [programKind(mesh), layout(mesh)]
  })
  lilies(1984, 169)
  lilies(274, -104)
  reeds({ position: { x: plan.box[0], z: plan.box[1] } })
  scene.children.forEach((mesh, i) => {
    assert.ok(mesh.geometry.index.count > 3)
    assert.deepEqual([programKind(mesh), layout(mesh)], before[i])
  })
})

test('reeds fill the mapped wetland and leave the tracks and the lake open', () => {
  const reeds = tufts.filter(t => t[4] === 2)
  assert.ok(reeds.length > 40000 && reeds.length < 90000, `${reeds.length}`)
  for (const [x, , z, size] of reeds) {
    assert.ok(plan.railGap(x, z) > 2.4, `reed on the track at ${x} ${z}`)
    assert.ok(size > .9 && size < 3, `${size}`)
  }
  // The outlines are kept on a 2 m grid. A few stems at the shore lean out over the lake.
  const out = reeds.filter(([x, , z]) => plan.onPond(x, z))
  assert.ok(out.length < .002 * reeds.length, `${out.length}`)
  for (const [x, , z] of out) assert.ok(toLine(plan.open, x, z) < 1.5, `reed on the open lake at ${x} ${z}`)
  // The middle of the bed is covered. A satellite shows no water there.
  for (const [x, z] of [[180, -400], [200, -420], [120, -620], [230, -480]]) assert.ok(plan.depth(x, z) > 4 && inRing(plan.marsh, x, z), `${x} ${z}`)
})

test('pale sedge stands on the floating mat and the pools stay clear', () => {
  const sedge = tufts.filter(t => t[4] === 3)
  assert.ok(sedge.length > 5000)
  for (const [x, , z] of sedge) assert.ok(mat.onMat(x, z, plan.lake) || toLine(plan.lake, x, z) < .5, `${x} ${z}`)
  // The main pool with its island, the round one and the northern one.
  for (const p of [[225, -224], [237, -285], [268, -367]]) assert.ok(!mat.onMat(...p, plan.lake), `${p}`)
  assert.ok(mat.onMat(255, -300, plan.lake) && mat.matFloor(255, -300) > marshLevel)
})

test('a visitor walks on the mat but not on the pools', () => {
  assert.ok(streams.floor(255, -300, H(255, -300)) >= marshLevel)
  assert.ok(streams.floor(237, -285, H(237, -285)) < marshLevel - .3)
})

test('trees of the wet wood keep off water, rails and paths', () => {
  assert.ok(around.trees.length > 600 && around.trees.length < 1300, `${around.trees.length}`)
  for (const [x, z, h] of around.trees) {
    assert.ok(plan.railGap(x, z) > 3 && !blocked(x, z, .5), `${x} ${z}`)
    assert.ok(!plan.onPond(x, z) && h > 1.5 && h < 17, `${x} ${z} ${h}`)
  }
})

test('planting is the same on every visit', () => {
  const again = empty()
  wetWood(plan, H, blocked, again)
  assert.deepEqual(again, around)
  assert.deepEqual(reedPlots(plan, mat, H, blocked)[60].make(), plots[60].make())
})

const creek = empty()
creekWood({ streams, H, blocked, plants: creek, taken: [] })
test('an alder wood closes over the creek between the railway and the lane', () => {
  assert.ok(creek.trees.length > 250 && creek.trees.length < 480, `${creek.trees.length}`)
  for (const [x, z] of creek.trees) {
    assert.ok(!blocked(x, z, .9) && !streams.inside(x, z, 0), `${x} ${z}`)
    // The satellite shows the ballast by the upper track, the lane and the power yard without crowns.
    assert.ok(grove(x, z) > 0 || eastGrove(x, z) > 0 || streams.nearest(x, z, 2).dist < 3.6, `${x} ${z}`)
  }
  // From the bridge one still looks up the open water.
  assert.ok(creek.trees.every(([, z]) => z < groveBox[3]))
  const along = streams.lines.find(({ pts }) => Math.abs(pts[0].x - 306.8) < 1).pts.filter(p => p.z < -20 && p.z > -120)
  const shaded = along.filter(p => creek.trees.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 5))
  assert.ok(shaded.length > .9 * along.length, `${shaded.length} of ${along.length}`)
})

test('the shader of the ground draws the same outline as the planting', () => {
  for (const number of ['.222', '.31', '318.5', '298.', '99.6', '74.5']) assert.ok(groveGLSL.includes(number), number)
  assert.ok(Math.abs(laneEdge(-20.1) - 361.04) < 1.2 && Math.abs(laneEdge(-74.5) - 349) < .1 && Math.abs(laneEdge(-114.1) - 353.7) < .5)
})

test('washed stones lie in the bed of the creek and the fallen trunks bridge it', () => {
  const stones = creekStones(streams, H)
  assert.ok(stones.length > 90 && stones.length < 260)
  for (const { x, z, y, r } of stones) {
    const { dist, width } = streams.nearest(x, z, 2)
    assert.ok(dist < 1.7 * width + .8 && r < .5, `${x} ${z}`)
    assert.ok(Math.abs(y - streams.floor(x, z, H(x, z))) < 1e-9)
  }
  for (const log of creekLogs) {
    assert.ok([log.a, log.b].every(p => !streams.inside(...p, 0)), 'both ends rest on a bank')
    const middle = [(log.a[0] + log.b[0]) / 2, (log.a[1] + log.b[1]) / 2]
    assert.ok(streams.inside(...middle, .6) && logHeight(log, H, .5) > streams.nearest(...middle, 2).level + .1, `${middle}`)
  }
})
