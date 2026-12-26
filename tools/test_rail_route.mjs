import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { terrain as H, town } from './land.mjs'
import { footRails } from '../src/railFootpath.js'
import { trackRuns } from '../src/railTrack.js'
import { railPoint, serviceWagons, shunter } from '../src/stationPlan.js'
import { throughRoute } from '../src/railRoute.js'

const { beds } = footRails(town, H)
const runs = trackRuns(town.rails, beds, H)
const route = throughRoute(runs, beds)

test('the through road follows the steel over the marsh and across Novostroyek', () => {
  assert.ok(Math.abs(route.length - 7055.93) < .01)
  const at = s => route.sample(s, new Vector3())
  assert.equal(at(0).z, -2800)
  assert.equal(at(route.length).x, 2800)
  assert.equal(at(route.crossing).x, 587.4)
  assert.equal(at(route.crossing).z, 826.9)
  for (const { a } of beds.find(b => b.ref === 257711253).segments) {
    const p = route.nearest(a.x, a.z)
    assert.ok(p.distance < .001)
    assert.ok(Math.abs(at(p.s).y - a.y - .21) < .001)
  }
  for (const [u, w] of [...serviceWagons, shunter])
    assert.ok(route.nearest(...railPoint(u, w)).distance > 4.3)
})

test('a missing piece or a disconnected rail cannot carry a service', () => {
  assert.equal(throughRoute(runs, []), null)
  assert.equal(throughRoute(runs.filter(r => r.ref !== 701315583), beds), null)
  assert.equal(throughRoute(runs.filter(r => r.points[0].x !== 1571), beds), null)
})
