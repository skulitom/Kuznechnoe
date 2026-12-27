import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { biteDisplay } from '../src/biteDisplay.js'
import { fishPlay } from '../src/fishing.js'
import { fish, floatPose, rodId } from '../src/fishPlan.js'
import { iceHoles, nodOf } from '../src/icePlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'

afterEach(() => play('explore'))

// A nibble, then a pike nine seconds after the line goes in.
function cast(grade, ice, kind = .4) {
  const { x, z, level } = iceHoles[0]
  const s = { mode: 'walk', x, z: z + 1, yaw: 0, food: rodId, season: ice ? 3 : 1, fling: Infinity }
  const player = { surface: () => level, waterAt: () => ({ level, depth: 3 }) }
  const saved = JSON.stringify({ crafts: { bite: grade } })
  const bag = pocket(undefined, () => ({ getItem: () => saved, setItem() {} }), null)
  assert.equal(bag.craftGrade('bite'), grade)
  const sequence = [0, .5, kind, .4, .3], friends = []
  const rod = fishPlay({ s, player, bag, friends: () => friends, random: () => sequence.shift() ?? .9 })
  assert.equal(rod.press(), ice ? 'lowered' : 'swing')
  if (!ice) {
    rod.step(.5)
    assert.ok(rod.release())
  }
  rod.step(2)
  assert.equal(rod.line.stage, 'waiting')
  function bite() {
    rod.step(5)
    assert.equal(rod.line.stage, 'nibble')
    assert.equal(rod.cue, null)
    rod.step(1)
    assert.equal(rod.line.stage, 'waiting')
    rod.step(3)
    assert.equal(rod.line.stage, 'bite')
    assert.equal(rod.cue, grade ? 'strike' : null)
    return fish[rod.line.id].bite
  }
  return { s, rod, bite, friends }
}

test('both grades give exactly one extra second only on a real bite, on open water and ice', () => {
  for (const mode of ['explore', 'tuesday']) {
    play(mode)
    for (const ice of [false, true]) for (const grade of [0, 1, 2]) for (const kind of [.4, .74, .98]) {
      const { rod, bite } = cast(grade, ice, kind)
      const duration = bite() + (grade ? 1 : 0)
      rod.step(duration - .125)
      assert.equal(rod.line.stage, 'bite')
      assert.equal(rod.cue, grade ? 'strike' : null)
      rod.step(.125)
      assert.equal(rod.line.stage, 'waiting')
      assert.equal(rod.cue, null)
      assert.equal(rod.status().landed, 0)
    }
  }
})

test('the float and ice rod keep signalling through the bonus second and the strike is still manual', () => {
  for (const ice of [false, true]) for (const grade of [1, 2]) {
    const { rod, bite } = cast(grade, ice)
    rod.step(bite() + .5)
    const { stage, age, id } = rod.line
    assert.equal(id, 'shchuka')
    assert.equal(rod.cue, 'strike')
    assert.ok(ice ? nodOf(stage, age, id) > .6 : floatPose(stage, age, id).sink > .1)
    assert.equal(rod.press(), 'hooked')
    assert.equal(rod.cue, grade === 2 ? 'reel' : null)
  }
})

test('tension rises under load, easing gives slack, and a player who keeps winding can still snap the line', () => {
  for (const ice of [false, true]) {
    const { rod, bite } = cast(2, ice)
    bite()
    rod.press()
    assert.equal(rod.tension, 0)
    rod.step(.5)
    assert.equal(rod.cue, 'reel')
    for (const ticks of [1, 2, 3]) {
      rod.step(.3)
      assert.equal(rod.cue, 'ease')
      assert.equal(rod.status().running, true)
      assert.equal(rod.tension, ticks)
      assert.equal(rod.line.winding, true)
    }
    rod.release()
    rod.step(.4)
    assert.equal(rod.tension, 2)
    assert.equal(rod.cue, 'ease')
    rod.step(1.4)
    assert.equal(rod.tension, 0)
    assert.equal(rod.cue, 'reel')
    assert.equal(rod.line.winding, false)
    assert.equal(rod.press(), 'wind')
    for (let i = 0; i < 1800 && rod.line.stage === 'playing'; i++) {
      if (rod.cue === 'ease') rod.release()
      else rod.press()
      rod.step(1 / 30)
    }
    assert.equal(rod.line.stage, 'lifting')
    assert.equal(rod.cue, null)
    const other = cast(2, ice)
    other.bite()
    other.rod.press()
    for (let i = 0; i < 60; i++) other.rod.step(1 / 30)
    assert.equal(other.rod.status().lost, 1)
    assert.equal(other.rod.cue, null)
    assert.equal(other.rod.tension, 0)
  }
})

test('another rod, an early strike or stowing the rod cannot produce a false signal', () => {
  const { s, friends, rod } = cast(2, false)
  friends.push({ food: rodId, line: 'bite', slot: 1, floatX: s.x, floatZ: s.z - 4 })
  rod.step(5)
  assert.equal(rod.cue, null)
  assert.equal(rod.press(), 'back')
  assert.equal(rod.cue, null)
  const away = cast(2, true)
  away.bite()
  away.s.food = null
  assert.equal(away.rod.cue, null)
  away.rod.step(.01)
  assert.equal(away.rod.line.stage, 'ready')
})

test('the small cue follows language and controls and disappears with the signal', t => {
  const tags = { kbd: {}, b: {} }
  const root = { hidden: true, dataset: {}, querySelector: key => tags[key] }
  const display = biteDisplay(root), { rod, bite } = cast(2, false)
  const initial = english
  t.after(() => { if (english !== initial) toggleLanguage() })
  if (!english) toggleLanguage()
  display(rod, 'keys')
  assert.ok(root.hidden)
  bite()
  display(rod, 'keys')
  assert.deepEqual([root.hidden, tags.kbd.textContent, tags.b.textContent], [false, 'Click', 'Strike!'])
  display(rod, 'touch')
  assert.equal(tags.kbd.textContent, 'Tap')
  rod.press()
  display(rod, 'pad')
  assert.deepEqual([tags.kbd.textContent, tags.b.textContent], ['Hold RT', 'Reel in'])
  rod.step(.6)
  toggleLanguage()
  display(rod, 'pad')
  assert.deepEqual([root.dataset.tension, tags.kbd.textContent, tags.b.textContent], ['2', 'Отпустите RT', 'Ослабить леску'])
  rod.step(.7)
  display(rod, 'pad')
  assert.ok(root.hidden)
})
