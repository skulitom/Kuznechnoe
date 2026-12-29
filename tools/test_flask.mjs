import assert from 'node:assert/strict'
import test from 'node:test'
import { campfirePlay } from '../src/campfire.js'
import { expose } from '../src/exposure.js'
import { camps, makeFire, writeFire } from '../src/firePlan.js'
import { firstAid } from '../src/firstAid.js'
import { flaskOptions, refillTea, useFlask } from '../src/flask.js'
import { homeLabel, sinkOffer, teaOffer } from '../src/homeActions.js'
import { flatStep } from '../src/flatPlan.js'
import { remainder } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { resistance } from '../src/resistance.js'
import { boilTime, kettleAt, spot } from '../src/teaPlan.js'
import { teaPlay } from '../src/teaPlay.js'
import { sink, taps } from '../src/waterPlan.js'
import { waterPlay } from '../src/waterPlay.js'
import { element, installPageImports } from './pageParts.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
const off = { fill: false, heat: false, drink: false }
function kitchen(data = {}) {
  let row = JSON.stringify({ crafts: { flask: 2 }, ...data }), fail = false
  const storage = () => ({ getItem: () => row, setItem(_, text) {
    if (fail) throw Error('Storage unavailable')
    row = text
  } })
  const load = () => pocket(undefined, storage, null)
  const bag = load(), at = spot([1.05, -4]), kettle = spot(kettleAt)
  const s = { mode: 'walk', stairStep: flatStep, x: at.x, z: at.z, season: 1, weather: 'clear',
    timeOfDay: 'daytime', yaw: Math.atan2(at.x - kettle.x, at.z - kettle.z) }
  const aid = firstAid({ s, bag })
  const tap = waterPlay({ s, offBy: p => p === sink ? 0 : 1 })
  const tea = teaPlay({ s, bag, offBy: () => 1 })
  const use = act => useFlask(s, bag, act)
  return { bag, s, aid, tap, tea, use, load, options: () => flaskOptions(s, bag), block(value) { fail = value } }
}

test('the bag disables putting down a reserved thermos only until the tea handoff ends', async t => {
  const hooks = installPageImports()
  let phone
  globalThis.document = { documentElement: {} }
  globalThis.matchMedia = () => ({ matches: false })
  t.after(() => {
    phone?.close()
    hooks.deregister()
    delete globalThis.document
    delete globalThis.matchMedia
  })
  const { makePhone } = await import('../src/phone.js')
  const { bag } = kitchen({ food: { thermos: 4 } })
  const screen = element(), s = { mode: 'walk', planted: [] }
  const modal = { querySelector: key => key === '.screen' ? screen : null, querySelectorAll: () => [] }
  screen.querySelectorAll = () => []
  let actions
  screen.querySelector('.inventoryBag').insertAdjacentHTML = (_, html) => { actions = html }
  phone = makePhone({ modal, bag, s, icon: () => '', dialog() {} })
  phone.open('inventory')
  const tile = { dataset: { item: 'thermos' }, matches: () => false }
  const show = () => screen.oncontextmenu({ preventDefault() {}, target: { closest: () => tile } })
  const release = bag.reserveThermos()
  show()
  assert.match(actions, /data-put="thermos"[^>]*disabled/)
  assert.match(actions, /data-eat="thermos"\s*>/)
  assert.match(actions, /data-hold="thermos"\s*>/)
  release()
  show()
  assert.match(actions, /data-put="thermos"\s*>/)
})

test('the running tap and the kettle each offer only the actions within reach', () => {
  const { s, bag, tap, tea, use, load, block } = kitchen({ food: { thermos: 2 } })
  const free = () => true, sink = () => sinkOffer(s, bag, tap.target(), free)
  const pot = () => teaOffer(s, bag, tea, free)
  assert.equal(sink().intent, 'on')
  tap.use()
  assert.equal(sink().intent, 'fill')
  assert.equal(sink().more[0].intent, 'off')
  assert.equal(sinkOffer(s, bag, tap.target(), () => false).intent, 'off')
  assert.ok(use('fill'))
  assert.equal(sink().intent, 'off')
  assert.equal(pot().intent, 'thermos')
  assert.equal(pot().more[0].intent, 'boil')
  tea.use()
  tea.step(boilTime)
  assert.equal(pot().intent, 'heat')
  assert.deepEqual(pot().more.map(o => o.intent), ['thermos', 'brew'])
  assert.ok([pot(), ...pot().more].every(o => homeLabel(o)[0]))
  s.food = 'thermos'
  s.foodLeft = 2
  assert.equal(pot().intent, 'thermos')
  block(true)
  assert.equal(refillTea(s, bag), false)
  assert.equal(s.foodLeft, 2)
  block(false)
  assert.ok(refillTea(s, bag))
  assert.equal(s.foodLeft, 7)
  assert.equal(load().portions('thermos'), 7)
  assert.ok(use('heat'))
  assert.equal(pot().intent, 'brew')
  assert.equal(tea.use(), 'brew')
  assert.equal(pot().what.act, 'wait')
  assert.equal(pot().more, undefined)
})

test('crafting the cup keeps the first serving, and a running kitchen tap tops up cool water', () => {
  const { bag, tap, options, use, load } = kitchen({ crafts: {} })
  const [carton, jar, cup] = ['prosto', 'honey', 'smetana'].map(remainder)
  for (const id of [carton, jar, cup]) bag.buyFood(id)
  assert.equal(tap.use(), 'on')
  assert.deepEqual(options(), off)
  assert.equal(use('fill'), false)
  assert.ok(bag.craft('flask', 1, jar, carton))
  assert.deepEqual(options(), { ...off, fill: true })
  assert.ok(use('fill'))
  assert.deepEqual(load().flask, { kind: 'cool', left: 1 })
  assert.equal(use('fill'), false)
  assert.ok(bag.craft('flask', 2, cup))
  assert.equal(bag.flask.left, 1)
  assert.ok(use('fill'))
  assert.equal(load().flask.left, 2)
  assert.ok(use('drink'))
  assert.ok(use('fill'))
  assert.equal(tap.use(), 'off')
  assert.deepEqual(load().flask, { kind: 'cool', left: 2 })
})

test('fill rechecks tap, floor and room on click, including a tap closed by a friend', () => {
  const { tap, s, options, use, bag } = kitchen()
  assert.equal(tap.use(), 'on')
  assert.ok(options().fill)
  assert.ok(tap.match('- - - -'))
  assert.equal(use('fill'), false)
  assert.ok(tap.match('- 12 - -'))
  assert.ok(options().fill)
  s.stairStep -= 16
  assert.equal(use('fill'), false)
  s.stairStep = flatStep
  Object.assign(s, spot([1.4, -2.7]))
  assert.equal(use('fill'), false)
  Object.assign(s, spot([2.56, -4.725]))
  assert.equal(use('fill'), false)
  Object.assign(s, spot([1.05, -4]))
  tap.step(taps.sink.runs)
  assert.equal(use('fill'), false)
  assert.equal(bag.flask, null)
})

test('a boiled kettle warms the stored serving without taking any tea or replacing hot water', () => {
  const { s, bag, load, tea, tap, options, use } = kitchen()
  tap.use()
  assert.equal(tea.use(), 'boil')
  assert.ok(use('fill') && use('drink'))
  tea.step(boilTime - .1)
  assert.equal(use('heat'), false)
  tea.step(.2)
  assert.ok(options().heat)
  s.stairStep -= 16
  assert.equal(use('heat'), false)
  s.stairStep = flatStep
  const kettle = tea.row()
  assert.ok(use('heat'))
  assert.equal(tea.row(), kettle)
  assert.deepEqual(load().flask, { kind: 'hot', left: 1 })
  assert.equal(use('fill'), false)
  assert.equal(use('heat'), false)
  assert.equal(tea.use(), 'brew')
  assert.ok(use('drink') && use('fill'))
  assert.equal(use('heat'), false)
  bag.nextDay()
  assert.equal(load().flask, null)
  assert.equal(load().craftGrade('flask'), 2)
})

test('the current shared fire must still be hot, nearby and on the same level', () => {
  const { s, bag, options, use } = kitchen({ flask: { kind: 'cool', left: 2 } })
  const [x, z] = camps[0], player = { surface: () => 20 }
  Object.assign(s, { x: x + 1.6, z, stairStep: 0, yaw: Math.PI / 2, pitch: .75, jump: 0, bob: 0 })
  const fires = campfirePlay({ s, player, bag, guest: () => true })
  Object.defineProperty(s, 'flaskFire', { get: () => fires.canHeatFlask })
  const fire = { ...makeFire(1, x, 20, z), lit: true, heat: 1, wood: 4 }
  s.thermal.fire = true
  assert.equal(use('heat'), false)
  assert.ok(fires.receive(writeFire(fire)))
  assert.ok(options().heat)
  assert.equal(fires.options(true)[0].act, 'heat')
  s.yaw += Math.PI
  assert.deepEqual(fires.options(true), [])
  s.yaw -= Math.PI
  s.x += 3
  assert.equal(use('heat'), false)
  s.x -= 3
  assert.ok(fires.receive(writeFire({ ...fire, y: 23 })))
  assert.equal(use('heat'), false)
  assert.ok(fires.receive(writeFire({ ...fire, lit: false })))
  assert.equal(use('heat'), false)
  assert.ok(fires.receive(writeFire(fire)))
  assert.ok(options().heat)
  assert.ok(fires.receive('gone 1'))
  assert.deepEqual(fires.options(true), [])
  assert.equal(use('heat'), false)
  assert.ok(fires.receive(writeFire(fire)))
  const before = writeFire(fires.fires.get(1))
  assert.ok(use('heat'))
  assert.equal(writeFire(fires.fires.get(1)), before)
  assert.deepEqual(bag.flask, { kind: 'hot', left: 2 })
})

test('drinks taken away from home ease strain and refresh one resistance point without granting food', () => {
  for (const [kind, effect, initial] of [['cool', 'heat', 51], ['hot', 'cold', -51]]) {
    const { s, bag, aid, use, load } = kitchen({ flask: { kind, left: 2 } })
    Object.assign(s, { x: 40, z: 40, stairStep: 0, season: kind === 'cool' ? 1 : 3 })
    s.thermal.strain = initial
    const original = resistance(s)[effect], health = aid.status()
    assert.ok(use('drink'))
    assert.equal(resistance(s)[effect], original + 1)
    assert.equal(Math.abs(s.thermal.strain), 21)
    assert.equal(load().flask.left, 1)
    expose(s, 18)
    assert.ok(use('drink'))
    assert.equal(s.thermal.left, 60)
    assert.equal(resistance(s)[effect], original + 1)
    assert.equal(load().flask, null)
    assert.equal(use('drink'), false)
    expose(s, 60)
    assert.equal(resistance(s)[effect], original)
    assert.deepEqual(aid.status(), health)
    assert.equal(bag.breakfast, 0)
    assert.deepEqual(bag.foods(), [])
  }
})

test('a failed save never fills, heats or spends water, or applies the effect', () => {
  const { s, bag, use, block, tea, tap, load } = kitchen()
  tap.use()
  block(true)
  assert.equal(use('fill'), false)
  assert.equal(bag.flask, null)
  block(false)
  assert.ok(use('fill'))
  tea.use()
  tea.step(boilTime)
  block(true)
  const stored = bag.flask, before = { ...s.thermal }
  assert.equal(use('heat'), false)
  assert.equal(use('drink'), false)
  assert.deepEqual(s.thermal, before)
  assert.deepEqual(bag.flask, stored)
  assert.deepEqual(load().flask, stored)
})

test('invalid saves, Explore and unavailable actions give no water or effect', () => {
  for (const flask of [{ kind: 'tea', left: 1 }, { kind: 'cool', left: 2 }, { kind: 'hot', left: .5 }, { left: 0 }])
    assert.equal(kitchen({ crafts: { flask: 1 }, flask }).bag.flask, null)
  const flask = { kind: 'cool', left: 1 }
  assert.equal(kitchen({ crafts: {}, flask }).bag.flask, null)
  const { s, bag, use } = kitchen({ flask })
  bag.flask.kind = 'hot'
  bag.state().flask.left = 2
  for (const blocked of [{ mode: 'map' }, { climb: {} }, { swimming: true }, { jump: 1 }, { seat: { woken: true } }])
    assert.deepEqual(flaskOptions({ ...s, ...blocked }, bag), off)
  assert.equal(use('__proto__'), false)
  assert.deepEqual(bag.flask, flask)
  play('explore')
  const other = kitchen({ flask })
  assert.equal(other.bag.flask, null)
  assert.deepEqual(other.options(), off)
})
