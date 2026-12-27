import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { roubleModel } from '../src/roubleModel.js'

test('loose roubles rest flat and each denomination has its own raised face', () => {
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0)), faces = new Set()
  for (const value of [1, 2, 5, 10]) {
    const coin = roubleModel(value), other = roubleModel(value)
    assert.notEqual(coin, other)
    assert.equal(coin.geometry, other.geometry)
    assert.equal(coin.material, other.material)
    const g = coin.geometry
    assert.ok(g.attributes.position.count / 3 < 2000)
    for (const attribute of Object.values(g.attributes)) assert.ok(attribute.array.every(Number.isFinite))
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    assert.equal(min.y, 0)
    assert.ok(max.y < .01 && max.x >= .045 && max.x <= .06)
    assert.equal(max.x, max.z)
    // Sample the coin from above so an inverted or blank die fails too.
    function height(x, z) {
      ray.ray.origin.set(x * max.x, .1, z * max.z)
      return ray.intersectObject(coin)[0].point.y / max.y
    }
    const field = height(0, -.7)
    assert.ok(height(0, .62) > field, 'the rouble sign stands proud of the field')
    let face = ''
    for (let y = -5; y <= 2; y++) for (let x = -5; x <= 5; x++) face += Number(height(x / 10, y / 10) > field + .1)
    assert.match(face, /1/)
    faces.add(face)
  }
  assert.equal(faces.size, 4)
})
