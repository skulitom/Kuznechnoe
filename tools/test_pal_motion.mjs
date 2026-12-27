import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { installCanvas } from './pageParts.mjs'
import { trailWalker } from '../src/trailWalker.js'
import { palAim, palPush } from '../src/palMotion.js'
import { strikeTime } from '../src/pals.js'
import { palmFace } from '../src/handShape.js'

installCanvas()
const contact = strikeTime / 2
const level = { mode: 'walk', season: 3, x: 0, y: 0, z: 0, yaw: .18, pitch: .1, crouch: 0, depth: 0, fling: Infinity }

function reach(model, p, friend, food, age = contact) {
  const strike = Math.sin(Math.PI * age / strikeTime)
  const pose = { ...p, food, left: 3, up: food ? 'clink' : 'five', palAim: palAim(p, friend), strikeAge: age }
  model.update(pose, 1 / 60, 0, null, true, food ? null : { five: true, lift: 1 }, 0, null, Infinity, null, strike)
  model.root.updateMatrixWorld(true)
  const fore = model.limbs[1].fore
  if (!food) {
    const hand = fore.children.find(c => c.visible && c.isMesh)
    return hand.localToWorld(new T.Vector3(0, .075, palmFace))
  }

  // Measure the actual surface at the front of the tilted drink, independently
  // of the arm solver. Ignore the glove and the back of the glass.
  const hand = fore.children.find(c => c.visible && c.userData.item)
  const sign = Math.sign(friend.z - p.z)
  const at = new T.Vector3(), edge = new T.Vector3(0, 0, -Infinity * sign)
  hand.userData.item.traverseVisible(mesh => {
    const a = mesh.geometry?.attributes.position
    if (!a) return
    for (let i = 0; i < a.count; i++) {
      at.fromBufferAttribute(a, i).applyMatrix4(mesh.matrixWorld)
      if (at.z * sign > edge.z * sign) edge.copy(at)
    }
  })
  return edge
}

test('palms and opposing drink rims touch at the clap, even across a step or crouch', () => {
  const a = trailWalker(), b = trailWalker()
  for (const other of [{ z: -.65 }, { z: -.8 }, { z: -1.35 }, { z: -1.54, y: -.2 }, { z: -1.36, crouch: .67 }, { z: -1.15, y: .51, seatYaw: Math.PI }]) {
    const q = { ...level, ...other, yaw: Math.PI - .2 }
    for (const [one, two] of [[null, null], ['buratino', 'flask-tea'], ['buratino', 'buratino']]) {
      const title = [one ?? 'hands', two, other.z, other.y, other.crouch].join(' ')
      const left = reach(a, level, q, one), right = reach(b, q, level, two)
      assert.ok(left.distanceTo(right) < .01, title + ' gap ' + left.distanceTo(right))
      assert.ok(Math.abs(left.z - q.z / 2) < .006, title + ' meet between the walkers')
      if (q.z === -1.35) assert.ok(Math.abs(left.y - (one ? 1.49 : 1.6)) < .005)
      const before = reach(a, level, q, one, .05), after = reach(a, level, q, one, .38)
      assert.ok(before.z > left.z + .04 && after.z > left.z + .04, title + ' wait and recoil on own side')
    }
  }
})

test('one short contact, with a windup and recoil, and no tracking past a departure', () => {
  assert.ok(palPush(.05) < 0 && palPush(.38) < 0)
  assert.equal(palPush(contact), 1)
  assert.ok(Math.abs(palPush(strikeTime)) < 1e-8)
  assert.equal(palAim(level, null), undefined)
  assert.equal(palAim(level, { ...level, x: 7 }), undefined)
  const a = trailWalker(true), q = { ...level, z: -1.35 }
  for (const food of [null, 'buratino']) {
    const first = reach(a, level, q, food, 0)
    assert.ok(first.distanceTo(reach(a, level, q, food)) < 1e-6, 'reduced motion keeps a steady pose')
  }
})

test('a recipient watches the gift, smiles and gives a small answering nod', () => {
  const give = trailWalker(), take = trailWalker()
  for (let frame = 0; frame <= 66; frame++) {
    for (const model of [give, take]) {
      const handoff = { k: 'roubles', amount: 100, giving: model === give, age: frame / 60, distance: 1.35, yaw: 0, dy: 0 }
      model.update({ ...level, yaw: 0, handoff }, 1 / 60)
    }
    if (frame === 32) {
      assert.ok(take.face.smile > .5)
      assert.ok(take.face.gazeY < -.1 && give.face.gazeY < -.1)
    }
    if (frame === 51) assert.ok(take.head.rotation.x < give.head.rotation.x - .04)
    if (frame === 66) assert.ok(Math.abs(take.head.rotation.x - give.head.rotation.x) < .02)
  }
})
