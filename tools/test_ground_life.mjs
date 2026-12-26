import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { walkParty } from '../src/walkParty.js'
import { along } from '../src/tossPlan.js'
import { climbTrees } from '../src/climbTrees.js'
import { groundLife } from '../src/groundLife.js'

const foot = { x: 1, y: 5, z: 0, yaw: 0 }
function grove(options) {
  const scene = new T.Scene(), season = { value: new T.Vector3(0, 1, 0) }
  const climbs = climbTrees(new Float32Array([0, 5, 0, 10, 5, 5, 0, 12]), new Float32Array([4, .5, .5, .3, 1, .5, .5, .2]))
  const play = groundLife(scene, { season, floor: () => 5, climbs, roofed: () => false, ...options })
  return { ...play, season: season.value, climbs, snow: scene.getObjectByName('branch snow'), leaves: scene.getObjectByName('scattered leaves') }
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

test('a hard step in winter dislodges snow from an actual live branch, then that tree rests', () => {
  const { footfall, step, snow, season, climbs, leaves } = grove()
  season.set(0, 0, 1)
  footfall(foot, 3.8, false, 'snow')
  footfall({ ...foot, x: -2 }, 7, false, 'snow')
  assert.ok(!step(.1, true))
  footfall(foot, 7, false, 'snow')
  assert.ok(step(.2, true))
  assert.ok(snow.visible && !leaves.visible)
  const origins = climbs.treeAt(foot.x, foot.z, 1.2).limbs.filter(b => !b.dead).map(b => {
    const at = k => .4 * b.knee[k] + .6 * b.tip[k]
    return new T.Vector3(at('x'), at('y'), at('z'))
  })
  const high = particles(snow)
  assert.equal(high.length, 24)
  assert.ok(origins.some(origin => high.every(p => p.distanceTo(origin) < .6)))
  step(.25, true)
  particles(snow).forEach((p, i) => assert.ok(p.y < high[i].y))
  assert.ok(step(4, true))
  assert.ok(!snow.visible)
  footfall(foot, 0, true, 'snow')
  assert.ok(!step(9, true))
  footfall(foot, 0, true, 'snow')
  assert.ok(step(.3, true))
  assert.ok(snow.visible)
  season.set(0, 0, 0)
  assert.ok(step(.1, true))
  assert.ok(!snow.visible)
})

test('low blasts shake several boughs, soft hits, distant noise and shells overhead do not', () => {
  const { disturb, step, season, snow } = grove()
  const blast = { ...foot, kind: 'blast', radius: 14 }
  disturb(blast)
  assert.ok(!step(.2, true))
  season.set(0, 0, 1)
  disturb({ ...blast, y: 72, radius: 80 })
  disturb({ ...blast, kind: 'paper', radius: 1.8 })
  disturb({ ...blast, kind: 'impact', radius: 1.2 })
  disturb({ ...blast, x: 19 })
  assert.ok(!step(.2, true))
  disturb(blast)
  assert.ok(step(.2, true))
  assert.equal(snow.count, 96)
  assert.ok(particles(snow).some(p => p.x < 2))
  assert.ok(particles(snow).some(p => p.x > 3))
  step(.1, false)
  assert.ok(!snow.visible)
  step(13, true)
  disturb({ ...blast, kind: 'impact', radius: 2 })
  step(.2, true)
  assert.equal(snow.count, 24)
  for (const options of [{ camera: { position: { x: 100, z: 0 } } }, { roofed: () => true }, { reduced: true }]) {
    const quiet = grove(options)
    quiet.season.set(0, 0, 1)
    quiet.disturb(blast)
    assert.ok(!quiet.step(.1, true))
  }
})

test('one twig breaks away from the actual branch, lands, saves as a shared stick and can be picked up', () => {
  const { branches, disturb, climbs } = grove()
  let held
  const party = walkParty({ onPickup: item => { held = item } })
  branches.bind(party.windfall)
  const blast = { ...foot, kind: 'blast', radius: 14 }
  disturb({ ...blast, kind: 'impact' })
  disturb({ ...blast, y: 60 })
  assert.equal(party.drops.size, 0)
  disturb(blast)
  disturb(blast)
  assert.equal(party.drops.size, 1)
  const [item] = party.drops.values()
  assert.equal(item.k, 'sticks')
  assert.equal(item.by, undefined)
  const start = along(item, 0, {})
  assert.ok(climbs.treeAt(0, 0).limbs.some(({ tip }) =>
    Math.hypot(tip.x - start.x, tip.y - start.y, tip.z - start.z) < .02))
  assert.equal(along(item, item.time, {}).y, 5)
  const restored = walkParty({ onPickup: item => { held = item } })
  restored.layOut(party.lying())
  assert.equal(restored.drops.size, 1)
  const [[id, stick]] = restored.drops
  assert.equal(stick.time, 0)
  restored.pickUp(id)
  assert.equal(held.k, 'sticks')
  assert.equal(restored.drops.size, 0)
  const next = grove()
  next.branches.restore(branches.keep())
  next.branches.bind(restored.windfall)
  next.disturb(blast)
  assert.equal(restored.drops.size, 0)
  next.branches.restore()
  next.disturb(blast)
  assert.equal(restored.drops.size, 1)
})
