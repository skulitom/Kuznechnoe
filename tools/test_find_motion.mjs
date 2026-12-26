import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
import { blowTime, breathAt, puffBelow, puffReach } from '../src/dandelion.js'
import { stokeTime } from '../src/campfire.js'
import { berryBite, eatTime } from '../src/forage.js'
import { mouthful } from '../src/foragePlan.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
function hands(aspect) {
  const camera = new T.PerspectiveCamera(60, aspect, .02, 100)
  const draw = carryView(camera, new T.Group()), [right, left] = camera.children
  return (state, reduced = false) => {
    draw({ mode: 'walk', fling: Infinity, ...state }, { release: 9, lift: 1 }, true, 1, reduced)
    camera.updateMatrixWorld(true)
    const hand = right.children.find(c => c.visible && c.userData.item)
    const pinch = left.children.find(c => c.visible && c.userData.bit)?.userData.bit
    return { camera, right, left, hand, item: hand.userData.item, pinch }
  }
}

test('the berries stay in place as the top pinch leaves the palm, right down to the last berry', () => {
  for (const aspect of [1.78, .46]) {
    const frame = hands(aspect)
    for (const [finds, amount] of Object.entries(mouthful)) {
      for (const count of [1, 2, 6]) {
        const state = { finds, [finds]: count }
        const n = Math.min(count, amount)
        const { item } = frame({ ...state, eating: .179999 })
        const from = item.children.slice(count - n, count).map(c => c.matrixWorld.clone())
        const { pinch, left } = frame({ ...state, eating: .18 })
        assert.ok(left.visible && pinch.visible)
        assert.equal(pinch.children.filter(o => o.visible).length, n)
        assert.equal(item.children.filter(o => o.visible).length, count - n)
        from.forEach((mat, i) => assert.ok(mat.elements.every((v, j) => Math.abs(v - pinch.children[i].matrixWorld.elements[j]) < 1e-5)))
        const atMouth = frame({ ...state, eating: berryBite - .00001 }).left.position.clone()
        frame({ ...state, [finds]: count - n, eating: berryBite })
        assert.ok(!pinch.visible && left.position.distanceTo(atMouth) < 1e-5)
        assert.equal(item.children.filter(o => o.visible).length, count - n)
        assert.ok(!frame({ ...state, eating: eatTime }).left.visible)
        assert.ok(!frame({ ...state, eating: .27 }, true).left.visible)
      }
    }
  }
})

test('swapping berries during a bite never takes a second pinch from the new handful', () => {
  const frame = hands(1.6)
  const s = { tasting: 'blueberries', eating: .27, raspberries: 3, blueberries: 5 }
  assert.ok(frame({ ...s, finds: 'blueberries' }).left.visible)
  const { left, item } = frame({ ...s, finds: 'raspberries' })
  assert.equal(left.visible, false)
  assert.equal(item.children.filter(o => o.visible).length, 3)
})

test('the seed head meets the first puff and the next flower replaces the spent stalk below frame', () => {
  for (const aspect of [1.78, .46]) {
    const frame = hands(aspect)
    const s = { finds: 'clocks', clocks: 2, fluff: 1 }
    const { camera, item } = frame({ ...s, blowing: breathAt })
    const head = () => item.userData.head.getWorldPosition(new T.Vector3())
    const from = new T.Vector3(0, -puffBelow, -puffReach)
    assert.ok(head().distanceTo(from) < .00001)
    for (const pitch of [-.9, .83]) {
      frame({ ...s, pitch, blowing: breathAt })
      const world = head().applyAxisAngle(new T.Vector3(1, 0, 0), -pitch)
      assert.ok(Math.abs(world.y + puffReach * Math.sin(pitch) + puffBelow) < .00001)
      assert.ok(Math.abs(world.z + puffReach * Math.cos(pitch)) < .00001)
    }
    frame({ ...s, blowing: breathAt + .13 })
    assert.ok(head().z < from.z)
    for (const blowing of [.93999, .94001]) {
      frame({ ...s, blowing, fluff: 0 })
      assert.ok(head().project(camera).y < -1.2)
    }
    frame({ ...s, blowing: blowTime - .00001, fluff: 0 })
    const ready = head()
    frame({ ...s, blowing: Infinity, clocks: 1, fluff: 2 })
    assert.ok(head().distanceTo(ready) < .00001)
    frame({ ...s, blowing: .42 }, true)
    assert.ok(head().distanceTo(ready) < .00001)
  }
})

test('each stick stays with the bundle to the tipping point and drops independently of the fingers', () => {
  for (const aspect of [1.78, .46]) {
    const frame = hands(aspect)
    for (const sticks of [0, 2, 5]) {
      const wood = stoking => frame({ finds: 'sticks', sticks, stoking })
      const { camera, item } = wood(.229999)
      const stick = item.children[sticks], at = stick.matrixWorld.clone()
      assert.ok(stick.visible)
      wood(.23)
      assert.ok(!stick.visible)
      const dropping = camera.children.find(c => c.isMesh && c.visible)
      assert.ok(dropping.geometry === stick.geometry)
      assert.ok(at.elements.every((v, i) => Math.abs(v - dropping.matrixWorld.elements[i]) < 1e-5))
      wood(.36)
      assert.ok(dropping.position.y < at.elements[13] - .1)
      wood(stokeTime)
      assert.equal(dropping.visible, false)
      frame({ finds: 'sticks', sticks, stoking: .29 }, true)
      assert.equal(dropping.visible, false)
      wood(.32)
      frame({ finds: 'berries', berries: 2 })
      assert.equal(dropping.visible, false)
    }
  }
})
