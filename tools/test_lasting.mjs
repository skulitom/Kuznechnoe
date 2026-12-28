import { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { internet, stopwatch, until, wait } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'
import { Emitter, LastingLink } from '../src/lastingLink.js'
import { walkPeer } from '../src/walkPeer.js'

const speed = 12, secret = '0123456789abcdef'.repeat(2), pass = { id: 'kuz1-' + 'ab'.repeat(16), key: secret }
// Time runs twelve times faster here, on a clock that a busy computer does not
// disturb. tools/test_network.py checks the real limits.
const { test, stand } = ownTime()
function within(took, limit) {
  const ms = took() * speed
  assert.ok(ms < limit, 'took ' + ms)
}
// A test that fails never gets to its last line, and one page or timer left
// open would keep the whole run from ending.
const opened = new Set()
afterEach(() => {
  for (const close of opened) close()
  opened.clear()
})
function every(ms, then) {
  const timer = setInterval(then, ms)
  opened.add(() => clearInterval(timer))
  return timer
}
// After 2.8 seconds of silence a road is given up. The guest looks every fifth
// of a second, and then has to ask on another one and be answered.
const silence = 3300
let number = 0
function end(net, name, { host = false, id = host ? pass.id : 'guest-' + ++number, page = 'one' } = {}) {
  const { Peer, Socket } = net.on(name)
  const e = { name, links: [], errors: [], peer: walkPeer(Peer, id, pass, { Socket, page, speed }) }
  opened.add(() => e.peer.destroy())
  const keep = link => {
    e.links.push(link)
    link.news = []
    link.ways = []
    link.on('data', text => link.news.push(text))
    link.on('way', way => link.ways.push(way))
    return link
  }
  e.peer.on('connection', keep)
  e.peer.on('error', err => e.errors.push(err.type))
  e.dial = (meta = { me: name.padEnd(32, '0'), slot: 0 }) => e.link = keep(e.peer.connect(pass.id, { metadata: meta }))
  return e
}
async function pair(net, { strict = [], banned = [] } = {}) {
  for (const name of strict) net.strict.add(name)
  for (const name of banned) net.banned.add(name)
  const host = end(net, 'host', { host: true }), guest = end(net, 'guest')
  await until(() => host.peer.open && guest.peer.open)
  guest.dial()
  await until(() => guest.link.open && host.links.length)
  return { host, guest, a: host.links[0], b: guest.link, stop() { guest.peer.destroy(); host.peer.destroy() } }
}
// Both talk all the time, and everything must arrive once and in order.
function chatter(a, b) {
  let n = 0
  const timer = every(5, () => {
    n++
    a.send('host ' + n)
    b.send('guest ' + n)
  })
  return {
    async settle(ms = 5000) {
      clearInterval(timer)
      await until(() => b.news.filter(t => t.startsWith('host')).length >= n && a.news.filter(t => t.startsWith('guest')).length >= n, ms)
      await wait(60)
      for (const [link, who] of [[b, 'host '], [a, 'guest ']]) assert.deepEqual(link.news.filter(t => t.startsWith(who)), Array.from({ length: n }, (_, i) => who + (i + 1)))
      return n
    },
  }
}

test('a direct link is used when there is one, and nothing is played through a server', async () => {
  const net = internet(), { a, b, stop } = await pair(net)
  assert.deepEqual([a.way, b.way], ['direct', 'direct'])
  // On a busy computer the servers may only get ready now, or have been asked as well.
  const passed = () => net.hive.overheard.length + net.emqx.overheard.length
  let before
  do {
    before = passed()
    await wait(100)
  } while (passed() !== before)
  const talk = chatter(a, b)
  await wait(400)
  assert.ok(await talk.settle() > 15)
  assert.equal(passed(), before)
  stop()
})

for (const [what, strict] of [['the host', ['host']], ['the guest', ['guest']], ['either', ['host', 'guest']]]) for (const banned of [[], ['host', 'guest']]) {
  test(`play goes through a server when ${what} can have no direct link${banned.length ? ' and PeerJS turns them away' : ''}`, async () => {
    const net = internet(), took = stopwatch()
    const { a, b, stop } = await pair(net, { strict, banned })
    within(took, 10000)
    assert.deepEqual([a.way, b.way], ['server', 'server'])
    const talk = chatter(a, b)
    await wait(300)
    await talk.settle()
    // The faster server does it alone.
    assert.ok(net.hive.overheard.length > 8, 'HiveMQ passed on ' + net.hive.overheard.length)
    assert.ok(net.emqx.overheard.length < 12, 'EMQX is left alone: ' + net.emqx.overheard.length)
    stop()
  })
}

for (const online of [true, false]) test(`a late WebRTC check recognises ${online ? 'available' : 'offline'} relays`, async () => {
  const net = internet()
  if (!online) {
    net.hive.fail()
    net.emqx.fail()
  }
  const { Socket } = net.on('host')
  class Unsupported extends Emitter {
    destroy() { this.emit('close') }
  }
  const host = walkPeer(Unsupported, pass.id, pass, { Socket, speed })
  opened.add(() => host.destroy())
  const events = []
  host.on('open', () => events.push('open'))
  host.on('error', err => events.push(err.type))
  await until(() => host.line.list.every(s => online ? s.open : s.down))
  assert.deepEqual(events, [])
  // PeerJS reports incompatibility on a timer, possibly after both sockets answered.
  host.inner.emit('error', { type: 'browser-incompatible' })
  host.inner.destroy()
  assert.deepEqual(events, [online ? 'open' : 'network'])
})

test('steps go past everything that waits for a lost packet, and need not arrive themselves', async () => {
  const net = internet(), { a, b, stop } = await pair(net)
  await until(() => a.hurry('{"n":0}') && b.hurry('{"n":0}'))
  await until(() => a.news.length && b.news.length)
  a.news.length = 0
  net.stuck = true
  net.lost = text => text === '{"n":2}'
  b.send('take 5')
  for (const n of [1, 2, 3]) assert.equal(b.hurry(`{"n":${n}}`), true)
  await wait(20)
  assert.deepEqual(a.news, ['{"n":1}', '{"n":3}'])
  net.stuck = false
  net.flow()
  await until(() => a.news.length > 2)
  assert.deepEqual(a.news.slice(2), ['take 5'])
  // They also show that the friend is still there, so nobody asks.
  await wait(1000 / speed)
  const said = []
  for (const wire of net.wires) wire.send = text => said.push(text)
  for (const end = Date.now() + 8000 / speed; Date.now() < end; await wait(5)) for (const link of [a, b]) link.hurry('{"n":4}')
  assert.deepEqual([a.way, b.way, said], ['direct', 'direct', []])
  stop()
})

for (const old of ['host', 'guest']) test(`steps go with everything else when the page of the ${old} is an older one`, async () => {
  const net = internet()
  net.older.add(old)
  const { a, b, stop } = await pair(net)
  await wait(1500 / speed)
  assert.deepEqual([a.hurry('{}'), b.hurry('{}')], [false, false])
  const talk = chatter(a, b)
  await wait(100)
  await talk.settle()
  stop()
})

test('steps go with everything else through a server', async () => {
  const net = internet(), { a, b, stop } = await pair(net, { strict: ['host'] })
  assert.deepEqual([a.hurry('{}'), b.hurry('{}')], [false, false])
  stop()
  assert.equal(a.hurry('{}'), false)
})

for (const [what, strict, older] of [['directly', [], false], ['through a server', ['host'], false], ['to an older page', [], true]]) test(`what a guest says before the greeting is answered goes along with it ${what}, and arrives once`, async () => {
  const net = internet(), host = end(net, 'host', { host: true }), guest = end(net, 'guest')
  for (const name of strict) net.strict.add(name)
  await until(() => host.peer.open && guest.peer.open)
  const link = guest.dial(), said = [], known = []
  link.send('join')
  host.peer.on('connection', l => l.on('data', () => known.push(link.open)))
  if (!strict.length) await until(() => net.wires.size)
  for (const wire of net.wires) {
    const send = wire.send.bind(wire)
    wire.send = text => {
      const { m, ...rest } = JSON.parse(text)
      said.push(rest.c ?? 'play', ...m ?? [])
      send(older ? JSON.stringify(rest.c ? rest : { ...rest, m }) : text)
    }
  }
  await until(() => host.links[0]?.news.length)
  if (!strict.length) assert.deepEqual(said.slice(0, 2), ['hello', 'join'])
  assert.deepEqual(known, [older], 'the host has it before the guest hears from them')
  host.links[0].send('welcome')
  await until(() => link.news.length)
  await wait(2500 / speed)
  assert.deepEqual([host.links[0].news, link.news], [['join'], ['welcome']])
  guest.peer.destroy()
  host.peer.destroy()
})

for (const [what, strict] of [['directly', []], ['through a server', ['host']]]) test(`a guest who gives up before the answer has come does not stay with the host, ${what}`, async () => {
  const net = internet(), host = end(net, 'host', { host: true }), guest = end(net, 'guest')
  for (const name of strict) net.strict.add(name)
  await until(() => host.peer.open && guest.peer.open)
  host.peer.on('connection', link => link.on('data', () => guest.peer.destroy()))
  const link = guest.dial()
  link.send('join')
  await until(() => host.links[0]?.closed)
  assert.deepEqual([host.links[0].news, link.visit], [['join'], undefined])
  host.peer.destroy()
})

test('an answer that overtakes the greeting on a server is not lost', async () => {
  const net = internet()
  // What is meant for the guest alone takes longer than what the whole group gets.
  let late = 0
  for (const { Socket, topics } of [net.hive, net.emqx]) {
    const { receive } = Socket.prototype
    Socket.prototype.receive = function (bytes) {
      const [own] = this.who === 'guest' && bytes[0] === 0x30 && [...topics].find(([, list]) => list.includes(this)) || []
      if (!own || !new TextDecoder().decode(bytes).includes(own)) return receive.call(this, bytes)
      late++
      setTimeout(() => receive.call(this, bytes), 20)
    }
  }
  net.strict.add('host')
  const host = end(net, 'host', { host: true }), guest = end(net, 'guest'), known = []
  host.peer.on('connection', link => link.on('data', () => ['welcome', 'pose'].forEach(text => link.send(text))))
  await until(() => host.peer.open && guest.peer.open)
  const link = guest.dial()
  link.on('data', () => known.push(link.open))
  link.send('join')
  await until(() => host.links.length)
  const took = stopwatch()
  await until(() => link.news.length > 1)
  // Nobody has to say it again, which would take 1.5 seconds.
  within(took, 700)
  guest.peer.destroy()
  host.peer.destroy()
  assert.ok(late)
  assert.deepEqual([link.news, known], [['welcome', 'pose'], [true, true]])
})

test('only the host a guest has chosen can end their link', async () => {
  const net = internet(), { host, a, b, stop } = await pair(net, { strict: ['host'] })
  // Whoever led this walk before has slept meanwhile, and answers to the same links.
  const say = more => host.peer.line.list.forEach(s => s.send(a.src, { type: 'PLAY', k: b.id, ...more }))
  say({ c: 'end', visit: 'long ago' })
  say({ c: 'hi', visit: 'long ago', a: 0 })
  await wait(60)
  a.send('still here')
  await until(() => b.news.includes('still here'))
  assert.ok(!b.closed)
  // Older pages do not say who they are.
  say({ c: 'end' })
  await until(() => b.closed)
  stop()
})

test('nobody listening on a server learns what is said', async () => {
  const net = internet(), { a, b, stop } = await pair(net, { strict: ['host'] })
  a.send('sekret pose')
  b.send('sekret wave')
  await until(() => a.news.length && b.news.length)
  const all = net.hive.overheard.map(m => m.topic + new TextDecoder('latin1').decode(m.bytes)).join()
  for (const word of ['sekret', secret, 'PLAY', 'hello', pass.id, 'guest']) assert.ok(!all.includes(word), word)
  stop()
})

test('play moves to a server when the direct link falls silent, and back when it works again', async () => {
  const net = internet(), { a, b, stop } = await pair(net)
  const talk = chatter(a, b)
  await wait(150)
  // As when a VPN is switched on: nothing is closed, it only stops arriving.
  net.strict.add('host')
  const took = stopwatch()
  await until(() => a.way === 'server' && b.way === 'server')
  within(took, silence)
  await wait(150)
  net.strict.delete('host')
  await until(() => a.way === 'direct' && b.way === 'direct', 9000)
  await wait(150)
  await talk.settle()
  assert.ok(a.open && b.open)
  stop()
})

test('play moves to a direct link that only becomes possible later', async () => {
  const net = internet(), { a, b, stop } = await pair(net, { strict: ['host'] })
  const talk = chatter(a, b)
  // Several tries have come to nothing by now.
  await wait(30000 / speed)
  assert.ok(net.calls > 1, net.calls + ' tries')
  net.strict.delete('host')
  await until(() => a.way === 'direct' && b.way === 'direct', 80000 / speed)
  await talk.settle()
  stop()
})

test('a direct link that closes hands over at once', async () => {
  const net = internet(), { a, b, stop } = await pair(net)
  const talk = chatter(a, b)
  await wait(100)
  net.strict.add('guest')
  const took = stopwatch()
  for (const wire of [...net.wires]) wire.close()
  await until(() => a.way === 'server' && b.way === 'server')
  within(took, 4000)
  await talk.settle()
  stop()
})

for (const how of ['closes', 'falls silent']) test(`play moves to the other server when the one in use ${how}, and returns later`, async () => {
  const net = internet(), { a, b, stop } = await pair(net, { strict: ['guest'], banned: ['guest', 'host'] })
  const talk = chatter(a, b)
  await wait(150)
  const before = net.emqx.overheard.length, took = stopwatch()
  if (how === 'closes') net.hive.fail()
  else net.hive.deaf = true
  await until(() => net.emqx.overheard.length > before + 6 && b.way === 'server' && b.road?.server.name === 'broker.emqx.io')
  within(took, how === 'closes' ? 1000 : silence)
  await wait(200)
  net.hive.down = net.hive.deaf = false
  await until(() => b.road?.server.name === 'broker.hivemq.com' && a.road.server.name === 'broker.hivemq.com', 9000)
  await talk.settle()
  stop()
})

test('a server that takes long to let somebody in is waited for, not started over', async () => {
  // Two of HiveMQ's four machines took 11 to 17 s in a bad hour.
  for (const queue of [11000, 17000]) {
    const net = internet(), took = stopwatch()
    net.emqx.fail()
    net.hive.queue = queue / speed
    const { a, b, stop } = await pair(net, { strict: ['guest'], banned: ['guest', 'host'] })
    // Both have to queue, one after the other at worst.
    within(took, 2 * queue + 4000)
    assert.equal(b.way, 'server')
    assert.ok(net.hive.opened <= 10, 'without storming it: ' + net.hive.opened)
    const talk = chatter(a, b)
    await wait(100)
    await talk.settle()
    assert.equal(net.hive.sockets.size, 2, 'one connection each in the end')
    stop()
  }
})

test('a guest who got to the host through PeerJS still waits for a slow server', async () => {
  // PeerJS brings them together, but only a server can carry the play.
  const net = internet()
  net.emqx.fail()
  net.strict.add('guest')
  const host = end(net, 'host', { host: true })
  await until(() => host.peer.open && host.peer.line.list[0].open)
  net.hive.queue = 16000 / speed
  const guest = end(net, 'guest'), took = stopwatch()
  await until(() => guest.peer.open)
  guest.dial()
  await until(() => guest.link.open || guest.link.closed, 9000)
  assert.ok(guest.link.open, 'given up: ' + guest.link.why)
  within(took, 20000)
  assert.equal(guest.link.way, 'server')
  guest.peer.destroy()
  host.peer.destroy()
})

// Seen on EMQX: the connection answers, but nothing comes through it.
for (const who of ['host', 'guest']) {
  test(`a guest gets in although the server passes nothing on for the ${who}`, async () => {
    const net = internet()
    net.hive.fail()
    net.strict.add('guest')
    const host = end(net, 'host', { host: true }), guest = end(net, 'guest'), emqx = e => e.peer.line.list[1]
    await until(() => [host, guest].every(e => e.peer.open && emqx(e).open))
    for (const s of net.emqx.sockets) if (s.who === who) s.numb = true
    const took = stopwatch()
    guest.dial()
    await until(() => guest.link.open || guest.link.closed, 9000)
    assert.ok(guest.link.open, 'given up: ' + guest.link.why)
    within(took, 10000)
    assert.equal(guest.link.way, 'server')
    guest.peer.destroy()
    host.peer.destroy()
  })
  test(`the walk goes on after the only server stops passing things on for the ${who}`, async () => {
    const net = internet()
    net.hive.fail()
    const { a, b, stop } = await pair(net, { strict: ['guest'] }), talk = chatter(a, b)
    await wait(100)
    for (const s of net.emqx.sockets) if (s.who === who) s.numb = true
    await until(() => a.way === 'searching' && b.way === 'searching')
    const took = stopwatch()
    await until(() => a.way === 'server' && b.way === 'server', 9000)
    within(took, 10000)
    await talk.settle()
    stop()
  })
}

test('a friend who is gone does not make anybody connect again and again', async () => {
  const net = internet(), { b, stop } = await pair(net, { strict: ['guest'] })
  await wait(100)
  net.offline.add('guest')
  const before = net.hive.opened + net.emqx.opened
  await wait(40000 / speed)
  // The guest's own attempts count here as well, every second or so.
  const again = [...net.hive.sockets, ...net.emqx.sockets].filter(s => s.who === 'host').length
  assert.equal(again, 2, 'the host has one connection to each server')
  assert.ok(net.renewed('host') <= 10, 'the host connected again ' + net.renewed('host') + ' times')
  assert.ok(net.hive.opened + net.emqx.opened > before)
  assert.ok(!b.open || b.way === 'searching')
  stop()
})

test('one friend who is gone does not disturb the server the others play through', async () => {
  const net = internet()
  for (const name of ['one', 'two']) net.strict.add(name)
  const host = end(net, 'host', { host: true }), one = end(net, 'one'), two = end(net, 'two')
  await until(() => [host, one, two].every(e => e.peer.open))
  one.dial()
  two.dial()
  await until(() => host.links.length === 2 && one.link.way === 'server' && two.link.way === 'server')
  const mine = [...net.hive.sockets].find(s => s.who === 'host')
  net.offline.add('two')
  await wait(30000 / speed)
  assert.ok(net.renewed('host') > 0, 'the other server is asked again')
  assert.ok(net.hive.sockets.has(mine), 'the connection in use stays')
  for (const e of [one, two, host]) e.peer.destroy()
})

test('a direct link that opens but never holds is tried less and less often', async () => {
  const net = internet(), { a, b, stop } = await pair(net), talk = chatter(a, b), tries = [Date.now()]
  const cut = every(1000 / speed, () => { for (const wire of net.wires) if (wire.open) wire.close() })
  while (tries.length < 5) {
    await until(() => net.calls > tries.length, 90000 / speed)
    tries.push(Date.now())
  }
  clearInterval(cut)
  const pauses = tries.slice(1).map((at, i) => (at - tries[i]) * speed / 1000), told = 'seconds between the tries: ' + pauses.join(', ')
  assert.ok(pauses[0] < 8, told)
  assert.ok(pauses.every((pause, i) => !i || pause > 1.4 * pauses[i - 1]), told)
  await talk.settle()
  stop()
})

test('a guest leaves a direct link that died as they moved to it, although the host is still heard on the server', async () => {
  const net = internet(), { a, b, stop } = await pair(net, { strict: ['host'] }), talk = chatter(a, b)
  let took
  // Nothing the guest says on it arrives, so the host does not know of the move and goes on where they were.
  b.on('way', way => {
    if (way !== 'direct' || took) return
    net.strict.add('host')
    took = stopwatch()
    b.send('over here')
  })
  net.strict.delete('host')
  await until(() => took, 80000 / speed)
  await until(() => a.news.includes('over here'))
  within(took, silence)
  assert.deepEqual([a.way, b.way], ['server', 'server'])
  await talk.settle()
  stop()
})

test('whoever is heard again after a hitch is no longer looked for', async () => {
  const net = internet(), { a, b, stop } = await pair(net), timer = every(5, () => a.send('{"x":1}'))
  // By then a direct link needs no server.
  await wait(33000 / speed)
  net.offline.add('host')
  await until(() => b.asking)
  net.offline.delete('host')
  await until(() => !b.asking)
  clearInterval(timer)
  assert.equal(b.way, 'direct')
  stop()
})

test('only another network is a reason to try a direct link again at once', async t => {
  const network = Object.assign(new EventTarget(), { type: 'wifi' }), was = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { value: { connection: network }, configurable: true })
  t.after(() => Object.defineProperty(globalThis, 'navigator', was))
  const net = internet(), { b, stop } = await pair(net, { strict: ['host'] })
  await until(() => b.way === 'server' && b.tries > 1 && !b.attempt)
  const planned = b.directAt
  network.dispatchEvent(new Event('change'))
  assert.equal(b.directAt, planned, 'a new guess of its speed')
  network.type = 'cellular'
  network.dispatchEvent(new Event('change'))
  assert.ok(b.directAt < planned && !b.tries)
  // Desktop browsers do not tell. But their connection breaks and is made anew.
  b.directAt = Date.now() + 60000
  for (const s of [...net.hive.sockets]) if (s.who === 'guest') s.close()
  await until(() => b.directAt < Date.now() + 1000)
  stop()
})

// Two ends of a link, and what they put on the road between them.
function ends() {
  const [a, b] = [0, 1].map(() => Object.assign(new LastingLink('k', {}, 1), { news: [] }))
  for (const link of [a, b]) {
    link.on('data', text => link.news.push(text))
    link.travel({ kind: 'server', wake() {} })
  }
  return { a, b }
}
test('a parcel that got lost is asked for at once, and overtaken steps are not repeated', () => {
  const { a, b } = ends()
  b.hear(a.take())
  a.send('{"x":1}')
  a.send('door 1 1')
  a.send('{"x":2}')
  a.take()
  a.send('{"x":3}')
  a.send('from 2 {"x":9}')
  a.take()
  a.send('{"x":4}')
  b.hear(a.take())
  assert.deepEqual(b.news, [])
  const word = b.take()
  assert.equal(word.again, 1)
  a.hear(word)
  b.hear(a.take())
  assert.deepEqual(b.news, ['{"x":1}', 'door 1 1', '', '', 'from 2 {"x":9}', '{"x":4}'])
  a.hear(b.take())
  assert.equal(a.more, false)
})

test('steps wait while a slow network has not taken the last parcels', async () => {
  const net = internet(), { b, stop } = await pair(net, { strict: ['host'] })
  await until(() => b.way === 'server')
  assert.ok(b.dataChannel.bufferedAmount < 4096)
  for (const socket of net.hive.sockets) socket.bufferedAmount = 9000
  assert.ok(b.dataChannel.bufferedAmount > 4096)
  stop()
})

test('a slow server does not keep anybody from the other one', async () => {
  const net = internet(), took = stopwatch()
  net.hive.queue = 12000 / speed
  const { b, stop } = await pair(net, { strict: ['guest'], banned: ['guest', 'host'] })
  within(took, 6000)
  assert.equal(b.road.server.name, 'broker.emqx.io')
  await until(() => b.road.server.name === 'broker.hivemq.com', 9000)
  stop()
})

for (const who of ['guest', 'host']) for (const [strict, lossy] of [[[], false], [[], true], [['host'], false]]) test(`a ${who} without internet for twenty seconds comes back ${strict.length ? 'through a server' : lossy ? 'to a direct link that lost everything' : 'directly'}`, async () => {
  const net = Object.assign(internet(), { lossy }), { a, b, stop } = await pair(net, { strict })
  const talk = chatter(a, b)
  await wait(100)
  net.offline.add(who)
  await until(() => a.way === 'searching' && b.way === 'searching')
  assert.equal(b.dataChannel.bufferedAmount, Infinity, 'steps wait')
  await wait(20000 / speed)
  net.offline.delete(who)
  const took = stopwatch()
  await until(() => a.way !== 'searching' && b.way !== 'searching', 9000)
  within(took, 15000)
  await talk.settle()
  assert.ok(a.open && b.open)
  stop()
})

for (const [name, off] of [['PeerJS', net => { net.peerjs = false }], ['HiveMQ', net => net.hive.fail()], ['EMQX', net => net.emqx.fail()]]) {
  test(`joining works without ${name}, directly or not`, async () => {
    for (const strict of [[], ['host']]) {
      const net = internet()
      off(net)
      const { a, b, stop } = await pair(net, { strict })
      assert.equal(b.way, strict.length ? 'server' : 'direct')
      a.send('one')
      b.send('two')
      await until(() => a.news.length && b.news.length)
      stop()
    }
  })
}

test('a page that stood still for a while does not think its friends are gone', async () => {
  for (const strict of [[], ['host']]) {
    const net = internet(), { a, b, stop } = await pair(net, { strict })
    const talk = chatter(a, b)
    await wait(150)
    for (const link of [a, b]) link.ways.length = 0
    for (let i = 0; i < 3; i++) {
      stand(12000 / speed)
      await wait(60)
    }
    await talk.settle()
    assert.deepEqual([a.ways, b.ways], [[], []])
    stop()
  }
})

test('nothing is repeated to somebody who cannot hear', async () => {
  const net = internet(), { a, stop } = await pair(net, { strict: ['host'] })
  await wait(100)
  net.offline.add('guest')
  await until(() => a.way === 'searching')
  a.send('wave')
  const before = net.hive.overheard.length
  await wait(20000 / speed)
  // Only a short question every now and then, and on every new connection who leads the walk.
  const said = net.hive.overheard.slice(before).filter(m => m.from.who === 'host')
  assert.ok(said.length < 18 && said.every(m => m.bytes.length < 160), said.map(m => m.bytes.length).join())
  net.offline.delete('guest')
  stop()
})

test('three guests share each parcel from the host, within what EMQX passes on', async () => {
  const net = internet()
  net.hive.fail()
  Object.assign(net.emqx, { limit: 10, second: 1000 / speed })
  net.emqx.delay = 6
  net.strict.add('host')
  const host = end(net, 'host', { host: true }), guests = ['one', 'two', 'three'].map(name => end(net, name))
  await until(() => host.peer.open && guests.every(g => g.peer.open))
  for (const g of guests) g.dial()
  await until(() => host.links.length === 3 && guests.every(g => g.link.open))
  await wait(120)
  const before = net.emqx.overheard.length, start = Date.now()
  const talks = guests.map(g => chatter(host.links.find(l => l.metadata.me === g.link.metadata.me), g.link))
  await wait(700)
  for (const talk of talks) await talk.settle(8000)
  const from = net.emqx.overheard.slice(before).filter(m => m.from.who === 'host').length, seconds = (Date.now() - start) / 1000 * speed
  assert.ok(from / seconds < 10, 'the host sent ' + (from / seconds).toFixed(1) + ' parcels a second')
  assert.ok(net.emqx.dropped < 8, net.emqx.dropped + ' dropped')
  // Everybody tries for a direct link once more while they walk, and play makes room for the calls.
  net.emqx.dropped = 0
  for (const link of [...host.links, ...guests.map(g => g.link)]) link.news.length = 0
  const { calls } = net, more = guests.map(g => chatter(host.links.find(l => l.metadata.me === g.link.metadata.me), g.link))
  for (const g of guests) Object.assign(g.link, { attempt: null, directAt: 0 })
  await wait(300)
  for (const talk of more) await talk.settle(8000)
  assert.ok(net.calls >= calls + 3)
  assert.ok(net.emqx.dropped < 8, net.emqx.dropped + ' dropped beside the calls')
  for (const e of [...guests, host]) e.peer.destroy()
})

test('news after a quiet moment leaves in one parcel for all friends', async () => {
  const net = internet()
  net.strict.add('host')
  const host = end(net, 'host', { host: true }), guests = ['one', 'two', 'three'].map(name => end(net, name))
  await until(() => host.peer.open && guests.every(g => g.peer.open))
  for (const g of guests) g.dial()
  await until(() => host.links.length === 3 && guests.every(g => g.link.open))
  await wait(100)
  const before = net.hive.overheard.length
  for (const link of host.links) link.send('door 1 1')
  await until(() => guests.every(g => g.link.news.includes('door 1 1')))
  const news = net.hive.overheard.slice(before).filter(m => m.from.who === 'host').map(m => m.bytes.length)
  for (const e of [...guests, host]) e.peer.destroy()
  // Two of them take 168 bytes.
  assert.ok(news[0] > 190, news.join())
})

test('only the newest steps wait for a parcel, but never at the cost of what was done between them', async () => {
  const net = internet(), { a, b, stop } = await pair(net, { strict: ['host'] })
  await wait(100)
  a.news.length = 0
  for (let i = 0; i < 6; i++) b.send('{"x":' + i + '}')
  b.send('drop 1')
  for (let i = 6; i < 9; i++) {
    b.send('{"x":' + i + '}')
    b.send('from 2 {"x":' + i + '}')
  }
  await until(() => a.news.includes('from 2 {"x":8}'))
  assert.deepEqual(a.news.slice(-4), ['{"x":5}', 'drop 1', '{"x":8}', 'from 2 {"x":8}'])
  stop()
})

test('a parcel takes along the step that is newest when it leaves, and still waits its turn', async () => {
  const net = internet(), { a, b, stop } = await pair(net, { strict: ['host'] }), left = []
  await wait(100)
  a.news.length = 0
  b.on('leaving', () => {
    left.push(Date.now())
    b.send('{"left":' + left.length + '}')
  })
  const timer = every(2, () => b.send('{"x":1}'))
  await until(() => a.news.length > 8)
  clearInterval(timer)
  assert.ok(a.news.slice(1).every(text => text.includes('left')), a.news.join())
  const { pace } = b.road.server
  // One of them may be late, and the next one on time.
  assert.ok((left.at(-1) - left[1]) / (left.length - 2) > .85 * pace, `${pace}: ${left}`)
  stop()
})

test('leaving is said at once, on every road and from a closing page', async () => {
  for (const strict of [[], ['host']]) for (const who of ['host', 'guest']) {
    const net = internet(), { host, guest, a, b, stop } = await pair(net, { strict })
    await wait(100)
    const [mine, theirs] = who === 'host' ? [host, b] : [guest, a]
    const word = who === 'host' ? 'wait' : 'bye'
    mine.peer.farewell(word)
    if (!strict.length) for (const link of mine.links) link.send(word)
    // Nothing that happens later on this page counts.
    net.offline.add(who)
    if (strict.length) net.offline.delete(who)
    if (!strict.length) net.offline.delete(who)
    await until(() => theirs.news.includes(word))
    stop()
  }
})

test('a host who came back does not know the old link, and says so', async () => {
  const net = internet(), { host, guest, b } = await pair(net, { strict: ['host'] })
  let closed = 0
  b.on('close', () => closed++)
  // The page went away without a word.
  net.offline.add('host')
  host.peer.destroy()
  await wait(100)
  net.offline.delete('host')
  const again = end(net, 'host', { host: true })
  await until(() => closed)
  assert.ok(!b.open)
  guest.dial({ me: 'm'.repeat(32), slot: 2 })
  await until(() => guest.link.open && again.links.length)
  assert.equal(again.links[0].metadata.slot, 2)
  guest.peer.destroy()
  again.peer.destroy()
})

test('nobody there, no server and no road each have their own reason', async () => {
  // Nobody hosts this invite.
  let net = internet(), guest = end(net, 'guest')
  await until(() => guest.peer.open)
  guest.dial()
  await until(() => guest.errors.length)
  assert.deepEqual(guest.errors, ['peer-unavailable'])
  guest.peer.destroy()
  // No server answers this guest at all.
  net = internet()
  net.offline.add('guest')
  net.close()
  guest = end(net, 'guest')
  await until(() => guest.errors.length)
  assert.deepEqual(guest.errors, ['network'])
  guest.peer.destroy()
  // The friend was found through PeerJS, but no road leads there.
  net = internet()
  net.close()
  net.strict.add('host')
  const host = end(net, 'host', { host: true })
  guest = end(net, 'guest')
  await until(() => host.peer.open && guest.peer.open)
  guest.dial()
  let closed = 0
  guest.link.on('close', () => closed++)
  await until(() => closed)
  assert.equal(guest.link.why, 'direct')
  guest.peer.destroy()
  host.peer.destroy()
})

test('both sides know which build of the page the other has', async () => {
  const net = internet(), host = end(net, 'host', { host: true, page: 'new' }), guest = end(net, 'guest', { page: 'older' })
  await until(() => host.peer.open && guest.peer.open)
  guest.dial()
  await until(() => guest.link.open && host.links.length)
  assert.equal(host.links[0].page, 'older')
  assert.equal(guest.link.page, 'new')
  host.peer.destroy()
  guest.peer.destroy()
})
