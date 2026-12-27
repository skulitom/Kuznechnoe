import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { sunShop } from '../src/sunShop.js'
import { roofField } from '../src/roofWalk.js'

test('the folded shop canopy meets both verges and carries the player smoothly on its crests', () => {
  const roof = roofField(), sheets = []
  class Batch {
    faces = []
    face(points) { this.faces.push(points) }
    finish(scene, map) {
      if (map === null) sheets.push(...this.faces)
      return { material: new T.MeshLambertMaterial() }
    }
  }
  const local = (x, y, z) => new T.Vector3(x, y, z), wall = new Batch()
  sunShop({
    frame: () => ({ local, box() {} }), rod() {}, H: () => 27.5,
    brick: wall, solid: wall, apron: wall, glass: new Batch(), tops: { roof },
    assets: { foliage: new T.Texture() }, scene: new T.Scene(), surface: () => new T.Texture(), Batch,
  })

  const canopy = sheets.filter(([a, b]) => a.y < 3 && b.x > a.x)
  const near = (a, b) => Math.abs(a - b) < .0001
  let x = 8.025, crest = false, valley = false
  for (const [a, b, c, d] of canopy) {
    assert.ok(near(a.x, x) && near(d.x, x) && near(b.x, c.x))
    x = b.x
    for (const p of [a, b, c, d]) {
      const y = roof.height(p.x, p.z, false, 3)
      assert.ok(near(y, 2.775 - p.z * .161 + .016))
      assert.ok(y >= p.y - .0001 && p.y >= y - .0161)
      crest ||= near(y, p.y)
      valley ||= near(y - .016, p.y)
    }
  }
  assert.ok(near(x, 11.815) && crest && valley)
})
