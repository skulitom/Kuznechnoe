// Two public MQTT servers that pass on short messages. Walkers meet through
// them when PeerJS turns them away, and play through them when their networks
// allow no direct link.
//
// Anyone can listen to a public server. Everything sent through one is sealed
// with the secret half of the invite, which never leaves the browsers of the
// group, and the topics are hashes of it.
export const brokers = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt']
// The least time between two parcels of play. EMQX passes on ten messages a
// second from each page and quietly drops the rest, so leave room for a call.
const paces = { 'broker.emqx.io': 118 }, usualPace = 80

const largest = 65536
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
const utf8 = text => new TextEncoder().encode(text)
export const nonce = (length = 16) => hex(crypto.getRandomValues(new Uint8Array(length)))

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

// The little of MQTT 3.1.1 that is needed.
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

// Stays connected to every server until closed. `speed` shortens all waits
// for tests.
export function serverLine({ secret, urls = brokers, Socket = globalThis.WebSocket, speed = 1 }) {
  // Pages opened from an insecure address have no way to seal anything.
  if (!globalThis.crypto?.subtle || !Socket) urls = []
  const box = urls.length && sealer(secret)
  const topics = new Map()
  const topicOf = id => {
    if (!topics.has(id)) topics.set(id, box.then(b => b.topic(id)))
    return topics.get(id)
  }
  const ears = new Map()
  let closed = false, pressing = false

  function server(url, rank) {
    const name = new URL(url).hostname
    const s = { name, rank, pace: (paces[name] ?? usualPace) / speed, open: false, down: false, beside: 0, parcels: 0, bytes: 0,
      // What a slow network has not taken yet.
      get backlog() { return socket?.bufferedAmount ?? 0 },
    }
    // `socket` is the connection that has let us in. A busy server can take a
    // quarter of a minute to do that, and one that is dropped has to queue
    // again, so the slow ones stay in `waiting` while others are tried.
    let socket = null, last = 0, tries = 0, begun = 0, id = 0
    let retry, checking
    const waiting = new Map()
    let writing = Promise.resolve(), reading = Promise.resolve()
    const asked = new Map()
    s.hearing = new Set()

    // `fresh` looks for another connection beside the one there is.
    function attempt(fresh = false) {
      clearTimeout(retry)
      retry = null
      if (closed || (socket && !fresh)) return
      if (waiting.size >= 4) return again()
      begun = Date.now()
      let mine
      try {
        mine = new Socket(url, 'mqtt')
      } catch {
        return socket || lost()
      }
      mine.binaryType = 'arraybuffer'
      const about = { opened: false, timers: [
        setTimeout(() => about.opened ? socket || lost() : drop(mine), (pressing ? 4000 : 8000) / speed),
        setTimeout(() => drop(mine), 25000 / speed),
      ] }
      waiting.set(mine, about)
      const read = reader((kind, body) => {
        if (kind === 0x20) {
          if (body[1] || !waiting.has(mine)) return drop(mine)
          forget(mine)
          clearTimeout(retry)
          retry = null
          const old = socket
          socket = mine
          asked.clear()
          old?.close()
          for (const other of [...waiting.keys()]) drop(other)
          for (const topic of ears.keys()) subscribe(topic)
        } else if (socket !== mine) return
        else if (kind === 0x90) {
          const topic = asked.get(body[0] * 256 + body[1])
          asked.delete(body[0] * 256 + body[1])
          if (body[2] === 128) return stop()
          if (!ears.has(topic)) return
          tries = 0
          s.open = true
          s.down = false
          s.hearing.add(topic)
          for (const ear of [...ears.get(topic)]) ear.ready?.(s)
        } else if (kind >> 4 === 3) {
          const start = 2 + body[0] * 256 + body[1], topic = new TextDecoder().decode(body.slice(2, start))
          const bytes = body.slice(start + (kind & 6 ? 2 : 0))
          reading = reading.then(async () => (await box).unseal(bytes, topic)).then(message => {
            if (socket === mine && message && typeof message === 'object') for (const ear of [...ears.get(topic) ?? []]) ear.got(message, s)
          }).catch(() => {})
        }
      })
      const gone = () => socket === mine ? stop() : drop(mine)
      mine.onopen = () => {
        if (!waiting.has(mine)) return
        about.opened = true
        mine.send(packet(0x10, [...field('MQTT'), 4, 2, 0, 180, ...field('k' + nonce(10))]))
      }
      mine.onmessage = ({ data }) => {
        if (socket !== mine && !waiting.has(mine)) return
        last = Date.now()
        try {
          read(data)
        } catch {
          gone()
        }
      }
      mine.onclose = mine.onerror = gone
    }
    function forget(mine) {
      waiting.get(mine)?.timers.forEach(clearTimeout)
      waiting.delete(mine)
    }
    // Give up on one that has not let us in.
    function drop(mine) {
      if (!waiting.has(mine)) return
      forget(mine)
      mine.close()
      if (!socket && !waiting.size) lost()
    }
    function stop() {
      const old = socket
      if (!old) return
      socket = null
      clearTimeout(checking)
      checking = null
      asked.clear()
      old.close()
      lost()
    }
    function again() {
      if (!closed) retry ??= setTimeout(() => attempt(), (pressing ? 1200 : Math.min(120000, 1000 * 3 ** tries++)) / speed)
    }
    function lost() {
      Object.assign(s, { open: false, down: true })
      s.hearing.clear()
      if (closed) return
      again()
      for (const ear of [...ears.values()].flatMap(set => [...set])) ear.lost?.(s)
    }
    const put = bytes => {
      if (socket?.readyState !== 1) return false
      socket.send(bytes)
      return true
    }
    function subscribe(topic, no = false) {
      id = id % 65000 + 1
      if (!no) asked.set(id, topic)
      s.hearing.delete(topic)
      put(packet(no ? 0xa2 : 0x82, [id >> 8, id & 255, ...field(topic), ...(no ? [] : [0])]))
    }
    function publish({ topic, bytes }) {
      if (!put(packet(0x30, field(topic), bytes))) return
      s.parcels++
      s.bytes += bytes.length
    }
    const wrap = async (to, message) => {
      const topic = await topicOf(to)
      return { topic, bytes: await (await box).seal(message, topic) }
    }
    return Object.assign(s, {
      // Whether it has answered and may still let us in.
      slow: () => !socket && [...waiting.values()].some(w => w.opened),
      subscribe,
      // Ask again on the same connection without interrupting other topics.
      async refresh(id) {
        const topic = await topicOf(id)
        if (!closed && s.hearing.has(topic)) subscribe(topic)
      },
      // Sealing takes a moment. Messages must still leave in order. On a server that takes only so
      // many a second, the addresses of a call follow each other slowly, and play makes room for them.
      send(to, message, play) {
        if (!play && s.name in paces) {
          const now = Date.now(), at = Math.max(now, s.beside)
          s.beside = at + 2 * s.pace
          if (at > now && message.type === 'CANDIDATE') return void setTimeout(() => closed || s.send(to, message, true), at - now)
        }
        writing = writing.then(async () => publish(await wrap(to, message))).catch(() => {})
      },
      // Something that can be sent at once later, while the page is closing.
      prepare: (to, message) => wrap(to, message).then(parcel => () => publish(parcel)),
      // A dead connection can look alive for minutes. Ask for a sign of life.
      check() {
        if (!socket || checking) return
        const since = Date.now()
        put(packet(0xc0, []))
        checking = setTimeout(() => {
          checking = null
          if (last < since) stop()
        }, 2500 / speed)
      },
      hurry() {
        const since = Date.now() - begun
        if (!socket && since > (waiting.size ? 5000 : 1000) / speed) attempt()
      },
      attempt,
      // It answers, but does not bring what a friend says. Now and then one of
      // these servers passes nothing on to a connection. The old one stays
      // until a new one has let us in.
      renew() {
        if (socket && !waiting.size) attempt(true)
      },
      quit() {
        clearTimeout(retry)
        clearTimeout(checking)
        for (const mine of [...waiting.keys()]) {
          forget(mine)
          mine.onopen = mine.onmessage = mine.onclose = mine.onerror = null
          mine.close()
        }
        // Let the last words out first.
        writing.then(() => {
          const old = socket
          socket = null
          s.open = false
          if (!old) return
          old.onmessage = old.onclose = old.onerror = null
          old.close()
        })
      },
    })
  }
  const list = urls.map(server)
  // Notice a dead one while nobody is playing, too.
  const pulse = setInterval(() => list.forEach(s => s.check()), 30000)
  pulse.unref?.()
  list.forEach(s => s.attempt())
  return {
    list,
    // `ready` and `lost` tell about each server, `got` brings the messages.
    listen(id, ear) {
      if (!list.length) return () => {}
      let topic, over = false
      topicOf(id).then(name => {
        if (over || closed) return
        topic = name
        const first = !ears.has(topic)
        if (first) ears.set(topic, new Set())
        ears.get(topic).add(ear)
        for (const s of list) {
          if (s.down) ear.lost?.(s)
          else if (s.hearing.has(topic)) ear.ready?.(s)
          if (first) s.subscribe(topic)
        }
      })
      return () => {
        over = true
        const set = ears.get(topic)
        if (!set?.delete(ear) || set.size) return
        ears.delete(topic)
        for (const s of list) s.subscribe(topic, true)
      }
    },
    check: () => list.forEach(s => s.check()),
    // Somebody is waiting: try again every second or so.
    press(on) {
      pressing = on
      if (on) list.forEach(s => s.hurry())
    },
    close() {
      if (closed) return
      closed = true
      clearInterval(pulse)
      ears.clear()
      list.forEach(s => s.quit())
    },
  }
}
