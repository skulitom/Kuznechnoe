import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { flatStep } from '../src/flatPlan.js'
import { grandmaStops as stops, isGrandmaPosition } from '../src/grandmaPaths.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { grandmaSync } from '../src/grandmaSync.js'
import { pocket } from '../src/pocket.js'
import { foodIds } from '../src/foodPlan.js'
import { passOn, position } from '../src/walkParty.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function at(stop) {
  const { x, y, z, yaw } = stops[stop]
  return { x, y, z, yaw, stop, turn: 0, tilt: 0, walk: 0, stride: 0, act: 'idle', progress: 0, cup: false, time: 0 }
}
function actor(slot = 0) {
  const pose = at('kitchen')
  const group = { host: slot === 0, near: true, people: [], sent: [], asked: [], actions: [], accepted: [], starts: [] }
  const sync = grandmaSync({
    pose, slot: () => slot, friends: () => group.people, guest: () => !group.host,
    send: text => group.sent.push(text), ask: text => !!group.asked.push(text),
    reset() { Object.assign(pose, at('bedroom')) },
    resume() { group.starts.push({ ...pose }) },
    simulate(dt) {
      if (group.near) pose.time += dt
      return group.near
    },
    perform(act, visitor, by) {
      if (visitor && (Math.hypot(visitor.x - pose.x, visitor.z - pose.z) > 2 || act === 'show' && visitor.food !== 'nitka')) return false
      group.actions.push([act, by])
      pose.act = 'wave'
      return true
    },
    acknowledge: act => group.accepted.push(act),
  })
  return { pose, group, sync }
}

test('a destination survives a visit without storing animation ticks or gestures', () => {
  const { pose, group, sync } = actor()
  const before = sync.row()
  assert.ok(sync.use('tea'))
  for (let i = 0; i < 60; i++) sync.step(.05)
  assert.deepEqual(group.sent, [])
  assert.deepEqual(group.accepted, ['tea'])
  assert.equal(before, sync.row())
  assert.ok(pose.time > 0)
  sync.fresh()
  assert.deepEqual(pose, at('bedroom'))
  assert.ok(sync.match(before))
  assert.deepEqual(pose, at('kitchen'))
  assert.deepEqual(group.starts, [at('kitchen')])
  assert.ok(!sync.match('toString'))
  assert.ok(!sync.match('__proto__'))
  assert.deepEqual(pose, at('kitchen'))
})

test('the host updates nearby walkers a few times per second and responds on entry', () => {
  const { group, sync } = actor()
  group.people.push({ slot: 1, x: 0, z: 0 })
  sync.step(1)
  assert.equal(group.sent.length, 0)
  Object.assign(group.people[0], at('hall'))
  sync.step(.01)
  assert.equal(group.sent.length, 1)
  for (let i = 0; i < 60; i++) sync.step(1 / 60)
  assert.ok(group.sent.length >= 5 && group.sent.length <= 6)
  assert.ok(group.sent.every(s => ('home grandma ' + s).length <= 440))
  group.sent.length = 0
  group.near = false
  assert.equal(sync.step(3), false)
  assert.deepEqual(group.sent, [])
  group.near = true
  sync.step(.01)
  assert.equal(group.sent.length, 1)
  assert.ok(sync.use('greet'))
  assert.equal(group.sent.length, 2)
})

test('friends see the turn around a corner and keep a legal position through a host change', () => {
  const host = actor(), guest = actor(1)
  host.group.people.push({ slot: 1, ...at('kitchen') })
  const cross = () => {
    host.sync.step(.3)
    assert.ok(guest.sync.match(host.group.sent.pop()))
  }
  Object.assign(host.pose, at('bend'), { stop: 'kitchen', yaw: 3.1, act: 'listen', cup: true, walk: 1 })
  cross()
  guest.sync.step(.21)
  assert.equal(guest.pose.cup, true)
  assert.equal(guest.pose.act, 'listen')
  const p = at('kitchen'), q = at('table')
  Object.assign(host.pose, { stop: 'table', x: p.x * .7 + q.x * .3, z: p.z * .7 + q.z * .3, yaw: -3.1 })
  cross()
  for (let i = 0; i < 9; i++) {
    guest.sync.step(.02)
    assert.ok(isGrandmaPosition(guest.pose))
    assert.ok(Math.abs(guest.pose.yaw) >= 3.09)
  }
  const start = { ...guest.pose }
  assert.equal(start.stop, 'table')
  assert.notEqual(start.x, host.pose.x)
  assert.ok(guest.sync.match(host.sync.row()))
  assert.deepEqual(guest.pose, start)
  guest.group.host = true
  guest.sync.adopt(0)
  assert.deepEqual(guest.group.starts, [start])
  guest.sync.step(.3)
  assert.equal(guest.pose.x, start.x)
  assert.ok(guest.sync.use('help'))
  assert.deepEqual(guest.group.actions, [['help', 1]])
})

test('a repeated gesture keeps moving forwards across the end of its cycle', () => {
  const host = actor(), guest = actor(1)
  host.group.people.push({ slot: 1, ...at('kitchen') })
  Object.assign(guest.pose, { act: 'stir', progress: .98 })
  Object.assign(host.pose, { act: 'stir', progress: .02 })
  host.sync.step(.2)
  assert.ok(guest.sync.match(host.group.sent.pop()))
  guest.sync.step(.12)
  assert.ok(guest.pose.progress <= .02)
  guest.sync.step(.1)
  assert.equal(guest.pose.progress, .02)
})

test('only the requester receives a confirmation and only once, with the held item verified by the host', () => {
  const host = actor(), guest = actor(1), friend = actor(2)
  const visitor = { ...at('table'), yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, food: 'nitka', foodLeft: 1, fling: Infinity }
  const wire = position(visitor, { surface: () => visitor.y, climbing: false, onRoof: false })
  const who = JSON.parse(passOn(JSON.stringify(wire)))
  assert.equal(who.food, foodIds.indexOf('nitka'))
  assert.ok(guest.sync.use('show'))
  assert.ok(!guest.sync.use('help'))
  assert.deepEqual(guest.group.accepted, [])
  const request = guest.group.asked.pop()
  assert.ok(!host.sync.requested(request, { ...who, x: 5 }, 1))
  assert.ok(!host.sync.requested(request, { ...who, food: undefined }, 1))
  assert.ok(!host.sync.requested(request, { ...who, hid: true }, 1))
  assert.ok(!host.sync.requested(request, who, 0))
  assert.ok(!host.sync.requested(request, who, 4))
  assert.ok(!friend.sync.requested(request, who, 1))
  assert.ok(!host.sync.requested(request + ' 0', who, 1))
  assert.ok(host.sync.requested(request, who, 1))
  assert.ok(!host.sync.requested(request, who, 1))
  assert.deepEqual(host.group.actions, [['show', 1]])
  assert.deepEqual(host.group.accepted, [])
  const answer = host.group.sent.pop()
  assert.ok(!host.sync.requested(answer, who, 1))
  assert.ok(!host.sync.match(answer))
  assert.ok(friend.sync.match(answer))
  assert.deepEqual(friend.group.accepted, [])
  for (const replacement of ['tea', 'nothing']) guest.sync.match(answer.replace('show', replacement))
  assert.deepEqual(guest.group.accepted, [])
  assert.ok(guest.sync.match(answer))
  assert.ok(guest.sync.match(answer))
  assert.deepEqual(guest.group.accepted, ['show'])
  assert.equal(guest.pose.act, 'wave')
})

test('a new morning cancels requests, and stray animation frames cannot leave the flat', () => {
  const host = actor(), guest = actor(1)
  guest.sync.use('sew')
  host.sync.requested(guest.group.asked.pop(), guest.pose, 1)
  guest.sync.fresh()
  const row = host.group.sent.pop()
  assert.ok(guest.sync.match(row))
  assert.deepEqual(guest.group.accepted, [])
  const before = { ...guest.pose }
  for (const bad of [null, '', '[]', '[]'.repeat(256), 'constructor', '{}', 'hi', 8, 'null']) assert.ok(!guest.sync.match(bad))
  for (const [k, bad] of [[0, 'window'], [1, 1e9], [2, '2'], [3, 99], [6, 8], [8, 'missing'], [9, null], [10, 1], [11, -1]]) {
    const frame = JSON.parse(row)
    frame[k] = bad
    assert.ok(!guest.sync.match(JSON.stringify(frame)), String(k))
  }
  assert.deepEqual(guest.pose, before)
  play('explore')
  assert.ok(!guest.sync.match(row))
  assert.ok(!host.sync.use('show'))
  assert.ok(!guest.sync.step(1))
})

test('a guest can visit while the host is outside and watch the whole round of the flat', () => {
  const p = stops.study, q = stops.bedroom
  const s = { x: p.x, y: p.y, z: p.z, slot: 1, mode: 'walk', stairStep: flatStep,
    yaw: Math.atan2(p.x - q.x, p.z - q.z), pitch: .8, timeOfDay: 'morning', season: 1, weather: 'clear',
    food: 'nitka', foodLeft: 1, fling: Infinity, jump: 0, crouch: 0, immersion: 0 }
  const h = { ...s, slot: 0, mode: 'aerial', x: 10, z: 30 }
  const gained = [], queue = [], sent = [], rooms = new Set()
  const make = (walker, friends) => grandmaPlay({
    s: walker, slot: () => walker.slot, guest: () => walker === s, friends: () => friends,
    bag: { rememberGrandma(act) { gained.push([walker.slot, act]) } }, aid: { status: () => ({}) },
    eye: () => walker.y + 1.66, changed() {}, sound() {},
    send: text => sent.push(text), ask: text => !!queue.push(text),
  })
  const guest = make(s, []), host = make(h, [s])
  const wire = position(s, { surface: () => s.y, climbing: false, onRoof: false })
  assert.ok(guest.use('show'))
  assert.deepEqual(gained, [])
  assert.ok(host.requested(queue.pop(), JSON.parse(passOn(JSON.stringify(wire))), s.slot))
  assert.ok(guest.match(sent.pop()))
  assert.deepEqual(gained, [[1, 'show']])

  // Move aside. A momentary gap between messages must not cut a corner.
  Object.assign(s, stops.cactus)
  let messages = 0
  for (let i = 0; i < 180 * 20; i++) {
    host.step(.05)
    for (const text of sent.splice(0)) if (++messages % 7) assert.ok(guest.match(text))
    guest.step(.05)
    assert.ok(isGrandmaPosition(h.grandma))
    assert.ok(isGrandmaPosition(s.grandma))
    rooms.add(stops[s.grandma.stop].room)
  }
  assert.ok(messages > 600 && messages <= 901)
  assert.ok(rooms.size >= 3)
  assert.deepEqual(gained, [[1, 'show']])
})

test('a guest alone in Nyusha’s room sees the same stroke, and can interrupt by petting her', () => {
  const visitor = { x: 1219.605, y: stops.cat.y, z: 97.589, slot: 1 }
  const s = { mode: 'walk', x: 5, z: 3, timeOfDay: 'morning' }
  const guest = actor(1), frames = []
  let mood = 'ready'
  const host = grandmaPlay({ s, friends: () => [visitor], nyusha: () => mood, send: text => frames.push(text), sound() {} })
  function run(seconds) {
    for (let i = 0; i < seconds * 20; i++) {
      host.step(.05)
      for (const text of frames.splice(0)) assert.ok(guest.sync.match(text))
      guest.sync.step(.05)
    }
  }
  run(26)
  assert.equal(guest.pose.act, 'stroke')
  assert.equal(s.grandma.act, guest.pose.act)
  assert.equal(guest.pose.stop, 'cat')
  assert.ok(Math.abs(guest.pose.progress - s.grandma.progress) < .06)
  assert.ok(!guest.sync.use('stroke'))
  mood = 'busy'
  run(.5)
  assert.equal(guest.pose.act, 'watch')
  assert.equal(s.grandma.act, 'watch')
})

test('a guest shares a whole slice, with a single personal receipt and a shared gesture', () => {
  for (const packed of [false, true]) for (const kept of [false, true]) {
    const p = stops.study, q = stops.bedroom
    const s = { x: p.x, y: p.y, z: p.z, slot: 1, mode: 'walk', stairStep: flatStep,
      yaw: Math.atan2(p.x - q.x, p.z - q.z), pitch: .8, timeOfDay: 'morning', season: 1, weather: 'clear',
      food: 'home-pie', foodLeft: 3, mealAge: Infinity, fling: Infinity, jump: 0, crouch: 0, immersion: 0 }
    const h = { ...s, slot: 0, food: null, mode: 'aerial', x: 10, z: 30 }
    const queue = [], sent = [], bag = pocket(undefined, null, null)
    bag.buyFood(s.food, 3)
    if (packed) Object.assign(s, { food: 'alenka', foodLeft: 4 })
    const guest = grandmaPlay({ s, bag, slot: () => 1, guest: () => true, aid: { status: () => ({}) },
      eye: () => s.y + 1.66, ask: text => !!queue.push(text), available: () => packed,
      hold(id) { Object.assign(s, { food: id, foodLeft: id ? 3 : 0 }) },
      release() { Object.assign(s, { food: 'alenka', foodLeft: 4 }) }, changed() {}, sound() {} })
    const host = grandmaPlay({ s: h, friends: () => [s], send: text => sent.push(text), sound() {} })
    assert.ok(guest.use('pie', packed ? 'home-pie' : undefined))
    const wire = position(s, { surface: () => s.y, climbing: false, onRoof: false })
    const visitor = JSON.parse(passOn(JSON.stringify(wire)))
    guest.step(2)
    assert.equal(s.food, 'home-pie')
    assert.equal(bag.portions(s.food), 3)
    assert.ok(!host.requested(queue[0], { ...visitor, left: 1 }, s.slot))
    assert.ok(!host.requested(queue[0], { ...visitor, eating: true }, s.slot))
    assert.ok(!host.requested(queue[0], { ...visitor, food: 0 }, s.slot))
    assert.ok(host.requested(queue[0], visitor, s.slot))
    assert.ok(!host.requested(queue[0], visitor, s.slot))
    assert.equal(h.grandma.act, 'taste')
    if (kept) s.food = null
    const receipt = sent.pop()
    assert.ok(!guest.match(receipt.replace('taste', 'wave')))
    assert.ok(guest.match(receipt) && guest.match(receipt))
    assert.equal(s.grandma.act, 'taste')
    assert.equal(s.food, packed && !kept ? 'alenka' : null)
    assert.equal(bag.portions('home-pie'), kept ? 3 : 0)
    assert.equal(bag.gaveCorner, !kept)
    assert.ok(!bag.visits)
  }
})
