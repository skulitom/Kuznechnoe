import { serverLine } from './brokers.js'
export { brokers } from './brokers.js'

// How two walks find each other before they connect directly. PeerJS's free
// server turns away whole countries, so the same few messages also go through
// two public MQTT servers. Whichever way gets there first is used.
const talks = ['OFFER', 'ANSWER', 'CANDIDATE']
const patience = 8000, keepFor = 25000, largest = 65536
// Which edition of the walk is speaking. Older ones, which can only play over
// a direct link, say nothing.
export const talk = 2

// Stands in for PeerJS's own server connection. `cloud` is that connection.
// `deliver` hands PeerJS a message as if its server had sent it, `lost` says
// that no way is left, and `found` that there is one again. `sure` is a host
// who has asked in vain for whoever has their place. PeerJS keeps it for 90
// seconds, and if it is still taken a minute after that question, somebody is
// there after all. `taken` tells one who has lost it.
export function meeting({ cloud, host, secret, deliver, lost, found, taken, sure, line, Socket, urls, speed = 1 }) {
  let run = null
  const began = Date.now()
  // Kept when every way was lost for a moment and tried again.
  const seen = new Set(), sent = new Map(), heard = new Set(), described = new Set(), early = new Map()

  function start(id, token) {
    if (run) return
    const me = (run = { timers: new Set(), missed: new Set(), announced: false, out: false })
    const active = () => run === me
    const later = (ms, then) => {
      const timer = setTimeout(() => {
        me.timers.delete(timer)
        if (active()) then()
      }, ms / speed)
      me.timers.add(timer)
    }
    const servers = line ?? (me.own = serverLine({ secret, Socket, urls }))
    // It may have missed the start of the conversation.
    function up(w) {
      if (!active() || w.open) return
      Object.assign(w, { open: true, down: false, tries: 0 })
      for (const { at, messages } of sent.values()) if (Date.now() - at < keepFor) messages.forEach(w.send)
      settle()
    }
    function down(w) {
      if (!active()) return
      Object.assign(w, { open: false, down: true })
      settle()
    }
    function dial() {
      try {
        cloud.start(id, token)
      } catch {
        later(0, refused)
      }
    }
    function refused() {
      down(me.cloud)
      if (active()) later(Math.min(120000, 3000 * 2 ** me.cloud.tries++), dial)
    }
    let waited = false
    function settle() {
      if (!active()) return
      const ways = [me.cloud, ...me.servers.values()]
      if (ways.every(w => w.down)) {
        me.out = true
        return lost()
      }
      // Only PeerJS knows whether this invite is still open in another tab,
      // so a host lets it answer first.
      if (!ways.some(w => w.open) || (host && !waited && !me.cloud.open && !me.cloud.down)) return
      if (me.out) found?.()
      me.out = false
      if (me.announced) return
      me.announced = true
      deliver({ type: 'OPEN' })
    }
    later(3000, () => {
      waited = true
      settle()
    })

    cloud.removeAllListeners()
    cloud.on('disconnected', refused)
    cloud.on('error', () => {
      cloud.close()
      refused()
    })
    cloud.on('message', message => {
      if (!active()) return
      if (message.type === 'OPEN') {
        sure = false
        return up(me.cloud)
      }
      if (message.type === 'EXPIRE') {
        me.missed.add(message.src)
        return missing(message.src)
      }
      if (['ID-TAKEN', 'ERROR', 'INVALID-KEY'].includes(message.type)) {
        if (message.type === 'ID-TAKEN' && !(sure && (Date.now() - began) * speed < 60000 && [...me.servers.values()].some(w => !w.down))) {
          if (!me.announced) return deliver(message)
          taken?.()
          if (!active()) return
        }
        cloud.close()
        return refused()
      }
      if (talks.includes(message.type) && message.payload) take(message)
      else deliver(message)
    })
    me.cloud = { open: false, down: false, tries: 0, send: message => cloud.send(message) }
    // Until they are ready, they count as still being tried.
    me.servers = new Map(servers.list.map(s => [s, {
      open: false, down: false,
      send: ({ type, dst, payload }) => s.send(dst, { type, src: id, payload }),
    }]))
    dial()
    me.deafen = servers.listen(id, {
      ready: s => up(me.servers.get(s)),
      lost: s => down(me.servers.get(s)),
      got({ type, src, payload }) {
        if (active() && talks.includes(type) && typeof src === 'string' && payload && JSON.stringify(payload).length < largest) take({ type, src, payload })
      },
    })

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
    // PeerJS's server says when nobody is there. The others cannot, so a friend
    // who may be listening to one gets time to answer.
    function missing(dst) {
      const asked = sent.get(dst)
      if (heard.has(dst) || (me.cloud.open && !me.missed.has(dst))) return
      if ([...me.servers.values()].some(w => !w.down) && asked && (Date.now() - asked.at) * speed < patience) return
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
      for (const w of [me.cloud, ...me.servers.values()]) if (w.open) w.send(message)
    }
  }
  function close() {
    const old = run
    run = null
    if (!old) return
    old.timers.forEach(clearTimeout)
    cloud.close()
    old.deafen?.()
    old.own?.close()
  }
  return { start, close, send: message => run?.write(message.payload ? { ...message, payload: { ...message.payload, talk } } : message), removeAllListeners: close }
}
