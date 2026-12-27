import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { play } from '../src/gameMode.js'
import { invitation, position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until, wait } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()
const token = '0123456789abcdef'
const rocket = '{"k":"rockets"}', hat = '{"k":"cap"}', lens = '{"k":"lens"}'
const ask = 'ask ' + token + ' ' + rocket
const standing = position({ x: 20, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, immersion: 0 },
  { surface: () => 10, climbing: false, onRoof: false })

function player(t, makePeer) {
  const p = { pose: { ...standing }, seen: new Map(), messages: [], gestures: [] }
  p.party = walkParty({
    makePeer, clock: Date.now, sample: () => p.pose,
    changed(state, code) { if (code) p.code = code },
    receive(pose, first, slot) { p.seen.set(slot, pose) },
    removed(slot) { p.seen.delete(slot) },
    onHandoff(text, from) { p.messages.push([text, from, p.seen.get(from)?.x]) },
    onShowHandoff(...args) { p.gestures.push(args) },
  })
  t.after(() => p.party.leave())
  return p
}

for (const server of [false, true]) test('only the two players hear the exchange and only bystanders see its gesture ' +
    (server ? 'over a relay in Tuesday Again' : 'directly in Explore'), async t => {
  play(server ? 'tuesday' : 'explore')
  const net = internet()
  if (server) net.strict.add('host')
  const all = ['host', 'one', 'two', 'three'].map(name => {
    const { Peer, Socket } = net.on(name)
    return player(t, (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }))
  })
  const [host, one, two, three] = all
  assert.equal(one.party.handoff(2, ask), false)
  host.party.start()
  await until(() => host.code)
  for (const g of [one, two, three]) g.party.start(host.code)
  await until(() => all.every(p => p.seen.size === 3), 10000)
  const a = one.party.slot, b = two.party.slot
  const offer = server ? 'ask ' + token + ' {"k":"roubles","amount":200}' : ask
  const shown = server ? 'roubles' : rocket
  // No pose tick between stepping up and offering the item.
  one.pose.x = 22
  assert.ok(one.party.handoff(b, offer))
  await until(() => two.messages.length)
  assert.deepEqual(two.messages, [[offer, a, 22]])
  assert.ok(two.party.handoff(a, 'ready ' + token))
  await until(() => one.messages.length)
  assert.ok(one.party.handoff(b, 'send ' + token))
  await until(() => two.messages.length === 2)
  assert.ok(two.party.handoff(a, 'done ' + token))
  await until(() => one.messages.length === 2)
  assert.ok(one.party.showHandoff(b, shown))
  await until(() => host.gestures.length && three.gestures.length)
  assert.deepEqual(two.messages, [[offer, a, 22], ['send ' + token, a, 22]])
  assert.deepEqual(one.messages, [['ready ' + token, b, 20], ['done ' + token, b, 20]])
  assert.deepEqual([one.gestures, two.gestures, host.messages, three.messages], [[], [], [], []])
  for (const p of [host, three]) assert.deepEqual(p.gestures, [[shown, a, b]])

  assert.ok(host.party.handoff(b, ask))
  await until(() => two.messages.length === 3)
  assert.deepEqual(two.messages[2], [ask, host.party.slot, 20])
  assert.ok(two.party.handoff(host.party.slot, 'no ' + token + ' full'))
  await until(() => host.messages.length)
  assert.deepEqual(host.messages, [['no ' + token + ' full', b, 20]])
  assert.ok(host.party.showHandoff(a, hat))
  assert.ok(two.party.showHandoff(host.party.slot, lens))
  await wait(500)
  assert.deepEqual(one.gestures, [[lens, b, 0]])
  assert.deepEqual(two.gestures, [[hat, 0, a]])
  assert.equal(three.gestures.length, 3)
  assert.equal(host.gestures.length, 1)

  one.pose.x += 20
  assert.equal(one.party.handoff(b, offer), false)
  assert.equal(one.party.handoff(b, 'ready ' + token), false)
  assert.equal(one.party.showHandoff(b, shown), false)
  // Commit and receipt must still get through after a player walked away,
  // even if the sender's direct link breaks during delivery.
  if (!server) net.strict.add('one')
  assert.ok(one.party.handoff(b, 'send ' + token))
  await until(() => two.messages.length === 4, 8000)
  assert.ok(two.party.handoff(a, 'done ' + token))
  await until(() => one.messages.length === 3)
  assert.deepEqual(two.messages[3], ['send ' + token, a, 42])
  assert.ok(one.party.handoff(b, 'check ' + token))
  await until(() => two.messages.length === 5)
  assert.deepEqual(two.messages[4], ['check ' + token, a, 42])
  assert.equal(one.party.handoff(b, 'check ' + token + ' ' + rocket), false)
  for (const bad of [ask, 'send ' + token]) {
    assert.equal(one.party.handoff(a, bad), false)
    assert.equal(one.party.handoff(4, bad), false)
    assert.equal(one.party.handoff(String(b), bad), false)
  }
})

function channel() {
  return Object.assign(new EventEmitter(), { serialization: 'raw', open: true, out: [],
    send(text) { this.out.push(text) }, close() { this.open = false } })
}

test('the host checks the reliable position and the source, even after a change of leader', async t => {
  const peer = Object.assign(new EventEmitter(), { destroy() {} })
  const host = player(t, () => peer)
  await host.party.start('', { host: true, slot: 0, faces: '2103' })
  peer.emit('open')
  const [one, zero, three] = [1, 2, 3].map(() => {
    const c = channel()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(host.code).key)
    c.emit('data', JSON.stringify(standing))
    return c
  })
  assert.equal(host.party.slot, 2)
  const offer = 'handoff 0 ' + ask
  const notes = c => c.out.filter(text => /(?:handoff|show) /.test(text))
  one.emit('data', offer, true)
  for (const bad of ['from 3 ' + offer, 'handoff 1 ' + ask, 'handoff 4 ' + ask, 'handoff 0 ask ' + token,
    'handoff 0 done ' + token + ' bun', 'handoff 0 ready x', 'handoff 0 ' + ask + 'x'.repeat(400),
    'show 0 ' + 'x'.repeat(181)]) one.emit('data', bad)
  for (const change of [{ x: 24 }, { y: 12 }, { busy: 'away' }]) {
    one.emit('data', JSON.stringify({ ...standing, ...change }))
    // An unordered movement packet cannot override the pose for this action.
    one.emit('data', JSON.stringify(standing), true)
    one.emit('data', offer)
    one.emit('data', 'show 0 ' + rocket)
  }
  assert.deepEqual([notes(zero), notes(three), host.gestures], [[], [], []])
  one.emit('data', JSON.stringify(standing))
  one.emit('data', offer)
  one.emit('data', 'show 0 ' + rocket)
  assert.deepEqual(notes(zero), ['from 1 ' + offer])
  assert.deepEqual(notes(three), ['from 1 show 0 ' + rocket])
  assert.deepEqual(host.gestures, [[rocket, 1, 0]])
  zero.emit('data', 'handoff 2 ' + ask)
  assert.deepEqual(host.messages, [[ask, 0, 20]])
  zero.emit('data', 'bye')
  assert.equal(host.party.handoff(0, ask), false)
  one.emit('data', 'handoff 0 send ' + token)
  assert.deepEqual(notes(one), ['from 2 handoff 1 no ' + token])
})

test('a guest can give before route news and gets false when delivery cannot be queued', async t => {
  const c = channel(), peer = Object.assign(new EventEmitter(), { connect: () => c, destroy() {} })
  const me = player(t, () => peer)
  await me.party.start('K2-' + 'a'.repeat(32) + '-' + 'b'.repeat(32))
  peer.emit('open')
  c.emit('open')
  for (const text of ['welcome 2', 'faces 2103', JSON.stringify(standing)]) c.emit('data', text)
  assert.equal(me.party.slot, 0)
  assert.equal(me.party.handoff(2, ask), true)
  assert.equal(c.out.at(-1), 'handoff 2 ' + ask)
  assert.equal(me.party.showHandoff(2, rocket), false, 'no onlookers')
  c.emit('data', 'from 1 ' + JSON.stringify(standing))
  c.emit('data', 'ways 1w2d')
  assert.equal(me.party.handoff(1, ask), false, 'searching for the recipient')
  assert.equal(me.party.handoff(1, 'cancel ' + token), true)
  c.emit('data', 'from 1 handoff 0 no ' + token)
  assert.deepEqual(me.messages, [['no ' + token, 1, 20]])
  // A full reliable queue may close the connection while sending the pose.
  c.send = text => { assert.ok(text.startsWith('{')); c.close() }
  assert.equal(me.party.handoff(2, 'send ' + token), false)
  assert.equal(me.party.handoff(2, ask), false)
})
