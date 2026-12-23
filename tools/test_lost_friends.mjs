import test from 'node:test'
import assert from 'node:assert/strict'
import { column, columns, lampFar, lamps } from '../src/beacons.js'
import { foundReach, palPlay, signs } from '../src/pals.js'
import { pocket } from '../src/pocket.js'
import { position, readPosition } from '../src/walkParty.js'

const player = { surface: () => 5, climbing: false, onRoof: false }
const walker = more => ({ mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .1, jump: 0, crouch: 0, immersion: 0, burs: 0, mealAge: Infinity, fling: Infinity, snowballAge: Infinity, ...more })
const told = s => readPosition(JSON.stringify(position(s, player)))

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

test('someone who hides stays hidden until a friend who is close looks at them', () => {
  const hider = told(walker({ z: -4, hid: true, crouch: .6 })), sent = [], people = [{ ...hider, slot: 2 }]
  assert.ok(hider.hid && !told(walker()).hid)
  const s = walker(), bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }))
  const pals = palPlay({ s, player, bag, friends: () => people, sign: (...a) => sent.push(a), tosses: () => ({ inHand: () => null }) })
  s.yaw = Math.PI
  assert.equal(pals.target(), undefined, 'not behind their back')
  s.yaw = 0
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
