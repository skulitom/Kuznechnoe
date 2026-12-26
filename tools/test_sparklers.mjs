import test from 'node:test'
import assert from 'node:assert/strict'
import { sparklerModel } from '../src/sparklerView.js'
import { sparkLife } from '../src/snowPlay.js'

const paint = { fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }) }
globalThis.document ??= { createElement: () => ({ getContext: () => paint }) }

// The coating is wider than the bare wire. Find the last grain still drawn.
function coating(stick) {
  const { index, drawRange, attributes: { position } } = stick.children[0].geometry
  let top = 0
  for (let i = 0; i < drawRange.count; i++) {
    const j = index.getX(i)
    if (Math.hypot(position.getX(j), position.getZ(j)) > .0035) top = Math.max(top, position.getY(j))
  }
  return top
}

test('the burning edge follows the aiming point and a second sparkler stays whole', () => {
  const { stick, update } = sparklerModel(), other = sparklerModel()
  const sparks = stick.children[1], full = coating(other.stick)
  assert.ok(Math.abs(full - .34) < .004 && !sparks.visible)
  for (const fraction of [1, .8, .5, .11]) {
    const tip = update(fraction * sparkLife)
    assert.ok(Math.abs(tip - (.12 + .22 * fraction)) < 1e-6)
    assert.ok(Math.abs(coating(stick) - tip) < .004)
    assert.equal(sparks.position.y, tip)
    assert.ok(sparks.visible)
    assert.equal(coating(other.stick), full)
  }
  // A pooled model can next be used for an unlit one.
  update(0)
  assert.ok(!sparks.visible)
  assert.equal(coating(stick), full)
})

test('reduced motion keeps the burn position with fewer flying sparks', () => {
  const { stick, update } = sparklerModel(), left = sparkLife / 3
  const tip = update(left), edge = coating(stick)
  const streaks = stick.getObjectByProperty('isLineSegments', true).geometry.drawRange
  const count = streaks.count
  assert.equal(update(left, true), tip)
  assert.equal(coating(stick), edge)
  assert.ok(streaks.count > 0 && streaks.count < count)
})
