import { Scene } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { crossings, morningFox, foxView } from '../src/fox.js'
import { visitor, trees, floor, roads } from './land.mjs'

function watch([x, z, dx, dz]) {
  return { x: x + 10 * dz, z: z - 10 * dx, yaw: Math.atan2(dz, -dx), pitch: .12, fov: 49, mode: 'walk', weather: 'clear', season: 1, timeOfDay: 'morning' }
}
test('the dawn crossing goes from wood to wood and the fox checks both ways before it runs', () => {
  const scene = new Scene(), show = foxView(scene, () => {})
  for (const site of crossings) {
    const s = watch(site), { player } = visitor(s.x, s.z, s.yaw)
    assert.ok(!player.start(s.x, s.z, s.yaw).error)
    const life = morningFox(floor)
    let left = false, right = false, over = false, last
    for (let frame = 0; frame < 30 * 22; frame++) {
      life.step(s, 1 / 30)
      const c = life.active
      show(c)
      if (!c) break
      assert.ok(!player.start(c.x, c.z, 0).error && trees.trunk(c.x, c.z, 1) > .5)
      if (last) assert.ok(Math.hypot(c.x - last.x, c.z - last.z) < .081)
      last = { x: c.x, z: c.z }
      left ||= c.look > .6
      right ||= c.look < -.6
      over ||= c.along > 8
      if (Math.abs(c.along) < 1) assert.ok(roads.underfoot(c.x, c.z) && c.speed > 1.5)
      const mesh = scene.getObjectByName('red fox')
      assert.ok(mesh.matrix.elements.every(Number.isFinite))
      assert.ok(mesh.skeleton.bones.every(b => b.matrixWorld.elements.every(Number.isFinite)))
    }
    assert.ok(over && left && right && !life.active)
    life.step(s, .1)
    assert.ok(!life.active)
  }
})
test('a bang sends it running and there is no crossing in a storm or after morning', () => {
  const s = watch(crossings[0]), life = morningFox(floor)
  for (const state of [{ timeOfDay: 'daytime' }, { weather: 'thunderstorm' }]) assert.ok(!life.step({ ...s, ...state }, .1))
  life.step(s, .1)
  life.disturb({ ...life.active, radius: 4 })
  for (let i = 0; i < 30; i++) life.step(s, 1 / 30)
  assert.equal(life.active.pose.gait, 'bound')
  assert.ok(life.active.speed > 4)
})
