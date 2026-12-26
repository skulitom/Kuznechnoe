import test from 'node:test'
import assert from 'node:assert/strict'
import { barred } from '../src/barred.js'
import { terrain as H, roads, town } from './land.mjs'
import { levelCrossing } from '../src/levelCrossing.js'
import { railLocal, yardFrames } from '../src/stationPlan.js'
import { roadIndex } from '../src/roads.js'
import { railWires } from '../src/streets.js'
import { streetProps } from '../src/streetProps.js'

const plants = { posts: [], shrubs: [] }
const props = streetProps(null, H, plants.posts)
const poles = [], wires = [], batch = { vertices: [], uv: [], colours: [], index: [], face() {} }
const ctx = {
  H, rod: props.rod,
  frame(...args) {
    const f = props.frame(...args)
    return { ...f, box(u, h, w, width, height) {
      if (height > 6) poles.push(f.local(u, h, w))
    } }
  },
  cable(a, b) { wires.push([a, b]) },
}
levelCrossing({
  ...ctx, data: town, plants, asphalt: batch, apron: batch, roads: batch, gravel: batch, solid: batch, tops: batch,
})
const crossing = wires.splice(0)
railWires({ ...ctx, rails: town.rails, roadLookup: roads })

test('all four wires meet the first station portal and stop at the crossing on the diesel side', () => {
  const joins = crossing.filter(([a, b]) => a.z < b.z && wires.some(([p]) => b.distanceTo(p) < .001))
  assert.equal(joins.length, 8) // Four contacts and their four messenger wires
  assert.ok(wires.every(([a, b]) => a.z > 850 && b.z > 850))
  assert.ok(poles.every(p => p.z > 750))
})

test('the contact wire follows the grade and the poles stand clear of every turnout', () => {
  const tracks = roadIndex(town.rails.filter(([, platform]) => !platform).map(([line]) => [line, 4.1]))
  for (const p of poles) assert.ok(!tracks.blocked(p.x, p.z, null, 0), 'pole on track at ' + [p.x, p.z])
  const main = wires.filter(([, b]) => railLocal(b.x, b.z)[0] > yardFrames.at(-1)[0] + .001)
  assert.ok(main.length > 45)
  assert.equal(main.at(-1)[1].x, 2800)
  for (const [i, [a, b]] of main.entries()) {
    if (i) assert.ok(main[i - 1][1].distanceTo(a) < .001)
    assert.ok(a.distanceTo(b) < 49)
    for (let j = 0; j <= 10; j++) {
      const p = a.clone().lerp(b, j / 10)
      assert.ok(p.y - H(p.x, p.z) > 6, 'low contact at ' + [p.x, p.z])
    }
  }
})

test('the high voltage warning ends at the north portal', () => {
  const warning = barred(town)
  assert.equal(warning(587.4, 826.9), 'live')
  assert.equal(warning(552, 747.2), false)
  assert.equal(warning(496.1, 578.2), false)
})
