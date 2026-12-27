import assert from 'node:assert/strict'
import test from 'node:test'
import { expose, freshExposure, sip } from '../src/exposure.js'
import { discoveryList } from '../src/fieldNotes.js'
import { firstAid } from '../src/firstAid.js'
import { garments } from '../src/garments.js'
import { play } from '../src/gameMode.js'
import { pocket, stampPrice } from '../src/pocket.js'
import { resistance, sprintSpeed } from '../src/resistance.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const winter = () => ({ x: 0, z: 0, mode: 'walk', season: 3, timeOfDay: 'daytime', weather: 'clear',
  hat: 'pompom', thermal: freshExposure() })
function locker(data = {}) {
  let raw = JSON.stringify(data)
  const db = { getItem: () => raw, setItem: (_, value) => { raw = value } }
  const read = () => pocket(undefined, () => db, null)
  return { read, fail: () => { db.setItem = () => { throw Error('quota') } } }
}

test('clear morning, midday, winter nights, snow and swimming use the worn layers and current conditions', () => {
  const s = winter()
  Object.assign(s, { season: 1, timeOfDay: 'morning' })
  assert.ok(!resistance(s).affected)
  expose(s, 200)
  assert.equal(s.thermal.strain, 0)
  s.timeOfDay = 'daytime'
  assert.ok(resistance(s).affected)
  s.hat = 'brim'
  s.canvas = true
  assert.equal(resistance(s).heat, 3)
  assert.ok(!resistance(s).affected)
  s.helmet = 1
  assert.ok(resistance(s).affected)
  s.swimming = true
  assert.ok(!resistance(s).affected)
  Object.assign(s, { season: 3, hat: 'pompom', helmet: 0, swimming: false, gloves: true })
  assert.equal(resistance(s).cold, 6)
  assert.equal(resistance(s).minimum, 6)
  assert.ok(!resistance(s).affected)
  for (const env of [{ weather: 'snow' }, { timeOfDay: 'night' }, { stuck: 'snow' }]) {
    assert.ok(resistance({ ...s, ...env }).affected)
    assert.ok(!resistance({ ...s, ...env, gaiters: true }).affected)
  }
  assert.equal(resistance({ ...s, swimming: true }).minimum, 8)
  assert.ok(!resistance({ ...s, season: 0 }).affected)
  assert.ok(!resistance({ ...s, season: 2 }).affected)
})

test('exposure builds in stages, shelter and a nearby fire restore ordinary movement', () => {
  const s = winter()
  assert.equal(sprintSpeed(s), 7)
  assert.equal(expose(s, 35), 0)
  assert.equal(sprintSpeed(s), 5.5)
  assert.ok(expose(s, 25) > 9)
  assert.equal(sprintSpeed(s), 3.8)
  s.sheltered = true
  assert.equal(expose(s, 13), 0)
  assert.equal(sprintSpeed(s), 8)
  s.sheltered = false
  expose(s, 10)
  s.thermal.fire = true
  assert.equal(expose(s, 4), 0)
  assert.equal(s.thermal.strain, 0)
  assert.equal(sprintSpeed(s), 8)
  s.thermal.fire = false
  s.canvas = true
  assert.equal(expose(s, 300), 0)
  assert.equal(s.thermal.strain, -65)
})

test('hot and cold drinks relieve opposite effects, expire on a walk and cannot stack', () => {
  const s = winter(), t = s.thermal
  t.strain = -42
  sip(t, 'home-tea')
  assert.equal(t.strain, -12)
  sip(t, 'thermos')
  assert.equal(Math.abs(t.strain), 0)
  assert.equal(resistance(s).cold, 5)
  assert.equal(t.left, 60)
  const copy = structuredClone(s)
  expose(s, 110)
  for (let i = 0; i < 1100; i++) expose(copy, .1)
  assert.equal(t.left, 0)
  assert.equal(t.drink, null)
  assert.ok(Math.abs(t.strain - copy.thermal.strain) < 1e-6)
  Object.assign(s, { season: 1, canvas: true })
  t.strain = 60
  sip(t, 'home-tea')
  assert.equal(t.strain, 60)
  sip(t, 'borjomi')
  assert.equal(t.strain, 30)
  assert.equal(resistance(s).heat, 2)
  sip(t, 'sovcup')
  assert.equal(t.strain, 0)
  s.seat = { woken: true }
  expose(s, 45)
  assert.equal(t.left, 60)
  delete s.seat
  s.mode = 'map'
  expose(s, 90)
  assert.equal(t.left, 60)
})

test('severe cold and heat drain health, never falsely mark a bruise or force repeated rests', () => {
  for (const side of ['cold', 'heat']) {
    const s = winter(), { read } = locker(), bag = read()
    const aid = firstAid({ s, bag })
    s.thermal.zone = side
    s.sheltered = true
    aid.step(7)
    assert.equal(aid.status().health, 100)
    aid.step(6)
    assert.equal(aid.status().health, 85)
    assert.equal(aid.status().exposure, side)
    assert.ok(!aid.status().bruised)
    const loaded = firstAid({ s: winter(), bag: read() })
    assert.deepEqual(loaded.status(), aid.status())
    aid.step(150)
    assert.equal(aid.status().health, 35)
    assert.ok(!s.hurtRest)
    aid.step(.5)
    assert.equal(aid.status().health, 35)
    s.thermal.zone = null
    aid.step(10)
    assert.ok(aid.status().health > 35)
    aid.dawn()
    assert.equal(aid.status().health, 100)
    assert.deepEqual(s.thermal, freshExposure())
  }
})

test('both sleeves require a worn lining, ordinary insulation and drinks cannot bypass a cabinet', () => {
  const s = { ...winter(), canvas: true, gloves: true, gaiters: true, shoes: 'felt', sheltered: true }
  for (const side of ['cold', 'heat']) {
    s.thermal.zone = side
    sip(s.thermal, side === 'heat' ? 'borjomi' : 'flask-tea')
    assert.ok(resistance(s).affected)
    assert.ok(resistance({ ...s, canvas: false, lined: true }).affected)
    assert.ok(!resistance({ ...s, lined: true }).affected)
  }
  const { read, fail } = locker({ neural: true, layers: ['coat'], wearing: ['coat'], food: { katushka: 1 } })
  const bag = read()
  assert.equal(bag.redeemHatch('heat'), 0)
  assert.ok(bag.fitCoat('katushka', true))
  bag.toggleLayer('coat')
  assert.equal(bag.redeemHatch('cold'), 0)
  bag.toggleLayer('coat')
  assert.equal(bag.redeemHatch('cold'), stampPrice)
  const second = read()
  assert.equal(second.redeemHatch('cold'), 0)
  assert.equal(second.redeemHatch('unknown'), 0)
  assert.equal(second.redeemHatch('heat'), stampPrice)
  second.nextDay()
  const next = read()
  assert.equal(next.hatchMask, 3)
  assert.equal(next.roubles, 2 * stampPrice)
  assert.deepEqual(discoveryList(s, next).find(p => p.id === 'coat').notes.map(n => n.id),
    ['lining', 'cold-ticket', 'heat-ticket', 'balance'])
  s.thermal = freshExposure()
  const first = resistance({ ...s, lined: true })
  const both = resistance({ ...s, lined: true, hatchMask: next.hatchMask })
  assert.equal(both.cold, first.cold + 1)
  assert.equal(both.heat, first.heat + 1)
  fail()
  assert.equal(bag.redeemHatch('heat'), 0)
  assert.equal(bag.hatchMask, 1)
  assert.equal(bag.roubles, stampPrice)
})

test('the fitting rack is per person, cannot mint hats by dropping, and rolls back when storage fails', () => {
  const a = locker(), b = locker()
  for (const { read } of [a, b]) {
    const bag = read()
    assert.equal(bag.hat, 'pompom')
    assert.ok(!bag.tryHat('cap'))
    assert.ok(bag.tryHat('brim'))
    assert.equal(bag.hats('pompom'), 1)
    assert.ok(bag.dropHat('brim', false))
    assert.ok(!read().hatAvailable('brim'))
    assert.ok(!read().tryHat('brim'))
    bag.nextDay()
    assert.ok(read().tryHat('brim'))
  }
  const c = locker()
  const saved = c.read()
  c.fail()
  assert.ok(!saved.tryHat('brim'))
  assert.equal(saved.hat, 'pompom')
  assert.equal(saved.hats('pompom'), 0)
  assert.ok(saved.hatAvailable('brim'))
})

test('Explore has no accumulating strain, new clothing or coupon claims', () => {
  play('explore')
  const { thermal, ...s } = winter(), bag = locker({ hatchMask: 3, fitted: ['coat'], neural: true }).read()
  const aid = firstAid({ s, bag })
  aid.step(500)
  assert.equal(s.thermal, undefined)
  assert.equal(aid.status().health, 100)
  assert.equal(bag.hatchMask, 0)
  assert.ok(!bag.tryHat('brim'))
})

test('warm and light outfits contribute only while worn, independently of the outer jacket', () => {
  const { read } = locker({ currency: 2, roubles: garments.puffer.price + garments.jeans.price + garments.trousers.price })
  const bag = read()
  const s = { ...winter(), get top() { return bag.top }, get bottom() { return bag.bottom } }
  assert.ok(bag.buyGarment('puffer'))
  assert.equal(resistance(s).cold, 6)
  assert.ok(!resistance(s).affected)
  assert.ok(bag.buyGarment('jeans'))
  assert.equal(resistance(s).cold, 7)
  s.canvas = true
  assert.equal(resistance(s).cold, 8)
  assert.ok(bag.wearGarment('top', null))
  assert.equal(resistance(s).cold, 6)
  assert.ok(bag.buyGarment('trousers'))
  Object.assign(s, { hat: null, season: 1 })
  assert.equal(resistance(s).heat, 3)
  assert.ok(!resistance(s).affected)
  assert.ok(bag.wearGarment('bottom', null))
  assert.ok(resistance(s).affected)
})
