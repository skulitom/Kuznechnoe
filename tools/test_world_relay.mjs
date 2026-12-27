import assert from 'node:assert/strict'
import { sharedDoors } from '../src/sharedDoors.js'
import { position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()
const player = { surface: () => 10, climbing: false, onRoof: false }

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
