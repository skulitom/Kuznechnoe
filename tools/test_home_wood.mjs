import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fromWall, homeLeaf, homeWood, homeWoodAt, homeWoods, windowSpruce } from '../src/homeWood.js'
import { cactusWindow, flatDepth, rearWindows, rooms } from '../src/flatPlan.js'
import { halfWidth, stairPoint } from '../src/stairPlan.js'

const file = readFileSync('public/geo/trees.bin'), survey = new Uint16Array(file.buffer, file.byteOffset, file.length / 2)
const own = []
for (let i = 0; i < survey.length; i += 3) if (survey[i + 2] & 255) own.push([survey[i] / 10 - 2800, survey[i + 1] / 10 - 2800, (survey[i + 2] & 255) / 10])
const planted = (clear = () => true, standing = []) => {
  const plants = { trees: [], shrubs: [] }
  homeWood({ H: () => 20, plants, survey, standing, clear })
  return plants
}
const { trees, shrubs } = planted()

test('leafy woods close in on the south end of the house, as the views from above show', () => {
  for (const wood of homeWoods) {
    const here = trees.filter(([x, z]) => homeWoodAt(x, z) === wood)
    assert.ok(here.length > 35 && here.length < 90, `${wood.name} ${here.length}`)
    const leafy = here.filter(([, , , kind]) => kind >= 0).length / here.length
    assert.ok(leafy > 0.75, `${wood.name} is ${leafy} leafy`)
  }
  assert.equal(trees.length + shrubs.length / 8 < 560, true)
  for (const [x, z, h, kind] of trees) {
    assert.ok(homeWoodAt(x, z) && fromWall(x, z) >= 3.2)
    assert.ok(h > 5 && h < 17 && Number.isInteger(kind) && kind >= -4 && kind < 4, [h, kind])
  }
})

test('no two trees grow into one another, and paths and lanes stay open', () => {
  const all = [...own, ...trees]
  for (const [x, z] of trees) for (const [a, b] of all) if (a !== x || b !== z) assert.ok(Math.hypot(a - x, b - z) > 2.8, [x, z, a, b])
  const lane = (x, z, margin) => Math.abs(x - 1230) > margin + 1
  for (const [x] of planted(lane).trees) assert.ok(Math.abs(x - 1230) > 2.5)
  const [first] = trees
  assert.ok(planted(undefined, [[first[0], first[1], 9]]).trees.every(([x, z]) => Math.hypot(x - first[0], z - first[1]) > 2.8))
})

test('they bring their own numbers and are the same for everybody', () => {
  for (const tree of trees) assert.ok(tree.length === 10 && tree.slice(7).every(v => v >= 0 && v < 1))
  assert.deepEqual(planted().trees, trees)
  assert.equal(homeLeaf(1300, 400), false)
})

test('branches hang before the windows at the back, and the dark spruce stands at the end wall', () => {
  // Along the flat, from its back wall outwards.
  for (const { l, r } of Object.values(rearWindows)) {
    const x = (l + r) / 2
    const [px, pz] = stairPoint(halfWidth + x, -flatDepth - rooms.living[3])
    assert.ok(trees.some(([a, b, h]) => h > 6 && Math.hypot(a - px, b - pz) < 11), [px, pz])
  }
  const [sx, sz] = windowSpruce, [wx, wz] = stairPoint(halfWidth + 6.4, -flatDepth - cactusWindow.d)
  assert.ok(own.some(([x, z, h]) => Math.hypot(x - sx, z - sz) < 1 && h > 15))
  assert.equal(homeLeaf(sx, sz), false)
  for (const [x, z] of trees) {
    const k = ((x - wx) * (sx - wx) + (z - wz) * (sz - wz)) / ((sx - wx) ** 2 + (sz - wz) ** 2)
    if (k > 0.1 && k < 1) assert.ok(Math.hypot(x - wx - k * (sx - wx), z - wz - k * (sz - wz)) > 1.6, 'nothing in front of it')
  }
})
