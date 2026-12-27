import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { faxOrigin } from '../src/mineToken.js'
import { snowPlay } from '../src/snowPlay.js'
import { snowView } from '../src/snowView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.afterEach(() => play('explore'))

test('taking the paper frees the previous grip and keeps the hand out of the snow', () => {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: .93, bob: 0, crouch: 0, jump: 0 }
  const snow = snowPlay(s, { surface: () => 0, snowGround: () => 0, snowTop: () => .2, snowBlocked: () => false })
  snow.takeInHand('fax')
  assert.ok(!s.paper)
  assert.equal(snow.action(), 'scoop')
  play('tuesday')
  snow.takeInHand('sparkler')
  assert.ok(snow.lightSparkler({ useSparkler: () => true }))
  snow.takeInHand('fax', 'reach', faxOrigin)
  assert.ok(!s.sparkler && !s.reaching && !s.sparkTime)
  assert.equal(s.paper, 'fax')
  assert.equal(snow.action(), undefined)
  assert.deepEqual(snow.pickupOrigin, faxOrigin)
  snow.takeInHand('dushes')
  assert.ok(!s.paper && s.food === 'dushes')
  snow.takeInHand('fax')
  assert.ok(s.paper && !s.food)
  snow.takeInHand(null, 'stow')
  assert.equal(snow.action(), 'scoop')
})

test('one page rises from the tray and rests clear of the reticle even in portrait', () => {
  play('tuesday')
  for (const [aspect, reduced] of [[16 / 9, false], [390 / 844, true]]) {
    const camera = new T.PerspectiveCamera(73, aspect, .12, 300), origin = new T.Vector3().copy(faxOrigin)
    camera.position.copy(origin).add(new T.Vector3(.05, .5, .7))
    camera.lookAt(origin)
    const draw = snowView(new T.Scene(), camera, {}, reduced)
    const s = { mode: 'walk', season: 1, fling: Infinity }
    const snow = snowPlay(s, {}, undefined, reduced)
    snow.takeInHand('fax', 'reach', faxOrigin)
    function show() {
      draw(s, snow, true, 0)
      camera.updateMatrixWorld(true)
      const items = []
      camera.traverseVisible(o => { if (o.userData.item) items.push(o.userData.item) })
      return items
    }
    const [page] = show()
    if (!reduced) {
      assert.ok(page.getWorldPosition(new T.Vector3()).distanceTo(origin) < 1e-6)
      assert.ok(page.getWorldQuaternion(new T.Quaternion()).angleTo(new T.Quaternion().copy(faxOrigin.rotation)) < 1e-6)
    } else assert.equal(snow.pickupOrigin, undefined)
    snow.step(.5)
    assert.deepEqual(show(), [page])
    assert.ok(page.visible)
    const { position } = page.geometry.attributes
    const corners = position.clone().applyMatrix4(page.matrixWorld).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
    const { min, max } = new T.Box3().setFromBufferAttribute(corners)
    assert.ok(min.x > 0 && max.x < 1 && min.y > -1 && max.y < -.05)
    snow.takeInHand(null, 'stow')
    snow.step(.5)
    assert.equal(show().length, 0)
  }
})
