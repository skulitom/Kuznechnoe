import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { firstAid } from '../src/firstAid.js'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { grandmaFarm } from '../src/grandmaFarm.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { grandmaView } from '../src/grandmaView.js'
import { grandmaStops, isGrandmaPosition } from '../src/grandmaPaths.js'
import { kerchiefCard } from '../src/kerchief.js'
import { toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { boilTime, glass, spot } from '../src/teaPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(data = {}, gardening = false) {
  const records = new Map([['kuznechnoe.tuesday.pocket.v1', JSON.stringify(data)]])
  const storage = { getItem: k => records.get(k), setItem: (k, v) => records.set(k, v) }
  const load = () => pocket(() => {}, () => storage, null)
  const s = { ...spot([4.5, -2.7]), mode: 'walk', stairStep: flatStep, weather: 'clear', timeOfDay: 'morning',
    pitch: .28, tea: { boil: null }, jump: 0 }
  const effects = [], sound = id => effects.push(id), bag = load(), aid = firstAid({ s, bag, sound })
  const actions = []
  let active = false
  const screen = { open() { active = true }, active: () => active, close() { active = false } }
  const farm = gardening ? grandmaFarm({ s }) : null
  const grandma = grandmaPlay({ s, bag, aid, sound, farm, screen, eye: () => s.y + (s.seat ? 1.31 : 1.66), friends: () => [], slot: () => 0,
    changed: (act, pocket) => actions.push([act, !!pocket]), read: () => actions.push(['read']) })
  const g = s.grandma
  s.yaw = Math.atan2(s.x - g.x, s.z - g.z)
  const advance = seconds => {
    for (let i = 0; i < seconds * 20; i++) grandma.step(.05)
  }
  function doIt(act) {
    assert.equal(grandma.target()?.what, act)
    assert.ok(grandma.use(act))
    advance(.8)
  }
  return { actions, advance, aid, bag, doIt, effects, farm, g, grandma, load, s, screen }
}

test('wake, wave, treat a new wound and read, without taking away an exit or using the walker’s dressing', () => {
  const { actions, advance, aid, bag, doIt, g, grandma, s } = visit()
  s.seat = { lying: true, woken: true }
  advance(1)
  assert.ok(!grandma.target())
  assert.ok(!grandma.use('greet'))
  s.seat = null
  advance(.25)
  assert.equal(g.act, 'wave')
  doIt('greet')
  assert.deepEqual(actions, [['greet', false]])
  assert.equal(bag.kerchief.days, 0)
  doIt('read')
  aid.impact(12, 'stone')
  assert.ok(aid.status().bleeding)
  doIt('help')
  assert.equal(g.act, 'offer')
  assert.equal(g.cup, false)
  assert.equal(aid.status().dressings, 2)
  assert.ok(aid.status().bandaged)
  assert.ok(!grandma.use('help'))
  assert.ok(!grandma.use('sew'))
  assert.ok(!grandma.use('tea'))
  assert.ok(!grandma.use('show'))
  assert.deepEqual(actions, [['greet', false], ['read'], ['help', false]])
  s.yaw += Math.PI
  assert.ok(!grandma.target())
  s.yaw -= Math.PI
  s.stairStep--
  assert.ok(!grandma.target())
  advance(.1)
  assert.ok(!g.visible)
})

test('both orders of the keepsake, including a second way in, leave exactly one extra slot after a reload', () => {
  for (const order of [['tea', 'show'], ['show', 'tea'], ['sew', 'tea'], ['tea', 'sew']]) {
    const { actions, aid, bag, doIt, load, s } = visit()
    assert.equal(kerchiefCard(bag.kerchief), '')
    bag.stitch('dawn')
    assert.ok(!bag.kerchief)
    aid.impact(12, 'stone')
    assert.ok(aid.bandage())
    for (const act of order) {
      s.food = act === 'tea' ? glass : act === 'show' ? 'kryuk' : null
      s.surveyOn = act === 'sew'
      doIt(act)
    }
    assert.deepEqual(actions.map(a => a[1]), [false, true])
    assert.equal(aid.capacity, 3)
    assert.equal(aid.status().dressings, 2)
    s.food = 'flask-tea'
    doIt('tea')
    aid.enlarge()
    assert.equal(aid.status().dressings, 2)
    const again = firstAid({ s, bag: load(), sound() {} })
    assert.equal(again.status().dressings, 2)
    again.refill()
    assert.equal(again.status().dressings, 3)
    const back = load()
    back.stitch('dawn')
    const last = load()
    assert.deepEqual(last.kerchief, { ...bag.kerchief, days: 1 })
    const fresh = firstAid({ s, bag: last, sound() {} })
    fresh.dawn()
    assert.equal(fresh.status().dressings, 3)
    const card = kerchiefCard(last.kerchief)
    assert.match(card, /data-kerchief/)
    assert.equal(card.match(/<svg /g).length, 2)
    toggleLanguage()
    assert.notEqual(kerchiefCard(last.kerchief), card)
    toggleLanguage()
  }
})

test('ignore malformed or unearned inventory fields, keep Explore separate', () => {
  const { bag, aid, load } = visit({ kerchief: { met: true, mark: 1, tea: 'yes', days: 100, pocket: true }, care: { dressings: 3 } })
  assert.equal(bag.kerchief.days, 0)
  assert.ok(!bag.kerchief.pocket)
  assert.equal(aid.status().dressings, 2)
  bag.stitch('tea')
  assert.ok(!bag.kerchief.pocket)
  bag.stitch('show')
  assert.ok(bag.kerchief.pocket)
  play('explore')
  assert.ok(!load().kerchief)
  assert.ok(!load().stitch('tea'))
  assert.ok(!load().kerchief)
})

test('rounds can be interrupted by the weather, kettle, a power cut, a pulse, and a change of hour', () => {
  const { s, advance, g, grandma } = visit()
  Object.assign(s, spot([5.5, 2.5]))
  const wait = (stop, act, limit = 35) => {
    for (let i = 0; i < limit * 20; i++) {
      advance(.05)
      assert.ok(isGrandmaPosition(g))
      if (g.stop === stop && g.act === act && g.walk < .05) return
    }
    assert.fail(`expected ${stop}/${act}, saw ${g.stop}/${g.act}`)
  }
  wait('kitchen', 'stir')
  s.tea.boil = boilTime
  wait('kettle', 'listen')
  s.weather = 'rain'
  wait('window', 'watch')
  s.mains = 0
  wait('lounge', 'knit')
  s.quarryPulse = true
  advance(.25)
  assert.equal(g.act, 'listen')
  advance(5)
  assert.equal(g.act, 'knit')
  s.timeOfDay = 'night'
  wait('landing', 'shush')
  wait('bedroom', 'watch')
  Object.assign(s, spot([4.5, -2.7]))
  advance(.25)
  assert.equal(g.act, 'watch')
  grandma.wave()
  assert.equal(g.act, 'shush')
  s.mode = 'map'
  const before = g.time
  advance(5)
  assert.equal(g.time, before)
  assert.equal(g.visible, false)
})

test('the figure is built once, only when present, hidden outside and clear of the camera', () => {
  const { advance, s, g } = visit()
  const scene = new T.Scene(), camera = new T.Camera()
  const show = grandmaView(scene, true, material => assert.ok(material.userData.late))
  show(s, camera)
  assert.equal(scene.children.length, 0)
  advance(.2)
  show(s, camera)
  const [root] = scene.children
  const { x, y, z } = grandmaStops.bedroom
  assert.deepEqual(root.position.toArray(), [x, y, z])
  camera.position.set(g.x, g.y + 1.5, g.z)
  show(s, camera)
  assert.equal(root.visible, false)
  camera.position.set(s.x, s.y + 1.5, s.z)
  show(s, camera)
  assert.equal(root.visible, true)
  s.mode = 'aerial'
  show(s, camera)
  assert.equal(root.visible, false)
  assert.equal(scene.children.length, 1)
})

test('a walker drinking tea at the bench can invite Grandma, then stand up without a second toast', () => {
  const { advance, doIt, g, grandma, s } = visit()
  Object.assign(s, spot([2.99, -4.5]), { seat: {}, pitch: .02, food: glass })
  for (let i = 0; i < 30 * 20 && Math.hypot(g.x - grandmaStops.table.x, g.z - grandmaStops.table.z) > .01; i++) advance(.05)
  assert.equal(g.stop, 'table')
  assert.ok(Math.hypot(g.x - grandmaStops.table.x, g.z - grandmaStops.table.z) < .01)
  s.yaw = Math.atan2(s.x - g.x, s.z - g.z)
  doIt('tea')
  assert.ok(!grandma.target())
})

test('Grandma keeps looking at the beds between chores and puts her phone down to listen or help', () => {
  const { advance, aid, doIt, effects, farm, g, s } = visit({}, true)
  doIt('greet')
  advance(5)
  assert.equal(g.act, 'farm')
  assert.ok(effects.includes('buzz'))
  advance(6)
  assert.deepEqual(farm.state(), { day: 1, plots: [2, 2, 0], harvest: 1 })
  aid.impact(12, 'stone')
  doIt('help')
  assert.equal(g.act, 'offer')
  assert.ok(aid.status().bandaged)
  s.quarryPulse = true
  advance(2.1)
  assert.equal(g.act, 'listen')
  s.quarryPulse = false
  advance(4.5)
  assert.notEqual(g.act, 'listen')
  s.stairStep = 0
  advance(31)
  assert.deepEqual(farm.state().plots, [2, 2, 1])
  assert.ok(!g.visible)
})

test('Grandma peeks even with nothing to do, and still goes to the kettle', () => {
  const { advance, farm, g, s } = visit({}, true)
  while (farm.ready()) farm.tend()
  advance(6)
  assert.equal(g.act, 'farm')
  s.tea.boil = boilTime
  advance(.3)
  assert.notEqual(g.act, 'farm')
  for (let i = 0; i < 600 && g.act !== 'listen'; i++) advance(.05)
  assert.equal(g.stop, 'kettle')
  assert.equal(g.act, 'listen')
})

test('aim at the apron to borrow the phone, with no race to pick or change to supplies', () => {
  const { advance, bag, doIt, farm, g, grandma, s, screen } = visit({}, true)
  assert.ok(!grandma.use('farm'))
  doIt('greet')
  const before = bag.kerchief
  assert.equal(grandma.target().what, 'read')
  s.pitch = .57
  doIt('farm')
  assert.ok(screen.active())
  advance(23)
  assert.equal(g.act, 'farm')
  assert.equal(farm.state().harvest, 0)
  assert.ok(farm.use(2))
  assert.equal(farm.state().harvest, 1)
  assert.deepEqual(bag.kerchief, before)
  s.stairStep--
  advance(.1)
  assert.ok(!screen.active())
  assert.ok(!farm.use(2))
})
