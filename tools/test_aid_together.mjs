import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { aidTogether, readAid } from '../src/aidTogether.js'
import { firstAid } from '../src/firstAid.js'
import { play } from '../src/gameMode.js'
import { actionPrompt } from '../src/offers.js'
import { invitation, position, walkParty } from '../src/walkParty.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
const token = 'a123456789abcdef'

function pair(supply = 2) {
  const queue = [], people = []
  for (const slot of [0, 1]) {
    const s = { mode: 'walk', slot, x: 1, y: 3, z: -slot * 1.5, yaw: slot * Math.PI, pitch: 0 }
    const bag = { care: { dressings: slot ? supply : 0 }, saveCare(next) { this.care = next } }
    const player = { surface: () => 3, snowBlocked: () => false }
    const aid = firstAid({ s, bag, sound() {} })
    const send = (what, to, id) => {
      if (s.offline) return false
      queue.push({ what, from: slot, to, id })
      return true
    }
    const friends = () => people.filter(p => p.s !== s && !p.s.offline).map(p => p.s)
    const visit = slot => people.find(p => p.s.slot === slot)?.visit
    const care = aidTogether({ s, player, friends, send, aid, visit })
    people.push({ s, aid, care, bag, player, visit: {}, act: () => care.use(care.target()?.what) })
  }
  const [patient, helper] = people
  patient.aid.impact(10, 'stone')
  function deliver({ what, to, from, id } = queue.shift()) {
    return people[to].care.receive(what, people[from].s, id)
  }
  return { patient, helper, queue, deliver }
}

test('both walkers choose, the helper pays only once and neither bag receives an item', () => {
  const { patient, helper, queue, deliver } = pair()
  assert.equal(helper.care.target(), undefined)
  assert.equal(patient.care.target().what.act, 'ask')
  assert.ok(patient.act())
  assert.equal(patient.act(), false)
  const request = queue[0]
  assert.ok(deliver())
  assert.equal(helper.care.target().what.act, 'dress')
  assert.ok(helper.act())
  assert.ok(helper.care.pending)
  assert.equal(helper.aid.status().dressings, 2)
  assert.equal(helper.act(), false)
  assert.ok(patient.aid.status().bleeding)
  assert.ok(deliver())
  assert.ok(patient.aid.status().bandaged)
  assert.equal(patient.bag.care.dressings, 0)
  assert.equal(helper.aid.status().dressings, 2)
  const done = queue[0]
  assert.equal(deliver({ ...done, id: '1111111111111111' }), false)
  assert.equal(helper.care.receive('done', { slot: 2 }, done.id), false)
  assert.ok(deliver())
  assert.equal(helper.care.pending, false)
  assert.equal(deliver(done), false)
  assert.equal(deliver(request), false)
  assert.equal(helper.aid.status().dressings, 1)
  assert.equal(helper.bag.care.dressings, 1)
  assert.equal(queue.length, 0)
})

test('a press to ask for aid stays with the same visitor across repaints and slot changes', () => {
  for (const slot of [1, 2]) {
    const { patient, helper, queue } = pair()
    const prompt = actionPrompt(patient.s, patient.care.target)
    const pressed = prompt.update(0)
    helper.s.x += .04
    assert.equal(prompt.action()?.what.friend, helper.s)
    helper.s = { ...helper.s, slot }
    helper.visit = {}
    assert.equal(prompt.action(), undefined)
    assert.ok(prompt.update(200))
    assert.equal(prompt.action(undefined, pressed), undefined)
    assert.equal(patient.care.use(pressed.what), false)
    assert.deepEqual(queue, [])
  }
})

test('a replacement visitor cannot inherit a request or a retry', () => {
  for (const started of [false, true]) {
    const { patient, helper, deliver, queue } = pair(1)
    assert.ok(patient.act() && deliver())
    if (started) {
      assert.ok(helper.act())
      queue.shift()
    }
    patient.visit = {}
    assert.equal(helper.care.target(), undefined)
    helper.care.step(1.2)
    assert.equal(helper.care.pending, false)
    assert.equal(helper.aid.status().dressings, 1)
    assert.deepEqual(queue, [])
  }
})

test('the new helper in a reused slot gets no cancellation or late dressing from the old visit', () => {
  const { patient, helper, queue, deliver } = pair()
  assert.ok(patient.act() && deliver() && helper.act())
  const late = queue.shift()
  helper.visit = {}
  assert.equal(deliver(late), false)
  assert.ok(patient.care.step(.1))
  assert.deepEqual(queue, [])
  assert.ok(patient.aid.status().bleeding)
  assert.ok(patient.act())
})

test('a second aid request needs a fresh press even from the same visitor', () => {
  const { patient, helper, queue, deliver } = pair(1)
  const prompt = actionPrompt(helper.s, helper.care.target)
  assert.ok(patient.act())
  const original = queue[0]
  assert.ok(deliver())
  const pressed = prompt.update(0)
  assert.ok(deliver(original))
  assert.equal(prompt.action(undefined, pressed)?.what.friend, patient.s)
  assert.ok(helper.care.receive('ask', patient.s, token))
  assert.equal(prompt.action(), undefined)
  assert.equal(helper.care.use(pressed.what), false)
  assert.deepEqual(queue, [])
  assert.ok(helper.act())
  assert.equal(queue[0].id, token)
})

test('a lost receipt can be repeated without treating a second wound or spending twice', () => {
  const { patient, helper, queue, deliver } = pair()
  assert.ok(patient.act() && deliver() && helper.act() && deliver())
  const late = queue.shift()
  patient.aid.impact(10, 'stone')
  helper.care.step(1.1)
  assert.ok(deliver() && deliver())
  assert.equal(deliver(late), false)
  assert.ok(patient.aid.status().bleeding)
  assert.equal(helper.aid.status().dressings, 1)
})

test('a dressing arriving just before the request expires stays reserved for the reply', () => {
  const { patient, helper, queue, deliver } = pair(1)
  const advance = dt => {
    for (const p of [patient, helper]) {
      p.aid.step(dt)
      p.care.step(dt)
    }
  }
  assert.ok(patient.act() && deliver() && helper.act())
  helper.aid.impact(10, 'stone')
  advance(1.1)
  assert.deepEqual(queue.map(q => q.what), ['dress', 'dress'])
  advance(4.8)
  assert.equal(helper.aid.bandage(), false)
  assert.ok(deliver() && deliver())
  assert.equal(patient.aid.status().bandaged, true)
  advance(1.8)
  assert.ok(deliver())
  assert.equal(deliver(), false)
  assert.equal(helper.aid.status().dressings, 0)
})

test('a delayed retry can still collect a receipt after the request window', () => {
  const { patient, helper, queue, deliver } = pair(1)
  assert.ok(patient.act() && deliver() && helper.act() && deliver())
  queue.shift()
  helper.care.step(1.1)
  helper.care.step(5.5)
  patient.care.step(6.6)
  assert.ok(deliver() && deliver())
  assert.equal(helper.aid.status().dressings, 0)
})

test('an unanswered request expires before the helper can reuse a dressing', () => {
  const { patient, helper, deliver } = pair(1)
  patient.aid.impact(14, 'stone')
  assert.ok(patient.act() && deliver() && helper.act())
  helper.care.step(8.1)
  patient.aid.step(8.1)
  patient.care.step(8.1)
  assert.equal(helper.care.pending, false)
  assert.equal(deliver(), false)
  assert.equal(patient.aid.status().bleeding, true)
  assert.equal(helper.aid.status().dressings, 1)
})

test('the walker who healed, moved or lost sight of the helper spends nothing', () => {
  for (const change of [p => p.aid.step(10), p => { p.s.x += 5 }, p => { p.s.mode = 'map' },
    p => { p.player.snowBlocked = () => true }, p => { p.s.seat = {} }]) {
    const { patient, helper, deliver } = pair()
    assert.ok(patient.act() && deliver() && helper.act())
    change(patient)
    assert.ok(deliver() && deliver())
    assert.equal(helper.care.pending, false)
    assert.equal(helper.aid.status().dressings, 2)
    assert.equal(patient.aid.status().bandaged, false)
  }
})

test('nobody can be treated from across a wall or without a live request', () => {
  const { patient, helper, deliver } = pair()
  assert.equal(patient.care.receive('dress', helper.s, token), false)
  const original = patient.care.target()
  patient.s.yaw = Math.PI
  assert.equal(patient.care.use(original.what), false)
  patient.s.yaw = 0
  for (const change of [{ x: 7 }, { y: 5 }, { busy: 'away' }, { hid: true }, { climbing: true },
    { swimming: true }, { ride: 0 }, { told: { x: 7, y: 3, z: 0 } }]) {
    const old = { ...helper.s }
    Object.assign(helper.s, change)
    assert.equal(patient.care.target(), undefined)
    for (const key in change) helper.s[key] = old[key]
  }
  patient.player.snowBlocked = (x, y, z) => z > -.8 && z < -.55
  assert.equal(patient.care.target(), undefined)
  patient.player.snowBlocked = () => false
  assert.ok(patient.act() && deliver())
  assert.ok(helper.care.step(9))
  assert.equal(helper.act(), false)
  assert.equal(patient.aid.status().bleeding, true)
})

test('a thin closed gate stops an aid request and a dressing already on its way', () => {
  const { patient, helper, deliver } = pair(1)
  let closed = true
  patient.player.snowBlocked = helper.player.snowBlocked = (x, y, z) => closed && Math.abs(z + .54) <= .03
  assert.equal(patient.care.target(), undefined)
  closed = false
  assert.ok(patient.act() && deliver() && helper.act())
  closed = true
  assert.ok(deliver() && deliver())
  assert.equal(patient.aid.status().bleeding, true)
  assert.equal(helper.aid.status().dressings, 1)
  assert.equal(helper.care.pending, false)
})

test('an empty bag, canceled walk or missing reply does not cost a dressing', () => {
  const empty = pair(0)
  assert.ok(empty.patient.act() && empty.deliver() && empty.deliver())
  assert.equal(empty.helper.care.target(), undefined)
  for (const stop of [h => h.care.clear(), h => h.care.step(9), h => h.aid.dawn()]) {
    const { patient, helper, deliver } = pair()
    assert.ok(patient.act() && deliver() && helper.act())
    helper.aid.impact(10, 'stone')
    assert.equal(helper.aid.bandage(), false)
    assert.equal(helper.aid.refill(), false)
    assert.ok(deliver())
    stop(helper)
    deliver()
    assert.equal(helper.aid.status().dressings, 2)
  }
  const failed = pair()
  assert.ok(failed.patient.act() && failed.deliver())
  failed.helper.s.offline = true
  assert.equal(failed.helper.act(), false)
  assert.equal(failed.helper.care.pending, false)
  assert.equal(failed.helper.aid.status().dressings, 2)
})

test('only short addressed requests and answers can be sent', () => {
  for (const what of ['ask', 'dress', 'done', 'miss'])
    assert.deepEqual(readAid('aid ' + what + ' 3 ' + token), { what, to: 3, token })
  for (const text of ['aid ask 4 ' + token, 'aid ask 0 ' + token + '0', 'aid ask 0 ' + token + ' 30',
    'aid dress -1 ' + token, 'aid dress 1 ', 'aid done 1 xyz', 'aid heal 0 ' + token, 'aid ask 01 ' + token])
    assert.equal(readAid(text), undefined)
  const { patient, helper } = pair()
  play('explore')
  assert.equal(patient.care.target(), undefined)
  assert.equal(helper.care.receive('ask', patient.s, token), false)
})

const pose = position({ x: 150, z: 40, jump: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0 }, { surface: () => 12, climbing: false, onRoof: false })
function channel() {
  return Object.assign(new EventEmitter(), { out: [], serialization: 'raw', open: true,
    send(data) { this.out.push(data) }, close() { this.open = false } })
}

test('only the intended walker sees a request, the host supplies the sender and limits bursts', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = Object.assign(new EventEmitter(), { destroy() {} }), heard = []
  let pass
  const host = walkParty({
    makePeer: () => peer, sample: () => pose, receive() {},
    changed(_, code) { pass = code }, onAid: (...args) => heard.push(args),
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const ask = 'aid ask 2 ' + token
  const [one, two, third] = [1, 2, 3].map(() => {
    const c = channel()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(pass).key)
    c.emit('data', ask)
    c.emit('data', JSON.stringify(pose))
    return c
  })
  for (const bad of ['from 3 ' + ask, ask + ' extra', 'aid ask 1 ' + token]) one.emit('data', bad)
  const requests = c => c.out.filter(text => text.includes('aid '))
  assert.deepEqual(requests(two), [])
  one.emit('data', ask)
  assert.deepEqual(requests(two), ['from 1 ' + ask])
  assert.deepEqual(heard, [])
  assert.ok(host.aid('dress', 2, token))
  assert.equal(host.aid('ask', 0, token), false)
  assert.equal(host.aid('ask', 2, 'bad'), false)
  assert.deepEqual(requests(two), ['from 1 ' + ask, 'aid dress 2 ' + token])
  for (let i = 0; i < 30; i++) one.emit('data', 'aid ask 0 ' + token)
  assert.equal(heard.length, 5)
  assert.deepEqual(heard[0], ['ask', 1, token])
  assert.deepEqual(requests(one), [])
  assert.deepEqual(requests(third), [])
})

test('a guest trusts forwarded messages only for its own player number after a change of host', t => {
  const c = channel(), peer = Object.assign(new EventEmitter(), { connect: () => c, destroy() {} }), heard = []
  const guest = walkParty({ makePeer: () => peer, sample: () => pose, receive() {}, changed() {}, onAid: (...args) => heard.push(args) })
  t.after(() => guest.leave())
  guest.start('K2-' + 'a'.repeat(32) + '-' + 'b'.repeat(32))
  peer.emit('open')
  c.emit('open')
  for (const text of ['welcome 2', 'faces 2103', JSON.stringify(pose), 'from 1 aid ask 2 ' + token, 'from 2 aid ask 0 ' + token,
    'from 1 aid ask 0 ' + token, 'aid dress 0 ' + token]) c.emit('data', text)
  assert.deepEqual(heard, [['ask', 1, token], ['dress', 2, token]])
  assert.ok(guest.aid('done', 1, token))
  assert.ok(c.out.includes('aid done 1 ' + token))
})
