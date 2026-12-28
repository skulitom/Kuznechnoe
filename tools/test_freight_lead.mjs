import assert from 'node:assert/strict'
import test from 'node:test'
import { discoveryList } from '../src/fieldNotes.js'
import { freightLead } from '../src/freightLead.js'
import { ownKey, play } from '../src/gameMode.js'
import { readPaper } from '../src/paperReading.js'
import { pocket } from '../src/pocket.js'
import { dayPlan, questBits } from '../src/questTracker.js'
import { railwayNote } from '../src/railwayLead.js'
import { sampleWagon } from '../src/wagonNumbers.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const s = { x: 805, z: 1073, watch: { day: 3 } }
const seen = bag => new Set(discoveryList(s, bag).flatMap(page => page.notes.map(note => note.id)))
const plan = bag => dayPlan(questBits(s, bag), s, bag, Infinity)

function player(seed) {
  const memory = new Map([[ownKey('pocket.v1'), JSON.stringify({ issued: true, neural: true, ...seed })]])
  const storage = {
    getItem: key => memory.get(key),
    setItem(key, value) {
      if (storage.full) throw Error('full')
      memory.set(key, value)
    },
  }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}

test('a ticket only lends the phone the drawing or stamps its owner has seen', () => {
  const { storage, load } = player()
  const bag = load()
  for (const [i, id] of ['outbound', 'return'].entries()) {
    assert.ok(bag.railwayStep(i + 1))
    const old = seen(bag)
    assert.ok(!old.has(id))
    assert.equal(railwayNote(s, bag), '')
    assert.match(plan(bag)[0].text[1], /^Examine the ticket/)
    storage.full = true
    assert.ok(!readPaper('railTicket', bag, 3))
    assert.ok(!seen(bag).has(id) && !bag.paperSeen('railTicket'))
    storage.full = false
    assert.ok(readPaper('railTicket', bag, 3))
    assert.ok(seen(load()).has(id))
    assert.match(railwayNote(s, load()), i ? /railOverlay/ : /railSketch/)
    assert.match(plan(load())[0].text[1], i ? /ticket window/ : /sign/)
  }
  assert.ok(bag.railwayStep(3))
  bag.nextDay()
  assert.ok(seen(load()).has('outbound') && seen(load()).has('return'))
  assert.ok(!plan(load()).some(row => row.task === 'railway'))
})

test('recognising the sign by sight also works and never invents a reading', () => {
  const { load } = player()
  const bag = load()
  for (const step of [1, 2, 3]) assert.ok(bag.railwayStep(step))
  const log = seen(load())
  assert.ok(!log.has('outbound') && !log.has('return') && log.has('rail'))
})

test('only a printed wagon can point to the hatch and the observations belong to the reader', () => {
  const { load } = player({ learned: ['pinned-date'] })
  const bag = load()
  assert.ok(bag.tearPage(1))
  assert.ok(!readPaper('calendarLeaf', bag, 1, true))
  assert.ok(!freightLead(bag))
  bag.nextDay()
  assert.ok(bag.tearPage(2))
  assert.ok(readPaper('calendarLeaf', bag, 2))
  assert.ok(!freightLead(bag))
  assert.ok(readPaper('calendarLeaf', bag, 2, true))
  assert.equal(plan(load())[0].task, 'sample')
  assert.ok(freightLead(bag).text[1].includes(sampleWagon))
  bag.nextDay()
  assert.ok(bag.tearPage(3))
  assert.ok(!bag.paperSeen('calendarLeaf', true))
  assert.ok(seen(load()).has('wagon-leaf') && freightLead(load()))
  const guest = player({ weighbill: 1 }).load()
  assert.ok(readPaper('rubbing', guest, 3))
  assert.ok(!freightLead(guest) && !seen(guest).has('wagon-leaf'))
  assert.ok(readPaper('rubbing', guest, 3, true))
  assert.deepEqual(freightLead(guest).text, freightLead(bag).text)
  assert.equal(freightLead(guest).paper, 'rubbing')
  assert.ok(guest.learn('sample'))
  assert.ok(!freightLead(guest))
  assert.ok(guest.learn('spill'))
  assert.equal(plan(guest)[0].task, 'spill')
  assert.ok(guest.learn('granite-run'))
  assert.equal(plan(guest)[0].task, 'siding')
  assert.ok(guest.learn('day-press'))
  assert.ok(!freightLead(guest))
  assert.ok(!seen(bag).has('spill'))
})
