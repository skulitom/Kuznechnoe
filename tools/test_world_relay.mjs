import assert from 'node:assert/strict'
import { lobbySeats } from '../src/lobbySeats.js'
import { sharedDoors } from '../src/sharedDoors.js'
import { position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()
const player = { surface: () => 10, climbing: false, onRoof: false }

test('lobby seats survive a direct link going silent while only the host has loaded', async t => {
  const net = internet()
  t.after(() => net.close())
  function open(name) {
    const { Peer, Socket } = net.on(name)
    const page = { snapshots: [] }
    const lobby = page.lobby = lobbySeats({ party: () => page.party, name: () => name, changed() {} })
    const hooks = {
      changed() {},
      onWays(ways) { page.way = [...ways.values()][0]?.way },
    }
    page.party = walkParty({ ...hooks, lobby, makePeer: (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }) })
    page.load = () => {
      lobby.progress(1)
      page.party.enter({
        ...hooks, clock: Date.now, receive() {},
        sample: () => position({ x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0 }, player),
        homeNow: () => ['morning'], onHome: row => page.snapshots.push(row),
      })
    }
    t.after(() => page.party.leave())
    return page
  }
  const host = open('host'), guest = open('guest')
  host.party.start()
  guest.party.start(host.party.session.code)
  await until(() => guest.lobby.players().get(0)?.[0] === 'host')
  assert.equal(guest.way, 'direct')
  const seat = guest.party.session
  host.load()
  net.strict.add('guest')
  guest.lobby.progress(.62)
  guest.lobby.toggle()
  await until(() => host.way === 'server' && host.lobby.players().get(1)?.[2], 12000)
  assert.deepEqual(host.lobby.players().get(1), ['guest', 62, true])
  assert.deepEqual(guest.snapshots, [])
  guest.load()
  await until(() => guest.snapshots.length)
  net.strict.delete('guest')
  await until(() => guest.way === 'direct' && host.way === 'direct', 60000)
  assert.deepEqual(guest.snapshots, ['morning'])
  assert.deepEqual(guest.party.session, seat)
})

function walk(t, server = false) {
  const net = internet(), pages = []
  if (server) net.strict.add('host')
  t.after(() => {
    for (const p of pages) p.party.leave()
    net.close()
  })
  return (name, out = false) => {
    const { Peer, Socket } = net.on(name)
    const s = { x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, season: 3,
      grocerOpen: true, grocerSwing: 1, grocerOut: out }
    const page = { s, doors: sharedDoors(s), rows: 0 }
    page.party = walkParty({
      makePeer: (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }),
      clock: Date.now, sample: () => position(s, player), receive() {},
      changed(state, code) { page.state = state; if (code) page.code = code },
      doorsNow: page.doors.row, onDoors(row, first) {
        page.doors.match(row, first)
        page.rows++
      },
    })
    pages.push(page)
    return page
  }
}

for (const server of [false, true]) test(`a reconnect restores the side of an already open shop door ${server ? 'through a server' : 'over a direct link'}`, async t => {
  const open = walk(t, server), host = open('host'), guest = open('guest')
  host.party.start()
  await until(() => host.code)
  guest.party.start(host.code)
  await until(() => guest.rows === 1, 9000)
  assert.equal(guest.s.grocerOut, false)
  const session = host.party.session
  host.party.pause()
  await until(() => guest.state === 'returning')
  const back = open('host', true)
  back.party.start(session.code, session)
  await until(() => guest.rows === 2, 12000)
  assert.equal(guest.doors.row(), back.doors.row())
  assert.equal(guest.s.grocerOut, true)
  assert.equal(guest.s.grocerSwing, 1)
  assert.deepEqual(guest.doors.changes(), [])
})

test('a settled door row resolves opposite openings only after the local grace period', () => {
  let now = 1000
  const s = {}, doors = sharedDoors(s, () => now)
  s.grocerOpen = s.grocerOut = true
  s.grocerSwing = .5
  const [[i]] = doors.changes()
  const other = sharedDoors({ grocerOpen: true }).row()
  doors.turn(i, 1)
  assert.equal(s.grocerOut, true, 'a live reversal leaves a moving door on its side')
  now += 1199
  assert.equal(doors.match(other), false)
  assert.equal(s.grocerOut, true)
  now++
  assert.equal(doors.match(doors.row()), false)
  assert.equal(s.grocerSwing, .5, 'a matching direction does not interrupt a swing')
  assert.equal(doors.match(other), true)
  assert.equal(s.grocerOut, false)
  assert.deepEqual(doors.changes(), [])
  assert.equal(doors.match(other), false)
})
