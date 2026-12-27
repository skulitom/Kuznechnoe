import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, SRGBColorSpace, Vector3 } from 'three'
import { installCanvas } from './pageParts.mjs'
import { roubleNote } from '../src/roubleNote.js'

installCanvas()

test('paper roubles share the fold, but each denomination gets its own print', () => {
  const sheet = roubleNote(100).geometry
  sheet.computeBoundingBox()
  const { min, max } = sheet.boundingBox
  assert.ok(Math.abs(max.x - min.x - .23) < .001 && Math.abs(max.z - min.z - .11) < .001)
  assert.equal(min.y, 0)
  assert.ok(max.y > .005 && max.y < .01)
  const prints = new Set()
  for (const amount of [100, 200, 500, 1000, 2000, 5000]) {
    const note = roubleNote(amount), next = roubleNote(amount)
    assert.notEqual(note, next)
    assert.equal(note.geometry, sheet)
    assert.equal(note.material, next.material)
    const { map } = note.material
    assert.equal(map.colorSpace, SRGBColorSpace)
    assert.equal(map.image.width, map.image.height * 2)
    prints.add(map)
  }
  assert.equal(prints.size, 6)
})

test('turning the note over its long edge leaves the printed face upright', () => {
  const note = roubleNote(500)
  const ray = new Raycaster(new Vector3(.05, 1, .03), new Vector3(0, -1, 0))
  const front = ray.intersectObject(note)[0].uv
  note.rotation.x = Math.PI
  note.updateMatrixWorld()
  const back = ray.intersectObject(note)[0].uv
  assert.ok(front.distanceTo(back) < .00001)
})
