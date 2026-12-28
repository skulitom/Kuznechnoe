import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { apparelIds } from '../src/apparel.js'
import { keepGroup, lastGroup } from '../src/resume.js'
import { dressPosition, invitation, passOn, poseActions, position, readPosition, shorten, walkParty } from '../src/walkParty.js'

const player = { surface: () => 53.812, onRoof: false, climbing: false }
const standing = { x: 1245.913, z: -1352.02, jump: 0, crouch: 0, yaw: -3.122, pitch: -1.507, immersion: 0 }
const gear = { light: 'light', watch: 'watch', neck: 'lens', map: 'karta', ear: 'token' }
const worn = { gear, shoes: 'felt', gloves: true, gaiters: true, padded: true }
const wire = fields => JSON.stringify(position({ ...standing, ...fields }, player))
const bare = position(standing, player)
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('only visible equipment survives a step and a second hop', () => {
  for (const fields of [
    {}, worn, { shoes: 'studs' }, { shoes: 'rubber' }, { gloves: true }, { gaiters: true },
    { gear: { watch: 'pogoda', neck: 'whistle' } },
  ]) {
    const raw = wire({ ...fields, roubles: 48000, gear: { ...fields.gear, strap: 'magnitofon', pocket: 'private' } })
    const sent = JSON.parse(raw)
    assert.deepEqual(sent, { ...bare, ...(Object.keys(fields).length && { g: sent.g }) })
    assert.deepEqual(readPosition(raw), { ...bare, ...fields })
    const quick = shorten(raw)
    assert.deepEqual(readPosition(passOn(quick, readPosition(quick, true))), { ...bare, ...fields })
  }
  const raw = wire({ ...worn, pack: true, receiver: true, neural: true, food: 'magnitofon', foodLeft: 1, tapes: true })
  assert.deepEqual(readPosition(passOn(raw)), { ...bare, ...worn, pack: true, receiver: 'linked', food: 'magnitofon', left: 1, tapes: true })
})

test('both games share bare hands and socks without revealing pocket contents', () => {
  const removed = { bareHands: true, socks: true }
  assert.deepEqual(readPosition(wire({ ...worn, ...removed })), { ...bare, ...worn })
  for (const mode of ['explore', 'tuesday']) {
    play(mode)
    const changed = poseActions()
    changed(standing, player)
    for (const state of [{ bareHands: true }, removed, { socks: true }, {}]) {
      const packet = shorten(wire(state))
      assert.deepEqual(readPosition(passOn(packet, readPosition(packet, true))), { ...bare, ...state })
      assert.ok(changed({ ...standing, ...state }, player))
    }
  }
})

test('summer clothes travel on story steps without changing older outfit numbers', () => {
  const outfit = { top: 'summerTee', shoes: 'trainers', bareHands: true, hat: null, gear }
  const packet = wire(outfit), quick = shorten(packet)
  assert.equal(JSON.parse(packet).top, 5)
  assert.equal(JSON.parse(wire({ top: 'baseTop' })).top, 4)
  assert.deepEqual(readPosition(packet), { ...bare, ...outfit })
  assert.deepEqual(readPosition(passOn(quick, readPosition(quick, true))), { ...bare, ...outfit })
  assert.deepEqual(readPosition(wire({ ...outfit, canvas: true, socks: true })),
    { ...bare, shoes: 'trainers', bareHands: true, hat: null, gear, canvas: true })
  // A conflicting extra shoe flag must not displace an equipped special pair.
  assert.deepEqual(readPosition(JSON.stringify({ ...bare, g: (1 << 20) | (1 << 19) | 2 })), { ...bare, shoes: 'rubber' })
  play('explore')
  const expected = { ...bare, bareHands: true, hat: null, gear: { light: 'light', watch: 'watch', neck: 'lens' } }
  assert.deepEqual(readPosition(packet), expected)
  assert.deepEqual(readPosition(wire(outfit)), expected)
})

test('held clothes travel separately from the outfit and use a checked number at every hop', () => {
  for (const mode of ['explore', 'tuesday']) {
    play(mode)
    const changed = poseActions()
    changed(standing, player)
    for (const [index, apparel] of apparelIds.entries()) {
      const state = { apparel, hat: null, bareHands: true }
      const packet = shorten(wire(state))
      assert.equal(JSON.parse(packet).apparel, index)
      const relayed = passOn(packet, readPosition(packet, true))
      assert.deepEqual(readPosition(relayed), { ...bare, ...state })
      assert.equal(JSON.parse(relayed).apparel, index)
      assert.ok(changed(state, player, apparel))
      assert.ok(!changed(state, player, apparel))
    }
    assert.ok(changed(standing, player))
  }
  for (const apparel of ['cap', '0', -1, apparelIds.length, .5]) {
    assert.deepEqual(JSON.parse(passOn(JSON.stringify({ ...bare, apparel }))), bare)
  }
  assert.deepEqual(readPosition(wire({ apparel: 'pompom', lens: true })), { ...bare, lens: true })
})

test('old belt and hip marks disappear on relay without shifting nearby equipment bits', () => {
  const loops = (1 << 12) | (4 << 15), retained = (1 << 10) | (1 << 18)
  for (const mode of ['explore', 'tuesday']) {
    play(mode)
    const old = JSON.stringify({ ...bare, g: loops | retained })
    assert.deepEqual(readPosition(old), { ...bare, bareHands: true, gear: { watch: 'watch' } })
    assert.deepEqual(JSON.parse(passOn(old)), { ...bare, g: retained })
    assert.deepEqual(JSON.parse(wire({ gear: { belt: 'verevka', hip: 'thermos' } })), bare)
  }
})

test('pocket tools are visible to friends only when held', () => {
  for (const food of ['kryuk', 'nitka', 'verevka', 'thermos']) {
    const packet = shorten(wire({ food, foodLeft: 1, gear: { hip: food } }))
    assert.deepEqual(readPosition(passOn(packet, readPosition(packet, true))), { ...bare, food, left: 1 })
  }
})

test('gear rejects invalid indices and story-only slots in exploration', () => {
  for (const g of ['7', 1.5, -2, 1 << 21, 16, 3 << 8, 3 << 10, 5 << 12, 7 << 15]) {
    const raw = JSON.stringify({ ...bare, g, gloves: true, gear, receiver: 'linked' })
    assert.deepEqual(readPosition(raw), bare)
    assert.deepEqual(JSON.parse(passOn(raw)), bare)
  }
  const fromStory = wire(worn)
  play('explore')
  const expected = { ...bare, gear: { light: 'light', watch: 'watch', neck: 'lens' } }
  assert.deepEqual(readPosition(fromStory), expected)
  assert.deepEqual(readPosition(wire(worn)), expected)
})

test('wearing, unclipping and changing items send an action while still', () => {
  const changed = poseActions(), s = { ...standing, ...worn }
  changed(s, player)
  for (const edit of [
    { gear: { ...gear, light: undefined } }, { padded: false }, { shoes: 'rubber' }, { gloves: false }, { gaiters: false },
    { shoes: 'trainers' }, { top: 'summerTee' }, { shoes: 'street' },
    { pack: true }, { receiver: true }, { neural: true }, { flashlight: true }, { food: 'magnitofon', foodLeft: 1 }, { tapes: true },
  ]) {
    Object.assign(s, edit)
    assert.equal(changed(s, player), true)
    assert.equal(changed({ ...s, gear: { ...s.gear } }, player), false)
  }
})

function reload(at) {
  const stored = new Map()
  const browser = {
    sessionStorage: { getItem: k => stored.get(k), setItem: (k, v) => stored.set(k, v), removeItem: k => stored.delete(k) },
  }
  keepGroup({ code: 'K1-' + 'a'.repeat(32) + '-' + 'b'.repeat(32), host: false, slot: 1, me: 'c'.repeat(32), at }, browser)
  return lastGroup(browser, true).at
}

test('equipment can change on the map after a refresh without moving feet or losing the held item', () => {
  const outfit = { ...worn, pack: true, receiver: true, top: 'puffer', hat: 'cap', bottom: 'jeans', flashlight: true }
  const held = { food: 'alenka', foodLeft: 2 }
  const step = reload(position({ ...standing, ...outfit, ...held }, player))
  assert.deepEqual(readPosition(JSON.stringify(step)), readPosition(wire({ ...outfit, ...held })))
  const map = { mode: 'map', x: -135, z: 919, yaw: 0, pitch: 0 }
  dressPosition(step, { ...map, hat: null, gear: { neck: 'whistle' } })
  assert.deepEqual(readPosition(JSON.stringify(step)), { ...bare, food: 'alenka', left: 2, hat: null, gear: { neck: 'whistle' } })
  dressPosition(step, map)
  assert.deepEqual(readPosition(JSON.stringify(step)), { ...bare, food: 'alenka', left: 2 })
})

test('a dense outfit and a shared action fit the first reliable step and late join relay', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 99999 })
  const s = {
    ...standing, ...worn, crouch: .453, watch: { day: 999999 }, tea: { breakfast: 3, placemat: true },
    pack: true, receiver: true, neural: true, watchTier: 2, mapper: true, dial: 3, hat: 'ushanka', packedHelmet: 2,
    top: 'teal', bottom: 'jeans', flashlight: true, busy: 'phone', food: 'home-tea', foodLeft: 1,
    pot: { dish: 'home-borsch', ready: true }, use: { x: 1245.334, y: 53.123, z: -1351.439 }, seat: { yaw: 1.549 },
  }
  const sample = () => position(s, player), full = JSON.stringify({ ...sample(), t: 99999 })
  assert.ok(full.length > 432)
  assert.equal(readPosition(full), undefined)
  const saved = JSON.stringify(reload(sample()))
  assert.deepEqual(readPosition(shorten(saved), true), readPosition(shorten(JSON.stringify(sample())), true))
  const peer = Object.assign(new EventEmitter(), { destroy() {} })
  let ticket
  const host = walkParty({ makePeer: () => peer, changed(_, key) { ticket = key }, receive() {}, sample, clock: Date.now })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  function connect() {
    const c = Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], send(text) { this.out.push(text) }, close() {} })
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    return c
  }
  const first = connect(), raw = first.out.find(m => m.startsWith('{'))
  assert.ok(raw.length <= 432)
  const pose = readPosition(raw)
  assert.deepEqual(pose, readPosition(shorten(full), true))
  assert.deepEqual(pose.gear, gear)
  first.emit('data', raw)
  const late = connect(), relay = late.out.find(m => m.startsWith('from 1 {'))
  assert.ok(relay.length <= 440)
  assert.deepEqual(readPosition(relay.slice(7)), pose)
})
