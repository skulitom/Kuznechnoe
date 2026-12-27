import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { roomLight } from '../src/atmosphere.js'
import { feederAction, feederState, feederSupply, expressAvailable } from '../src/feeder.js'
import { feederAt, feederTarget, advanceHouse, phoneAt, powerHouse, level } from '../src/powerHousePlan.js'
import { driveOpen } from '../src/substationPlan.js'
import { powered } from '../src/powerCut.js'
import { humMap } from '../src/townHums.js'
import { readTown } from './townData.mjs'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { collectionPanel, binKey } from '../src/collection.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('the meter gives the receiver and blast a kick but only a closed yard or recorder releases the handle', () => {
  for (const s of [{}, { strandA: true }, { strandB: true }, { dutyRoomsOpen: true, dutyCorridorOpen: true }])
    assert.deepEqual(feederState(s), { town: 1, mine: false, engaged: false, ready: false })
  for (const s of [{ quarryPulse: true }, { dutyPhoneOpen: true }]) {
    assert.ok(feederState(s).mine)
    assert.equal(feederAction(s), 'test')
  }
  for (const s of [{ strandA: true, strandB: true }, { strandWire: true }, { surveyOn: true }]) {
    assert.equal(feederAction(s), 'connect')
    assert.equal(feederAction({ ...s, feederOn: true }), 'read')
  }
  assert.equal(feederAction({ feederOn: true }), 'read')
  play('explore')
  assert.deepEqual(feederState({ surveyOn: true, feederOn: true, dutyPhoneOpen: true, mains: 0 }),
    { town: 0, mine: false, ready: false, engaged: false })
})

test('the meter needs a walker on the duty side of the wall and a fresh aim', () => {
  const look = (u, d) => {
    const [x, z] = powerHouse.point(u, d)
    const dx = feederAt.x - x, dz = feederAt.z - z
    return { mode: 'walk', x, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(level + 1.77 - feederAt.y, Math.hypot(dx, dz)) }
  }
  const aim = s => feederTarget(s, level + 1.77)
  const front = look(2.75, 2.03), byPhone = look(3.44, 2.07)
  assert.equal(aim(front).what, 'test')
  const live = aim({ ...byPhone, strandWire: true })
  assert.equal(live.what, 'connect')
  const dot = { getBoundingClientRect: () => ({ left: 10, top: 15, width: 10, height: 10 }) }
  assert.equal(tappedOffer(live, dot, { clientX: 15, clientY: 20 }), live)
  assert.ok(!sameOffer(live, aim(front)))
  assert.ok(!sameOffer(live, aim({ ...front, feederOn: true })))
  assert.equal(aim(look(2.75, 4.3)), undefined)
  for (const other of [{ mode: 'photo' }, { pitch: 1 }, { seat: {} }, { jump: .1 }, { target: {} }, { binoculars: true }])
    assert.equal(aim({ ...front, ...other }), undefined)
  play('explore')
  assert.equal(aim(front), undefined)
})

test('the station borrows current without restoring the town, locking the gate or needing an aerial to run the lights', () => {
  const [x, z] = powerHouse.point(3.44, 2.07)
  const s = { x, z, yaw: 0, mode: 'walk', season: 1, weather: 'thunderstorm', timeOfDay: 'daytime', mains: 0 }
  const hum = humMap(readTown())
  const bright = () => roomLight(s, x, level + 1.7, z)
  assert.equal(bright(), .35)
  assert.equal(hum(s).transformer, 0)
  s.feederOn = true
  assert.equal(feederSupply(s), 1)
  assert.equal(bright(), 1)
  assert.equal(powered(s), false)
  assert.equal(driveOpen(s), true)
  assert.ok(hum(s).transformer > 0)
  assert.equal(hum(s, true).transformer, 0)
  assert.equal(hum(s).corona, 0)
  assert.equal(hum({ ...s, x: 1190, z: 115 }).transformer, 0)
  s.dutyPhoneOpen = true
  const step = () => advanceHouse(s, .05, false, [], () => {})
  for (let i = 0; i < 10; ++i) step()
  assert.ok(!s.dutyLine)
  s.deck = { ...phoneAt, air: { call: 1 } }
  step()
  assert.ok(s.dutyLine)
  play('explore')
  step()
  assert.equal(feederSupply(s), 0)
  assert.equal(bright(), .35)
  assert.ok(!s.dutyLine)
})

test('a connected station advances one stack per registered walker, leaving an unregistered bag alone', () => {
  const s = { feederOn: true, neural: false, overnight: { gear: false } }
  const b = { i: 0, x: 4, z: 2 }, dest = { i: 1, x: 12, z: 2 }
  const bag = pocket(undefined, () => ({ getItem: () => null, setItem() {} }), null)
  const panel = () => collectionPanel(b, bag, () => '', 0, s)
  bag.buyFood('alenka')
  assert.ok(!expressAvailable(s, bag))
  assert.ok(collectToken(bag) && bag.installChip())
  s.neural = true
  assert.ok(!expressAvailable(s, bag))
  assert.ok(bag.registerKit())
  s.overnight.gear = true
  s.feederOn = false
  const normal = panel()
  s.feederOn = true
  assert.ok(expressAvailable(s, bag))
  assert.notEqual(panel(), normal)
  assert.ok(bag.deposit('alenka', binKey(b)) && bag.expedite())
  assert.ok(!expressAvailable(s, bag))
  assert.ok(!bag.collect(binKey(b)))
  assert.ok(bag.collect(binKey(dest)))
  assert.doesNotMatch(normal, /data-check-post/)
  assert.match(panel(), /data-check-post/)
  assert.match(panel(), /data-send-stack="alenka"/)
  assert.doesNotMatch(panel(), /class="binSort"/)
  bag.nextDay(s.overnight)
  s.feederOn = false
  assert.ok(!expressAvailable(s, bag))
})

test('a crew sorting choice survives the line switching on while the panel is open', () => {
  const s = { feederOn: false, neural: true, overnight: { gear: true } }
  const b = { i: 0, x: 4, z: 2 }
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify({ neural: true, issued: true, food: { alenka: 2 } }), setItem() {} }), null)
  const panel = (crew, keep) => collectionPanel(b, bag, () => '', 0, s, crew, undefined, keep)
  assert.match(panel(true), /value="night" checked/)
  assert.match(panel(false), /value="first" checked/)
  s.feederOn = true
  assert.match(panel(true), /value="night" checked/)
  assert.match(panel(false), /value="first" checked/)
  assert.match(panel(true, true), /value="night" checked/)
  assert.match(panel(true, false), /value="first" checked/)
  assert.ok(bag.deposit('alenka', binKey(b), 0, true, true))
  assert.equal(bag.expedite(true), false)
  assert.match(panel(true), /nightHold/)
  assert.ok(expressAvailable(s, bag))
})

test('a live crew line reserves the first night receipt without forcing it or holding the next stack', () => {
  const s = { feederOn: true, neural: true, overnight: { gear: true, limit: 1 } }
  for (const express of [false, true]) {
    const food = { alenka: 2, buratino: 3 }
    const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify({ neural: true, food }), setItem() {} }), null)
    const panel = keep => collectionPanel({ x: 4, z: 2, i: 0 }, bag, () => '', 0, s, true, undefined, keep)
    const night = panel(express ? false : undefined).includes('value="night" checked')
    assert.equal(night, !express)
    assert.ok(bag.deposit('alenka', 'a', 1, true, night))
    assert.equal(bag.expedite(true), express)
    if (!express) {
      assert.match(panel(), /value="first" checked/)
      bag.nextDay()
    }
    assert.ok(bag.collect('b', 'alenka', true))
    assert.equal(bag.receipt, !express)
    if (!express) assert.match(panel(), /value="first" checked/)
    else assert.ok(bag.postmarks.express)
  }
})
