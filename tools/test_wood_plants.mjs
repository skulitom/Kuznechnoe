// The low plants of the forest, set out only where somebody goes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { surveyWoods } from '../src/mushroomPlan.js'
import { atlasRows, tile } from '../src/plantAtlas.js'
import { kinds, partPlants, plantShape } from '../src/wildPlants.js'
import { drift, woodPlants } from '../src/woodPlants.js'

const raw = readFileSync('public/geo/trees.bin')
const woods = surveyWoods(new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)))
const forest = ['bracken', 'horsetail', 'lily', 'sorrel', 'fir']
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
    assert.ok(forest.includes(p.kind) && p.y > 3 && p.size > .1 && p.size < 2)
    if (p.kind === 'horsetail') assert.ok(p.x > 1496)
  }
  for (const kind of forest) assert.ok(seen[kind] > 20, `${kind}: ${seen[kind]}`)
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

test('the new plants have finite shapes of a modest size, drawn on their own pictures', () => {
  const most = { bracken: 320, horsetail: 20, lily: 60, sorrel: 30, fir: 330 }
  for (const kind of forest) {
    const g = plantShape(kind), at = g.attributes.position, surface = g.attributes.surface
    assert.ok(Array.from(at.array).every(Number.isFinite), kind)
    assert.ok(g.index.count / 3 <= most[kind], `${kind} has ${g.index.count / 3} triangles`)
    for (let i = 0; i < at.count; i++) assert.ok(Math.hypot(at.getX(i), at.getZ(i)) < 1.6 && at.getY(i) < 1.35 && at.getY(i) > -.35, `${kind} ${at.getY(i)}`)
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
