import assert from 'node:assert/strict'
import test from 'node:test'
import { ownKey, play } from '../src/gameMode.js'
import { comparisonId } from '../src/loopIds.js'
import { discoveryList } from '../src/fieldNotes.js'
import { clues, dayPlan, knowsRoute, questBits } from '../src/questTracker.js'
import { readPaper } from '../src/paperReading.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const linked = { neural: true, issued: true }
function file(seed = {}) {
  const records = new Map([[ownKey('pocket.v1'), JSON.stringify(seed)]])
  const storage = {
    writes: 0,
    getItem: key => records.get(key),
    setItem(key, value) {
      if (storage.full) throw Error('full')
      storage.writes++
      records.set(key, value)
    },
  }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}

test('a closed or unsaved receipt cannot tell the crew the route, in either reading order', () => {
  const s = { x: 1188, z: 114, watch: { day: 3 } }
  const gear = { ...linked, delivered: true, receipt: true, papers: ['summitCopy'],
    postmarks: { night: { id: 'alenka', source: '100,200', dest: '300,400' } } }
  const bits = bag => questBits(s, bag)
  const pages = bag => dayPlan(bits(bag), s, bag, Infinity).map(row => row.paper).filter(Boolean)
  const seen = bag => discoveryList(s, bag).flatMap(p => p.notes.map(note => note.id)).includes('receipt')
  for (const id of ['receipt', 'summitCopy']) {
    const { load, storage } = file(gear), bag = load()
    const other = id === 'receipt' ? 'summitCopy' : 'receipt'
    assert.deepEqual(pages(bag), ['summitCopy', 'receipt'])
    assert.ok(!seen(bag))
    storage.full = true
    assert.ok(!readPaper(id, bag, 3))
    assert.equal(bits(bag) & (clues.receipt | clues.copy), 0)
    storage.full = false
    assert.ok(readPaper(id, bag, 3))
    assert.equal(seen(bag), id === 'receipt')
    assert.deepEqual(pages(bag), [other])
    bag.nextDay()
    const next = load()
    assert.deepEqual(pages(next), [other])
    assert.ok(!knowsRoute(bits(next)))
    assert.ok(readPaper(other, next, 4))
    assert.ok(knowsRoute(bits(load())) && seen(load()))
    assert.ok(!next.paperSeen('receipt', true))
  }
})

test('older saves have no read marks and each actual face only needs one write', () => {
  const { load, storage } = file({ ...linked, weighbill: 3, tracings: ['karta', 'pogoda', 'watch'],
    counterfoil: true, currency: 2, roubles: 2500 })
  const bag = load()
  assert.equal(bag.state().paperSeen, undefined)
  assert.ok(bag.hasPaper('counterfoil') && !bag.paperSeen('counterfoil'))
  assert.ok(readPaper('counterfoil', bag, 1))
  assert.ok(bag.paperSeen('counterfoil') && !bag.paperSeen('counterfoil', true))
  assert.ok(readPaper('counterfoil', bag, 1, true))
  assert.ok(readPaper('counterfoil', bag, 1) && readPaper('counterfoil', bag, 1, true))
  assert.equal(storage.writes, 2)
  assert.deepEqual(load().state().paperSeen, { counterfoil: 3 })
  bag.nextDay()
  const morning = load()
  assert.ok(morning.paperSeen('counterfoil') && morning.paperSeen('counterfoil', true))
  assert.equal(morning.roubles, 2500)
})

test('invalid fields cannot manufacture ownership or pre-read a future pickup', () => {
  const { load } = file({ claim: { stage: 'return', mark: 'pine' }, learned: ['addressed'],
    papers: ['workOrder', 'summitCopy', 'tracing-ice'],
    paperSeen: { workOrder: 4, summitCopy: '1', 'tracing-ice': true, waybill: 1, fax: 1, bad: 3 } })
  const bag = load()
  assert.equal(bag.state().paperSeen, undefined)
  for (const id of ['waybill', 'fax', 'bad', null, ['workOrder'], 'constructor', '__proto__']) {
    assert.ok(!bag.paperSeen(id) && !bag.markPaperSeen(id))
  }
  assert.ok(bag.takePaper('fax') && !bag.paperSeen('fax'))
  assert.ok(!bag.markPaperSeen('workOrder', 'back'))
  assert.ok(bag.markPaperSeen('summitCopy'))
  assert.deepEqual(load().state().paperSeen, { summitCopy: 1 })
})

test('discovery and read marks commit together and failed attempts leave the original paper retryable', () => {
  for (const [id, seed, check] of [
    ['fax', {}, bag => bag.checkedDate === 4 && bag.knows('slip')],
    ['duplicate', { claim: { stage: 'posted', mark: 'pine', source: '1,2' }, duplicateSource: '3,4' },
      bag => bag.checkedDate === 4 && bag.claimStage === 'copy'],
    ['waybill', { ...linked, weighbill: 2 }, bag => bag.weighbill === 3],
  ]) {
    const { load, storage } = file({ ...seed, papers: [id] }), bag = load()
    storage.full = true
    assert.ok(!readPaper(id, bag, 4), id)
    for (const copy of [bag, load()]) {
      assert.ok(!copy.paperSeen(id) && !check(copy), id)
      assert.equal(copy.checkedDate, 0)
    }
    storage.full = false
    assert.ok(readPaper(id, bag, 4) && readPaper(id, bag, 4), id)
    assert.equal(storage.writes, 1, id)
    const after = load()
    assert.ok(after.paperSeen(id) && check(after), id)
    assert.ok(!after.paperSeen(id, true))
  }
})

test('the reverse has an independent transaction and the order callback waits for a successful read', () => {
  const { load, storage } = file({ ...linked, papers: ['workOrder'], weighbill: 3 }), bag = load()
  let shared = false
  const order = () => readPaper('workOrder', bag, 1, false, () => { shared = true })
  assert.ok(readPaper('waybill', bag, 1))
  storage.full = true
  assert.ok(!order() && !shared)
  assert.ok(!readPaper('waybill', bag, 1, true))
  for (const copy of [bag, load()]) {
    assert.ok(copy.paperSeen('waybill') && !copy.paperSeen('waybill', true))
    assert.ok(!copy.knows('roll-back') && !copy.paperSeen('workOrder'))
  }
  storage.full = false
  assert.ok(order() && shared)
  assert.ok(readPaper('waybill', bag, 1, true))
  assert.ok(readPaper('waybill', bag, 1, true))
  assert.ok(load().paperSeen('waybill', true) && load().knows('roll-back'))
  assert.equal(storage.writes, 3)
})

test('a new day clears yesterday’s sheets and a consumed copy cannot mark the next one read', () => {
  const { load } = file({ ...linked, weighbill: 3, tracings: ['watch', 'karta', 'pogoda'], counterfoil: true,
    clips: { map: 'karta' }, food: { karta: 1 }, papers: ['earnings', 'mail'],
    earnings: [{ id: 'rest-baikal', count: 1, amount: 5 }],
    pendingEarnings: [{ id: 'rest-baikal', count: 2, amount: 10 }],
    parcels: [{ id: 'alenka', count: 2, source: '3,4', ready: true, overnight: true }] })
  const point = { x: 573, z: -1481, yaw: 1.25 }
  const bag = load()
  assert.ok(bag.copyStop(point))
  for (const id of ['mail', 'earnings', 'carbonCopy']) assert.ok(readPaper(id, bag, 1))
  bag.nextDay()
  assert.deepEqual(load().state().paperSeen, { carbonCopy: 1 })
  for (const id of ['mail', 'earnings']) assert.ok(bag.takePaper(id) && !bag.paperSeen(id))
  assert.ok(bag.clearStop(bag.carbonStop))
  assert.equal(load().state().paperSeen, undefined)
  assert.ok(bag.copyStop(point) && !bag.paperSeen('carbonCopy'))
  assert.ok(!load().paperSeen('carbonCopy'))
})

test('new stamps update the printed face without forgetting the drawing on the back', () => {
  const night = { id: 'alenka', source: '1,2', dest: '3,4' }
  const { load, storage } = file({ ...linked, railway: 1, postmarks: { night },
    parcels: [{ id: 'buratino', count: 1, source: night.dest, ready: true, overnight: false }] })
  const bag = load()
  assert.ok(readPaper('railTicket', bag, 1))
  assert.ok(readPaper('postmarks', bag, 1) && readPaper('postmarks', bag, 1, true))
  assert.ok(load().knows('post-line'))
  storage.full = true
  assert.ok(!bag.railwayStep(2) && !bag.collect(night.source, 'buratino'))
  assert.ok(bag.paperSeen('railTicket') && bag.paperSeen('postmarks'))
  storage.full = false
  assert.ok(bag.railwayStep(2) && bag.collect(night.source, 'buratino'))
  assert.deepEqual(load().state().paperSeen, { postmarks: 2 })
  assert.ok(bag.markPaperSeen('railTicket') && bag.markPaperSeen('postmarks'))
  assert.ok(bag.matchPostmarks())
  assert.ok(!bag.paperSeen('railTicket') && !bag.paperSeen('postmarks'))
  assert.ok(load().paperSeen('postmarks', true))
})

test('the two sides of the impression slip change independently', () => {
  const { load } = file({ ...linked, railway: 2, weighbill: 3 })
  const bag = load()
  assert.ok(bag.traceLoop('station') && bag.learn(comparisonId('station')))
  assert.ok(readPaper('impressions', bag, 1) && readPaper('impressions', bag, 1, true))
  assert.ok(bag.traceLoop('scales'))
  assert.deepEqual(load().state().paperSeen, { impressions: 2 })
  assert.ok(readPaper('impressions', bag, 1) && bag.learn(comparisonId('scales')))
  assert.deepEqual(load().state().paperSeen, { impressions: 1 })
})

test('personal marks stay inside the original story slot and never appear in Explore', () => {
  const seed = { papers: ['workOrder'], paperSeen: { workOrder: 1 } }
  const { load } = file(seed)
  assert.ok(load().paperSeen('workOrder'))
  play('tuesday', 'abcdef123456')
  const friend = load()
  assert.ok(friend.takePaper('workOrder') && !friend.paperSeen('workOrder'))
  play('explore')
  const explore = file(seed).load()
  assert.ok(!explore.paperSeen('workOrder') && !explore.markPaperSeen('workOrder'))
  assert.equal(explore.state().paperSeen, undefined)
  play('tuesday')
  assert.ok(load().paperSeen('workOrder'))
})
