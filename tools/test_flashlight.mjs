import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { beamMode } from '../src/atmosphere.js'
import { walkPicture } from '../src/frameBudget.js'
import { inspectModel, inspectSnapshot } from '../src/inspectModel.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

test('a fitted flashlight changes the walk picture, and is dark when switched off or outside walk mode', () => {
  const state = { mode: 'walk', flashlight: true }
  const picture = walkPicture()
  assert.equal(beamMode(state), 1)
  for (const lightGrade of [0, 1, 2]) {
    state.lightGrade = lightGrade
    assert.equal(beamMode(state), 1 + lightGrade)
    assert.equal(beamMode({ ...state, flashlight: false }), 0)
    assert.equal(beamMode({ ...state, mode: 'aerial' }), 0)
    picture.drawn(state)
    picture.drawn({ mode: 'map' }, true)
    assert.ok(!picture.uncover({ ...state, lightGrade: (lightGrade + 1) % 3 }))
  }
})

test('the worker sees both fittings on a stowed light and the bulb stays visible through the diffuser', () => {
  const heights = []
  for (const grade of [0, 1, 2, 0]) {
    const bag = { craftGrade: id => id === 'light' ? grade : 0 }
    const snap = inspectSnapshot({}, bag, 'light')
    assert.deepEqual(snap, inspectSnapshot({ flashlight: true, lightGrade: grade }))
    const { root, dispose } = inspectModel(structuredClone(snap))
    assert.equal(!!root.getObjectByName('reflector'), grade >= 1)
    assert.equal(!!root.getObjectByName('diffuser'), grade >= 2)
    const [light] = root.children
    const origin = light.localToWorld(new Vector3(0, .2, 0))
    const ray = new Raycaster(origin, new Vector3(0, -1, 0).transformDirection(light.matrixWorld))
    assert.ok(ray.intersectObject(root)[0].object.material.isMeshBasicMaterial)
    heights.push(new Box3().setFromObject(root, true).getSize(new Vector3()).y)
    dispose()
  }
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2])
  assert.equal(heights[0], heights[3])
})
