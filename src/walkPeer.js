import { Emitter, LastingLink } from './lastingLink.js'
import { meeting, talk } from './meeting.js'
import { nonce, serverLine } from './brokers.js'

// These only tell a browser its own public address. PeerJS's own list also
// names a relay, but that no longer exists.
const iceServers = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:stun.nextcloud.com:443'].map(urls => ({ urls }))

// One friend's end of the walk. It looks like a PeerJS peer to the rest of the
// walk, but its links last: they go directly when the networks allow it, and
// otherwise through one of the servers.
//
// The guest chooses the road and the host answers on whichever road it last
// heard them. `speed` shortens all waits for tests.
//
// A friend may take over while the host is away. `term` is how many times that
// has happened as far as this host knows, and `who` is their number.
export function walkPeer(Peer, id, pass, { page = '', Socket, urls, speed = 1, term = 0, who = 0, sure = false } = {}) {
  const host = id === pass.id
  const all = pass.id + ' all'
  const peer = new Emitter()
  // Tells a refreshed host from the one before, so old farewells stay harmless.
  const visit = nonce(6)
  const line = serverLine({ secret: pass.key, urls, Socket, speed })
  const links = new Map(), over = new Set()
  const ready = new Set(), roads = new Map()
  const farewells = new Map()
  const goodbye = { type: 'PLAY', c: 'word', w: 'bye', visit }
  // Guests who called, and have not been heard on any road yet.
  const expected = new Map()
  let inner = null, mayBeDirect = true, stopHearing
  Object.assign(peer, { id, open: false, disconnected: false, destroyed: false })

  // ---- Roads

  // One way through a server, shared by everybody who needs it. The host packs
  // what it has for the whole group into one parcel.
  function serverRoad(server) {
    const dirty = new Set()
    let timer = null, last = 0, due = 0
    function leave() {
      timer = null
      if (!dirty.size) return
      last = Math.max(due, Date.now())
      const words = [], place = new Map(), l = []
      for (const link of dirty) {
        link.emit('leaving')
        const part = link.road === road && link.take()
        if (!part || !link.more) dirty.delete(link)
        if (part) l.push([link.id, part.a, part.n, part.s, part.m.map(text => {
          if (!place.has(text)) place.set(text, words.push(text) - 1)
          return place.get(text)
        }), ...part.again ? [1] : []])
      }
      if (l.length) server.send(host ? all : pass.id, { type: 'PLAY', l, m: words }, true)
      if (dirty.size) plan()
    }
    function plan() {
      const now = Date.now()
      // The timers of a hidden page come a second or even a minute late, so it
      // would rather be a little early.
      const early = globalThis.document?.hidden ? 20 / speed : 0
      if (timer === true || (timer && now < due - early)) return
      clearTimeout(timer)
      due = Math.max(now, last + server.pace * (server.beside > now ? 2 : 1))
      // What one moment brings goes into one parcel, and needs no timer.
      timer = due - early > now ? setTimeout(leave, due - now) : (queueMicrotask(leave), true)
    }
    const say = (link, c, more) => server.send(host ? link.src : pass.id, { type: 'PLAY', c, k: link.id, ...host && { visit }, ...more })
    const road = {
      kind: 'server', server,
      get backlog() { return server.backlog },
      wake(link) {
        dirty.add(link)
        plan()
      },
      ask: link => say(link, 'ask'),
      left: link => dirty.delete(link),
      end(link) {
        const part = link.take()
        if (part?.m.length) server.send(host ? all : pass.id, { type: 'PLAY', l: [[link.id, part.a, part.n, part.s, part.m.map((_, i) => i)]], m: part.m })
        say(link, 'end')
      },
      say,
    }
    return road
  }
  function directRoad(conn) {
    const say = data => {
      if (conn.open) conn.send(JSON.stringify(data))
    }
    // A lost packet holds up everything behind it for as long as it takes to notice. So steps have
    // a channel of their own, where one that gets lost is not sent again. Both sides open it
    // without a word, and older pages do not, so it counts once something has come through it.
    let steps, works = false
    try {
      steps = conn.peerConnection.createDataChannel('steps', { negotiated: true, id: 10, ordered: false, maxRetransmits: 0 })
      steps.onopen = () => [0, 300, 900].forEach(ms => setTimeout(() => steps.readyState === 'open' && steps.send('here'), ms / speed))
      steps.onmessage = ({ data }) => {
        works = true
        const link = data !== 'here' && links.get(road.link)
        if (!link || link.road !== road) return
        link.heard = Date.now()
        link.emit('data', data, true)
      }
    } catch { /* Then they go with everything else. */ }
    const road = {
      kind: 'direct', conn,
      get backlog() { return conn.dataChannel?.bufferedAmount ?? 0 },
      hurry(text, stalled) {
        if (!works || steps.readyState !== 'open') return false
        // The guest chooses the road. If the host's actions stop getting
        // through, don't let its steps keep that road looking alive forever.
        // While older ones still wait to leave, another would only wait as well.
        if (!stalled && steps.bufferedAmount < 500) steps.send(text)
        return true
      },
      wake(link) {
        for (let part; (part = link.take()); ) {
          say(part)
          if (!link.more) break
        }
      },
      ask: () => say({ c: 'ask' }),
      // It fell silent, or there is a better one.
      left: () => setTimeout(() => conn.close(), 250 / speed),
      end(link) {
        this.wake(link)
        say({ c: 'end' })
      },
    }
    return road
  }
  const roadOf = server => roads.get(server) ?? (roads.set(server, serverRoad(server)), roads.get(server))

  // ---- What comes in

  function control(link, c, road) {
    if (c === 'ask') {
      if (host || link.road === road) link.answer()
    } else if (c === 'end') {
      over.add(link.id)
      link.close(true)
    }
  }
  function greet(message, road, src, reply) {
    const { k, a, s, m, back, meta, page: theirs } = message
    expected.delete(src)
    if (typeof k !== 'string' || !/^[a-f0-9]{16}$/.test(k)) return
    let link = links.get(k)
    // Whoever takes over will hear them ask again.
    if (!link && peer.leaving) return
    if (!link && (back || over.has(k))) return reply({ c: 'gone', k })
    const fresh = !link
    if (fresh) {
      link = begin(k, meta && typeof meta === 'object' ? { me: meta.me, slot: meta.slot, face: meta.face,
        deedReceipts: meta.deedReceipts === true, snowReceipts: meta.snowReceipts === true,
        teaReceipts: meta.teaReceipts === true, pickups: meta.pickups === true,
        dawnRounds: meta.dawnRounds === true, dawnAck: meta.dawnAck === true, dialReceipts: meta.dialReceipts === true } : {})
      link.src = src
      // Like the group announcement, the private backup must be ready
      // before the last click. A closing tab may run no more async work.
      link.goodbyes = new Map()
      for (const server of line.list) server.prepare(src, goodbye).then(send => link.goodbyes.set(server, send))
    }
    link.page = typeof theirs === 'string' ? theirs.slice(0, 40) : ''
    link.hear({ a })
    // Until the guest has chosen, a new link needs some road.
    if (fresh) link.travel(road)
    reply({ c: 'hi', k, a: link.got, page, visit })
    if (!fresh) return
    peer.emit('connection', link)
    link.begin()
    // What they came to say is answered along with the greeting.
    link.hear({ s, m })
  }
  function welcomed({ k, a, page: theirs, visit: which }, road) {
    const link = links.get(k)
    if (!link) return
    const silent = quiet(link)
    // Somebody who led this walk before has woken up and does not know it yet.
    if (link.visit && link.visit !== which && !silent) return
    link.page = typeof theirs === 'string' ? theirs.slice(0, 40) : ''
    link.visit = which
    // The first answer wins, unless this road is better than the present one.
    const move = link.road !== road && (silent || better(road, link.road))
    // A greeting comes privately. Even a quick reply on the current server
    // doesn't prove its shared subscription still delivers the host's play.
    link.hear({ a }, move)
    if (move) {
      if (link.road?.kind === 'direct') link.directAt = later(link)
      // A server we're trying again may have lost just this subscription.
      else if (link.road?.server && road.server) road.server.refresh(all)
      link.turn++
      link.travel(road)
      link.asking = 0
    }
    peer.friend = talk
    link.begin()
    for (const part of link.early?.splice(0) ?? []) link.hear(part)
  }
  // Not heard for a while, although asked on this road. Whoever answers on
  // another one meanwhile is there, and it is the road that is gone.
  const quiet = link => link.silent || link.stalled || (Date.now() - link.heard) * speed > 2800
  // The host goes on where they last heard the guest. A guest whose own words
  // get lost on a new road must not take that for an answer to them.
  const here = (link, road) => host || link.road === road
  const rank = road => road.kind === 'direct' ? -1 : road.server.rank
  const better = (a, b) => !b || rank(a) < rank(b)

  // Something sent before the guest changed roads may arrive after it.
  function follow(link, turn, road) {
    if (!host || !(turn > link.turn || !link.road)) return
    link.turn = Math.max(link.turn, turn)
    link.travel(road)
  }

  // Two pages can believe that they lead the same walk. Each says so when it
  // comes to a server. Whoever still has a friend with them stays, or else the
  // one who took over last. After standing still nobody knows who is there.
  const followed = () => Date.now() - woke > 5000 / speed && [...links.values()].some(l => l.open && !l.silent)
  const claim = server => server.send(pass.id, { type: 'PLAY', c: 'lead', visit, term, who, led: followed() })
  function rival(other, server) {
    if (!host || other.visit === visit || ![other.term, other.who].every(Number.isInteger)) return
    const led = followed()
    const [theirs, mine] = typeof other.led === 'boolean' && other.led !== led ? [other.led, led] : other.term !== term ? [other.term, term] : other.who !== who ? [who, other.who] : [String(other.visit), visit]
    if (theirs > mine) peer.emit('rival')
    else claim(server)
  }

  function play(message, server) {
    const { c, k, l, m, src } = message
    if (c === 'lead') return rival(message, server)
    const road = roadOf(server)
    if (Array.isArray(l) && Array.isArray(m)) {
      for (const part of l) {
        const link = Array.isArray(part) && links.get(part[0])
        if (!link || !Array.isArray(part[4])) continue
        // I am in, and only the answer to my greeting is late or lost. Ask once more.
        if (!link.open) {
          (link.early ??= []).push({ s: part[3], m: part[4].map(i => m[i]) })
          askOn(server, link, Date.now(), 250)
          continue
        }
        follow(link, part[2], road)
        link.hear({ a: part[1], s: part[3], m: part[4].map(i => m[i]), again: part[5] }, here(link, road))
      }
      return
    }
    if (c === 'hello' && host && typeof src === 'string') {
      const back = answer => server.send(src, { type: 'PLAY', ...answer })
      return greet(message, road, src, back)
    }
    if (c === 'word') {
      if (host ? !links.has(k) : message.visit !== [...links.values()][0]?.visit) return
      for (const link of host ? [links.get(k)] : links.values()) link.emit('data', message.w)
      return
    }
    const link = links.get(k)
    if (!link) return
    if (c === 'hi' && !host) welcomed(message, road)
    else if (c === 'gone' && !host) {
      over.add(k)
      link.close(true)
    } else if (host || !message.visit || !link.visit || message.visit === link.visit) control(link, c, road)
  }
  // Everything a direct link brings, once it speaks this language.
  function overDirect(conn, road) {
    conn.on('data', text => {
      let message
      try {
        message = JSON.parse(text)
      } catch {}
      if (!message || typeof message !== 'object') return
      const { c } = message
      if (c === 'hello' && host) {
        road.link = message.k
        return greet(message, road, conn.peer, answer => conn.send(JSON.stringify(answer)))
      }
      const link = links.get(road.link)
      if (!link) return
      if (c === 'hi' && !host) return welcomed(message, road)
      if (c === 'gone' && !host) return link.close(true)
      if (c) return control(link, c, road)
      follow(link, message.n, road)
      link.hear(message, here(link, road))
    })
  }
  function begin(k, metadata) {
    const link = new LastingLink(k, metadata, speed)
    links.set(k, link)
    if (!host) link.on('open', () => line.list.forEach(s => prepare(s, pass.id, { k })))
    link.on('ended', () => {
      // The host may have heard me and let me in, although their answer has not come yet.
      if (!host && !link.visit) {
        link.attempt?.road.end(link)
        link.askedAt?.forEach((_, server) => roadOf(server).say(link, 'end'))
      }
      link.attempt?.conn.close()
      links.delete(k)
      over.add(k)
    })
    return link
  }

  // ---- The guest looks for roads

  // How long a direct link may take before the servers are asked as well.
  const wait = 1800 / speed
  function hello(link) {
    return { c: 'hello', k: link.id, a: link.got, back: !!link.visit, page, meta: link.metadata, ...(!link.open && link.ahead()) }
  }
  // Less and less often, also when a direct link opens but does not hold.
  const later = link => Date.now() + [3, 4, 10, 20, 40, 60][Math.min(5, link.tries)] * 1000 / speed
  function tryDirect(link, now) {
    link.tries = (link.tries ?? 0) + 1
    let conn
    try {
      conn = inner.connect(pass.id, { serialization: 'raw', reliable: true, metadata: { ...link.metadata, talk } })
    } catch {}
    if (!conn) return void (link.directAt = now + 5000 / speed)
    const attempt = (link.attempt = { conn, until: now + 12000 / speed })
    const road = attempt.road = directRoad(conn)
    road.link = link.id
    let plain = false, over = false
    const failed = attempt.failed = () => {
      if (over) return
      over = true
      if (link.attempt === attempt) {
        link.attempt = null
        link.directAt = later(link)
      }
      if (plain) return link.close(true)
      if (link.road === road) {
        link.directAt = later(link)
        link.travel(null)
      }
      // An older page cannot use the servers, so that was all there is.
      if (!link.open && peer.friend === 1) refuse(link, 'old')
    }
    conn.on('open', () => {
      if (link.closed || link.attempt !== attempt) return conn.close()
      if (peer.friend !== 1) {
        overDirect(conn, road)
        conn.send(JSON.stringify(hello(link)))
        return
      }
      plain = true
      link.attempt = null
      link.speakPlainly(conn)
      conn.on('data', text => {
        link.heard = Date.now()
        link.emit('data', text)
      })
      link.begin()
    })
    conn.on('close', failed)
    conn.on('error', failed)
  }
  function refuse(link, why) {
    link.why = why
    link.close()
  }
  function seek(link, now) {
    if (link.closed || link.old) return
    const { road, attempt } = link
    if (attempt) {
      if (link.road === attempt.road) link.attempt = null
      else if (now > attempt.until) {
        // PeerJS says nothing when a link closes that never opened.
        attempt.conn.close()
        attempt.failed()
      }
    } else if (mayBeDirect && inner?.open && road?.kind !== 'direct' && now >= link.directAt) tryDirect(link, now)

    const need = quiet(link)
    if (!need) link.asking = 0
    if (need && (road || link.open || now - link.begun >= wait || !mayBeDirect || link.metadata.slot || link.metadata.face != null)) {
      if (!stopHearing) hearAll()
      link.asking ||= now
      const usable = [...ready]
      // A road that fell silent may be broken anywhere, so ask everywhere.
      for (const s of usable.sort((a, b) => a.rank - b.rank)) {
        if (!road && s !== usable[0] && now - link.asking < 900 / speed) continue
        askOn(s, link, now, now - link.asking > 10000 / speed ? 2500 : 1000)
      }
    } else if (road?.kind === 'server') {
      // Go back to the better server once it works again.
      for (const s of ready) if (s.rank < road.server.rank) askOn(s, link, now, 15000)
    } else if (road?.kind === 'direct' && stopHearing && now - link.settled > 30000 / speed) {
      stopHearing()
      stopHearing = null
      ready.clear()
    }
    if (road?.kind !== 'direct') link.settled = now
    else if (now - link.settled > 60000 / speed) link.tries = 0
    // Nobody answered, or the friend did and no road leads there. A server that
    // is slow to let us in gets longer, and then a moment to be used.
    if (line.list.some(s => s.slow())) link.queued = now
    const waited = now - link.begun, over = limit => waited > limit / speed && (waited > 32000 / speed || !(now - link.queued < 5000 / speed))
    if (!link.open && over(14000)) refuse(link, peer.friend === 1 ? 'old' : peer.friend ? 'direct' : 'lost')
    else if (!link.open && !mayBeDirect && over(9000)) peer.emit('error', Object.assign(new Error('Nobody there'), { type: 'peer-unavailable' }))
  }
  function askOn(server, link, now, every) {
    link.askedAt ??= new Map()
    if (now - (link.askedAt.get(server) ?? -Infinity) < every / speed) return
    link.askedAt.set(server, now)
    server.send(pass.id, { type: 'PLAY', src: id, ...hello(link) })
  }
  // The host's parcels for the group.
  function hearAll() {
    stopHearing = line.listen(all, { got, ready(s) {
      ready.add(s)
      for (const link of links.values()) {
        link.askedAt?.delete(s)
        if (!link.open) seek(link, Date.now())
      }
    }, lost(s) {
      ready.delete(s)
      // The other server may still be there. Do not wait for this one's silence.
      for (const link of links.values()) if (link.road?.server === s) link.travel(null)
    } })
  }
  const got = (message, server) => message.type === 'PLAY' && !peer.destroyed && play(message, server)

  // ---- Together

  function connect(_, { metadata }) {
    const link = begin(nonce(8), metadata)
    const now = Date.now()
    Object.assign(link, { begun: now, settled: now, directAt: now })
    queueMicrotask(() => seek(link, now))
    // By the time a server is needed, it listens.
    if (!stopHearing) hearAll()
    setTimeout(() => seek(link, Date.now()), wait)
    return link
  }
  function opened() {
    if (peer.destroyed || peer.open) return
    Object.assign(peer, { open: true, disconnected: false })
    peer.emit('open', id)
  }
  function noWay() {
    if (peer.destroyed || peer.disconnected) return
    const once = peer.open
    Object.assign(peer, { open: false, disconnected: true })
    if (!once) peer.emit('error', Object.assign(new Error('No server answers'), { type: 'network' }))
    else peer.emit('disconnected')
  }
  // PeerJS can report missing WebRTC on a timer after every relay has
  // already answered. Check their current state whichever reply comes last.
  function relayStatus() {
    if (mayBeDirect) return
    if (line.list.some(s => s.open)) opened()
    else if (line.list.every(s => s.down)) noWay()
  }
  class Walker extends Peer {
    _createServerConnection() {
      return meeting({
        cloud: super._createServerConnection(),
        host, secret: pass.key, line, speed,
        deliver: message => {
          if (message.type === 'ANSWER') peer.friend = message.payload.talk ?? 1
          if (host && message.type === 'OFFER' && message.payload.talk) expected.set(message.src, Date.now())
          this._handleMessage(message)
        },
        lost: noWay,
        found: opened,
        sure, taken: () => peer.emit('taken'),
      })
    }
  }
  try {
    inner = new Walker(id, { secure: true, debug: 0, config: { iceServers } })
    inner.on('open', opened)
    inner.on('call', call => call.close())
    inner.on('error', err => {
      if (peer.destroyed) return
      if (err.type === 'browser-incompatible') {
        mayBeDirect = false
        relayStatus()
      } else if (err.type === 'unavailable-id' || (err.type === 'peer-unavailable' && ![...links.values()].some(l => l.open))) peer.emit('error', err)
    })
    inner.on('close', () => { inner = null })
    if (host) inner.on('connection', conn => {
      if (conn.metadata?.talk) return overDirect(conn, newcomer(conn))
      // An older page. It only knows direct links.
      conn.old = true
      conn.way = 'direct'
      const late = setTimeout(() => !conn.open && !peer.destroyed && peer.emit('old'), 13000 / speed)
      conn.on('open', () => clearTimeout(late))
      peer.emit('connection', conn)
    })
  } catch {
    mayBeDirect = false
  }
  function newcomer(conn) {
    const road = directRoad(conn)
    const late = setTimeout(() => !conn.open && conn.close(), 15000 / speed)
    conn.on('open', () => clearTimeout(late))
    conn.on('close', () => {
      const link = links.get(road.link)
      if (link?.road === road) link.travel(null)
    })
    return road
  }
  // Without WebRTC the servers are all there is.
  const deafen = line.listen(id, {
    got,
    ready(server) {
      if (host) {
        prepare(server, all, { visit })
        claim(server)
      }
      // What was said while it was away went nowhere.
      for (const link of links.values()) {
        if (link.road?.server === server) link.resend()
        // It may be another network now, without the VPN that was in the way.
        if (!link.attempt) link.directAt = Math.min(link.directAt, Date.now() + 1500 / speed)
      }
      relayStatus()
    },
    lost: relayStatus,
  })
  // Sealing takes a moment that a closing page does not have.
  async function prepare(server, to, about) {
    const say = {}
    for (const w of ['bye', 'wait']) say[w] = await server.prepare(to, { type: 'PLAY', c: 'word', w, ...about })
    farewells.set(server, say)
  }
  let troubled = false, woke = 0, ticked = Date.now(), renewals = 0, renewedAt = 0
  function tick() {
    if (peer.destroyed) return
    const now = Date.now(), frozen = now - ticked - 700 / speed
    ticked = now
    // This page itself stood still, as it does while somebody new is drawn for
    // the first time. What arrived meanwhile is about to be read.
    if (frozen > 0 && !globalThis.document?.hidden) {
      woke = now
      for (const link of links.values()) {
        link.heard = Math.min(now, link.heard + frozen)
        if (link.begun) link.begun += frozen
        if (link.attempt) link.attempt.until += frozen
      }
    }
    let trouble = false, unheard = false
    for (const link of [...links.values()]) {
      link.tick(now)
      if (!host) seek(link, now)
      if (!link.old && !link.closed && (now - link.heard) * speed > 2500 && (host || link.open || now - link.begun > 2500 / speed)) trouble = true
      if (host ? !link.old && (now - link.heard) * speed > 7000 : link.asking && (now - link.asking) * speed > 2500) unheard = true
    }
    for (const [src, at] of expected) {
      if ((now - at) * speed > 20000 || [...links.values()].some(l => l.src === src && !l.silent)) expected.delete(src)
      else if ((now - at) * speed > 3500) unheard = true
    }
    // Somebody should be there. Perhaps the servers no longer bring us
    // anything, which only a new connection shows. Less and less often, since
    // most of the time the friend is simply gone.
    if (!unheard) renewals = 0
    else if (!renewals || (now - renewedAt) * speed > 5000 * 2 ** renewals) {
      renewals++
      renewedAt = now
      // One that still brings a friend's words is fine.
      for (const s of line.list) if (![...links.values()].some(l => !l.silent && l.road?.server === s)) s.renew()
    }
    if (trouble) line.check()
    if (trouble !== troubled || trouble) line.press(troubled = trouble)
  }
  const timer = setInterval(tick, 200 / speed)
  // A phone changed from Wi-Fi to mobile data, or a VPN was switched.
  // Chrome also tells every new guess of the speed, which is no reason to call.
  const network = globalThis.navigator?.connection
  let kind = network?.type
  function changed({ type }) {
    const moved = type === 'online' || network.type !== kind
    kind = network?.type
    line.check()
    line.press(true)
    troubled = true
    for (const link of links.values()) {
      link.road?.ask(link)
      if (!moved) continue
      if (!link.attempt) link.directAt = Date.now() + 1500 / speed
      link.tries = 0
    }
  }
  const watched = [[globalThis.window, 'online'], [network, 'change']].filter(([target]) => target?.addEventListener)
  for (const [target, name] of watched) target.addEventListener(name, changed)
  return Object.assign(peer, {
    connect,
    reconnect: () => line.press(true),
    // `word` is said to everybody who listens to a server, even while the page
    // is closing and nothing can be sealed any more.
    farewell(word) {
      for (const server of new Set([...links.values()].map(l => l.road?.server))) farewells.get(server)?.[word]()
      // A direct guest stops listening to the group after 30 seconds. Even
      // when their current road is stuck they still hear private messages.
      // Only back up an explicit end, never race a handover or a refresh.
      if (!host || word !== 'bye' || peer.leaving) return
      for (const link of links.values()) {
        if (!link.open || !link.src) continue
        for (const server of line.list) {
          if (!server.open) continue
          const send = link.goodbyes.get(server)
          if (send) send()
          else server.send(link.src, goodbye)
        }
      }
    },
    destroy() {
      if (peer.destroyed) return
      peer.destroyed = true
      peer.open = false
      clearInterval(timer)
      for (const [target, name] of watched) target.removeEventListener(name, changed)
      for (const link of [...links.values()]) link.close()
      deafen()
      stopHearing?.()
      line.close()
      inner?.destroy()
      peer.emit('close')
    },
    get inner() { return inner },
    line,
  })
}
