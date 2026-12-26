import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { trailWalker } from '../src/trailWalker.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

const standing = { x: 3, y: 5, z: -4, yaw: .64, pitch: 0, depth: 0, crouch: 0 }
function boots({ root }) {
  const samples = []
  root.userData.snowBoots((...values) => samples.push(values))
  return samples
}

test('the snow sees both animated shins and boot headings in world space before drawing', () => {
  const friend = trailWalker(), group = new T.Group()
  group.add(friend.root)
  group.position.set(-7, 3, 9)
  const snowDepth = Object.assign(() => .48, { surface: () => 5.32 })
  let high = 0, low = 0
  for (let i = 0; i < 100; i++) {
    group.rotation.y = .012 * i
    const p = { ...standing, x: 3 - .03 * i, z: -4 - .04 * i }
    friend.update(p, 1 / 60, 0, null, false, null, 0, null, Infinity, null, 0, null, 40, { ground: () => 4.84, snowDepth })
    const samples = boots(friend)
    assert.deepEqual(samples.map(s => s[7]), [-1, 1])
    group.updateMatrixWorld(true)
    for (const [j, { foot, shin }] of friend.limbs.entries()) {
      const [x, y, z, a, b, c, yaw] = samples[j]
      const ankle = new T.Vector3(x, y, z), knee = new T.Vector3(a, b, c)
      assert.ok(ankle.distanceTo(foot.localToWorld(new T.Vector3())) < 1e-8)
      assert.ok(knee.distanceTo(shin.localToWorld(new T.Vector3(0, -.04, 0))) < 1e-8)
      const side = foot.localToWorld(new T.Vector3(1, 0, 0)).sub(ankle)
      assert.ok(Math.abs(Math.sin(yaw) * side.x + Math.cos(yaw) * side.z) < 1e-8)
      assert.ok(Math.cos(yaw) * side.x - Math.sin(yaw) * side.z > .99)
    }
    high = Math.max(high, samples[0][1] - samples[1][1])
    low = Math.min(low, samples[0][1] - samples[1][1])
  }
  assert.ok(high > .2 && low < -.2)
})

test('only visible walkers on their feet displace snow', () => {
  const friend = trailWalker()
  assert.deepEqual(boots(friend), [])
  for (const p of [{ seatYaw: 0 }, { climbing: true }, { jumping: true }, { swimming: true }, { onShoulders: true }]) {
    friend.update({ ...standing, ...p }, .02)
    assert.deepEqual(boots(friend), [])
  }
  friend.update({ ...standing, crouch: .6 }, .02, 0, null, true)
  assert.equal(boots(friend).length, 2)
  friend.root.visible = false
  assert.deepEqual(boots(friend), [])
  friend.update(null)
  friend.root.visible = true
  assert.deepEqual(boots(friend), [])
})
