import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { climbTrees } from '../src/climbTrees.js'
import { groundLife } from '../src/groundLife.js'

const foot = { x: 1, y: 5, z: 0, yaw: 0 }
function grove(options) {
  const scene = new T.Scene(), season = { value: new T.Vector3(0, 1, 0) }
  const climbs = climbTrees(new Float32Array([0, 5, 0, 10, 5, 5, 0, 12]), new Float32Array([4, .5, .5, .3, 1, .5, .5, .2]))
  const play = groundLife(scene, { season, floor: () => 5, climbs, roofed: () => false, ...options })
  return { ...play, season: season.value, climbs, leaves: scene.getObjectByName('scattered leaves') }
}

function particles(mesh) {
  return Array.from({ length: mesh.count }, (_, i) => {
    const m = new T.Matrix4()
    mesh.getMatrixAt(i, m)
    assert.ok(m.elements.every(Number.isFinite))
    return new T.Vector3().setFromMatrixPosition(m)
  })
}

test('only running or landing stirs the fallen leaves, which flutter ahead and settle', () => {
  const { footfall, step, leaves } = grove()
  footfall(foot, 3.8, false, 'leaves')
  footfall(foot, 7, false, 'asphalt')
  footfall({ ...foot, y: 7 }, 7, false, 'leaves')
  footfall({ ...foot, x: 5 }, 7, false, 'grass') // spruce
  assert.ok(!step(.2, true))
  assert.ok(!leaves.visible)
  footfall(foot, 7, false, 'grass') // birch
  assert.ok(step(.3, true))
  assert.ok(leaves.visible && leaves.count > 2)
  for (const p of particles(leaves)) {
    assert.ok(p.z < 0)
    assert.ok(p.y > 5.15 && p.y < 6)
  }
  step(.7, true)
  for (const p of particles(leaves)) assert.ok(Math.abs(p.y - 5.025) < .001)
  assert.ok(step(1, true))
  assert.ok(!leaves.visible && !leaves.count)
  assert.ok(!step(1, true))
  footfall(foot, 0, true, 'leaves')
  assert.ok(step(.2, true))
  assert.ok(leaves.count > 0)
})

test('season, view, shelter and reduced motion gate leaf scatter and bursts stay bounded', () => {
  const { footfall, step, season, leaves } = grove()
  for (let i = 0; i < 40; i++) footfall(foot, 7, false, 'leaves')
  step(.2, true)
  assert.equal(leaves.count, leaves.instanceMatrix.count)
  season.set(0, 0, 0)
  step(.1, true)
  assert.ok(!leaves.visible)
  footfall(foot, 7, false, 'grass')
  assert.ok(!step(.1, true))
  footfall(foot, 7, false, 'litter')
  assert.ok(step(.1, true))
  assert.ok(leaves.count > 0)
  step(.1, false)
  assert.ok(!leaves.visible)
  for (const options of [{ roofed: () => true }, { reduced: true }]) {
    const quiet = grove(options)
    quiet.footfall(foot, 8, false, 'leaves')
    assert.ok(!quiet.step(.1, true))
  }
})
