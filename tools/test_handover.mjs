// The host goes home, and the walk goes on: whole pages with their links and servers, on a small
// internet of their own. tools/test_rejoin.mjs has the rules one by one.
import assert from 'node:assert/strict'
import { describe } from 'node:test'
import { internet, stopwatch, until, wait } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'
import { writeAngel } from '../src/angelPlan.js'
import { angelPlay } from '../src/angels.js'
import { campfirePlay } from '../src/campfire.js'
import { makeFire, writeFire } from '../src/firePlan.js'
import { heavyPlay } from '../src/heavy.js'
import { pocket } from '../src/pocket.js'
import { ropePlay } from '../src/ropes.js'
import { sharedDoors } from '../src/sharedDoors.js'
import { snowmanPlay } from '../src/snowmen.js'
import { writeList } from '../src/snowmanPlan.js'
import { teaPlay } from '../src/teaPlay.js'
import { position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'

const { test } = ownTime()

const player = { surface: () => 10, snowGround: () => 10, climbing: false, onRoof: false }
// What of src/together.js matters here. `calm` is how long this page waits for a lost host.
function page(net, name, x, calm, older = false) {
  const { Peer, Socket } = net.on(name)
  const s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, season: 3, weather: 'clear', fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
  const me = { s, x, seen: new Map(), states: [], bag: 0, doors: sharedDoors(s) }, guest = () => !!me.party && !me.party.schedulesBlasts
  me.fires = campfirePlay({ s, player, bag: pocket(() => {}, null, null), guest, send: text => me.party.tellFire(text), ask: deed => me.party.askFire(deed) })
  me.ropes = ropePlay({ guest, gain: () => me.bag++, send: text => me.party.tellRope(text), ask: deed => me.party.askRope(deed) })
  me.tea = teaPlay({ s, bag: pocket(() => {}, null, null), offBy: () => 1, guest, send: text => me.party.tellTea(text), ask: deed => me.party.askTea(deed) })
  me.heavy = heavyPlay({ s, player, guest })
  me.berries = 0
  me.snow = snowmanPlay({ s, player, guest, slot: () => me.party.slot,
    send: text => me.party.tellHome('snow ' + text), ask: text => me.party.askHome('snow ' + text),
    whole: (id, n) => me.berries >= n, spend: (id, n) => { me.berries -= n }, give: (id, n) => { me.berries += n } })
  me.angels = angelPlay({ s, player, guest, send: text => me.party.tellAngel(text), ask: text => me.party.askAngel(text) })
  me.party = walkParty({
    calm, makePeer(id, pass, lead) {
      const peer = walkPeer(Peer, id, pass, { Socket, ...lead })
      if (older) {
        const connect = peer.connect.bind(peer)
        peer.connect = (to, options) => {
          delete options.metadata.deedReceipts
          delete options.metadata.snowReceipts
          return connect(to, options)
        }
      }
      return peer
    }, clock: Date.now, sample: () => position(s, player),
    receive: (p, first, slot) => me.seen.set(slot, p), removed: slot => me.seen.delete(slot),
    changed(state, code) {
      me.states.push(state)
      me.code = code ?? me.code
      if (!['connected', 'returning', 'waiting'].includes(state)) me.seen.clear()
    },
    onFire: (text, pose, slot, tell) => pose ? me.fires.requested(text, pose, tell) : me.fires.receive(text), fireNews: () => me.fires.news(),
    onRope: (text, pose, slot, tell) => pose ? me.ropes.requested(text, pose, tell) : me.ropes.receive(text), ropeNews: () => me.ropes.news(),
    onTea: (text, pose, slot) => pose ? me.tea.requested(text, pose, slot) : me.tea.match(text), teaNow: () => me.tea.row(),
    onHome: (text, pose, slot, tell) => pose ? me.snow.requested(text.slice(5), pose, slot, tell) : me.snow.match(text.slice(5)),
    homeNow: () => ['snow ' + me.snow.row()],
    onHeavy: text => me.heavy.match(text), heavyNow: () => me.heavy.row(),
    onAngel: (text, pose) => pose ? me.angels.requested(text, pose) : me.angels.receive(text), angelNews: () => me.angels.news(),
    onDoor: (i, way) => me.doors.turn(i, way), onDoors: (row, first) => me.doors.match(row, first), doorsNow: () => me.doors.row(),
    onHeir: (next, left, mine) => {
      me.news = [next, left, mine]
      if (mine) for (const kept of [me.fires, me.ropes, me.angels, me.snow]) kept.adopt()
    },
  })
  me.town = () => ({
    fires: Array.from(me.fires.fires.values(), f => [f.id, Math.round(f.wood), f.lit]).filter(f => f[1]).sort((a, b) => a[0] - b[0]),
    angels: me.angels.list.map(writeAngel).sort(), ropes: me.ropes.ropes, doors: me.doors.row(), tea: me.tea.row(), heavy: me.heavy.row(), things: Array.from(me.party.drops.values(), i => [i.k, i.x, i.by]).sort((a, b) => a[1] - b[1]),
  })
  return me
}
const numbers = p => [...p.seen.keys()].sort()

test('a relay delivers a new fire with its payment even when the guest immediately takes over', async () => {
  const net = internet(), host = page(net, 'one', 500), guest = page(net, 'two', 501)
  net.strict.add('one')
  net.strict.add('two')
  try {
    host.party.start()
    await until(() => host.code)
    guest.party.start(host.code)
    await until(() => host.seen.size && guest.seen.size)
    const receive = guest.fires.receive, messages = []
    guest.fires.receive = text => {
      if (text !== 'all') messages.push(text)
      return receive(text)
    }
    guest.s.sticks = 1
    assert.equal(guest.fires.use({ act: 'lay', x: 502, z: 0 }).act, 'lay')
    await until(() => guest.town().fires.length)
    assert.equal(messages.length, 1)
    assert.match(messages[0], /^yes /)
    host.party.handOver()
    await until(() => guest.news?.[2] && guest.party.lead === guest.party.slot, 9000)
    assert.deepEqual(guest.news, [1, 0, true])
    assert.equal(guest.s.sticks, 0)
    assert.deepEqual(guest.town().fires, [[100, 1, false]])
  } finally {
    host.party.leave()
    guest.party.leave()
    net.close()
  }
})

for (const relay of [false, true]) test('only one guest can take or pay for a snowman’s eyes ' + (relay ? 'through the relay' : 'over direct links'), async () => {
  const net = internet(), names = ['one', 'two', 'three', 'four']
  if (relay) names.forEach(name => net.strict.add(name))
  const pages = names.map((name, index) => page(net, name, index, undefined, index === 3))
  const [host, a, b, old] = pages
  const replies = [[], [], []]
  for (const [i, p] of [a, b, old].entries()) {
    const match = p.snow.match
    p.snow.match = text => {
      if (/^(yes |no$)/.test(text)) replies[i].push(text.split(' ')[0])
      return match(text)
    }
  }
  const bare = { act: 'bare', id: 1, part: 'eyes', kind: 1 }
  const wear = { ...bare, act: 'wear', item: 'blueberries' }
  try {
    host.snow.match(writeList([{ id: 1, x: 1, z: 0, yaw: 0, balls: [.4, .3], by: [-1, -1],
      tip: 0, arms: 0, nose: 0, eyes: 1, buttons: 0, hat: 0 }]))
    host.party.start()
    await until(() => host.code)
    for (const p of [a, b, old]) p.party.start(host.code)
    await until(() => pages.every(p => p.snow.list[0]?.eyes === 1))
    for (const p of [a, b]) assert.equal(p.snow.use(bare), 'bare')
    await until(() => replies[0].length && replies[1].length && pages.every(p => !p.snow.list[0].eyes))
    assert.deepEqual([a.berries, b.berries].sort(), [0, 2])
    assert.deepEqual(replies.flat().sort(), ['no', 'yes'])
    a.berries = b.berries = 2
    for (const p of [a, b]) assert.equal(p.snow.use(wear), 'wear')
    await until(() => replies[0].length === 2 && replies[1].length === 2 && pages.every(p => p.snow.list[0].eyes === 1))
    assert.deepEqual([a.berries, b.berries].sort(), [0, 2])
    assert.deepEqual(replies[2], [], 'the old guest sees only ordinary snow updates')
    assert.equal(old.snow.use(bare), 'bare')
    await until(() => old.berries === 2 && pages.every(p => !p.snow.list[0].eyes))
    assert.deepEqual(replies[2], [])
  } finally {
    pages.forEach(p => p.party.leave())
    net.close()
  }
})

test('every delivered rope update leaves the next host with one rope across cliff and bag', async () => {
  const net = internet(), host = page(net, 'one', 0), guest = page(net, 'two', 1), old = page(net, 'three', 2, undefined, true)
  const pages = [host, guest, old]
  const handovers = [], older = []
  for (const p of [guest, old]) {
    const receive = p.ropes.receive
    p.ropes.receive = text => {
      receive(text)
      if (p === old) older.push(text)
      else if (text !== 'all') handovers.push([p.bag, p.ropes.ropes.length])
    }
  }
  try {
    host.party.start()
    await until(() => host.code)
    guest.party.start(host.code)
    old.party.start(host.code)
    await until(() => pages.every(p => p.seen.size === 2))
    const here = { x: 1, y: 10, z: 1 }
    for (const p of [guest, old]) {
      p.bag = 1
      assert.ok(p.ropes.use({ ...here, y: 11, yaw: 0, length: 9 }, here))
      p.bag--
      await until(() => pages.every(player => player.ropes.ropes.length === 1))
      assert.ok(p.ropes.use({ id: p.ropes.ropes[0].id }, here))
      await until(() => pages.every(player => !player.ropes.ropes.length) && p.bag === 1)
      if (p === guest) {
        assert.deepEqual(handovers, [[0, 1], [1, 0]])
        assert.ok(!older.includes('yes'), 'bystanders never receive a receipt')
        older.length = 0
      } else {
        assert.deepEqual(older.slice(1), ['yes', 'gone 2', 'yes'])
      }
    }
  } finally {
    pages.forEach(p => p.party.leave())
    net.close()
  }
})

for (const [how, strict] of [['over direct links', []], ['through a server', ['one', 'two', 'three', 'four']]]) test(`the walk goes on when the host leaves, ${how}`, async () => {
  const net = internet(), all = ['one', 'two', 'three', 'four'].map((name, i) => page(net, name, 10 * i)), [one, two, three, four] = all
  strict.forEach(name => net.strict.add(name))
  try {
    one.party.start()
    await until(() => one.code)
    for (const p of [two, three]) p.party.start(one.code)
    await until(() => [one, two, three].every(p => p.seen.size === 2), 9000)
    // A town with something in it.
    const fire = makeFire(140, 3, 10, 4)
    Object.assign(fire, { wood: 5, lit: true, heat: 1 })
    one.fires.rekindle([writeFire(fire)])
    one.party.tellFire(writeFire(fire))
    assert.ok(one.ropes.use({ x: 1, y: 11, z: 1, yaw: 0, length: 9 }, one.s ? { x: 1, y: 10, z: 1 } : null))
    one.doors.turn(3, 1)
    one.party.turnDoor(3, 1)
    // Four glasses left in the pot, one on the table, and the log and the car are not where they were.
    const poured = '- 4 02000', moved = '650.1 -140.2 0.3 0 2'
    one.tea.match(poured)
    one.party.tellTea(one.tea.row())
    one.heavy.match(moved)
    // Somebody else has lain in the snow.
    const lain = ['11 0.5 2 9 9 1', '21.5 0.5 1 20 20 4']
    assert.ok(two.party.askAngel(lain[0]) && three.party.askAngel(lain[1]))
    const number = Object.fromEntries([one, two, three].map((p, i) => [i, p.party.slot]))
    three.party.toss({ k: 'sticks', x: 22, y: 10, z: 1, a: 0, s: 7 })
    two.party.toss({ k: 'leaves', x: 12, y: 10, z: 1, a: 0, s: 8 })
    await until(() => [two, three].every(p => p.town().things.length === 2 && p.town().angels.length === 2 && p.town().fires.length && p.town().ropes.length && p.doors.row() === one.doors.row() && p.heavy.row() === moved && p.tea.row() === poured))
    const town = one.town()
    assert.deepEqual([town.fires, town.ropes.length, town.doors[3], town.tea, town.heavy, town.angels], [[[140, 5, true]], 1, '1', poured, moved, lain])

    // Whoever joined second leads now. They may have found their way in either order.
    const heir = [two, three].find(p => p.party.slot === one.party.heir), other = heir === two ? three : two, clock = stopwatch()
    one.party.handOver()
    await until(() => heir.party.leads && other.states.at(-1) === 'connected' && heir.seen.size === 1 && other.town().things.length === 2, 9000)
    const took = clock()
    assert.ok(took < 6000, `they stood there for ${took} ms`)
    assert.deepEqual([heir.news, other.news], [[1, 0, true], [1, 0, false]])
    assert.deepEqual([heir.party.slot, other.party.slot, heir.party.lead, other.party.lead], [1, 2, 1, 1])
    assert.deepEqual([numbers(heir), numbers(other)], [[2], [1]])
    for (const p of [heir, other]) assert.deepEqual(p.town(), town)
    // They all still act on the same town.
    other.s.x = 1
    assert.ok(other.ropes.use({ id: town.ropes[0].id }, { x: 1, y: 10, z: 1 }))
    await until(() => !heir.ropes.ropes.length && !other.ropes.ropes.length)
    // Somebody comes late, by the link that was sent at the beginning.
    four.party.start(one.code)
    await until(() => [four, heir, other].every(p => p.seen.size === 2) && four.party.slot === 0, 9000)
    await until(() => four.town().things.length === 2 && four.town().fires.length === 1 && four.heavy.row() === moved)
    assert.deepEqual({ ...four.town(), ropes: town.ropes }, town)
    assert.deepEqual([numbers(four), numbers(heir), numbers(other)], [[1, 2], [0, 2], [0, 1]])
    assert.deepEqual([one.party.active, one.town().things.length, number[0]], [false, 2, 0])
  } finally {
    all.forEach(p => p.party.leave())
    net.close()
  }
})

test('nobody takes over while the host only refreshes the page', async () => {
  const net = internet(), one = page(net, 'one', 0), two = page(net, 'two', 10)
  let again
  try {
    one.party.start()
    await until(() => one.code)
    two.party.start(one.code)
    await until(() => two.seen.size && one.seen.size)
    const { session } = one.party
    one.party.pause()
    await until(() => two.states.at(-1) === 'returning')
    await wait(2500)
    assert.equal(two.party.session.host, false)
    assert.deepEqual(numbers(two), [0], 'the host still stands where they were')
    again = page(net, 'one', 1)
    again.party.start(session.code, session)
    await until(() => two.states.at(-1) === 'connected' && two.seen.get(0).x === 1, 9000)
    assert.deepEqual([again.party.session.host, two.party.session.host, two.party.slot], [true, false, 1])
  } finally {
    for (const p of [one, two, again]) p?.party.leave()
    net.close()
  }
})

// Both the one who leads by now and everybody else agree on who that is.
const leaders = pages => pages.filter(p => p.party.session?.host)
const together = pages => leaders(pages).length === 1 && new Set(pages.map(p => p.party.lead)).size === 1 && pages.every(p => p.seen.size === pages.length - 1 && p.states.at(-1) === 'connected')
async function walk(net, strict, calms) {
  const all = calms.map((calm, i) => page(net, ['one', 'two', 'three', 'four'][i], 10 * i, calm)), [one] = all
  if (strict) for (let i = 0; i < all.length; i++) net.strict.add(['one', 'two', 'three', 'four'][i])
  one.party.start()
  await until(() => one.code)
  for (const p of all.slice(1)) {
    p.party.start(one.code)
    await until(() => p.seen.size, 9000)
  }
  await until(() => together(all), 9000)
  return all
}

for (const trouble of ['stuck direct channel', 'silent relay', 'missing shared topic']) test(`ending the walk reaches everyone despite a ${trouble}`, async t => {
  const net = internet(), direct = trouble === 'stuck direct channel'
  const [host, ...guests] = await walk(net, !direct, Array(3).fill(5000))
  t.after(() => {
    for (const p of [host, ...guests]) p.party.leave()
    net.close()
  })
  // By now a guest on WebRTC listens only at their own address on the servers.
  await wait(32000)
  assert.ok(together([host, ...guests]))
  if (direct) net.stuck = true
  else if (trouble === 'silent relay') net.hive.deaf = true
  else {
    // Only one guest misses the group announcement. The private end of
    // the connection can still arrive and look like an ordinary disconnect.
    const [topic, listeners] = [...net.hive.topics].find(([, list]) => list.length === 2)
    net.hive.topics.set(topic, listeners.slice(1))
    net.emqx.fail()
  }
  host.party.leave()
  // The host can close the tab immediately, before any more work finishes.
  net.offline.add('one')
  await wait(500)
  for (const p of guests) {
    assert.equal(p.states.at(-1), 'ended')
    assert.equal(p.states.filter(state => state === 'ended').length, 1)
    assert.equal(p.party.active, false)
  }
})

describe('when the host is just gone', () => {
  for (const [how, strict] of [['over direct links', false], ['through a server', true]]) test(`a friend leads on when the host has only closed the tab, ${how}`, async () => {
    const net = internet(), pages = await walk(net, strict, Array(3).fill(2000)), [one, two, three] = pages
    let again
    try {
      one.party.toss({ k: 'sticks', x: 2, y: 10, z: 1, a: 0, s: 7 })
      const fire = writeFire(Object.assign(makeFire(140, 3, 10, 4), { wood: 5, lit: true, heat: 1 }))
      one.fires.rekindle([fire])
      one.party.tellFire(fire)
      await until(() => [two, three].every(p => p.town().things.length && p.town().fires.length))
      const { session } = one.party, town = two.town()
      one.party.pause()
      await until(() => together([two, three]), 12000)
      assert.equal(two.town().things.length, 1)
      await until(() => three.town().things.length)
      assert.deepEqual([two, three].map(p => [p.party.slot, p.party.session.host]), [[1, true], [2, false]])
      assert.deepEqual([two.news, three.news], [[1, 0, true], [1, 0, false]])
      for (const p of [two, three]) assert.deepEqual(p.town(), town)
      // The computer of the first one was only slow.
      again = page(net, 'one', 3, 2000)
      again.party.start(session.code, session)
      await until(() => together([again, two, three]), 12000)
      assert.deepEqual([again, two, three].map(p => [p.party.slot, p.party.session.host]), [[0, false], [1, true], [2, false]])
      assert.deepEqual(again.news, [1, 0, false])
      await until(() => again.town().things.length)
      assert.deepEqual(again.town().things, town.things)
    } finally {
      for (const p of [...pages, again]) p?.party.leave()
      net.close()
    }
  })

  for (const [how, strict] of [['over direct links', false], ['through a server', true]]) test(`a host who was cut off for a while joins the walk that a friend leads by now, ${how}`, async () => {
    const net = internet(), pages = await walk(net, strict, Array(3).fill(2000)), [one, two, three] = pages
    const before = pages.map(p => p.states.length)
    try {
      one.party.toss({ k: 'sticks', x: 2, y: 10, z: 1, a: 0, s: 7 })
      assert.ok(one.ropes.use({ x: 1, y: 11, z: 1, yaw: 0, length: 9 }, { x: 1, y: 10, z: 1 }))
      await until(() => [two, three].every(p => p.town().things.length && p.town().ropes.length))
      net.offline.add('one')
      await until(() => together([two, three]), 20000)
      assert.equal(two.party.session.host, true)
      assert.equal(one.party.session.host, true, 'they cannot know yet')
      net.offline.delete('one')
      net.flow()
      await until(() => together(pages), 25000)
      assert.deepEqual(pages.map(p => [p.party.slot, p.party.session.host]), [[0, false], [1, true], [2, false]])
      assert.deepEqual(one.news, [1, 0, false])
      for (const [i, p] of pages.entries()) for (const word of ['idle', 'ended', 'offline', 'lost', 'expired']) assert.ok(!p.states.slice(before[i]).includes(word), 'nobody left the walk')
      // When the lead comes back to them, their rope hangs there once, and so do things lie.
      two.party.handOver()
      await until(() => together([one, three]) && one.party.session.host, 20000)
      assert.deepEqual([one.ropes.ropes.length, one.bag, one.town().things.length], [1, 0, 1])
      one.party.leave()
      assert.equal(one.town().things.length, 1)
    } finally {
      pages.forEach(p => p.party.leave())
      net.close()
    }
  })

  for (const [how, strict] of [['over direct links', false], ['through a server', true]]) test(`the first host keeps the number even if the third one leads by now, ${how}`, async () => {
    const net = internet(), pages = await walk(net, strict, Array(3).fill(1500)), [one, two, three] = pages, { session } = one.party
    try {
      one.party.pause()
      two.party.pause()
      await until(() => three.party.session.host && three.states.at(-1) === 'waiting', 20000)
      // The page of whoever leads now is a new one and has not heard who else was here.
      const lead = three.party.session
      three.party.pause()
      pages.push(page(net, 'three', 25, 1500), page(net, 'one', 5, 1500))
      const [now, again] = pages.slice(-2)
      now.party.start(lead.code, lead)
      await until(() => now.states.at(-1) === 'waiting', 9000)
      again.party.start(session.code, session)
      await until(() => together([now, again]), 20000)
      assert.deepEqual([now, again].map(p => [p.party.slot, p.party.session.host]), [[2, true], [0, false]])
    } finally {
      pages.forEach(p => p.party.leave())
      net.close()
    }
  })

  test('a guest whose network was gone for a while has missed nothing', async () => {
    const net = internet(), pages = await walk(net, true, Array(3).fill(2000)), [one, two] = pages, before = pages.map(p => p.states.length)
    try {
      const shut = one.doors.row()
      net.offline.add('two')
      for (const { sockets } of [net.hive, net.emqx]) for (const socket of [...sockets]) if (socket.who === 'two') socket.close()
      two.doors.turn(3, 1)
      two.party.turnDoor(3, 1)
      await wait(5000)
      net.offline.delete('two')
      await until(() => pages.every(p => p.doors.row() !== shut), 20000)
      assert.deepEqual(pages.map((p, i) => p.states.slice(before[i])), [[], [], []])
    } finally {
      pages.forEach(p => p.party.leave())
      net.close()
    }
  })

  test('a host who has a friend with them keeps the lead, though somebody took over alone', async () => {
    const net = internet(), pages = await walk(net, false, Array(3).fill(2000)), [one, two, three] = pages, before = two.states.length
    // The first two are at home together, and only the way out is gone.
    const { allows } = net
    net.allows = (a, b) => a !== 'three' && b !== 'three' || allows(a, b)
    try {
      for (const name of ['one', 'two']) net.offline.add(name)
      await until(() => three.party.session.host && three.states.at(-1) === 'waiting', 20000)
      one.party.toss({ k: 'sticks', x: 2, y: 10, z: 1, a: 0, s: 7 })
      net.offline.clear()
      await until(() => together(pages), 25000)
      assert.equal(one.party.session.host, true)
      assert.deepEqual([two.states.slice(before), two.town().things.length], [[], 1])
      await until(() => three.town().things.length)
    } finally {
      pages.forEach(p => p.party.leave())
      net.close()
    }
  })

  for (const [how, strict] of [['over direct links', false], ['through a server', true]]) test(`whoever comes just as the host leaves is let in by the next one, ${how}`, async () => {
    const net = internet(), pages = await walk(net, strict, [2000, 2000]), [one, two] = pages, late = page(net, 'late', 30, 2000)
    if (strict) net.strict.add('late')
    try {
      one.party.handOver()
      late.party.start(one.code)
      await until(() => together([two, late]), 20000)
      assert.deepEqual([late.states.slice(-2), late.party.slot], [['connecting', 'connected'], 0])
    } finally {
      for (const p of [...pages, late]) p.party.leave()
      net.close()
    }
  })

  test('two friends who take over at the same moment agree on one', async () => {
    // The last one has less patience, so that both begin together.
    const net = internet(), pages = await walk(net, true, [2000, 2000, 1650]), [one, two, three] = pages
    // Only the servers are left, which let two pages lead the same walk.
    net.peerjs = false
    try {
      one.party.pause()
      await until(() => together([two, three]), 20000)
      await wait(1500)
      assert.ok(together([two, three]))
      assert.deepEqual([two, three].map(p => p.party.slot), [1, 2])
    } finally {
      pages.forEach(p => p.party.leave())
      net.close()
    }
  })
})
