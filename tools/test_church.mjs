import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { parish } from '../src/church.js'
import { naveCentre, naveRadius } from '../src/churchPlan.js'

// See references/photos/church.jpg for the west end, water.jpg for the east.
const scene = new T.Scene(), faces = [], noop = () => {}
class Batch {
  face(points) { faces.push(points) }
  finish() { return { material: new T.MeshLambertMaterial() } }
}
parish({
  scene, Batch, frame: () => ({ local: (u, y, w) => new T.Vector3(u, y, w), box: noop }),
  tops: new Batch(), rod: noop, cable: noop, H: () => 0, assets: {}, roadLookup: { blocked: () => true },
})

test('the middle arch shows above both end roofs and all ten drum lights have sloping sills', () => {
  const points = faces.flat()
  for (const side of [-1, 1]) {
    const end = naveCentre + side * naveRadius
    assert.ok(points.some(p => Math.abs(p.z) < .01 && p.y > 10 && p.y < 10.3 && (p.x - end) * side > .05))
  }
  const radius = p => Math.hypot(p.x - naveCentre, p.z)
  const sills = faces.filter(([a, b, c]) => a.y > 12.5 && a.y < 12.8 && c.y > a.y + .2 && radius(a) > radius(c) + .07)
  assert.equal(sills.length, 10)
})

test('the full dome and half dome use the same size gold sheets along the metal and around the rim', () => {
  const domes = scene.children.map(m => m.geometry).filter(g => g.type === 'LatheGeometry')
  assert.equal(domes.length, 2)
  for (const dome of domes) {
    const { points, phiLength } = dome.parameters, { uv } = dome.attributes
    const across = uv.getX(uv.count - 1)
    assert.ok(Number.isInteger(across))
    assert.ok(Math.abs(phiLength * points[0].x / across - .36) < .01)
    for (let j = 1; j < points.length; j++) {
      const along = uv.getY(j) - uv.getY(j - 1)
      assert.ok(Math.abs(points[j].distanceTo(points[j - 1]) / along - .36) < .001)
    }
  }
})
