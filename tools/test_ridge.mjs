import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { browRise, browSite, scarpFaces } from '../src/churchScarp.js'
import { cragPlan } from '../src/cragPlan.js'
import { eastGrade, eastPines, ledge } from '../src/eastRidge.js'
import { heath } from '../src/heath.js'
import { sampler } from '../src/landscape.js'
import { outcropSurface } from '../src/outcrop.js'
import { places } from '../src/places.js'

const read = (name) => readFileSync(new URL('../public/geo/' + name, import.meta.url))
const raw = read('height.bin'), town = JSON.parse(read('town.json'))
const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
eastGrade(grid, town)
const H = sampler(grid)
const plan = cragPlan(scarpFaces(H), H)
const cliff = (x, z) => plan.level(x, z, H(x, z))
const { level, geo } = outcropSurface(browSite, cliff)
const top = (x, z) => level(x, z, cliff(x, z))

test('the church scarp stands on the steep part of the surveyed slope and faces the hollow', () => {
  let long = 0
  for (const c of plan.columns) {
    long += c.w
    assert.ok(c.nx < -0.8, 'faces west')
    // Ten metres either way the ground falls towards the face.
    assert.ok(H(c.x + 6, c.z) - H(c.x - 6, c.z) > 2.4, [c.x, c.z])
    assert.ok(c.top - H(c.x, c.z) < 3.1 && c.rise < 5, [c.x, c.z, c.rise])
  }
  assert.ok(long > 120 && long < 180, long)
  assert.ok(plan.columns.every((c) => c.bald && c.cut === 0))
  assert.ok(plan.fallen.length > 30)
})

test('the brow has low jointed slabs that stop behind the lip and leave the way in open', () => {
  assert.ok(geo.index.count / 3 < 30000)
  let slabs = 0, steps = 0
  for (let x = 1575; x < 1592; x += 0.25)
    for (let z = 443; z < 479; z += 0.25) {
      const over = top(x, z) - cliff(x, z)
      assert.ok(over > -0.001 && over < 0.95, [x, z, over])
      if (over > 0.1) slabs++
      if (Math.abs(browRise(x, z) - browRise(x + 0.25, z)) > 0.12 && over > 0.1) steps++
    }
  assert.ok(slabs > 900 && steps > 100, [slabs, steps])
  for (let x = 1600; x > ledge[0]; x -= 0.25) assert.ok(Math.abs(top(x, 460) - top(x - 0.25, 460)) < 0.2)
  for (const [x, z] of [[1600, 460], [1602, 487], [1596, 430], [1612, 480]]) assert.equal(top(x, z), H(x, z))
})

test('the dome of the church stays in sight over the rock', () => {
  const [u, v] = places.find((p) => p.id === 'church').pose, eye = top(...ledge) + 1.68
  for (let i = 0; i < 1; i += 0.002) {
    const x = ledge[0] + (u - ledge[0]) * i, z = ledge[1] + (v - ledge[1]) * i
    assert.ok(top(x, z) < eye + (42 - eye) * i - 0.2, [x, z])
  }
})

test('the ridge pines and the heather stand on rock or soil away from the drop', () => {
  for (const [x, z] of eastPines) {
    const y = [0, 1, 2, 3].map((i) => top(x + 0.3 * Math.cos(i * 1.571), z + 0.3 * Math.sin(i * 1.571)))
    assert.ok(Math.max(...y) - Math.min(...y) < 0.7, [x, z])
  }
  const rows = heath([browSite], level, cliff), count = [0, 0]
  for (let i = 0; i < rows.length; i += 5) {
    assert.ok(Math.hypot(rows[i] - ledge[0], rows[i + 2] - ledge[1]) > 2.4)
    count[rows[i + 4]]++
  }
  assert.ok(count[0] > 80 && count[1] > 20, count.join())
})
