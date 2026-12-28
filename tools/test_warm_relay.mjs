import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { drinkAgainst, expose, freshExposure, sip } from '../src/exposure.js'
import { play } from '../src/gameMode.js'
import { dressPosition, fitPose, invitation, passOn, poseActions, position, readPosition, shorten, walkParty } from '../src/walkParty.js'

const player = { surface: () => 4.865, onRoof: false, climbing: false }
const here = { mode: 'walk', x: 570.9, z: -1482, jump: 0, yaw: 0, pitch: .42, crouch: 0, immersion: 0 }
const usual = position(here, player)
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('travellers see warmth from tea, soup and hot flask water without the drink or its timer', () => {
  for (const item of ['flask-tea', 'home-tea', 'thermos', 'uha', 'water']) {
    const thermal = freshExposure()
    if (item === 'water') drinkAgainst(thermal, 'cold')
    else sip(thermal, item)
    const step = position({ ...here, thermal }, player)
    assert.deepEqual(step, { ...usual, w: 1 })
    const text = JSON.stringify(step), short = shorten(text)
    const expected = { ...usual, warm: true }
    assert.deepEqual(readPosition(text), expected)
    assert.deepEqual(readPosition(short, true), expected)
    assert.deepEqual(readPosition(passOn(short, readPosition(short, true))), expected)
    assert.deepEqual(JSON.parse(passOn(text)), step)
  }
})

test('the onset and expiry are actions while still, even when warmth is replaced by a cold drink', () => {
  const s = { ...here, thermal: freshExposure() }, changed = poseActions()
  changed(s, player)
  sip(s.thermal, 'flask-tea')
  assert.ok(changed(s, player))
  const step = position(s, player)
  expose(s, 59)
  assert.ok(!changed(s, player))
  sip(s.thermal, 'thermos')
  assert.ok(!changed(s, player))
  expose(s, 60)
  assert.ok(changed(s, player))
  assert.ok(!changed(s, player))
  dressPosition(step, { mode: 'map', thermal: s.thermal })
  assert.deepEqual(step, usual)
  sip(s.thermal, 'uha')
  assert.ok(changed(s, player))
  drinkAgainst(s.thermal, 'heat')
  assert.ok(changed(s, player))
  assert.deepEqual(position(s, player), usual)
})

test('invalid marks, empty servings and Explore leave the ordinary pose untouched', () => {
  for (const w of [false, true, '1', 0, 2, null, undefined]) {
    const text = JSON.stringify({ ...usual, w, warm: true })
    assert.deepEqual(readPosition(text), usual)
    assert.deepEqual(JSON.parse(passOn(text)), usual)
  }
  const s = { ...here, thermal: { drink: 'cold', left: 0 } }
  assert.deepEqual(position(s, player), usual)
  s.thermal.left = 60
  const text = JSON.stringify(position(s, player))
  play('explore')
  assert.deepEqual(position(s, player), usual)
  assert.deepEqual(readPosition(text), usual)
  assert.deepEqual(JSON.parse(passOn(text)), usual)
})

test('a guest can warm up or cool off between two movement ticks and a neighbour sees it immediately', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 99999 })
  const peer = Object.assign(new EventEmitter(), { destroy() {} })
  let ticket
  const host = walkParty({ makePeer: () => peer, changed(_, code) { ticket = code }, receive() {}, sample: () => usual, clock: Date.now })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  function connect() {
    const c = Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], send(text) { this.out.push(text) }, close() {} })
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(usual))
    return c
  }
  const a = connect(), b = connect()
  const guest = { ...here, thermal: freshExposure(), watch: { day: 999999 }, tea: { breakfast: 3, placemat: true },
    pack: true, receiver: true, neural: true, watchTier: 2, mapper: true, dial: 3, hat: 'ushanka', packedHelmet: 2,
    top: 'teal', bottom: 'jeans', flashlight: true, food: 'home-tea', foodLeft: 1, busy: 'phone',
    pot: { dish: 'home-borsch', ready: true }, use: { x: 570.9, y: 6.065, z: -1483 }, gear: { light: 'light', watch: 'pogoda' } }
  function send() {
    const raw = fitPose(JSON.stringify({ ...position(guest, player), t: Date.now() % 100000 }))
    assert.ok(raw.length <= 432)
    a.emit('data', raw)
  }
  for (const warm of [true, false]) {
    t.mock.timers.tick(40)
    guest.x += .01
    send()
    b.out.length = 0
    if (warm) sip(guest.thermal, 'flask-tea')
    else expose(guest, 60)
    send()
    const message = b.out.find(text => text.startsWith('from 1 {'))
    assert.ok(message && message.length <= 440)
    const seen = readPosition(message.slice(7))
    assert.equal(seen.warm, warm || undefined)
    assert.equal(seen.breakfastDay, 999999)
    assert.equal(seen.gear.watch, 'pogoda')
  }
})
