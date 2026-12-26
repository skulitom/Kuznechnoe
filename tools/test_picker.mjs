import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pickerBlocks, pickerPlay, watchPost } from '../src/pickerPlan.js'
import { dialId } from '../src/dialPlan.js'
import { mapperId } from '../src/mapperPlan.js'
import { goodMushrooms } from '../src/mushroomPlan.js'
import { hookId, wireId } from '../src/strandTools.js'
import { foldRoom } from '../src/foldRoomPlan.js'
import { exchangeFace, fieldSlip } from '../src/pickerView.js'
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

test('either tool in any season gets a bearing, then the pointer turns to its owner', () => {
  for (const season of [0, 1, 2, 3]) for (const id of [hookId, wireId]) {
    const { wait, pose } = walk(true), me = visitor(season, id)
    wait(35, me)
    assert.equal(pose.point, 1)
    const at = pose.at, turn = Math.atan2(foldRoom.x - at.x, foldRoom.z - at.z)
    assert.ok(Math.cos(pose.yaw - turn) > .9999)
    wait(1, { ...me, foldOn: true })
    assert.ok(Math.cos(pose.yaw - Math.PI / 2) > .9999)
    assert.equal(me.food, id)
  }
})

test('the two specimens and the changed field slip read in both languages', () => {
  const text = []
  const g = { beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fillRect() {}, arc() {}, fill() {}, fillText(line) { text.push(line) } }
  for (let i = 0; i < 2; i++) {
    for (const id of [hookId, wireId]) for (const on of [true, false]) exchangeFace(g, 1, id, [1, 1, 1], on)
    fieldSlip(g, 1, true)
    fieldSlip(g, 1, true, true)
    toggleLanguage()
  }
  for (const word of ['ГРИБ СИДЯЧИЙ', 'BACKWARDS MOREL', 'ДОЖДЕВИК ПАРНЫЙ', 'A chair rang at 7:20.', 'В 7:20 звонил стул.', 'Rovnoye quarry. Shift seven.', 'Карьер «Ровное». Смена № 7.'])
    assert.ok(text.includes(word), word)
})
