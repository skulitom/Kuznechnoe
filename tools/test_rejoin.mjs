import { trodden } from '../src/trodden.js'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EventEmitter } from 'node:events'
import { invitation, position, walkParty } from '../src/walkParty.js'
import { keepGroup, lastGroup } from '../src/resume.js'

const player = { surface: () => 10, climbing: false, onRoof: false }
const at = x => position({ x, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0 }, player)

// Pages that find each other by ID, like the real service. Calling somebody
// who is not there gets no answer, and an ID can only be used once.
function network() {
  const peers = new Map()
  return {
    peers, calls: 0,
    // Walkers whose own network is gone.
    out: new Set(),
    join(id, who) {
      const peer = new EventEmitter()
      const links = []
      peer.destroy = () => {
        if (peer.destroyed) return
        peer.destroyed = true
        peer.open = false
        if (peers.get(id) === peer) peers.delete(id)
        for (const c of links) c.close()
        peer.emit('close')
      }
      peer.connect = (to, { metadata, serialization }) => {
        this.calls++
        const ends = [0, 1].map(() => Object.assign(new EventEmitter(), { serialization, metadata, open: false }))
        for (const [i, c] of ends.entries()) {
          const other = c.other = ends[1 - i]
          c.send = data => queueMicrotask(() => !other.dead && other.emit('data', data))
          c.close = () => {
            if (!c.open) return
            c.open = false
            c.emit('close')
            queueMicrotask(() => !other.dead && other.close())
          }
        }
        links.push(ends[0])
        const host = peers.get(to)
        if (host) queueMicrotask(() => {
          if (host.destroyed || peer.destroyed) return
          host.links.push(ends[1])
          host.emit('connection', ends[1])
          for (const c of ends) c.open = true
          for (const c of ends) c.emit('open')
        })
        return ends[0]
      }
      peer.links = links
      queueMicrotask(() => {
        if (peer.destroyed) return
        if (this.out.has(who)) return void (peer.disconnected = true)
        if (peers.has(id)) {
          peer.emit('error', Object.assign(new Error('taken'), { type: 'unavailable-id' }))
          return peer.destroy()
        }
        peers.set(id, peer)
        peer.open = true
        peer.emit('open')
      })
      return peer
    },
  }
}
// `hooks` with a clock make it a page of today. Older ones do not tell the time of their steps.
function walker(net, x, hooks) {
  const w = { states: [], spawns: 0, seen: new Map(), x }
  w.party = walkParty({
    ...hooks,
    makePeer: id => w.peer = net.join(id, w),
    sample: () => at(w.x),
    receive: (p, first, slot) => {
      if (first) w.spawns++
      w.seen.set(slot, p.x)
    },
    removed: slot => w.seen.delete(slot),
    changed(state, code, why) {
      if (state !== 'connected' && state !== w.states.at(-1)) w.seen.clear()
      w.states.push(state)
      w.code = code || w.code
      w.why = why
    },
  })
  return w
}
function clock(t) {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1e6 })
  return async seconds => {
    for (let i = 0; i < seconds * 25; i++) {
      t.mock.timers.tick(40)
      for (let j = 0; j < 6; j++) await null
    }
  }
}
async function group(t, guests, hooks = () => undefined) {
  const net = network(), wait = clock(t)
  const host = walker(net, 0, hooks(0))
  host.party.start()
  await wait(.2)
  const all = [host]
  for (let i = 1; i <= guests; i++) {
    const g = walker(net, i * 10, hooks(i))
    g.party.start(host.code)
    await wait(.3)
    all.push(g)
  }
  t.after(() => all.forEach(w => w.party.leave()))
  return { net, wait, host, all }
}

test('a guest who refreshes comes back with the same number, in the same place', async t => {
  const { net, wait, host, all } = await group(t, 3)
  const [, , second] = all
  assert.deepEqual(all.map(w => w.party.slot), [0, 1, 2, 3])
  assert.deepEqual(all.slice(1).map(w => w.spawns), [1, 1, 1])
  const session = second.party.session
  second.party.pause()
  await wait(.3)
  assert.deepEqual([...host.seen.keys()].sort(), [1, 3])
  const again = walker(net, 77)
  t.after(() => again.party.leave())
  again.party.start(session.code, session)
  assert.equal(again.states.at(-1), 'returning')
  await wait(1)
  assert.equal(again.party.slot, 2)
  assert.equal(again.spawns, 0, 'not moved beside the host')
  assert.equal(host.seen.get(2), 77)
  assert.deepEqual([...again.seen.keys()].sort(), [0, 1, 3])
})

test('a host who refreshes keeps the invite, and everybody finds the way back with their own number', async t => {
  const { net, wait, host, all } = await group(t, 3)
  const session = host.party.session, first = host.code
  host.party.pause()
  await wait(8)
  for (const g of all.slice(1)) assert.equal(g.states.at(-1), 'returning')
  assert.ok(net.calls < 30, 'no more than a knock every two seconds: ' + net.calls)
  const again = walker(net, 5)
  t.after(() => again.party.leave())
  again.party.start(session.code, session)
  await wait(3.5)
  assert.equal(again.code, first)
  assert.deepEqual([...again.seen].sort(), [[1, 10], [2, 20], [3, 30]])
  for (const [i, g] of all.slice(1).entries()) {
    assert.equal(g.party.slot, i + 1)
    assert.equal(g.spawns, 1)
    assert.equal(g.seen.get(0), 5)
  }
  again.party.leave()
  await wait(.2)
  for (const g of all.slice(1)) assert.equal(g.states.at(-1), 'ended')
  const { calls } = net
  await wait(10)
  assert.equal(net.calls, calls, 'nobody knocks after a goodbye')
})

test('friends stop waiting for a host who never returns', async t => {
  const { wait, host, all: [, guest] } = await group(t, 1)
  host.party.pause()
  await wait(80)
  assert.equal(guest.states.at(-1), 'returning')
  await wait(20)
  assert.equal(guest.states.at(-1), 'ended')
  assert.equal(guest.party.active, false)
})

test('two guests reaching for one thing keep one place each until the host answers', async t => {
  const holding = new Set(), got = []
  const { wait, host, all: [, one, two] } = await group(t, 2, i => ({
    onReserve(item) {
      assert.equal(item.k, 'sticks')
      assert.ok(!holding.has(i))
      holding.add(i)
      return () => assert.ok(holding.delete(i))
    },
    onPickup(item) {
      assert.ok(!holding.has(i))
      got.push([i, item.k])
    },
  }))
  host.party.toss({ x: 10, y: 10, z: 0, k: 'sticks', s: 1 })
  await wait(.2)
  two.party.pickUp(1)
  two.party.pickUp(1)
  assert.deepEqual([...holding], [2])
  await wait(.2)
  assert.equal(holding.size, 0, 'out of reach')
  assert.equal(two.party.drops.size, 1)
  two.x = 10
  await wait(.2)
  one.party.pickUp(1)
  two.party.pickUp(1)
  assert.deepEqual([...holding], [1, 2])
  await wait(.2)
  assert.equal(holding.size, 0)
  assert.deepEqual(got, [[1, 'sticks']])
  assert.equal(two.party.drops.size, 0)
})

test('when the host rejects a catch, a later ground pickup is not a catch', async t => {
  const got = []
  const { wait, host, all: [, guest] } = await group(t, 1, () => ({
    onReserve: () => () => {},
    onPickup: item => got.push(item.asked),
  }))
  assert.ok(host.party.toss({ x: 15, y: 10, z: 0, k: 'balloon-blue', r: 1, s: 1,
    legs: [[-7, 1.4, 0, 4, .65, 0, 1.75, 0, -1.65, 0]] }))
  await wait(.2)
  // The request reaches the host after the balloon has settled out of reach.
  host.party.drops.get(1).age = 3
  const item = guest.party.drops.get(1)
  item.asked = .5
  guest.party.pickUp(1)
  await wait(.2)
  assert.equal(item.asked, undefined)
  guest.x = 15
  await wait(.2)
  guest.party.pickUp(1)
  await wait(.2)
  assert.deepEqual(got, [undefined])
})

test('a late pickup stays reserved through a long pause while a silent older host lets go', async t => {
  let held = 0
  const { wait, host, all: [, guest] } = await group(t, 1, i => i ? {
    onReserve() { held++; return () => held-- },
  } : {})
  host.party.toss({ x: 10, y: 10, z: 0, k: 'leaves', s: 1 })
  await wait(.2)
  const link = host.peer.links[0], send = link.send
  let delayed
  link.send = data => data.startsWith('taken ') ? delayed = data : send(data)
  guest.party.pickUp(1)
  await wait(4)
  assert.equal(held, 1)
  send(delayed)
  await wait(.2)
  assert.equal(held, 0)
  guest.party.leave()
  await wait(.2)
  host.peer.on('connection', conn => { delete conn.metadata.pickups })
  guest.party.start(host.code)
  host.party.toss({ x: 25, y: 10, z: 0, k: 'leaves', s: 2 })
  await wait(.5)
  guest.party.pickUp(2)
  await wait(.2)
  assert.equal(held, 1)
  await wait(2)
  assert.equal(held, 0)
  assert.ok(guest.party.drops.has(2))
})

test('unanswered throws, rockets and pickups release their places on a broken link', async t => {
  const held = new Set(), returned = []
  const { wait, host, all: [, guest] } = await group(t, 1, i => i && ({
    onReserve({ k = 'rockets' }) {
      held.add(k)
      return () => assert.ok(held.delete(k))
    },
    onPickup(item) { returned.push(item.k ?? 'rockets') },
    onReturn(item) { returned.push(item.k) },
  }))
  const at = { x: 10, y: 10, z: 0 }
  host.party.toss({ ...at, k: 'leaves', s: 1 })
  await wait(.2)
  guest.party.toss({ ...at, k: 'sticks', s: 2 })
  guest.party.toss({ ...at, y: 90, k: 'cap', s: 3 })
  assert.deepEqual([...held], ['sticks', 'cap'])
  await wait(.2)
  assert.equal(held.size, 0)
  assert.deepEqual(returned, ['cap'])
  guest.peer.links[0].send = () => {}
  guest.party.pickUp(1)
  guest.party.dropRocket(at)
  guest.party.toss({ ...at, k: 'sticks', s: 4 })
  assert.deepEqual([...held], ['leaves', 'rockets', 'sticks'])
  guest.peer.links[0].close()
  assert.equal(held.size, 0)
  assert.deepEqual(returned, ['cap', 'sticks', 'rockets'])
})

test('a dropped connection mends itself, and leaving stops the attempts', async t => {
  const { net, wait, host, all: [, guest] } = await group(t, 1)
  guest.peer.links[0].close()
  await wait(4)
  assert.equal(guest.states.at(-1), 'connected')
  assert.equal(guest.party.slot, 1)
  assert.equal(guest.spawns, 1)
  assert.equal(host.seen.get(1), 10)
  guest.peer.links[0].close()
  assert.equal(guest.states.at(-1), 'returning')
  guest.party.leave()
  const { calls } = net
  await wait(10)
  assert.equal(net.calls, calls)
  assert.equal(guest.states.at(-1), 'idle')
})

test('coming back to a full group replaces the connection that was left hanging', async t => {
  const { net, wait, host, all } = await group(t, 3)
  const lost = all[2], { session } = lost.party
  // The phone dropped the tab. The host still believes in the old connection.
  lost.peer.links[0].dead = true
  const again = walker(net, 50)
  t.after(() => again.party.leave())
  again.party.start(session.code, session)
  await wait(1)
  assert.equal(again.party.slot, 2)
  assert.equal(host.seen.get(2), 50)
  // Without the right key nobody can claim a number.
  const stranger = walker(net, 1)
  t.after(() => stranger.party.leave())
  stranger.party.start(session.code.slice(0, -1) + (session.code.endsWith('0') ? '1' : '0'), { ...session, slot: 1 })
  await wait(1)
  assert.equal(stranger.party.active, false)
  assert.deepEqual([...host.seen.keys()].sort(), [1, 2, 3])
})

test('two tabs that claim the same place do not push each other out for ever', async t => {
  const { net, wait, host, all: [, guest] } = await group(t, 2)
  const twin = walker(net, 60)
  t.after(() => twin.party.leave())
  twin.party.start(host.code, guest.party.session)
  await wait(20)
  assert.equal(twin.states.at(-1), 'connected')
  assert.equal(twin.party.slot, 1)
  assert.equal(guest.states.at(-1), 'ended')
  assert.equal(twin.states.filter(s => s === 'connected').length, 1)
})

test('joining somebody who is gone gives up in the end', async t => {
  const net = network(), wait = clock(t), guest = walker(net, 0)
  t.after(() => guest.party.leave())
  guest.party.start('K1-' + 'a'.repeat(32) + '-' + 'b'.repeat(32))
  await wait(20)
  assert.equal(guest.states.at(-1), 'connecting')
  await wait(6)
  assert.equal(guest.states.at(-1), 'offline')
})

const today = () => ({ clock: () => Date.now() })
const sees = w => [...w.seen].sort()

test('when the host leaves, the friend with the lowest number leads on, and everybody keeps their number', async t => {
  const news = [], { wait, host, all } = await group(t, 3, i => ({ ...today(), onHeir: (...who) => news.push([i, ...who]) }))
  const [, one, two, three] = all, first = host.code
  assert.equal(host.party.heir, 1)
  assert.equal(two.party.heir, undefined, 'only the host can leave the walk to somebody')
  const before = all.map(w => w.states.length)
  host.party.handOver()
  assert.equal(host.party.active, false)
  await wait(4)
  assert.deepEqual(news.sort(), [[1, 1, 0, true], [2, 1, 0, false], [3, 1, 0, false]])
  assert.deepEqual([one, two, three].map(w => w.party.session.host), [true, false, false])
  assert.deepEqual([one, two, three].map(w => [w.party.slot, w.party.lead]), [[1, 1], [2, 1], [3, 1]])
  assert.equal(one.code, first)
  assert.deepEqual([one, two, three].map(sees), [[[2, 20], [3, 30]], [[1, 10], [3, 30]], [[1, 10], [2, 20]]])
  assert.deepEqual(all.map((w, i) => w.states.slice(before[i])), [['idle'], ['returning', 'waiting', 'connected'], ['returning', 'connected'], ['returning', 'connected']])
  assert.deepEqual([one, two, three].map(w => w.spawns), [1, 1, 1], 'nobody is moved')
  // Steps still arrive under the right number.
  two.x = 21
  await wait(.2)
  assert.deepEqual([one.seen.get(2), three.seen.get(2)], [21, 21])
})

test('the old link still works afterwards, and whoever comes gets the number that is free', async t => {
  const { net, wait, host, all: [, one, two] } = await group(t, 2, today)
  host.party.handOver()
  await wait(4)
  const late = walker(net, 70, today())
  t.after(() => late.party.leave())
  late.party.start(host.code)
  await wait(1)
  assert.deepEqual([late.party.slot, late.party.lead, late.spawns], [0, 1, 1])
  assert.deepEqual([late, one, two].map(sees), [[[1, 10], [2, 20]], [[0, 70], [2, 20]], [[0, 70], [1, 10]]])
  // The one who left can come back as well.
  host.party.start(host.code)
  await wait(1)
  assert.equal(host.party.slot, 3)
  assert.deepEqual(sees(two), [[0, 70], [1, 10], [3, 0]])
  // The lead goes on from friend to friend, and to a refreshed page.
  one.party.handOver()
  await wait(4)
  assert.deepEqual([late, two, host].map(w => [w.party.slot, w.party.lead, w.party.session.host]), [[0, 0, true], [2, 0, false], [3, 0, false]])
  const { session } = late.party
  late.party.pause()
  await wait(3)
  assert.equal(two.states.at(-1), 'returning')
  const again = walker(net, 71, today())
  t.after(() => again.party.leave())
  again.party.start(session.code, session)
  await wait(6)
  assert.deepEqual([again, two, host].map(w => w.party.slot), [0, 2, 3])
  assert.deepEqual(sees(again), [[2, 20], [3, 0]])
})

test('numbers outlast a refresh of whoever leads now, and of the others', async t => {
  const { net, wait, host, all: [, one, two, three] } = await group(t, 3, today)
  host.party.handOver()
  await wait(4)
  const sessions = [one, two].map(w => w.party.session)
  assert.deepEqual(sessions.map(({ host, slot, faces }) => [host, slot, faces]), [[true, 0, '1023'], [false, 2, '1023']])
  for (const w of [two, one]) w.party.pause()
  await wait(5)
  assert.equal(three.party.session.host, false, 'a refresh puts nobody else in charge')
  const again = sessions.map((session, i) => {
    const w = walker(net, 11 + 10 * i, today())
    t.after(() => w.party.leave())
    w.party.start(session.code, session)
    return w
  })
  await wait(8)
  assert.deepEqual([...again, three].map(w => w.party.slot), [1, 2, 3])
  assert.deepEqual(sees(three), [[1, 11], [2, 21]])
  assert.deepEqual(sees(again[1]), [[1, 11], [3, 30]])
})

test('numbers are right for somebody who was away while the lead went to a friend and came back', async t => {
  const { net, wait, host, all: [, one, two, three] } = await group(t, 3, today)
  host.party.handOver()
  await wait(4)
  host.party.start(host.code)
  await wait(1)
  const { session } = three.party
  assert.equal(session.faces, '1023')
  three.party.pause()
  await wait(.2)
  one.party.handOver()
  await wait(4)
  assert.deepEqual([host, two].map(w => [w.party.slot, w.party.lead, w.party.leads]), [[0, 0, true], [2, 0, false]])
  const again = walker(net, 31, today())
  t.after(() => again.party.leave())
  again.party.start(session.code, session)
  await wait(2)
  assert.deepEqual([again.party.slot, again.party.lead], [3, 0])
  assert.deepEqual([again, host, two].map(sees), [[[0, 0], [2, 20]], [[2, 20], [3, 31]], [[0, 0], [3, 31]]])
})

test('things on the ground belong to the walk, and what the new host had before waits until they are alone', async t => {
  const wear = [], back = [], { wait, host, all: [, one, two] } = await group(t, 2, i => ({ ...today(), onPickup: item => wear.push([i, item.k]), onReturn: item => back.push([i, item.k]) }))
  const lies = (k, x, more) => ({ x, y: 10, z: 0, k, a: 0, s: x, ...more }), list = w => [...w.party.drops.values()].map(({ k, x, by }) => [k, x, by]).sort((a, b) => a[1] - b[1])
  one.party.leave()
  one.party.toss(lies('sticks', 3))
  one.party.start(host.code)
  await wait(.4)
  host.party.toss(lies('leaves', 1))
  one.party.toss(lies('burs', 12, { r: 1 }))
  two.party.toss(lies('sticks', 21))
  await wait(.4)
  const things = [['leaves', 1, 0], ['burs', 12, 1], ['sticks', 21, 2]]
  for (const w of [host, one, two]) assert.deepEqual(list(w), things)
  const ids = [...one.party.drops.keys()]
  // Two throws at the last moment, which the host never hears of.
  host.party.handOver()
  one.party.toss(lies('sticks', 13))
  assert.ok(two.party.toss(lies('clocks', 22, { r: 2 })))
  await wait(4)
  assert.deepEqual(back, [[2, 'clocks']], 'it comes back to the hand')
  things.splice(2, 0, ['sticks', 13, 1])
  for (const w of [one, two]) assert.deepEqual(list(w), things)
  assert.deepEqual([...one.party.drops.keys()].slice(0, 3), ids)
  assert.deepEqual(list(host), [['leaves', 1, 0], ['burs', 12, 1], ['sticks', 21, 2]], 'and the old host keeps theirs')
  two.party.pickUp([...two.party.drops].find(([, item]) => item.k === 'burs')[0])
  await wait(.2)
  assert.deepEqual(wear, [], 'too far away')
  one.party.pickUp([...one.party.drops].find(([, item]) => item.k === 'burs')[0])
  await wait(.2)
  assert.deepEqual(wear, [[1, 'burs']])
  assert.equal(list(two).length, 3)
  // Alone, their own throws are number one's again.
  one.party.leave()
  assert.deepEqual(list(one), [['leaves', 1, 1], ['sticks', 3, 0], ['sticks', 13, 0], ['sticks', 21, 2]])
})

test('a friend with an older page is not put in charge, and still finds whoever is', async t => {
  const { wait, host, all: [, old, two] } = await group(t, 2, i => i === 1 ? undefined : today())
  assert.equal(host.party.heir, 2)
  host.party.handOver()
  await wait(5)
  assert.deepEqual([old, two].map(w => w.party.session.host), [false, true])
  assert.equal(two.party.slot, 2)
  assert.deepEqual([sees(old), sees(two)], [[[2, 20]], [[1, 10]]])
  // With nobody but older pages the walk ends, as it always did.
  two.party.leave()
  await wait(.2)
  assert.equal(old.states.at(-1), 'ended')
})

test('a friend who does not answer is passed over', async t => {
  const { wait, host, all: [, one, two, three] } = await group(t, 3, today)
  one.peer.links[0].dead = true
  host.party.handOver()
  await wait(6)
  assert.deepEqual([two, three].map(w => [w.party.slot, w.party.lead, w.states.at(-1)]), [[2, 2, 'connected'], [3, 2, 'connected']])
  assert.equal(two.party.session.host, true)
})

// Seen in the browser: a page that stuttered as its player left had asked two friends by the time
// it heard the first of them, and then both led with the same invitation.
for (const [late, leads] of [[[1700, 0], 2], [[1700, 1800], 1], [[2900, 900], 2], [[0, 0], 1]]) {
  test(`only one friend ever leads, though they answer after ${late.join(' and ')} ms`, async t => {
    const { wait, host, all: [, ...friends] } = await group(t, 2, today)
    friends.forEach(({ peer: { links: [link] } }, i) => {
      const { send } = link
      link.send = data => data === 'lead' ? setTimeout(send, late[i], data) : send(data)
    })
    host.party.handOver()
    await wait(10)
    assert.deepEqual(friends.map(w => [w.party.leads, w.party.lead, w.states.at(-1)]), [[leads === 1, leads, 'connected'], [leads === 2, leads, 'connected']])
    assert.deepEqual(friends.map(sees), [[[2, 20]], [[1, 10]]])
  })
}

// Whoever closes the tab right after leaving takes the unanswered question along, and all timers.
for (const [road, leads] of [['direct', true], ['server', false]]) test(`nobody is left standing when the page closes while it still asks, ${road}`, async t => {
  const { wait, host, all: [, one, two] } = await group(t, 2, today), links = host.peer.links
  for (const link of links) {
    const { send } = link
    link.way = road
    // Through a server nothing more can be sealed, only the word that is ready.
    link.send = data => host.closing && road === 'server' || send(data)
  }
  host.peer.farewell = word => road === 'server' && links.forEach(link => link.other.emit('data', word))
  for (const { peer } of [one, two]) peer.links[0].send = () => {}
  host.party.handOver()
  await wait(.4)
  host.closing = true
  host.party.pause()
  await wait(5)
  assert.deepEqual([one, two].map(w => w.states.at(-1)), leads ? ['connected', 'connected'] : ['ended', 'ended'])
  if (leads) assert.deepEqual([one, two].map(w => [w.party.slot, w.party.lead, w.party.leads]), [[1, 1, true], [2, 1, false]])
})

// Most people never press Leave.
test('when the host just closes the tab, the friend with the lowest number leads on after a while', async t => {
  const news = [], { net, wait, host, all } = await group(t, 3, i => ({ ...today(), onHeir: (...who) => news.push([i, ...who]) }))
  const [, one, two, three] = all, before = all.map(w => w.states.length)
  host.party.toss({ k: 'sticks', x: 1, y: 10, z: 0, a: 0, s: 7 })
  await wait(.4)
  const { session } = host.party
  host.party.pause()
  await wait(20)
  assert.deepEqual([one, two, three].map(w => w.party.session.host), [false, false, false], 'a refresh takes that long')
  await wait(18)
  assert.deepEqual(news.sort(), [[1, 1, 0, true], [2, 1, 0, false, true], [3, 1, 0, false, true]])
  assert.deepEqual([one, two, three].map(w => [w.party.slot, w.party.lead, w.party.session.host]), [[1, 1, true], [2, 1, false], [3, 1, false]])
  assert.deepEqual([one, two, three].map(sees), [[[2, 20], [3, 30]], [[1, 10], [3, 30]], [[1, 10], [2, 20]]])
  assert.deepEqual([one, two, three].map((w, i) => w.states.slice(before[i + 1])), [['returning', 'returning', 'waiting', 'connected'], ['returning', 'connected'], ['returning', 'connected']])
  assert.deepEqual([one, two, three].map(w => [w.spawns, [...w.party.drops.values()].map(i => i.k)]), Array(3).fill([1, ['sticks']]))
  // The first one only had a slow computer. They walk on as one of the group, where they were.
  const again = walker(net, 5, { ...today(), onHeir: (...who) => news.push([0, ...who]) })
  t.after(() => again.party.leave())
  again.party.start(session.code, session)
  await wait(4)
  assert.deepEqual([again.party.slot, again.party.lead, again.party.session.host, again.spawns], [0, 1, false, 0])
  assert.deepEqual(news.at(-1), [0, 1, 0, false, true])
  assert.deepEqual([again, one, two, three].map(sees), [[[1, 10], [2, 20], [3, 30]], [[0, 5], [2, 20], [3, 30]], [[0, 5], [1, 10], [3, 30]], [[0, 5], [1, 10], [2, 20]]])
  // And if that friend closes the tab as well, it goes back to them.
  one.party.pause()
  await wait(40)
  assert.deepEqual([again, two, three].map(w => [w.party.slot, w.party.lead, w.party.session.host]), [[0, 0, true], [2, 0, false], [3, 0, false]])
  assert.deepEqual(again.party.session.term, 2)
})

test('the next friend leads if the first one is gone too, or cannot reach anybody', async t => {
  const { net, wait, host, all: [, one, two, three] } = await group(t, 3, today)
  one.party.pause()
  host.party.pause()
  // This one has no network, and must not think that everybody else has gone.
  net.out.add(two)
  await wait(50)
  assert.deepEqual([two, three].map(w => w.party.session.host), [false, true])
  assert.deepEqual([two, three].map(w => w.states.at(-1)), ['returning', 'waiting'])
  net.out.delete(two)
  await wait(30)
  assert.deepEqual([two, three].map(w => [w.party.slot, w.party.lead, w.states.at(-1)]), [[2, 3, 'connected'], [3, 3, 'connected']])
  assert.deepEqual([two, three].map(sees), [[[3, 30]], [[2, 20]]])
})

test('a host who comes back gets the old number, even if whoever leads now has refreshed', async t => {
  const { net, wait, host, all: [, one, two] } = await group(t, 2, today)
  const sessions = [host, one].map(w => w.party.session)
  host.party.pause()
  one.party.pause()
  await wait(60)
  assert.deepEqual([two.party.session.host, two.party.slot], [true, 2])
  // A new page has not heard who else was here.
  const { session } = two.party
  two.party.pause()
  const here = [5, 15, 25].map(x => walker(net, x, today()))
  t.after(() => here.forEach(w => w.party.leave()))
  here[2].party.start(session.code, session)
  await wait(2)
  here[0].party.start(sessions[0].code, sessions[0])
  await wait(20)
  here[1].party.start(sessions[1].code, sessions[1])
  await wait(5)
  assert.deepEqual(here.map(w => [w.party.slot, w.party.lead]), [[0, 2], [1, 2], [2, 2]])
  assert.deepEqual(here.map(sees), [[[1, 15], [2, 25]], [[0, 5], [2, 25]], [[0, 5], [1, 15]]])
})

test('whoever led for a while and comes back to the first host finds everybody under the usual numbers', async t => {
  const { net, wait, host, all: [, one, two] } = await group(t, 2, today)
  const { session } = host.party
  host.party.pause()
  await wait(60)
  assert.deepEqual([one.party.session.host, one.party.slot], [true, 1])
  const again = walker(net, 5, today()), back = walker(net, 15, today())
  t.after(() => [again, back].forEach(w => w.party.leave()))
  again.party.start(session.code, session)
  await wait(10)
  const led = one.party.session
  one.party.pause()
  await wait(60)
  assert.deepEqual([again.party.session.host, again.party.slot], [true, 0])
  back.party.start(led.code, led)
  await wait(15)
  const here = [again, back, two]
  assert.deepEqual(here.map(w => [w.party.slot, w.party.lead]), [[0, 0], [1, 0], [2, 0]])
  assert.deepEqual(here.map(sees), [[[1, 15], [2, 20]], [[0, 5], [2, 20]], [[0, 5], [1, 15]]])
})

test('a friend who refreshes while nobody leads still leads on', async t => {
  const { net, wait, host, all: [, one] } = await group(t, 1, today)
  const { session } = host.party
  host.party.pause()
  await wait(8)
  const mine = one.party.session
  one.party.pause()
  const page = walker(net, 15, today())
  t.after(() => page.party.leave())
  page.party.start(mine.code, mine)
  await wait(18)
  assert.deepEqual([page.party.session.host, page.states.at(-1)], [false, 'returning'], 'not before the host had time to come back')
  await wait(22)
  assert.deepEqual([page.party.session.host, page.party.slot, page.party.lead], [true, 1, 1])
  // The host finds the walk where it goes on now.
  const again = walker(net, 5, today())
  t.after(() => again.party.leave())
  again.party.start(session.code, session)
  await wait(12)
  assert.deepEqual([again, page].map(w => [w.party.slot, w.party.lead]), [[0, 1], [1, 1]])
  assert.deepEqual([again, page].map(sees), [[[1, 15]], [[0, 5]]])
})

test('while a server still holds the place of the old page, nobody leads, and then exactly one does', async t => {
  const { net, wait, host, all: [, one, two] } = await group(t, 2, today)
  const { session } = host.party, [place] = net.peers.keys()
  host.party.pause()
  // PeerJS's server has not noticed yet that the page is gone. It answers nobody.
  net.peers.set(place, { destroyed: true, links: [] })
  await wait(1)
  const again = walker(net, 5, today()), here = [again, one, two]
  t.after(() => again.party.leave())
  again.party.start(session.code, session)
  await wait(45)
  assert.deepEqual(here.map(w => w.states.at(-1)), ['returning', 'returning', 'returning'])
  assert.deepEqual(here.map(w => w.party.slot), [0, 1, 2])
  net.peers.delete(place)
  await wait(20)
  assert.equal(here.filter(w => w.party.session.host).length, 1)
  assert.equal(new Set(here.map(w => w.party.lead)).size, 1)
  assert.deepEqual(here.map(w => w.party.slot), [0, 1, 2])
  assert.deepEqual(here.map(sees), [[[1, 10], [2, 20]], [[0, 5], [2, 20]], [[0, 5], [1, 10]]])
})

test('while a server may still let them in, a guest who was cut off does not take over', async t => {
  const { net, wait, host, all: [, one] } = await group(t, 1, today), server = { open: false, down: false, slow: () => true }
  net.out.add(one)
  host.party.pause()
  await wait(60)
  net.out.delete(one)
  // The host may be there all along, and can only be reached through this server.
  await wait(6)
  one.peer.line = { list: [server] }
  await wait(12)
  assert.equal(one.party.session.host, false)
  server.open = true
  await wait(10)
  assert.equal(one.party.session.host, true)
})

test('a host whose own network was gone for long still finds the others', async t => {
  const { net, wait, host, all: [, one] } = await group(t, 1, today)
  net.out.add(host)
  net.peers.clear()
  Object.assign(host.peer, { open: false, disconnected: true })
  for (const link of host.peer.links) link.send = link.other.send = () => {}
  await wait(100)
  assert.deepEqual([host.states.at(-1), one.party.session.host], ['returning', true])
  net.out.delete(host)
  await wait(20)
  assert.deepEqual([host, one].map(w => [w.party.slot, w.party.session.host, w.states.at(-1)]), [[0, false, 'connected'], [1, true, 'connected']])
})

test('whoever leads now hears only once that the host has left', async t => {
  const { wait, host, all: [, one] } = await group(t, 1, today)
  host.party.handOver()
  await wait(4)
  assert.deepEqual([one.states.at(-1), one.why], ['waiting', 'heir'])
  // Later the servers are gone for a while.
  one.peer.emit('disconnected')
  await wait(26)
  assert.deepEqual([one.states.slice(-3), one.why], [['connecting', 'returning', 'waiting'], 'lost'])
})

function visit(type, stored, wasDiscarded = false) {
  return {
    document: { wasDiscarded }, performance: { getEntriesByType: () => [{ type }] },
    sessionStorage: { getItem: k => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, v), removeItem: k => stored.delete(k) },
  }
}
test('a refresh remembers the group once, and anything damaged is ignored', () => {
  const stored = new Map()
  const group = { code: 'K1-' + 'a'.repeat(32) + '-' + 'b'.repeat(32), host: false, slot: 2, me: 'c'.repeat(32), at: at(3),
    sky: { season: 2, weather: 'rain', timeOfDay: 'evening', event: 'none' } }
  const save = (g = group) => keepGroup(g, visit('navigate', stored))
  save()
  assert.deepEqual(lastGroup(visit('reload', stored)), group)
  assert.equal(lastGroup(visit('reload', stored)), null, 'a copy of the tab is not the same walker')
  save()
  assert.equal(lastGroup(visit('navigate', stored)), null)
  assert.equal(stored.size, 0, 'and a later refresh does not bring it back')
  save()
  assert.deepEqual(lastGroup(visit('navigate', stored, true)), group, 'a phone dropped the tab')
  // The numbers go along once somebody else leads, if they make sense.
  save({ ...group, faces: '1023' })
  assert.deepEqual(lastGroup(visit('reload', stored)), { ...group, faces: '1023' })
  for (const faces of ['1123', '102', 1023, '10234']) {
    save({ ...group, faces })
    assert.deepEqual(lastGroup(visit('reload', stored)), group)
  }
  for (const bad of [{ code: 'K1-1' }, { host: 1 }, { slot: 'a' }, { me: '' }, { me: undefined }]) {
    save({ ...group, ...bad })
    assert.equal(lastGroup(visit('reload', stored)), null, JSON.stringify(bad))
  }
  save({ ...group, at: null, sky: { season: 9 } })
  assert.deepEqual([lastGroup(visit('reload', stored))].map(g => [g.at, g.sky]), [[undefined, undefined]])
  assert.equal(lastGroup({ ...visit('reload', stored), get sessionStorage() { throw new Error('blocked') } }), null)
})

test('friends who meet put their maps together, also with whoever came before them', async t => {
  const spots = [[1200, 90], [400, -300], [-800, 500], [100, 1200]]
  const maps = spots.map(([x, z]) => {
    const shelf = new Map(), map = trodden({ storage: () => ({ getItem: k => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v) }) })
    map.mark(x, z)
    return map
  })
  const { wait, all } = await group(t, 3, i => ({ ...today(), onWalked: text => maps[i].merge(text), walkedNews: () => maps[i].news() }))
  await wait(1)
  assert.deepEqual(all.map(w => w.states.at(-1)), Array(4).fill('connected'))
  for (const [i, map] of maps.entries()) assert.deepEqual(spots.map(([x, z]) => map.known(x, z)), [true, true, true, true], 'map ' + i)
})
