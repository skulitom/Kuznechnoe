import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { batch } from '../src/shopBatch.js'

test('floor shading follows the turned plinth and leaves the aisle and raised shelf clear', () => {
  const scene = new T.Group(), parts = batch(scene), map = new T.Texture()
  parts.floorPanel(map, { left: 3, right: 9, front: 1, back: 7 }, 0xffffff)
  parts.box(5, 0.3, 3, 2, 0.6, 0.5, 0xffffff, Math.PI / 2)
  parts.box(7, 1, 5, 2, 0.1, 1, 0xffffff)
  parts.finish()
  assert.equal(scene.children.length, 2)
  const floor = scene.children.find(m => m.material.map === map)
  const { data, width, height } = floor.material.aoMap.image
  const at = (x, d) => data[Math.floor((d - 1) * height / 6) * width + Math.floor((x - 3) * width / 6)]
  assert.ok(at(5, 2.2) < at(5.4, 2.2))
  assert.ok(at(5.4, 2.2) < at(5.6, 2.2))
  assert.equal(at(6, 3), 255)
  assert.equal(at(7, 5), 255)
  assert.equal(map.version, 0)
})
