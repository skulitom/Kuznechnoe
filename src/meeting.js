// How two walks find each other before they connect directly. PeerJS's free
// server turns away whole countries, so the same few messages also go through
// two public MQTT brokers. Whichever way gets there first is used.
//
// Anyone can listen to a public broker. Everything sent through one is sealed
// with the secret half of the invite, which never leaves the two browsers, and
// the topics are hashes of it.
export const brokers = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt']
// These only tell a browser its own public address. PeerJS's own list also
// names a relay, but that no longer exists.
const iceServers = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:stun.nextcloud.com:443'].map(urls => ({ urls }))

const talks = ['OFFER', 'ANSWER', 'CANDIDATE']
const patience = 8000, keepFor = 25000, largest = 65536
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
const utf8 = text => new TextEncoder().encode(text)

async function sealer(secret) {
  const hash = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', utf8(text)))
  const key = await crypto.subtle.importKey('raw', await hash('kuznechnoe seal ' + secret), 'AES-GCM', false, ['encrypt', 'decrypt'])
  // The topic is sealed in as well, so a message cannot be replayed elsewhere.
  const way = (iv, topic) => ({ name: 'AES-GCM', iv, additionalData: utf8(topic) })
  return {
    topic: async id => 'kz/' + hex(await hash('kuznechnoe topic ' + secret + ' ' + id)).slice(0, 32),
    async seal(message, topic) {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const body = new Uint8Array(await crypto.subtle.encrypt(way(iv, topic), key, utf8(JSON.stringify(message))))
      const all = new Uint8Array(12 + body.length)
      all.set(iv)
      all.set(body, 12)
      return all
    },
    unseal: async (bytes, topic) =>
      JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(way(bytes.slice(0, 12), topic), key, bytes.slice(12)))),
  }
}

// The little of MQTT 3.1.1 that is needed: listen to one topic, write to others.
const field = text => {
  const bytes = utf8(text)
  return [bytes.length >> 8, bytes.length & 255, ...bytes]
}
function packet(kind, head, body = []) {
  const size = []
  let left = head.length + body.length
  do {
    size.push((left & 127) | (left > 127 ? 128 : 0))
    left >>= 7
  } while (left)
  const all = new Uint8Array(1 + size.length + head.length + body.length)
  all.set([kind, ...size, ...head])
  all.set(body, 1 + size.length + head.length)
  return all
}
// Packets may arrive in pieces or several at once.
function reader(got) {
  let rest = new Uint8Array(0)
  return data => {
    const all = new Uint8Array(rest.length + data.byteLength)
    all.set(rest)
    all.set(new Uint8Array(data), rest.length)
    rest = all
    while (rest.length > 1) {
      let size = 0, at = 1, byte
      do {
        if (at > 4) throw Error('Not MQTT')
        if (at >= rest.length) return
        byte = rest[at]
        size += (byte & 127) * 128 ** (at++ - 1)
      } while (byte & 128)
      if (size > largest) throw Error('Too long')
      if (rest.length < at + size) return
      const body = rest.slice(at, at + size)
      const kind = rest[0]
      rest = rest.slice(at + size)
      got(kind, body)
    }
  }
}
function broker(url, Socket, { topic, opened, closed, heard }) {
  const socket = new Socket(url, 'mqtt')
  let last = Date.now(), done = false
  socket.binaryType = 'arraybuffer'
  const giveUp = setTimeout(stop, patience)
  // A hidden page only gets to do this once a minute.
  const pulse = setInterval(() => {
    if (Date.now() - last > 150000) stop()
    else if (socket.readyState === 1) socket.send(packet(0xc0, []))
  }, 50000)
  function stop() {
    if (done) return
    done = true
    clearTimeout(giveUp)
    clearInterval(pulse)
    socket.close()
    closed()
  }
  const read = reader((kind, body) => {
    if (kind === 0x20) {
      if (body[1]) return stop()
      socket.send(packet(0x82, [0, 1, ...field(topic), 0]))
    } else if (kind === 0x90) {
      if (body[2] === 128) return stop()
      clearTimeout(giveUp)
      opened()
    } else if (kind >> 4 === 3) {
      const start = 2 + body[0] * 256 + body[1] + (kind & 6 ? 2 : 0)
      heard(body.slice(start))
    }
  })
  socket.onopen = () => {
    const me = 'k' + hex(crypto.getRandomValues(new Uint8Array(10)))
    socket.send(packet(0x10, [...field('MQTT'), 4, 2, 0, 180, ...field(me)]))
  }
  socket.onmessage = ({ data }) => {
    if (done) return
    last = Date.now()
    try {
      read(data)
    } catch {
      stop()
    }
  }
  socket.onclose = socket.onerror = stop
  return { stop, send: (to, bytes) => !done && socket.readyState === 1 && socket.send(packet(0x30, field(to), bytes)) }
}

// Stands in for PeerJS's own server connection. `cloud` is that connection.
// `deliver` hands PeerJS a message as if its server had sent it, and `lost`
// says that no way is left.
export function meeting({ cloud, host, secret, deliver, lost, Socket = globalThis.WebSocket, urls = brokers }) {
  // Pages opened from an insecure address have no way to seal anything.
  if (!globalThis.crypto?.subtle) urls = []
  let run = null
  // Kept when every way was lost for a moment and tried again.
  const seen = new Set(), sent = new Map(), heard = new Set(), described = new Set(), early = new Map()

  function start(id, token) {
    if (run) return
    const me = (run = { timers: new Set(), missed: new Set(), announced: false })
    const active = () => run === me
    const later = (ms, then) => {
      const timer = setTimeout(() => {
        me.timers.delete(timer)
        if (active()) then()
      }, ms)
      me.timers.add(timer)
    }
    function way(connect) {
      const w = { open: false, down: false, tries: 0, send() {}, stop() {} }
      function attempt() {
        try {
          connect(w)
        } catch {
          later(0, w.fail)
        }
      }
      w.up = () => {
        if (!active() || w.open) return
        Object.assign(w, { open: true, down: false, tries: 0 })
        // It may have missed the start of the conversation.
        for (const { at, messages } of sent.values()) if (Date.now() - at < keepFor) messages.forEach(w.send)
        settle()
      }
      w.fail = () => {
        if (!active()) return
        Object.assign(w, { open: false, down: true })
        settle()
        if (active()) later(Math.min(120000, 3000 * 2 ** w.tries++), attempt)
      }
      attempt()
      return w
    }
    let waited = false
    function settle() {
      if (!active()) return
      const ways = [me.cloud, ...me.brokers]
      if (ways.every(w => w.down)) return lost()
      // Only PeerJS knows whether this invite is still open in another tab,
      // so a host lets it answer first.
      if (me.announced || !ways.some(w => w.open) || (host && !waited && !me.cloud.open && !me.cloud.down)) return
      me.announced = true
      deliver({ type: 'OPEN' })
    }
    later(3000, () => {
      waited = true
      settle()
    })

    cloud.removeAllListeners()
    cloud.on('disconnected', () => me.cloud.fail())
    cloud.on('error', () => {
      cloud.close()
      me.cloud.fail()
    })
    cloud.on('message', message => {
      if (!active()) return
      if (message.type === 'OPEN') return me.cloud.up()
      if (message.type === 'EXPIRE') {
        me.missed.add(message.src)
        return missing(message.src)
      }
      if (['ID-TAKEN', 'ERROR', 'INVALID-KEY'].includes(message.type)) {
        if (message.type === 'ID-TAKEN' && !me.announced) return deliver(message)
        cloud.close()
        return me.cloud.fail()
      }
      if (talks.includes(message.type) && message.payload) take(message)
      else deliver(message)
    })
    me.brokers = []
    me.cloud = { open: false, down: false }
    me.cloud = way(w => {
      w.send = message => cloud.send(message)
      cloud.start(id, token)
    })
    if (urls.length) listen()

    async function listen() {
      // Until they are ready, they count as still being tried.
      me.brokers = urls.map(() => ({ open: false, down: false, send() {}, stop() {} }))
      const box = await sealer(secret)
      const topic = await box.topic(id)
      if (!active()) return
      // Encryption takes a moment. Messages must still arrive in order.
      let writing = Promise.resolve(), reading = Promise.resolve()
      me.brokers = urls.map(url => way(w => {
        const link = broker(url, Socket, {
          topic,
          opened: w.up,
          closed: w.fail,
          heard: bytes => {
            if (bytes.length > largest) return
            reading = reading.then(() => box.unseal(bytes, topic)).then(message => {
              const { type, src, payload } = message
              if (active() && talks.includes(type) && typeof src === 'string' && payload) take({ type, src, payload })
            }).catch(() => {})
          },
        })
        w.stop = link.stop
        w.send = message => {
          writing = writing.then(async () => {
            const to = await box.topic(message.dst)
            link.send(to, await box.seal({ type: message.type, src: id, payload: message.payload }, to))
          }).catch(() => {})
        }
      }))
    }

    // The same message usually comes by several ways, and not word for word:
    // PeerJS's server puts its fields in another order.
    function take(message) {
      const { type, src, payload } = message
      const which = [src, type, payload.connectionId, payload.candidate?.candidate].join(' ')
      if (seen.has(which)) return
      seen.add(which)
      if (seen.size > 600) seen.delete(seen.values().next().value)
      heard.add(src)
      const talk = src + ' ' + payload.connectionId
      if (type === 'CANDIDATE' && !described.has(talk)) {
        // One way can be quicker than another. PeerJS gives up when an address
        // comes before the offer or answer it belongs to.
        if (early.size > 60) early.clear()
        early.set(talk, [...early.get(talk) ?? [], message])
        return
      }
      deliver(message)
      if (type === 'CANDIDATE') return
      described.add(talk)
      const addresses = early.get(talk) ?? []
      early.delete(talk)
      for (const address of addresses) deliver(address)
    }
    // PeerJS's server says when nobody is there. A broker cannot, so a friend
    // who may be listening to one gets time to answer.
    function missing(dst) {
      const asked = sent.get(dst)
      if (heard.has(dst) || (me.cloud.open && !me.missed.has(dst))) return
      if (me.brokers.some(w => !w.down) && asked && Date.now() - asked.at < patience) return
      deliver({ type: 'EXPIRE', src: dst })
    }
    me.write = message => {
      const { dst, type, payload } = message
      let said = sent.get(dst)
      if (said?.talk !== payload.connectionId) sent.set(dst, (said = { talk: payload.connectionId, at: Date.now(), messages: [] }))
      said.messages.push(message)
      if (type === 'OFFER') {
        me.missed.delete(dst)
        later(patience + 100, () => sent.get(dst) === said && missing(dst))
      }
      for (const w of [me.cloud, ...me.brokers]) if (w.open) w.send(message)
    }
  }
  function close() {
    const old = run
    run = null
    if (!old) return
    old.timers.forEach(clearTimeout)
    cloud.close()
    old.brokers.forEach(w => w.stop())
  }
  return { start, close, send: message => run?.write(message), removeAllListeners: close }
}

// A PeerJS peer that meets others through all of these at once.
export function meetingPeer(Peer, id, pass) {
  class Walker extends Peer {
    _createServerConnection() {
      return meeting({
        cloud: super._createServerConnection(),
        host: id === pass.id,
        secret: pass.key,
        deliver: message => this._handleMessage(message),
        lost: () => {
          if (this.disconnected) return
          this.emitError('network', 'Lost connection to server.')
          this.disconnect()
        },
      })
    }
  }
  return new Walker(id, { secure: true, debug: 0, config: { iceServers } })
}
