// A small internet for the co-op tests: PeerJS's server, two MQTT servers and
// direct links, each of which can be cut.
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'

// Enough of an MQTT server for the walk, with everything that passes through
// it. `down` refuses connections, `deaf` swallows everything without a word,
// `limit` passes on only so many messages a `second` from each connection, and
// `queue` is how long somebody new waits to be let in. A socket that is `numb`
// still answers, but nothing is passed on to it or from it.
export function townSquare({ pieces = false, delay = 1, limit = Infinity } = {}) {
  const topics = new Map(), overheard = [], sockets = new Set()
  const square = { overheard, topics, sockets, down: false, deaf: false, opened: 0, dropped: 0, delay, limit, second: 1000, queue: 0,
    fail() {
      square.down = true
      for (const socket of [...sockets]) socket.close()
    },
  }
  square.Socket = class {
    readyState = 0
    recent = []
    constructor(url, protocol) {
      assert.equal(protocol, 'mqtt')
      square.opened++
      this.who = square.who
      setTimeout(() => {
        if (this.readyState || square.deaf || this.lost()) return
        if (square.down) return this.close()
        this.readyState = 1
        sockets.add(this)
        this.onopen?.()
      }, 2)
    }
    // Whether the page behind this connection has no network.
    lost() { return square.cut?.(this) ?? false }
    receive(bytes) {
      const parts = pieces ? Array.from(bytes, b => Uint8Array.of(b)) : [bytes]
      for (const part of parts) setTimeout(() => this.readyState === 1 && !square.deaf && !this.lost() && this.onmessage?.({ data: part.buffer }), square.delay)
    }
    send(bytes) {
      assert.equal(this.readyState, 1)
      if (square.deaf || this.lost()) return
      const kind = bytes[0]
      let at = 1, size = 0
      do size += (bytes[at] & 127) * 128 ** (at - 1)
      while (bytes[at++] & 128)
      assert.equal(bytes.length, at + size)
      if (kind === 0x10) return void setTimeout(() => this.receive(Uint8Array.of(0x20, 2, 0, 0)), square.queue)
      if (kind === 0xc0) return this.receive(Uint8Array.of(0xd0, 0))
      const start = kind === 0x30 ? at : at + 2
      const end = start + 2 + bytes[start] * 256 + bytes[start + 1]
      const topic = new TextDecoder().decode(bytes.slice(start + 2, end))
      if (kind === 0x82) {
        if (!topics.get(topic)?.includes(this)) topics.set(topic, [...topics.get(topic) ?? [], this])
        this.receive(Uint8Array.of(0x90, 3, bytes[at], bytes[at + 1], 0))
      } else if (kind === 0xa2) {
        topics.set(topic, (topics.get(topic) ?? []).filter(s => s !== this))
      } else if (kind === 0x30) {
        const now = Date.now()
        this.recent = this.recent.filter(t => now - t < square.second)
        if (this.recent.length >= square.limit) return void square.dropped++
        this.recent.push(now)
        overheard.push({ topic, bytes, at: now, from: this })
        if (!this.numb) for (const socket of topics.get(topic) ?? []) if (!socket.numb) socket.receive(bytes.slice())
      }
    }
    close() {
      if (this.readyState === 3) return
      this.readyState = 3
      sockets.delete(this)
      for (const [topic, list] of topics) topics.set(topic, list.filter(s => s !== this))
      setTimeout(() => this.onclose?.(), 0)
    }
  }
  return square
}

// PeerJS's server, as its client library shows it.
export class Cloud extends EventEmitter {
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

const wait = ms => new Promise(done => setTimeout(done, ms))
export async function until(check, ms = 4000) {
  for (const end = Date.now() + ms; !check(); await wait(4)) assert.ok(Date.now() < end, 'Timed out: ' + check)
}
export { wait }
// Milliseconds since it was started, without the moments when a busy computer
// kept the whole test waiting.
export function stopwatch() {
  let last = Date.now(), ran = 0
  const tick = () => {
    const now = Date.now()
    ran += Math.min(now - last, 25)
    last = now
  }
  const timer = setInterval(tick, 4)
  timer.unref()
  return () => {
    clearInterval(timer)
    tick()
    return ran
  }
}

// Several computers with their own networks. `net.on(name)` gives what a page
// on that computer finds: its PeerJS and its sockets.
export function internet() {
  const hive = townSquare(), emqx = townSquare()
  const clouds = new Map(), pairs = new Map(), wires = new Set(), dialled = new Map()
  const net = {
    hive, emqx, wires,
    // Computers with no network, that PeerJS turns away, or that allow no direct link.
    offline: new Set(), banned: new Set(), strict: new Set(), peerjs: true, calls: 0,
    // A direct link holds back what it cannot deliver, or loses it.
    lossy: false,
    // Computers with an older page, which knows no channel for steps. `lost` picks the steps that
    // never arrive, and a direct link that is `stuck` waits for a packet to be sent again.
    older: new Set(), lost: () => false, stuck: false,
    online: name => !net.offline.has(name),
    // How often a computer connected to a server beyond the first time for each.
    renewed: name => dialled.get(name) - 2,
    allows: (a, b) => net.online(a) && net.online(b) && !net.strict.has(a) && !net.strict.has(b),
  }
  for (const square of [hive, emqx]) square.cut = socket => net.offline.has(socket.who)
  class Line extends EventEmitter {
    constructor(owner) {
      super()
      this.owner = owner
    }
    start(id) {
      this.id = id
      this.running = true
      setTimeout(() => {
        if (!this.running) return
        if (!net.peerjs || net.banned.has(this.owner) || !net.online(this.owner)) return this.emit('disconnected')
        if (clouds.has(id) && clouds.get(id) !== this) return this.emit('message', { type: 'ID-TAKEN' })
        clouds.set(id, this)
        this.emit('message', { type: 'OPEN' })
      }, 2)
    }
    send(message) {
      if (!net.peerjs || !net.online(this.owner)) return
      const to = clouds.get(message.dst)
      setTimeout(() => {
        if (to && net.online(to.owner)) to.emit('message', { ...message, src: this.id })
        else if (message.type === 'OFFER') this.emit('message', { type: 'EXPIRE', src: message.dst })
      }, 2)
    }
    close() {
      this.running = false
      if (clouds.get(this.id) === this) clouds.delete(this.id)
    }
  }
  // One end of a direct link.
  class Wire extends EventEmitter {
    open = false
    serialization = 'raw'
    constructor(owner, peer, metadata, key) {
      super()
      Object.assign(this, { owner, peer, metadata, key, dataChannel: { bufferedAmount: 0 }, queue: [] })
      wires.add(this)
      if (!net.older.has(owner)) this.peerConnection = { createDataChannel: (_, how) => this.steps = this.channel(how) }
    }
    // Both ends open it with the same number. What is lost is not sent again.
    channel({ negotiated, id, ordered, maxRetransmits }) {
      assert.deepEqual([negotiated, ordered, maxRetransmits], [true, false, 0])
      const wire = this
      return {
        id, bufferedAmount: 0,
        get readyState() { return wire.open ? 'open' : wire.gone ? 'closed' : 'connecting' },
        send(data) {
          assert.equal(this.readyState, 'open')
          if (net.lost(data, wire.owner)) return
          setTimeout(() => {
            const { steps } = wire.other
            if (steps?.id === id && steps.readyState === 'open' && net.allows(wire.owner, wire.other.owner)) steps.onmessage?.({ data })
          }, 1)
        },
      }
    }
    send(data) {
      assert.equal(typeof data, 'string')
      if (this.open) this.queue.push(data)
      setTimeout(() => this.flow(), 1)
    }
    // Everything arrives in order, also after a pause.
    flow() {
      while (this.open && this.queue.length && !net.stuck && (net.lossy || net.allows(this.owner, this.other.owner))) {
        const data = this.queue.shift()
        if (net.allows(this.owner, this.other.owner)) this.other.emit('data', data)
      }
    }
    close() {
      if (this.gone) return
      this.gone = true
      const was = this.open
      if (was) this.flow()
      this.open = false
      wires.delete(this)
      // PeerJS says nothing if it never opened.
      if (was) this.emit('close')
      if (this.other && !this.other.gone && net.allows(this.owner, this.other.owner)) setTimeout(() => this.other.close(), 2)
    }
  }
  net.on = name => {
    class Peer extends EventEmitter {
      wires = new Set()
      constructor(id) {
        super()
        this.id = id
        this.socket = this._createServerConnection()
        this.socket.start(id, 'token')
      }
      _createServerConnection() { return new Line(name) }
      connect(to, { metadata }) {
        net.calls++
        const key = 'dc_' + Math.random().toString(36).slice(2), wire = new Wire(name, to, metadata, key)
        this.wires.add(wire)
        pairs.set(key, wire)
        this.call('OFFER', to, { connectionId: key, type: 'data', metadata, serialization: 'raw' })
        return wire
      }
      // A browser tells every address that it finds in a message of its own.
      call(type, dst, payload) {
        this.socket.send({ type, dst, payload })
        for (const candidate of ['home', 'street', 'town']) this.socket.send({ type: 'CANDIDATE', dst, payload: { connectionId: payload.connectionId, type: 'data', candidate: { candidate } } })
      }
      _handleMessage({ type, src, payload }) {
        if (type === 'OPEN') {
          this.open = true
          this.emit('open', this.id)
        } else if (type === 'ID-TAKEN') {
          this.emit('error', Object.assign(new Error('Taken'), { type: 'unavailable-id' }))
          this.destroy()
        } else if (type === 'EXPIRE') {
          this.emit('error', Object.assign(new Error('Nobody'), { type: 'peer-unavailable' }))
        } else if (type === 'OFFER') {
          const wire = new Wire(name, src, payload.metadata, payload.connectionId), other = pairs.get(payload.connectionId)
          this.wires.add(wire)
          wire.other = other
          other.other = wire
          this.emit('connection', wire)
          this.call('ANSWER', src, { connectionId: payload.connectionId, type: 'data' })
        } else if (type === 'ANSWER') {
          const wire = pairs.get(payload.connectionId)
          if (!wire?.other || wire.gone) return
          setTimeout(() => {
            if (wire.gone || wire.other.gone || !net.allows(wire.owner, wire.other.owner)) return
            for (const end of [wire, wire.other]) end.open = true
            for (const end of [wire, wire.other]) end.emit('open')
            for (const { steps } of [wire, wire.other]) steps?.onopen?.()
          }, 2)
        }
      }
      destroy() {
        if (this.destroyed) return
        this.destroyed = true
        this.open = false
        for (const wire of this.wires) wire.close()
        this.socket.close()
        this.emit('close')
      }
    }
    // The two servers by address, remembering whose connection it is.
    function Socket(url, protocol) {
      const square = url.includes('hivemq') ? hive : emqx
      square.who = name
      dialled.set(name, (dialled.get(name) ?? 0) + 1)
      return new square.Socket(url, protocol)
    }
    return { Peer, Socket }
  }
  // Packets that waited while a network was away.
  net.flow = () => { for (const wire of wires) if (wire.other) wire.flow() }
  net.close = () => {
    for (const square of [hive, emqx]) square.fail()
  }
  return net
}
