// The garden steps, the Priozerskoye crossing and the beach, after photographs of January 2017.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { roadIndex } from '../src/roads.js'
import { walker } from '../src/walk.js'
import { bankBushes, gardenPoint, gardenTrees, huts, knollPines, knollSaplings, landingEye, poleAhead, bracedPole } from '../src/pondGardens.js'
import { culvert, hedgeLamp, highwayTrees, nestPole, wellRing, yardTrees } from '../src/kniPlan.js'
import { cornerGrove, cornerPoint, cornerView } from '../src/crossroads.js'
import { packedCorner, packedStreet, plainShoulder, thinSnow, troddenLane } from '../src/junctionSnow.js'
import { barPoint, beachBar } from '../src/pullUpBar.js'
import { clump, driftwood, sawnLog } from '../src/beachBank.js'
import { nearSlab } from '../src/beachStone.js'
import { kinds, plantPatches } from '../src/wildPlants.js'
import { footpaths } from '../src/footpaths.js'
import { yardStraw } from '../src/oldTrees.js'
import { heldAt, leavesAt, leavesOnly, variationGLSL } from '../src/treePlacement.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const raw = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
const roads = roadIndex(town.roads)

test('the new trees, poles and scrub leave every road clear', () => {
  const rows = { highway: [highwayTrees, 0.95], yards: [yardTrees, 0.6], pines: [knollPines, 0.9], garden: [gardenTrees, 0.7],
    saplings: [knollSaplings, 0.5], scrub: [bankBushes, 1], poles: [[poleAhead, bracedPole, hedgeLamp, nestPole, wellRing, culvert], 0.05] }
  for (const [name, [list, margin]] of Object.entries(rows)) {
    assert.ok(list.length)
    for (const [x, z] of list) assert.ok(!roads.blocked(x, z, null, margin), `${name} at ${x}, ${z}`)
  }
})

test('thick trunks stop a walker, and the steps and both roads stay open', () => {
  const p = walker(town, {}, true, H)
  for (const [x, z] of [...highwayTrees, ...yardTrees, ...knollPines, ...gardenTrees]) assert.ok(p.start(x, z, 0).error, `${x}, ${z}`)
  assert.ok(!p.start(...landingEye, 0).error)
  for (let w = -60; w <= 60; w += 1.5) assert.ok(!p.start(...cornerPoint(0, w), 0).error, 'the highway at ' + w)
  for (let u = 6; u <= 60; u += 1.5) assert.ok(!p.start(...cornerPoint(u, 1.1), 0).error, 'the lane at ' + u)
})

test('the knoll rises above the landing as in the panorama, and the road below keeps its level', () => {
  const eye = H(...landingEye) + 1.77
  const brow = H(...gardenPoint(-5.6, -19))
  assert.ok(brow > eye + 1.5 && brow < eye + 5, `${brow - eye} m above the eyes`)
  for (let u = -20; u <= 12; u += 2) assert.ok(H(...gardenPoint(u, -3)) < eye + 1.4)
  // Nothing hangs in the air: every hut has ground close under its floor all round.
  for (const [plot] of huts) {
    const level = plot.ring.map(p => H(...p))
    assert.ok(Math.max(...level) - Math.min(...level) < 2.6)
  }
})

test('young pines and brush keep out of the photographed views', () => {
  const grass = [], around = (cx, cz, r) => {
    for (let x = cx - r; x < cx + r; x += 0.7) for (let z = cz - r; z < cz + r; z += 0.7) grass.push(x, H(x, z), z, 0.6)
  }
  const inside = [gardenPoint(-6, -18), gardenPoint(0, 12), cornerPoint(18, -20), clump]
  for (const [x, z] of inside) around(x, z, 6)
  const rows = plantPatches({ grass, meadow: [] }, roads, footpaths(), () => false)
  const tall = [...rows.values()].flatMap(list => {
    const found = []
    for (let i = 0; i < list.length; i += 8) if (kinds.indexOf('pine') === list[i + 4] || kinds.indexOf('brush') === list[i + 4]) found.push([list[i], list[i + 2]])
    return found
  })
  for (const [x, z] of tall) assert.ok(inside.every(([a, b]) => Math.hypot(x - a, z - b) > 5), `${x}, ${z}`)
  assert.ok(cornerView(...cornerPoint(20, -20)) && !cornerView(...cornerPoint(20, -80)))
  assert.ok(cornerGrove(...cornerPoint(-10, 40)) && !cornerGrove(...cornerPoint(60, 0)))
})

test('straw stands beside the roads and round the granite, never in the water or on the bars', () => {
  const [garden, street, beach] = yardStraw(H, roads)
  for (const rows of [garden, street, beach]) {
    assert.ok(rows.length > 200 && rows.length % 4 === 0)
    for (let i = 0; i < rows.length; i += 4) {
      assert.ok(rows[i + 3] < 0 && rows[i + 3] > -1.3, 'the straw is there in winter')
      assert.ok(Math.abs(rows[i + 1] - H(rows[i], rows[i + 2])) < 0.05)
      assert.ok(!roads.blocked(rows[i], rows[i + 2], null, 0.1))
    }
  }
  for (let i = 0; i < beach.length; i += 4) {
    const [x, z] = [beach[i], beach[i + 2]]
    assert.ok(nearSlab(x, z, 0.6) || beachBar.posts.some(([u]) => { const [a, b] = barPoint(u); return Math.hypot(x - a, z - b) < 0.3 }))
  }
})

test('each bar ends in a taller pipe, and the two logs lie apart', () => {
  for (const { from, to, height } of beachBar.rails)
    for (const u of [from, to]) assert.ok(beachBar.posts.some(([v, top]) => v === u && top > height + 0.1))
  assert.ok(Math.hypot(sawnLog[0] - driftwood[0], sawnLog[1] - driftwood[1]) > 4)
})

test('the snow on the roads uses only names its shaders have', () => {
  for (const part of [packedStreet, packedCorner, plainShoulder, troddenLane, thinSnow]) {
    const open = part.match(/[{(]/g).length, close = part.match(/[})]/g).length
    assert.equal(open, close)
  }
  // The patched old strips have no size of their own, so the street must not ask for it there.
  assert.match(packedStreet, /#if STATION_ROAD\s+float wide=[\d.]+;\s+#else\s+float wide=vRoadSize\.x;/)
  assert.doesNotMatch(plainShoulder + troddenLane + packedCorner, /vRoadSize/)
})

test('needles and hedges use no feature that the shorter shader text has dropped', () => {
  const source = readFileSync('src/oldTreeCards.js', 'utf8')
  assert.doesNotMatch(source, /alphaToCoverage|envMap|normalMap|alphaHash/)
})

test('the leaves of the old trees fall without leaving twigs, and hang from the same branch ends', () => {
  // The marks as the shader reads them, run as JavaScript.
  const [, end] = variationGLSL.match(/float branchEnd\(float w\)\{return (.+?);\}/)
  const [, bare] = variationGLSL.match(/bool leavesOnly\(float w\)\{return (.+?);\}/)
  const [, slim] = variationGLSL.match(/float slimSpray\(float w\)\{return (.+?);\}/)
  const run = (code, w) => new Function('w', 'mod', 'return ' + code)(w, (a, b) => a - b * Math.floor(a / b))
  for (const share of [0, 0.3, 0.43, 0.98, 1.4]) for (const mark of [heldAt(share), leavesAt(share), leavesAt(share, true)]) {
    assert.ok(Math.abs(run(end, mark) - Math.min(0.98, share)) < 1e-9, `${mark}`)
    assert.equal(run(bare, mark), leavesOnly(mark))
    assert.equal(leavesOnly(mark), mark !== heldAt(share))
    assert.equal(run(slim, mark), mark === leavesAt(share, true) ? 0.52 : 1)
  }
})
