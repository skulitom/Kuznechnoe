import assert from 'node:assert/strict'
import test from 'node:test'
import { advanceSample, crewCalendar, discoveryLog } from '../src/crewSave.js'
import { crewStart } from '../src/crewStart.js'
import { dawnVote } from '../src/dawn.js'
import { ownKey, play } from '../src/gameMode.js'
import { clues, questMask } from '../src/questTracker.js'
import { dayLength, storyClock } from '../src/storyClock.js'

test.beforeEach(() => play('tuesday', '123456abcdef'))
test.afterEach(() => play('explore'))

function browser() {
  const rows = new Map()
  return { localStorage: { getItem: k => rows.get(k) ?? null, setItem: (k, v) => rows.set(k, v) } }
}

// The watches and journals are independent. Only the host advances the day.
function group() {
  const clients = new Map(), disks = new Map()
  function open(slot) {
    if (!disks.has(slot)) disks.set(slot, browser())
    const disk = disks.get(slot)
    const log = discoveryLog(questMask, disk), clock = storyClock(disk), calendar = crewCalendar(disk)
    const present = () => [...clients.keys()].filter(n => n !== slot)
    const role = { self: () => slot, leads: () => slot === 0, present }
    const gate = crewStart({
      ...role, log, mask: questMask, changed() {}, begin() {},
      tell: row => present().forEach(n => assert.ok(clients.get(n).gate.match(row))),
      ask: row => clients.get(0).gate.requested(row, slot),
    })
    function dawn() {
      if (slot) return
      const before = clock.day, bits = log.bits
      clock.dawn()
      gate.discover(advanceSample(bits, before, clock.day))
      for (const c of clients.values()) {
        if (c.clock !== clock) c.clock.receive(clock.row())
        c.calendar.enter(clock.day)
      }
    }
    const vote = dawnVote({
      ...role, begin: dawn,
      tell: word => present().forEach(n => clients.get(n).vote.heard(word)),
      ask(word) { clients.get(0).vote.heard(word, slot); return true },
    })
    const client = { log, clock, gate, calendar, vote, dawn }
    clients.set(slot, client)
    if (slot) {
      const host = clients.get(0)
      gate.join()
      assert.ok(clock.receive(host.clock.row()))
      assert.ok(gate.match(host.gate.row()))
    }
    client.missed = calendar.missed(clock.day)
    calendar.enter(clock.day)
    return client
  }
  return { open, leave: slot => clients.delete(slot) }
}

test('a solo sample waits for the next day despite changes of hour and a reload', () => {
  play('tuesday')
  const disk = browser(), journal = discoveryLog(questMask, disk), clock = storyClock(disk)
  assert.ok(journal.add(clues.dispatch))
  assert.equal(advanceSample(journal.bits, 1, 2), 0)
  assert.ok(journal.add(clues.left))
  clock.set('night')
  clock.set('morning')
  const next = storyClock(disk), saved = discoveryLog(questMask, disk)
  assert.equal(advanceSample(saved.bits, 1, next.day), 0)
  assert.ok(next.step(dayLength))
  assert.equal(advanceSample(saved.bits, 1, next.day), 0)
  next.dawn()
  assert.ok(saved.add(advanceSample(saved.bits, 1, next.day)))
  const morning = discoveryLog(questMask, disk)
  assert.equal(morning.bits, clues.dispatch | clues.left | clues.developed)
  assert.equal(advanceSample(morning.bits, 2, 3), 0)
  play('tuesday', '123456abcdef')
  assert.equal(discoveryLog(questMask, disk).bits, 0)
})

test('a guest sets the scale and both walkers see the result only after agreeing to sleep', () => {
  const { open } = group(), host = open(0), guest = open(1)
  host.gate.discover(clues.dispatch)
  guest.gate.discover(clues.right)
  const back = open(1)
  assert.equal(back.missed, false)
  assert.equal(back.log.bits, clues.dispatch | clues.right)
  assert.equal(host.log.bits, back.log.bits)
  host.vote.propose()
  back.vote.answer(false)
  assert.equal(host.clock.day, 1)
  assert.equal(host.log.bits & clues.developed, 0)
  back.vote.propose()
  host.vote.answer(true)
  for (const { clock, log } of [host, back]) {
    assert.equal(clock.day, 2)
    assert.equal(log.bits, clues.dispatch | clues.right | clues.developed)
  }
  back.gate.discover(clues.weighed)
  assert.ok(host.log.bits & clues.weighed)
  assert.equal(open(0).log.bits, back.log.bits)
  assert.equal(open(1).log.bits, back.log.bits)
})

test('a missed morning cannot mature a sample found today, and a late join sees earlier results', () => {
  const { open, leave } = group(), host = open(0)
  open(1)
  leave(1)
  host.dawn()
  host.dawn()
  host.gate.discover(clues.dispatch | clues.left)
  const back = open(1)
  assert.ok(back.missed)
  assert.equal(back.log.bits, clues.dispatch | clues.left)
  assert.equal(back.clock.day, 3)
  back.gate.discover(clues.right)
  leave(1)
  host.dawn()
  host.dawn()
  const later = open(1), late = open(2)
  assert.ok(later.missed)
  assert.equal(late.missed, false)
  for (const { log, clock } of [host, later, late]) {
    assert.equal(clock.day, 5)
    assert.equal(log.bits, clues.dispatch | clues.left | clues.right | clues.developed)
  }
})

test('an incomplete snapshot cannot complete a pending sample or erase older discoveries', () => {
  const { open } = group(), host = open(0), guest = open(1)
  host.gate.discover(clues.dispatch | clues.left)
  for (const flags of [clues.developed, clues.weighed, clues.dispatch | clues.developed, clues.left | clues.developed,
    clues.dispatch | clues.left | clues.weighed]) {
    assert.equal(host.gate.requested('find ' + flags, 1), false)
    assert.equal(guest.gate.match('state 0 0 ' + flags), false)
  }
  const pending = host.log.bits
  assert.equal(pending, clues.dispatch | clues.left)
  assert.equal(guest.log.bits, pending)
  for (const [before, after] of [[1, 1], [3, 2], [1, 3], [0, 1], [1.5, 2.5], [999999, 1000000]])
    assert.equal(advanceSample(pending, before, after), 0)
  const disk = browser()
  disk.localStorage.setItem(ownKey('discoveries.v2'), String(clues.receipt | clues.weighed))
  assert.equal(discoveryLog(questMask, disk).bits, clues.receipt)
  assert.ok(host.gate.requested('find ' + (pending | clues.developed | clues.weighed), 1))
  assert.ok(guest.log.bits & clues.weighed)
})
