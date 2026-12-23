import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { meeting, meetingPeer, brokers } from '../src/meeting.js'

const wait = ms => new Promise(done => setTimeout(done, ms))
async function until(check, ms = 1500) {
  for (const end = Date.now() + ms; !check(); await wait(4)) assert.ok(Date.now() < end, 'Timed out: ' + check)
}
const secret = '0123456789abcdef'.repeat(2)
const offer = { type: 'OFFER', dst: 'host', payload: { connectionId: 'c1', sdp: { type: 'offer', sdp: 'v=0 203.0.113.7' }, metadata: { me: 'я' } } }
const address = (n, connectionId = 'c1') => ({ connectionId, candidate: { candidate: 'candidate:' + n } })

// Enough of an MQTT broker for the walk, with everything that passes through it.
function townSquare({ pieces = false } = {}) {
  const topics = new Map(), overheard = [], square = { overheard, topics, down: false, opened: 0 }
  square.Socket = class {
    readyState = 0
    constructor(url, protocol) {
      assert.equal(protocol, 'mqtt')
      square.opened++
      setTimeout(() => {
        if (square.down) return this.close()
        this.readyState = 1
        this.onopen?.()
      }, 2)
    }
    receive(bytes) {
      const parts = pieces ? Array.from(bytes, b => Uint8Array.of(b)) : [bytes]
      for (const part of parts) setTimeout(() => this.readyState === 1 && this.onmessage?.({ data: part.buffer }), 1)
    }
    send(bytes) {
      assert.equal(this.readyState, 1)
      const kind = bytes[0]
      let at = 1, size = 0
      do size += (bytes[at] & 127) * 128 ** (at - 1)
      while (bytes[at++] & 128)
      assert.equal(bytes.length, at + size)
      if (kind === 0x10) return this.receive(Uint8Array.of(0x20, 2, 0, 0))
      const start = kind === 0x82 ? at + 2 : at
      const end = start + 2 + bytes[start] * 256 + bytes[start + 1]
      const topic = new TextDecoder().decode(bytes.slice(start + 2, end))
      if (kind === 0x82) {
        topics.set(topic, [...topics.get(topic) ?? [], this])
        this.receive(Uint8Array.of(0x90, 3, bytes[at], bytes[at + 1], 0))
      } else if (kind === 0x30) {
        overheard.push({ topic, bytes })
        for (const socket of topics.get(topic) ?? []) socket.receive(bytes.slice())
      }
    }
    close() {
      if (this.readyState === 3) return
      this.readyState = 3
      for (const [topic, list] of topics) topics.set(topic, list.filter(s => s !== this))
      setTimeout(() => this.onclose?.(), 0)
    }
  }
  return square
}
// PeerJS's server, as its client library shows it.
class Cloud extends EventEmitter {
  said = []
  starts = 0
  constructor(answer) {
    super()
    this.answer = answer
  }
  start(id) {
    this.starts++
    this.running = true
    if (this.answer) setTimeout(() => this.running && this.answer(this, id), 2)
  }
  send(message) { this.said.push(message) }
  close() { this.running = false }
}
// Its server passes messages on with their fields in another order.
const turned = value => value && typeof value === 'object'
  ? Object.fromEntries(Object.entries(value).reverse().map(([k, v]) => [k, turned(v)])) : value
const refused = cloud => cloud.emit('disconnected')
const working = cloud => cloud.emit('message', { type: 'OPEN' })
function side(id, { square, answer = refused, urls = ['wss://one.test'], host = id === 'host', key = secret }) {
  const got = [], cloud = new Cloud(answer)
  const s = { got, cloud, lost: 0, types: () => got.map(m => m.type) }
  s.line = meeting({ cloud, host, secret: key, urls, Socket: square.Socket, deliver: m => got.push(m), lost: () => { s.lost++; s.line.close() } })
  s.line.start(id, 'token')
  return s
}

test('two walks meet through a broker when PeerJS turns them away', async t => {
  for (const pieces of [false, true]) await t.test(pieces ? 'in pieces' : 'whole packets', async () => {
    const square = townSquare({ pieces })
    const host = side('host', { square }), guest = side('guest', { square })
    await until(() => host.got.length && guest.got.length)
    assert.deepEqual([host.types(), guest.types()], [['OPEN'], ['OPEN']])
    guest.line.send(offer)
    for (let i = 0; i < 5; i++) guest.line.send({ type: 'CANDIDATE', dst: 'host', payload: address(i) })
    await until(() => host.got.length === 7)
    assert.deepEqual(host.got[1], { type: 'OFFER', src: 'guest', payload: offer.payload })
    assert.deepEqual(host.got.slice(2).map(m => m.payload.candidate.candidate), [0, 1, 2, 3, 4].map(n => 'candidate:' + n))
    host.line.send({ type: 'ANSWER', dst: 'guest', payload: { connectionId: 'c1', sdp: 'yes' } })
    await until(() => guest.got.length === 2)
    assert.equal(guest.got[1].src, 'host')
    host.line.close()
    guest.line.close()
  })
})

test('a public broker learns nothing about the walk or its invite', async () => {
  const square = townSquare()
  const host = side('host', { square }), guest = side('guest', { square }), stranger = side('host', { square, key: 'f'.repeat(32) })
  await until(() => host.got.length && guest.got.length && stranger.got.length)
  guest.line.send(offer)
  await until(() => host.got.length === 2)
  const all = square.overheard.map(m => m.topic + new TextDecoder('latin1').decode(m.bytes)).join() + [...square.topics.keys()]
  for (const word of [secret, 'guest', 'host', 'OFFER', 'v=0', '203.0.113', 'c1']) assert.ok(!all.includes(word), word)
  assert.deepEqual(stranger.types(), ['OPEN'])
  // Forged, altered and misdirected messages are ignored.
  const [{ topic, bytes }] = square.overheard, listening = square.topics.get(topic)[0]
  const altered = bytes.slice()
  altered[altered.length - 1] ^= 1
  listening.receive(altered)
  const other = [...square.topics].find(([name, list]) => name !== topic && list.length)
  other[1][0].receive(bytes.slice())
  listening.receive(bytes.slice())
  await wait(40)
  assert.equal(host.got.length, 2)
  assert.deepEqual(guest.types(), ['OPEN'])
  for (const s of [host, guest, stranger]) s.line.close()
})

test('messages that come by every way are used once and in a working order', async () => {
  const square = townSquare()
  const host = side('host', { square, answer: working, urls: ['wss://one.test', 'wss://two.test'] })
  const guest = side('guest', { square, answer: working, urls: ['wss://one.test', 'wss://two.test'] })
  await until(() => [...square.topics.values()].flat().length === 4 && host.got.length && guest.got.length)
  // An address can overtake the offer it belongs to.
  host.cloud.emit('message', { type: 'CANDIDATE', src: 'guest', payload: address(1) })
  assert.deepEqual(host.types(), ['OPEN'])
  guest.line.send(offer)
  assert.equal(guest.cloud.said.length, 1)
  await until(() => host.got.length > 1)
  host.cloud.emit('message', { type: 'OFFER', src: 'guest', payload: turned(offer.payload) })
  guest.line.send({ type: 'CANDIDATE', dst: 'host', payload: address(1) })
  guest.line.send({ type: 'CANDIDATE', dst: 'host', payload: address(2) })
  await until(() => host.got.length === 4)
  host.cloud.emit('message', { type: 'CANDIDATE', src: 'guest', payload: turned(address(2)) })
  await wait(40)
  assert.deepEqual(host.types(), ['OPEN', 'OFFER', 'CANDIDATE', 'CANDIDATE'])
  // Calling again is a new conversation.
  guest.line.send({ ...offer, payload: { ...offer.payload, connectionId: 'c2' } })
  await until(() => host.got.length === 5)
  host.line.close()
  guest.line.close()
})

test('a way that opens late still carries the whole conversation', async () => {
  const square = townSquare()
  const host = side('host', { square })
  await until(() => host.got.length)
  const guest = side('guest', { square, answer: working })
  await until(() => guest.got.length)
  guest.line.send(offer)
  guest.line.send({ type: 'CANDIDATE', dst: 'host', payload: address(1) })
  await until(() => host.got.length === 3)
  assert.deepEqual(host.types(), ['OPEN', 'OFFER', 'CANDIDATE'])
  // PeerJS never saw this host. The friend was found anyway.
  host.line.send({ type: 'ANSWER', dst: 'guest', payload: { connectionId: 'c1', sdp: 'yes' } })
  await until(() => guest.got.length === 2)
  guest.cloud.emit('message', { type: 'EXPIRE', src: 'host' })
  assert.deepEqual(guest.types(), ['OPEN', 'ANSWER'])
  host.line.close()
  guest.line.close()
})

test('an invite nobody answers is reported once', async t => {
  await t.test('at once when only PeerJS works', async () => {
    const square = townSquare()
    square.down = true
    const guest = side('guest', { square, answer: working })
    await until(() => guest.got.length)
    guest.line.send(offer)
    await until(() => square.opened)
    await wait(20)
    guest.cloud.emit('message', { type: 'EXPIRE', src: 'host' })
    assert.deepEqual(guest.types(), ['OPEN', 'EXPIRE'])
    guest.line.close()
  })
  await t.test('after a while when a broker could still reach them', async t => {
    const square = townSquare()
    const guest = side('guest', { square, answer: working })
    await until(() => guest.got.length && [...square.topics.values()].flat().length)
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() })
    guest.line.send(offer)
    guest.cloud.emit('message', { type: 'EXPIRE', src: 'host' })
    t.mock.timers.tick(7900)
    assert.deepEqual(guest.types(), ['OPEN'])
    t.mock.timers.tick(300)
    assert.deepEqual(guest.types(), ['OPEN', 'EXPIRE'])
    t.mock.timers.reset()
    guest.line.close()
  })
})

test('a host lets PeerJS say first whether the invite is already in use', async () => {
  const square = townSquare()
  let cloud
  const host = side('host', { square, answer: c => { cloud = c } })
  await until(() => [...square.topics.values()].flat().length)
  await wait(20)
  assert.deepEqual(host.types(), [])
  cloud.emit('message', { type: 'ID-TAKEN' })
  assert.deepEqual(host.types(), ['ID-TAKEN'])
  host.line.close()
})

test('losing one way is quiet and losing every way is not', async () => {
  const square = townSquare()
  const host = side('host', { square, answer: working })
  await until(() => host.got.length && [...square.topics.values()].flat().length)
  host.cloud.emit('disconnected')
  assert.equal(host.lost, 0)
  square.down = true
  for (const socket of [...square.topics.values()].flat()) socket.close()
  await until(() => host.lost)
  assert.equal(host.lost, 1)
  assert.deepEqual(host.types(), ['OPEN'])
  // PeerJS then starts it again under the same name.
  square.down = false
  host.line.start('host', 'token')
  await until(() => host.got.length === 2)
  assert.equal(host.cloud.starts, 2)
  host.line.close()
})

test('PeerJS still has the parts this stands on', async () => {
  const { Peer, util } = await import('../node_modules/peerjs/dist/bundler.mjs')
  // Node has no WebRTC, and PeerJS will not start without it.
  util.supports.data = true
  for (const part of ['_createServerConnection', '_handleMessage', 'emitError', 'disconnect']) assert.equal(typeof Peer.prototype[part], 'function', part)
  let options
  class Watched extends Peer {
    constructor(id, given) {
      super(id, given)
      options = given
    }
  }
  const real = globalThis.WebSocket, asked = []
  globalThis.WebSocket = class {
    constructor(url) { asked.push(url) }
    close() {}
  }
  try {
    const peer = meetingPeer(Watched, 'kuz1-test', { id: 'kuz1-test', key: secret })
    assert.equal(new URL(asked[0]).hostname, '0.peerjs.com')
    await until(() => asked.length === 1 + brokers.length)
    assert.deepEqual(asked.slice(1), brokers)
    const seen = []
    peer.on('open', id => seen.push(id))
    peer._handleMessage({ type: 'OPEN' })
    assert.deepEqual(seen, ['kuz1-test'])
    assert.ok(options.config.iceServers.length)
    peer.destroy()
    assert.ok(peer.destroyed)
  } finally {
    globalThis.WebSocket = real
  }
})
