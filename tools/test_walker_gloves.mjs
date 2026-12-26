import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { bodyShape, boneNames, foreArm, restAt } from '../src/bodyShape.js'
import { trimColor, wool, woolColor } from '../src/handWool.js'
import { trailWalker } from '../src/trailWalker.js'
import { openHand } from '../src/wave.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

test('the resting hands, wrists and cuffs wear the same wool on every walker', () => {
  const shade = new T.Color()
  for (const slot of [0, 1, 2, 3]) {
    const { skinIndex, position, color } = bodyShape(slot).geometry.attributes
    for (const side of ['L', 'R']) {
      const hand = 'hand' + side, fore = 'fore' + side
      let mitten = 0, wrist = 0, trim = 0
      for (let i = 0; i < position.count; i++) {
        const joint = boneNames[skinIndex.getX(i)]
        if (joint !== hand && joint !== fore) continue
        const tone = shade.fromBufferAttribute(color, i).getHex()
        if (joint === hand) {
          assert.equal(tone, woolColor)
          mitten++
        } else if (position.getY(i) < restAt[fore][1] - .295) {
          assert.equal(tone, woolColor)
          wrist++
        } else if (tone === trimColor) trim++
      }
      assert.ok(mitten && wrist && trim)
    }
  }
})

test('waving, pointing, holding and letting go keep one fitted glove on each active wrist', () => {
  const friend = trailWalker(), [left, right] = friend.limbs
  const show = (p, wave, aim, slot = 0) => {
    friend.update({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, depth: 0, crouch: 0, ...p }, .05, slot, null, true, wave, 0, aim)
    friend.root.updateWorldMatrix(true, true)
  }
  function glove({ fore, fist }) {
    const seen = []
    fore.traverseVisible(node => { if (node.isMesh && node.geometry.userData.pose) seen.push(node) })
    assert.equal(seen.length, 1)
    const [mesh] = seen
    assert.equal(mesh.material, wool)
    assert.equal(mesh.material.color.getHex(), woolColor)
    assert.ok(!fist.visible)
    const joint = mesh.localToWorld(mesh.geometry.userData.wrist.clone())
    assert.ok(joint.distanceTo(fore.localToWorld(new T.Vector3(0, -foreArm, 0))) < 1e-6)
    return mesh.geometry
  }
  for (const five of [false, true]) {
    show({}, { lift: 1, swing: .5, five })
    assert.equal(glove(right), openHand().geometry)
  }
  show({}, null, { x: 2, y: 1, z: -4, lift: 1 }, 1)
  assert.equal(glove(right), openHand(true).geometry)
  show({ busy: 'phone' }, null, null, 2)
  glove(left)
  glove(right)
  show({ snowball: true }, null, null, 3)
  glove(right)
  friend.fling()
  show({}, null, null, 3)
  glove(right)
})
