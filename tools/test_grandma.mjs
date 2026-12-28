import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { firstAid } from '../src/firstAid.js'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { grandmaView } from '../src/grandmaView.js'
import { grandmaStops, isGrandmaPosition } from '../src/grandmaPaths.js'
import { pocket } from '../src/pocket.js'
import { boilTime, glass, spot } from '../src/teaPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(data = {}, nyusha, pockets = false) {
  const records = new Map([['kuznechnoe.tuesday.v2.pocket.v1', JSON.stringify(data)]])
  const storage = { getItem: k => records.get(k), setItem: (k, v) => records.set(k, v) }
  const load = () => pocket(() => {}, () => storage, null)
  const s = { ...spot([4.5, -2.7]), mode: 'walk', stairStep: flatStep, weather: 'clear', timeOfDay: 'morning',
    pitch: .28, tea: { boil: null }, jump: 0 }
  const effects = [], sound = id => effects.push(id), bag = load(), aid = firstAid({ s, bag, sound })
  const actions = []
  let previous
  const grandma = grandmaPlay({ s, bag, aid, sound, nyusha, eye: () => s.y + (s.seat ? 1.31 : 1.66), friends: () => [], slot: () => 0,
    available: () => pockets,
    hold(id, source, at, temporary) {
      if (temporary) previous = { food: s.food, foodLeft: s.foodLeft }
      Object.assign(s, { food: id, foodLeft: id ? 3 : 0, mealAge: Infinity })
    },
    release(id) { assert.equal(s.food, id); Object.assign(s, previous) },
    changed: (act, pocket) => actions.push([act, !!pocket]) })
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
  return { actions, advance, aid, bag, doIt, effects, g, grandma, load, s }
}

test('wake, wave, treat a new wound without another prompt, without taking away an exit or using the walker’s dressing', () => {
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
  assert.ok(bag.visits.met && !('days' in bag.visits))
  assert.ok(!grandma.target() && !grandma.use('read'))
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
  assert.deepEqual(actions, [['greet', false], ['help', false]])
  s.yaw += Math.PI
  assert.ok(!grandma.target())
  s.yaw -= Math.PI
  s.stairStep--
  assert.ok(!grandma.target())
  advance(.1)
  assert.ok(!g.visible)
})

test('both orders of the conversation, including a second way in, leave exactly one extra slot after a reload', () => {
  for (const order of [['tea', 'show'], ['show', 'tea'], ['sew', 'tea'], ['tea', 'sew']]) {
    const { actions, aid, bag, doIt, load, s } = visit({ linked: true })
    assert.ok(!bag.visits)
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
    const last = load()
    assert.deepEqual(last.visits, bag.visits)
    const fresh = firstAid({ s, bag: last, sound() {} })
    fresh.dawn()
    assert.equal(fresh.status().dressings, 3)
  }
})

test('a discovery from an earlier day can be discussed at home after the switches reset', () => {
  const { bag, doIt, grandma, load, s } = visit({ linked: true, kerchief: { met: true, tea: true, days: 1 } })
  assert.ok(!grandma.target())
  s.workshopKnown = true
  doIt('sew')
  assert.ok(load().visits.inside)
  assert.ok(load().visits.pocket)
  assert.ok(!grandma.target())
})

test('the host validates a visitor’s request against the shared discovery, with no change to the host’s pocket', () => {
  const { bag, grandma, s } = visit()
  const request = 'sew 23450123456789ab'
  const visitor = { x: s.x, y: s.y, z: s.z, slot: 1 }
  assert.equal(grandma.requested(request, visitor, 1), false)
  s.workshopKnown = true
  assert.equal(grandma.requested(request, { ...visitor, x: s.x + 20 }, 1), false)
  assert.notEqual(grandma.target()?.what, 'sew', 'a friend’s discovery cannot prompt the host about a workshop')
  assert.ok(grandma.requested(request, visitor, 1))
  assert.equal(grandma.requested(request, visitor, 1), false)
  assert.ok(!bag.visits)
})

test('ignore malformed or unearned inventory fields, keep Explore separate', () => {
  const { bag, aid, load } = visit({ kerchief: { met: true, mark: 1, tea: 'yes', days: 100, pocket: true }, care: { dressings: 3 } })
  assert.ok(bag.visits.met && !('days' in bag.visits))
  assert.ok(!bag.visits.pocket)
  assert.equal(aid.status().dressings, 2)
  bag.rememberGrandma('tea')
  assert.ok(!bag.visits.pocket)
  bag.rememberGrandma('show')
  assert.ok(bag.visits.pocket)
  play('explore')
  assert.ok(!load().visits)
  assert.ok(!load().rememberGrandma('tea'))
  assert.ok(!load().visits)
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

test('loading can prepare the moving face and contact shadow without revealing or duplicating the figure', () => {
  const { advance, s } = visit(), scene = new T.Scene(), camera = new T.Camera()
  const show = grandmaView(scene, true, () => {}), root = show.prepare()
  const meshes = []
  root.traverse(object => { if (object.isMesh) meshes.push(object) })
  assert.ok(meshes.some(o => o.geometry.morphAttributes.position))
  assert.ok(meshes.some(o => o.material.transparent && o.geometry.type === 'CircleGeometry'))
  assert.equal(root.visible, false)
  assert.equal(show.prepare(), root)
  advance(.2)
  show(s, camera)
  assert.equal(root.visible, true)
  assert.equal(scene.children.length, 1)
  assert.equal(show.prepare(), root)
  assert.equal(root.visible, true)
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

test('a visitor in Nyusha’s room draws Grandma to the bedside, then she goes back to her rounds', () => {
  const { advance, s, g, actions, bag } = visit({}, () => 'ready')
  Object.assign(s, spot([4.54, 6.54]))
  let contact = 0, knitting = false, left = false
  for (let i = 0; i < 55 * 20; i++) {
    advance(.05)
    if (g.act === 'stroke') {
      assert.equal(g.stop, 'cat')
      assert.deepEqual([g.x, g.z, g.yaw], [grandmaStops.cat.x, grandmaStops.cat.z, grandmaStops.cat.yaw])
      assert.ok(g.progress >= contact / 6 - .001)
      contact += .05
    }
    if (g.stop === 'cat' && g.act === 'knit' && contact) knitting = true
    if (knitting && g.stop !== 'cat') left = true
  }
  assert.ok(Math.abs(contact - 6) < .1)
  assert.ok(knitting && left)
  assert.deepEqual(actions, [])
  assert.ok(!bag.visits)
})

test('let Nyusha sleep, shush a visitor, wait while she washes and leave room for other hands', () => {
  let mood = 'asleep'
  const { advance, s, g, grandma } = visit({}, () => mood)
  assert.ok(grandma.match('cat'))
  advance(4)
  assert.equal(g.act, 'knit')
  Object.assign(s, spot([4.54, 6.54]))
  advance(.25)
  assert.equal(g.act, 'shush')
  mood = 'resting'
  advance(5)
  assert.equal(g.act, 'watch')
  mood = 'ready'
  advance(.25)
  assert.equal(g.act, 'stroke')
  for (const status of ['busy', 'upset']) {
    mood = status
    advance(.25)
    assert.equal(g.act, 'watch')
  }
  mood = 'ready'
  Object.assign(s, spot([4.83, 5.3]))
  advance(1)
  assert.equal(g.act, 'watch')
  Object.assign(s, spot([4.54, 6.54]))
  advance(.25)
  assert.equal(g.act, 'stroke')
  s.tea.boil = boilTime
  advance(.25)
  assert.notEqual(g.act, 'stroke')
  assert.notEqual(g.stop, 'cat')
})

test('a quick look into the room does not call Grandma away, nor does taking her place by the bed', () => {
  for (const stay of [false, true]) {
    const { s, advance, g } = visit({}, () => 'ready')
    Object.assign(s, spot(stay ? [4.51, 5.39] : [4.54, 6.54]))
    advance(1)
    if (!stay) Object.assign(s, spot([5.5, 2.5]))
    advance(4)
    assert.equal(g.stop, 'bedroom')
    for (let i = 0; i < 30 * 20 && g.act !== 'stir'; i++) advance(.05)
    assert.equal(g.act, 'stir')
  }
})

test('a quiet arrival need not break a stroke, but Grandma will stop to help', () => {
  const { advance, g, s, grandma, aid, doIt } = visit({}, () => 'ready')
  assert.ok(grandma.match('cat'))
  advance(3)
  assert.equal(g.act, 'stroke')
  const start = g.progress
  Object.assign(s, spot([4.54, 6.54]))
  s.yaw = Math.atan2(s.x - g.x, s.z - g.z)
  advance(.4)
  assert.equal(g.act, 'stroke')
  assert.ok(g.progress > start)
  aid.impact(12, 'stone')
  doIt('help')
  assert.ok(aid.status().bandaged)
  assert.equal(g.act, 'offer')
})

test('standing by the lamp, she lets me use the monitor and still answers when I turn to her', () => {
  const { s, g, grandma } = visit()
  Object.assign(s, spot([5.3, -2.5]))
  Object.assign(g, grandmaStops.lamp)
  const pc = spot([4.66, -3.944])
  s.yaw = Math.atan2(s.x - pc.x, s.z - pc.z)
  s.pitch = Math.atan2(.52, Math.hypot(s.x - pc.x, s.z - pc.z))
  assert.ok(!grandma.target())
  s.yaw = Math.atan2(s.x - g.x, s.z - g.z)
  assert.equal(grandma.target()?.what, 'greet')
})

test('a quiet corner for Grandma, once per morning and separate from her conversation', () => {
  const { advance, bag, doIt, g, grandma, s, actions, load } = visit()
  const id = 'home-pie'
  bag.buyFood(id, 6)
  Object.assign(s, { food: id, foodLeft: 3, mealAge: .1 })
  assert.notEqual(grandma.target()?.what, 'pie')
  s.mealAge = Infinity
  doIt('pie')
  assert.equal(g.act, 'taste')
  assert.equal(g.cup, false)
  assert.deepEqual(actions, [['pie', false]])
  assert.equal(bag.portions(id), 3)
  assert.equal(s.food, id)
  assert.ok(!bag.visits)
  assert.equal(load().gaveCorner, true)
  assert.equal(load().portions(id), 3)
  assert.ok(!grandma.use('greet') && !grandma.use('pie'))
  advance(5)
  assert.notEqual(g.act, 'taste')
  assert.notEqual(grandma.target()?.what, 'pie')
  assert.ok(!bag.giveCorner())
  bag.nextDay()
  assert.equal(bag.gaveCorner, false)
  assert.equal(bag.portions(id), 0)
  bag.buyFood(id, 3)
  doIt('pie')
  assert.equal(s.food, null)
  assert.equal(load().portions(id), 0)
})

test('keep a partly eaten piece and never charge for a failed offer', () => {
  const { bag, grandma, s } = visit()
  const id = 'home-pie'
  bag.buyFood(id, 5)
  Object.assign(s, { food: id, foodLeft: 2 })
  assert.ok(!grandma.use('pie') && !bag.giveCorner())
  s.foodLeft = 3
  assert.ok(!grandma.use('pie'))
  assert.equal(bag.portions(id), 5)
  assert.ok(!bag.gaveCorner)
  const full = pocket(() => {}, () => ({ getItem: () => null, setItem() { throw Error('full') } }), null)
  full.buyFood(id, 3)
  assert.ok(!full.giveCorner())
  assert.equal(full.portions(id), 3)
  assert.ok(!full.gaveCorner)
})

test('a greeting does not spend a packed corner, and a toast and an instrument come back', () => {
  const { grandma, advance, s, bag, actions } = visit({}, undefined, true)
  for (const id of ['home-pie', glass, 'kryuk', 'alenka']) bag.buyFood(id, id === 'kryuk' ? 1 : 3)
  Object.assign(s, { food: 'alenka', foodLeft: 3, mealAge: Infinity })
  const greeting = grandma.target()
  assert.equal(greeting.what, 'greet')
  assert.deepEqual(greeting.more.map(o => o.id), [glass, 'kryuk', 'home-pie'])
  assert.ok(!grandma.use('pie', 'kryuk'))
  assert.ok(grandma.use('greet'))
  assert.equal(bag.portions('home-pie'), 3)
  assert.ok(!bag.gaveCorner)
  advance(1)
  for (const [act, id] of [['tea', glass], ['show', 'kryuk']]) {
    const count = bag.portions(id)
    assert.ok(grandma.use(act, id))
    assert.equal(s.food, id)
    assert.equal(grandma.target(), undefined)
    advance(2)
    assert.equal(s.food, 'alenka')
    assert.equal(bag.portions(id), count)
  }
  assert.ok(grandma.use('pie', 'home-pie'))
  assert.equal(s.food, 'alenka')
  assert.equal(s.foodLeft, 3)
  assert.equal(bag.portions('home-pie'), 0)
  assert.ok(bag.gaveCorner)
  assert.deepEqual(actions.map(([act]) => act), ['greet', 'tea', 'show', 'pie'])
  advance(6)
  assert.ok(!grandma.use('pie', 'home-pie'))
})

test('no pocket treats during first aid, while seated, or after the last slice was started', () => {
  const { grandma, aid, s, bag } = visit({}, undefined, true)
  bag.buyFood('home-pie', 3)
  s.seat = {}
  assert.equal(grandma.target(), undefined)
  s.seat = null
  assert.ok(grandma.target().more.some(o => o.what === 'pie'))
  bag.eatFood('home-pie')
  assert.ok(!grandma.use('pie', 'home-pie'))
  assert.equal(bag.portions('home-pie'), 2)
  bag.buyFood('home-pie', 1)
  aid.impact(12, 'stone')
  assert.equal(grandma.target()?.what, 'help')
  assert.equal(grandma.target()?.more, undefined)
})
