import assert from 'node:assert/strict'
import test from 'node:test'
import { crewStart } from '../src/crewStart.js'
import { discoveryLog } from '../src/crewSave.js'

// Deliver messages synchronously. A slot is assigned by the walk transport,
// never taken from a message sent by a player.
function group(size, lead = 0) {
  const peers = new Map(), starts = [], mask = 127
  let connected = true
  function add(slot, old = 0) {
    const log = discoveryLog(mask, { localStorage: { getItem: () => String(old), setItem() {} } })
    const gate = crewStart({
      log, mask, self: () => slot, leads: () => slot === lead,
      present: () => [...peers.keys()].filter(n => n !== slot),
      tell: text => { for (const [n, guest] of peers) if (n !== slot) guest.match(text) },
      ask: text => connected && peers.get(lead).requested(text, slot),
      changed() {}, begin: () => starts.push(slot),
    })
    peers.set(slot, gate)
    if (slot === lead) gate.host(size)
    else {
      gate.join()
      assert.equal(gate.waiting, 1)
      gate.toggle()
      gate.match(peers.get(lead).row())
    }
    return gate
  }
  return {
    host: add(lead), add, starts,
    leave(slot) { peers.delete(slot); peers.get(lead).left(slot) },
    link(up) { connected = up },
  }
}

test('only the host can change headcount, and all connected players must be ready', () => {
  const { host, add, starts } = group(3)
  host.toggle()
  const a = add(1)
  a.size(2)
  a.toggle()
  assert.equal(a.ready, 3)
  assert.equal(host.waiting, 3)
  const b = add(3), c = add(2)
  a.toggle()
  b.toggle()
  c.toggle()
  assert.equal(host.ready, 13)
  assert.deepEqual(starts, [])
  a.toggle()
  assert.deepEqual(starts.sort(), [0, 1, 2, 3])
  for (const room of [a, b, c, host]) {
    assert.equal(room.waiting, 0)
    assert.equal(room.ready, 0)
    room.toggle()
  }
  assert.equal(starts.length, 4)
})

test('changing headcount asks the host to confirm again and keeps guests ready', () => {
  const { host, add, starts } = group(4, 2)
  const guest = add(0)
  guest.toggle()
  host.toggle()
  host.size(2)
  assert.equal(guest.ready, 1)
  assert.deepEqual(starts, [])
  host.toggle()
  assert.deepEqual(starts.sort(), [0, 2])
})

test('a replacement cannot inherit a vote and an extra unready player can leave', () => {
  const { host, add, leave, starts } = group(2)
  add(1).toggle()
  leave(1)
  host.toggle()
  const replacement = add(1)
  assert.equal(replacement.ready, 1)
  add(2)
  replacement.toggle()
  assert.deepEqual(starts, [])
  leave(2)
  assert.deepEqual(starts.sort(), [0, 1])
})

test('ignore malformed snapshots, unsolicited messages and repeat votes', () => {
  const { host, add } = group(2)
  const guest = add(1)
  for (const word of ['state 0 0 0', 'find 1', 'ready true', 'ready 2']) assert.equal(host.requested(word, 1), false)
  assert.equal(host.requested('ready 1', 2), false)
  assert.equal(host.requested('ready 1', 1), true)
  assert.equal(host.requested('ready 1', 1), false)
  assert.equal(host.match('state 0 0 0'), false)
  for (const word of ['state 1 1 1', 'state 0 1 0', 'state 2 16 1', 'state 0 0 128', 'state 0 0 4294967297', 'ready 1'])
    assert.equal(guest.match(word), false)
  assert.equal(guest.row(), 'state 2 2 0')
})

test('discoveries merge after the start, survive a reconnect and catch up a late join', () => {
  const { host, add, starts, link } = group(2)
  const guest = add(1, 2)
  host.discover(1)
  guest.discover(4)
  assert.equal(host.row(), 'state 2 0 0')
  host.toggle()
  guest.toggle()
  assert.equal(host.row(), 'state 0 0 2')
  host.discover(1)
  assert.equal(guest.row(), 'state 0 0 3')
  link(false)
  guest.discover(8)
  assert.equal(host.row(), 'state 0 0 3')
  link(true)
  guest.flush(1)
  assert.equal(host.row(), 'state 0 0 3')
  guest.flush(1)
  assert.equal(host.row(), 'state 0 0 11')
  const late = add(3)
  assert.equal(late.row(), host.row())
  assert.deepEqual(starts.sort(), [0, 1, 3])
  assert.equal(host.requested('find 128', 3), false)
  assert.equal(host.requested('find 8', 3), false)
  assert.equal(host.requested('ready 1', 3), false)
  assert.equal(guest.match(host.row()), true)
  assert.equal(starts.length, 3)
})
