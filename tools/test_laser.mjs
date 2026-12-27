import assert from 'node:assert/strict'
import test from 'node:test'
import { craftArt } from '../src/craftArt.js'
import { craftBook } from '../src/craftBook.js'
import { play } from '../src/gameMode.js'
import { combineChoices, joinPair } from '../src/inspectCombine.js'
import { laserMount } from '../src/laserMount.js'
import { pocket } from '../src/pocket.js'
import { pocketMirror } from '../src/pocketMirror.js'
import { openHand } from '../src/wave.js'

for (const mode of ['explore', 'tuesday']) {
  test(mode + ' builds the pointer from both ends without consuming either flashlight upgrade', t => {
    play(mode)
    t.after(() => play('explore'))
    let save = JSON.stringify({ crafts: { light: 2, tracker: 2 }, food: { jam: 4, 'rest-jam': 1, 'rest-sgush': 1 } })
    const load = () => pocket(undefined, () => ({ getItem: () => save, setItem: (_, data) => { save = data } }), null)
    const s = { mode: 'walk', x: 0, z: 0, planted: [], flashlight: false }
    const bag = load()
    const combine = { craft: (...args) => bag.craft(...args) }
    const pick = (a, b) => combineChoices(s, bag, a, combine).find(row => row.id === b)
    const page = () => craftBook(s, bag, () => '')
    assert.match(page(), /data-make="laser" data-grade="1" data-part="rest-jam" data-base="light"\s+aria/)
    assert.doesNotMatch(page(), /data-laser/)
    assert.equal(bag.craft('laser', 1, 'jam', 'light'), false)
    assert.equal(bag.craft('laser', 2, 'rest-sgush', 'laser'), false)
    for (const [grade, host, material] of [[1, 'light', 'rest-jam'], [2, 'laser', 'rest-sgush']]) {
      const selected = pick(material, host)
      assert.equal(selected.project, 'laser')
      assert.equal(pick(host, material).fit, grade)
      assert.equal(joinPair(s, bag, material, selected, combine), true)
      assert.equal(joinPair(s, bag, material, selected, combine), false)
      assert.equal(load().craftGrade('laser'), grade)
      assert.equal(bag.portions(material), 0)
    }
    assert.match(page(), /data-laser aria-pressed="false"/)
    s.laserOn = true
    assert.match(page(), /data-laser aria-pressed="true"/)
    assert.match(pocketMirror({ s, bag, slot: 0, icon: () => '', used: 1 }), /data-laser aria-pressed="true"/)
    assert.equal(bag.neural, false)
    assert.equal(bag.portions('jam'), 4)
    bag.nextDay()
    assert.deepEqual(load().state().crafts, { light: 2, tracker: 2, laser: 2 })
  })
}

test('the glove carries a single reusable pointer with a longer lens at grade two', () => {
  const glove = openHand(true)
  laserMount(glove)
  assert.equal(glove.children.length, 0)
  laserMount(glove, 1)
  const mount = glove.userData.laser
  assert.ok(mount.visible)
  const base = mount.geometry
  base.computeBoundingBox()
  laserMount(glove, 2)
  mount.geometry.computeBoundingBox()
  assert.ok(mount.geometry.boundingBox.max.y > base.boundingBox.max.y)
  assert.notEqual(craftArt('laser', 1), craftArt('laser', 2))
  laserMount(glove, 0)
  assert.equal(mount.visible, false)
  laserMount(glove, 1)
  assert.equal(glove.children.length, 1)
  assert.equal(mount.geometry, base)
})
