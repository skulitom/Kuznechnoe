import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pickerBlocks, pickerPlay, watchPost } from '../src/pickerPlan.js'
import { dialId } from '../src/dialPlan.js'
import { mapperId } from '../src/mapperPlan.js'
import { goodMushrooms } from '../src/mushroomPlan.js'
import { exchangeFace } from '../src/pickerView.js'
import { toggleLanguage } from '../src/language.js'

const visitor = (season, food, slot = 0) => {
  const { x, z } = watchPost(season)
  return { mode: 'walk', x: x + 2, z, food, slot, season }
}
function walk(still = false) {
  const heard = [], { pose, step } = pickerPlay(() => 19, still)
  function wait(n, me, ...company) {
    for (let i = 0; i < n; i++) step(me, .05, me.slot, company, kind => heard.push(kind))
    return pose
  }
  return { wait, pose, heard }
}

test('a specimen is inspected, kept in the walker’s hand, and gets one reply', () => {
  for (const food of goodMushrooms) {
    const { wait, pose, heard } = walk(), me = visitor(1)
    assert.equal(wait(1, { ...me, x: 1200 }).visible, false)
    assert.ok(wait(30, me).interest > .95)
    me.food = food
    assert.equal(wait(20, me).point, 0)
    assert.ok(pose.interest < .1)
    assert.ok(wait(40, me).point > .95)
    assert.equal(me.food, food)
    assert.equal(pose.item, food)
    assert.ok(Math.cos(pose.yaw - pose.at.turn) > .999)
    me.food = undefined
    assert.ok(wait(25, me).point > .95)
    assert.ok(wait(65, me).point < .05)
    assert.deepEqual(heard, ['pickup', 'pip'])
    assert.equal(wait(1, { ...me, mode: 'map' }).visible, false)
  }
})
test('the same hand has priority on both screens, including on arrival', () => {
  const a = visitor(2, 'bely', 1), b = visitor(2, 'lisichka', 2)
  const w = walk(), late = walk()
  assert.equal(w.wait(50, a, b).item, a.food)
  assert.equal(late.wait(45, b, a).item, a.food)
  assert.ok(Math.cos(w.pose.yaw - late.pose.yaw) > .999)
  assert.equal(w.wait(1, b).item, b.food)
  assert.equal(w.wait(80, { ...b, x: b.x + 2 }).item, undefined)
})
test('either instrument works out of season, and the two stations never coincide', () => {
  for (const food of [dialId, mapperId]) {
    const { wait, pose } = walk(true)
    assert.equal(wait(40, visitor(1, food)).point, 0)
    assert.equal(wait(40, visitor(2, 'muhomor')).point, 0)
    assert.equal(wait(40, visitor(0, food)).point, 1)
    assert.equal(wait(1, visitor(3, food)).point, 0)
    assert.equal(wait(40, visitor(3, food)).point, 1)
    assert.equal(pose.time, 0)
    assert.equal(pose.y, 19)
    assert.equal(pose.yaw, Math.PI)
    const { at } = pose
    for (const p of [at, at.board]) {
      assert.ok(pickerBlocks(3, p.x, p.z))
      assert.ok(!pickerBlocks(1, p.x, p.z))
      assert.ok(!pickerBlocks(3, p.x + .1, p.z, p))
    }
  }
})
test('the number of lit sockets follows the settings on both faceplates', () => {
  const paint = [], text = []
  const g = { beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fillRect() {}, arc() {}, fill() { paint.push(this.fillStyle) }, fillText(line) { text.push(line) } }
  for (let i = 0; i < 2; i++) {
    exchangeFace(g, 2, 'lisichka', [3, 1, 2])
    toggleLanguage()
  }
  assert.ok(text.includes('ЛИСИЧКА') && text.includes('CHANTERELLE'))
  assert.equal(paint.filter(c => c === '#ffb240').length, 12)
})
