import test from 'node:test'
import assert from 'node:assert/strict'
import { column, columns, lampFar, lamps } from '../src/beacons.js'
import { foundReach, palPlay, signs } from '../src/pals.js'
import { pocket } from '../src/pocket.js'
import { walker as townWalker } from '../src/walk.js'
import { dressPosition, passOn, position, readPosition } from '../src/walkParty.js'

const player = { surface: () => 5, snowBlocked: () => false, climbing: false, onRoof: false }
const walker = more => ({ mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .1, jump: 0, bob: 0, crouch: 0, immersion: 0, burs: 0, mealAge: Infinity, fling: Infinity, snowballAge: Infinity, ...more })
const told = s => readPosition(JSON.stringify(position(s, player)))

test('the hiding round follows a stationary walker on the map and through the host', () => {
  const step = position(walker(), player)
  dressPosition(step, walker({ mode: 'map', x: 200, hid: true, hideRound: 42 }))
  const other = readPosition(passOn(JSON.stringify(step)))
  assert.equal(other.x, 0)
  assert.equal(other.hid, true)
  assert.equal(other.hideRound, 42)
  for (const h of [0, 10000, 1.5, true, '2', null]) {
    const bad = readPosition(JSON.stringify({ ...step, h }))
    assert.ok(bad.hid && bad.hideRound === undefined)
  }
  dressPosition(step, walker({ mode: 'map', hideRound: 42 }))
  assert.equal(step.hid, undefined)
  assert.equal(step.h, undefined)
})

test('lowering a hand on the map clears both the gesture and its recipient without moving the walker', () => {
  for (const [offer, key] of [['five', 'offerTo'], ['clink', 'offerTo'], ['hand', 'handTo'], ['belay', 'belayTo']]) {
    const s = walker({ x: 12, offer, [key]: 0 }), step = position(s, player)
    assert.equal(step.up, offer)
    assert.equal(step.upTo, 0)
    Object.assign(s, { mode: 'map', x: 430, offer: null, [key]: null })
    dressPosition(step, s)
    assert.equal(step.x, 12)
    assert.equal(step.up, undefined)
    assert.equal(step.upTo, undefined)
  }
})

test('a friend’s flashlight is seen from far away, brightest when it points this way', () => {
  const eye = { x: 0, z: 400 }, one = yaw => lamps([told(walker({ flashlight: true, yaw }))], eye)[0]
  const toward = one(Math.PI), away = one(0)
  assert.ok(toward.strength > .95 && away.strength > .2 && away.strength < .4)
  assert.ok(toward.y > 5.9 && toward.y < 6.6)
  assert.ok(lamps([told(walker({ flashlight: true, crouch: .6 }))], eye)[0].y < toward.y - .3)
  assert.equal(lamps([told(walker())], eye).length, 0)
  assert.equal(lamps([told(walker({ flashlight: true }))], { x: 0, z: lampFar + 5 }).length, 0)
})

test('smoke stands over a burning fire that is too far away to see, thicker over a log', () => {
  const fire = { x: 0, y: 5, z: 0, lit: true, heat: 1, wood: 4 }, eye = { x: 0, z: 500 }
  const [thin] = columns([fire], eye), [thick] = columns([{ ...fire, wood: 16 }], eye)
  assert.ok(thin.thick > .5 && thick.thick > thin.thick && thick.thick <= 1)
  assert.equal(columns([{ ...fire, lit: false }], eye).length, 0)
  assert.equal(columns([fire], { x: 0, z: column.near - 1 }).length, 0, 'the fire has smoke of its own there')
  assert.ok(columns([fire], { x: 0, z: column.near + 2 })[0].thick < .06, 'it does not pop up')
  assert.equal(columns(Array.from({ length: 9 }, (_, i) => ({ ...fire, x: i * 9 })), eye).length, 4)
})

test('a nearby hiding place behind a wall gives away neither the friend nor a burr on their coat', () => {
  const s = walker({ season: 1 }), bag = pocket()
  const wall = [[-2, -1.55], [2, -1.55], [2, -1.4], [-2, -1.4]]
  const town = townWalker({ buildings: [[1, wall]], lakes: [], roads: [] }, s, false, player.surface)
  const hider = { ...told(walker({ z: -2.8, hid: true, burs: 1 })), slot: 1 }
  const sent = [], pals = palPlay({ s, player: town, bag, friends: () => [hider], sign: (...a) => sent.push(a) })
  assert.equal(pals.target(), undefined)
  assert.equal(pals.use(), undefined)
  assert.ok(hider.hid)
  assert.deepEqual(sent, [])
  s.z = -2
  assert.equal(pals.target()?.act, 'found')
})

test('standing above a low screen reveals a hider and crouching behind it hides them again', () => {
  const s = walker(), hider = { ...told(walker({ z: -4, hid: true })), slot: 1 }
  const screen = (x, y, z) => Math.abs(z + 2) < .09 && y < 6.58
  const pals = palPlay({ s, player: { ...player, snowBlocked: screen }, friends: () => [hider] })
  assert.equal(pals.target()?.act, 'found')
  hider.crouch = .6
  assert.equal(pals.target(), undefined)
  s.jump = .6
  assert.equal(pals.target()?.act, 'found')
})

test('a thin panel between two sight checks still hides a player', () => {
  const s = walker({ z: .84, season: 1 })
  const panel = [[-2, -.005], [2, -.005], [2, .005], [-2, .005]]
  const town = townWalker({ buildings: [[1, panel]], lakes: [], roads: [] }, s, false, player.surface)
  const hider = { ...told(walker({ z: -.84, hid: true })), slot: 1 }
  const pals = palPlay({ s, player: town, friends: () => [hider] })
  assert.equal(pals.target(), undefined)
})

test('a visible torso below an awning counts, even with another hider behind a door', () => {
  const s = walker()
  const people = [0, .9].map((x, slot) => ({ ...told(walker({ x, z: -3, hid: true })), slot }))
  const blocked = (x, y, z) => Math.abs(z + 1.5) < .1 && (x < .2 || y > 6.55)
  const pals = palPlay({ s, player: { ...player, snowBlocked: blocked }, friends: () => people })
  assert.equal(pals.target()?.friend.slot, 1)
})

test('someone who hides stays hidden until a friend who is close looks at them', () => {
  const hider = told(walker({ z: -4, hid: true, crouch: .6 })), sent = [], people = [{ ...hider, slot: 2 }]
  assert.ok(hider.hid && !told(walker()).hid)
  const s = walker(), bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }))
  const pals = palPlay({ s, player, bag, friends: () => people, sign: (...a) => sent.push(a), tosses: () => ({ inHand: () => null }) })
  s.yaw = Math.PI
  assert.equal(pals.target(), undefined, 'not behind their back')
  s.yaw = 0
  for (const pitch of [-1.4, 1.4]) {
    s.pitch = pitch
    assert.equal(pals.target(), undefined, 'neither the sky nor the boots reveal another player')
  }
  s.pitch = .1
  s.z = foundReach
  assert.equal(pals.target(), undefined, 'nor from far away')
  s.z = 0
  assert.equal(pals.target()?.act, 'found')
  s.hid = true
  assert.equal(pals.target()?.act, undefined, 'two who hide do not give each other away')
  s.hid = false
  pals.use()
  assert.deepEqual(sent, [['found', 2]])
  assert.ok(signs.includes('found') && !people[0].hid)
  assert.equal(pals.target()?.act, undefined, 'once is enough')
})
