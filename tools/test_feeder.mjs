import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { roomLight } from '../src/atmosphere.js'
import { feederAction, feederReading, feederState, feederSupply, expressAvailable, lightReserve } from '../src/feeder.js'
import { openRelay } from '../src/relay.js'
import { english, toggleLanguage } from '../src/language.js'
import { feederAt, feederTarget, advanceHouse, phoneAt, powerHouse, level } from '../src/powerHousePlan.js'
import { driveOpen } from '../src/substationPlan.js'
import { powered } from '../src/powerCut.js'
import { humMap } from '../src/townHums.js'
import { readTown } from './townData.mjs'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { collectionPanel, binKey } from '../src/collection.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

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

test('a live quarry line and a stored flash have separate readings during a town outage and at dawn', () => {
  const s = { feederOn: true, mains: 0, neural: true, overnight: { gear: true } }
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify({ neural: true, issued: true }), setItem() {} }), null)
  assert.ok(bag.chargeLight(true))
  assert.match(feederReading(s, bag), /темно.*один срочный рейс/)
  assert.match(lightReserve(s, bag), /Красная молния и конверт/)
  assert.doesNotMatch(lightReserve(s, bag), /утр|ноч|посылк|бак/)
  toggleLanguage()
  assert.match(feederReading(s, bag), /Town dark.*One express run/)
  assert.match(lightReserve(s, bag), /red lightning bolt and an envelope/)
  assert.doesNotMatch(lightReserve(s, bag), /morning|overnight|parcel|bin/i)
  bag.buyFood('alenka')
  assert.ok(bag.deposit('alenka', 'a') && bag.expedite())
  assert.match(feederReading(s, bag), /Town dark.*express run is complete/)
  const guest = { ...s, neural: false }
  assert.doesNotMatch(feederReading(guest, bag), /express/)
  assert.equal(lightReserve(guest, bag), '')
  bag.nextDay()
  s.feederOn = false
  assert.match(lightReserve(s, bag), /stamp on the lens/)
  assert.doesNotMatch(lightReserve(s, bag), /flash under a lid/)
  assert.ok(bag.clip('light', null))
  assert.match(lightReserve(s, bag), /unclipped/)
  assert.doesNotMatch(lightReserve(s, bag), /lost|gone|faded/)
  play('explore')
  assert.equal(lightReserve(s, bag), '')
})

test('the same open meter follows a local or remote connection and rechecks stale clicks before charging', () => {
  for (const remote of [false, true]) {
    const s = { surveyOn: true, neural: true, overnight: { gear: true } }
    const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify({ neural: true, issued: true }), setItem() {} }), null)
    const lever = {}, socket = { querySelector: () => ({}) }, reserve = {}
    const label = {}, earth = { querySelector: () => label }
    const nodes = { h2: {}, '[data-ground]': earth, '.relayHandle': {}, '[data-reading]': {}, '[data-reserve]': reserve,
      '[data-close-line]': lever, '[data-charge-light]': socket }
    const page = { isConnected: true, style: { setProperty() {} }, toggleAttribute() {},
      querySelector: key => nodes[key], querySelectorAll: () => [] }
    const modal = { open: true, querySelector: () => page, setAttribute() {}, close() { this.open = false } }
    let opened = 0, connections = 0, valid = true
    const sync = openRelay({ s, bag, modal, dialog: () => ++opened, sound() {}, valid: () => valid,
      ground() { s.grounded = 60; return true },
      connect() { ++connections; s.feederOn = true } })
    const click = button => page.onclick({ target: { closest: () => button } })
    assert.ok(!lever.hidden && socket.hidden)
    assert.ok(!bag.knows('line-tag'))
    assert.match(label.textContent, /Заземлиться · 60 с/)
    click(earth)
    assert.equal(s.grounded, 60)
    assert.ok(earth.disabled && !s.feederOn && !bag.flashCell)
    s.grounded = 11.5
    click(earth)
    assert.match(label.textContent, /Заземление · 12 с/)
    s.grounded = 0
    sync()
    assert.ok(!earth.disabled)
    if (remote) s.feederOn = true
    click(lever)
    assert.equal(connections, remote ? 0 : 1)
    assert.ok(bag.knows('line-tag') && !bag.knows('direct-line'))
    assert.ok(lever.hidden && !socket.hidden && !socket.disabled)
    s.overnight.gear = false
    click(socket)
    assert.ok(socket.hidden && !bag.flashCell)
    s.overnight.gear = true
    sync()
    click(socket)
    assert.ok(bag.flashCell && socket.disabled && !reserve.hidden)
    assert.equal(opened, 1)
    valid = false
    click(earth)
    assert.equal(s.grounded, 0)
    assert.ok(!sync() && !modal.open)
  }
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
