import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Scene, Vector3 } from 'three'
import { drawUrns } from '../src/binModel.js'
import { openings, urns } from '../src/bins.js'

test('the shared steel urn seats its cover and leaves the drop to the first layer clear', () => {
  const scene = new Scene(), ground = (x, z) => .012 * x - .003 * z
  const bins = openings(ground)
  drawUrns(scene, ground)
  scene.updateMatrixWorld()
  assert.equal(scene.children.length, urns.length)
  for (const [i, mesh] of scene.children.entries()) {
    assert.equal(mesh.geometry, scene.children[0].geometry)
    assert.equal(mesh.geometry.groups.length, 0)
    const { x, z, point } = urns[i]
    const bin = bins.find(b => b.x === x && b.z === z)
    function surface(u, v) {
      const [a, b] = point(u, v)
      const ray = new Raycaster(new Vector3(a, bin.y + 1, b), new Vector3(0, -1, 0))
      return ray.intersectObject(mesh)[0].point.y
    }
    assert.ok(Math.abs(surface(0, .19) - bin.y) < 1e-5)
    for (const side of [-1, 1]) {
      const foot = surface(.225 * side, .16) - ground(x, z)
      assert.ok(foot > .076 && foot < .115)
    }
    // Even the widest throwables sit within 15.5 cm of the centre.
    for (const [u, v] of [[0, 0], [.155, 0], [-.155, 0], [0, .155], [0, -.155]]) {
      const gap = bin.y - bin.deep - surface(u, v)
      assert.ok(gap >= 0 && gap < .01)
    }
  }
})
