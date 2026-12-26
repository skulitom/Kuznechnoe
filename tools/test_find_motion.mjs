import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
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
    return { right, left, hand, item: hand.userData.item, pinch }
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
