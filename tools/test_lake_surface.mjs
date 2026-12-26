import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { lakeGeometry } from '../src/lakeGeometry.js'

// Probe from the sky. A backwards triangle would be invisible from this side.
function surface(lakes) {
  const { geometry, mainLevel } = lakeGeometry(lakes)
  const mesh = new T.Mesh(geometry)
  const ray = new T.Raycaster()
  return {
    mainLevel,
    level(x, z) {
      ray.set(new T.Vector3(x, -z, 100), new T.Vector3(0, 0, -1))
      const [hit] = ray.intersectObject(mesh)
      return hit && mainLevel + hit.point.z
    },
  }
}

test('one mirror keeps lakes at their own heights and leaves islands dry', () => {
  const { mainLevel, level } = surface([
    [-4, [[0, 0], [10, 0], [10, 10], [0, 10]], []],
    [18, [[1200, 500], [1220, 500], [1220, 520], [1200, 520]],
      [[[1205, 505], [1205, 515], [1215, 515], [1215, 505]]]],
  ])
  assert.equal(mainLevel, 18)
  assert.equal(level(4, 7), -4)
  assert.equal(level(1202, 511), 18)
  assert.equal(level(1210, 510), undefined)
  assert.equal(level(-1, 5), undefined, 'only wild ponds need a strip under their banks')
})

test('banks reach outward for either winding of a pond, including the corner joins', () => {
  const ring = [[0, 0], [10, 0], [10, 10], [0, 10]]
  for (const bank of [ring, [...ring].reverse()]) {
    const { mainLevel, level } = surface([[27, bank, []]])
    assert.equal(mainLevel, 12)
    assert.equal(level(5, -2), 27)
    assert.equal(level(-1, -1), 27)
    assert.equal(level(-3, 5), undefined)
  }
})
