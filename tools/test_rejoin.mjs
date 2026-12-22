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
    join(id) {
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
function walker(net, x) {
  const w = { states: [], spawns: 0, seen: new Map(), x }
  w.party = walkParty({
    makePeer: id => w.peer = net.join(id),
    sample: () => at(w.x),
    receive: (p, first, slot) => {
      if (first) w.spawns++
      w.seen.set(slot, p.x)
    },
    removed: slot => w.seen.delete(slot),
    changed(state, code) {
      if (state !== 'connected' && state !== w.states.at(-1)) w.seen.clear()
      w.states.push(state)
      w.code = code || w.code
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
async function group(t, guests) {
  const net = network(), wait = clock(t)
  const host = walker(net, 0)
  host.party.start()
  await wait(.2)
  const all = [host]
  for (let i = 1; i <= guests; i++) {
    const g = walker(net, i * 10)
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
  for (const bad of [{ code: 'K1-1' }, { host: 1 }, { slot: 'a' }, { me: '' }, { me: undefined }]) {
    save({ ...group, ...bad })
    assert.equal(lastGroup(visit('reload', stored)), null, JSON.stringify(bad))
  }
  save({ ...group, at: null, sky: { season: 9 } })
  assert.deepEqual([lastGroup(visit('reload', stored))].map(g => [g.at, g.sky]), [[undefined, undefined]])
  assert.equal(lastGroup({ ...visit('reload', stored), get sessionStorage() { throw new Error('blocked') } }), null)
})
