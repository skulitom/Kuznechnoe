import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { keepGroup, lastGroup } from '../src/resume.js'
import { position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()
const at = { x: 1, y: 10, z: 0 }
const standing = position({ ...at, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0 },
  { surface: () => at.y, climbing: false, onRoof: false })

function walk(t) {
  const net = internet(), pages = []
  t.after(() => {
    for (const page of pages) page.party.leave()
    net.close()
  })
  return name => {
    const { Peer, Socket } = net.on(name)
    const page = { picked: [], reserved: new Set() }
    page.party = walkParty({
      makePeer: (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }),
      clock: Date.now, sample: () => standing, receive() {},
      changed(state, code) { page.state = state; if (code) page.code = code },
      onReserve(item) {
        page.reserved.add(item)
        return () => assert.ok(page.reserved.delete(item))
      },
      onPickup(item) {
        assert.ok(!page.reserved.has(item))
        page.picked.push(item.k)
      },
    })
    pages.push(page)
    return page
  }
}

// A restored guest must keep their private drops separate from the shared
// ground even while they are the only person left to look after the town.
function refresh(guest) {
  const data = new Map(), browser = { sessionStorage: {
    setItem: (k, v) => data.set(k, v), getItem: k => data.get(k), removeItem: k => data.delete(k),
  } }
  keepGroup({ ...guest.party.session, at: standing }, browser)
  guest.party.pause()
  return lastGroup(browser, true)
}

test('a guest refreshing during a host outage keeps the shared ground through takeover', async t => {
  const open = walk(t), host = open('host'), guest = open('guest')
  host.party.start()
  await until(() => host.code)
  guest.party.toss({ ...at, k: 'sticks', s: 4 })
  const own = guest.party.lying()
  guest.party.start(host.code)
  host.party.toss({ ...at, k: 'leaves', s: 1 })
  host.party.toss({ ...at, k: 'cap', s: 2 })
  host.party.dropRocket(at)
  await until(() => guest.party.drops.size === 3, 9000)
  guest.party.pickUp(1)
  assert.equal(guest.reserved.size, 1)
  await until(() => guest.picked.length === 1)
  assert.equal(guest.reserved.size, 0)
  assert.deepEqual(guest.picked, ['leaves'])
  const shared = [...guest.party.drops]
  host.party.pause()
  await until(() => guest.state === 'returning')
  const session = refresh(guest)
  const back = open('guest')
  back.party.layOut(own)
  back.party.start(session.code, session)
  await until(() => back.state === 'waiting', 60000)
  assert.equal(back.party.lead, 1)
  assert.deepEqual([...back.party.drops], shared)
  const late = open('late')
  late.party.start(host.code)
  await until(() => late.party.drops.size === 2, 9000)
  assert.deepEqual([...late.party.drops], shared)
  late.party.pickUp(2)
  await until(() => late.picked.length === 1 && back.party.drops.size === 1)
  assert.deepEqual(late.picked, ['cap'])
})

test('a guest returning to a live host replaces the old ground, even when it is now empty', async t => {
  const open = walk(t), host = open('host'), guest = open('guest')
  host.party.start()
  await until(() => host.code)
  host.party.toss({ ...at, k: 'cap', s: 1 })
  guest.party.start(host.code)
  await until(() => guest.party.drops.size === 1, 9000)
  const session = refresh(guest)
  await until(() => host.state === 'waiting')
  host.party.pickUp(1)
  assert.deepEqual(host.picked, ['cap'])
  const back = open('guest')
  back.party.start(session.code, session)
  await until(() => host.party.heir === 1, 9000)
  assert.equal(back.party.drops.size, 0)
  host.party.pause()
  await until(() => back.state === 'returning')
  const again = open('guest'), current = refresh(back)
  again.party.start(current.code, current)
  await until(() => again.state === 'waiting', 60000)
  assert.equal(again.party.lead, 1)
  assert.equal(again.party.drops.size, 0)
})

test('only valid server IDs and bounded item records can become shared ground after a refresh', async t => {
  const open = walk(t), host = open('host'), guest = open('guest')
  host.party.start()
  await until(() => host.code)
  host.party.toss({ ...at, k: 'cap', s: 1 })
  guest.party.start(host.code)
  await until(() => guest.party.drops.size === 1, 9000)
  const [text] = host.party.lying()
  // An unconfirmed throw exists only on this page and has a negative ID.
  assert.ok(guest.party.toss({ ...at, k: 'sticks', s: 3 }))
  assert.ok(guest.party.drops.has(-4))
  const session = refresh(guest)
  assert.deepEqual(session.things, [[1, text]])
  host.party.pause()
  const broken = [
    null, {}, [2], ['3', text], [1.5, text], [-2, text], [0, text], [10 ** 10, text], [Number.MAX_SAFE_INTEGER, text],
    [4, null], [5, '{}'], [6, 'not JSON'], [7, text.padEnd(450)], [8, JSON.parse(text)],
  ]
  const back = open('guest')
  back.party.start(session.code, { ...session, things: [...broken, ...session.things] })
  await until(() => back.state === 'waiting', 60000)
  assert.deepEqual([...back.party.drops.keys()], [1])
  assert.equal(back.party.drops.get(1).k, 'cap')
  assert.ok(back.party.dropRocket(at))
  assert.deepEqual([...back.party.drops.keys()], [1, 2])
})

test('the new host confirms their last throw once when it becomes a shared drop', async t => {
  play('tuesday')
  t.after(() => play('explore'))
  const open = walk(t), host = open('host'), guest = open('guest')
  host.party.start()
  await until(() => host.code)
  guest.party.start(host.code)
  await until(() => host.party.heir === 1, 9000)
  // The outgoing host stopped accepting throws before the guest heard.
  host.party.handOver()
  let refunds = 0
  assert.ok(guest.party.toss({ ...at, k: 'rest-baikal', b: 0, r: 1, s: 3 }, () => refunds++))
  assert.equal(guest.reserved.size, 1)
  await until(() => guest.state === 'waiting')
  assert.equal(guest.reserved.size, 0)
  assert.equal(guest.party.drops.get(1).k, 'rest-baikal')
  assert.equal(refunds, 1)
  assert.equal(guest.party.drops.get(1).confirmed, undefined)
  const late = open('late')
  late.party.start(host.code)
  await until(() => late.party.drops.has(1), 9000)
  assert.equal(refunds, 1)
})

test('the invite still survives a refresh if storage only has room for the group itself', () => {
  const group = { code: 'K1-' + 'a'.repeat(32) + '-' + 'b'.repeat(32), host: false, slot: 1, me: 'c'.repeat(32), at: standing }
  const data = new Map(), browser = { sessionStorage: {
    setItem(k, v) {
      if (JSON.parse(v).things) throw new Error('quota')
      data.set(k, v)
    },
    getItem: k => data.get(k), removeItem: k => data.delete(k),
  } }
  keepGroup({ ...group, things: [[1, JSON.stringify(at)]] }, browser)
  assert.deepEqual(lastGroup(browser, true), { ...group, sky: undefined })
})
