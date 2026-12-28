import assert from 'node:assert/strict'
import test from 'node:test'
import { channelFor } from '../src/claimPlan.js'
import { foodIds } from '../src/foodPlan.js'
import { ownKey, play } from '../src/gameMode.js'
import { readGift } from '../src/handoff.js'
import { english, toggleLanguage } from '../src/language.js'
import { inspectionTarget, inventoryGrid } from '../src/inventoryGrid.js'
import { pockets } from '../src/items.js'
import { fits, kinds, space } from '../src/lostPlan.js'
import { isPaper, looseIds, paperIds, stripId } from '../src/paperPlan.js'
import { readPaper } from '../src/paperReading.js'
import { paperFaces } from '../src/paperView.js'
import { pocket, slotOf } from '../src/pocket.js'
import { installCanvas, paint } from './pageParts.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function file(seed = {}) {
  const records = new Map([[ownKey('pocket.v1'), JSON.stringify(seed)]])
  const storage = {
    getItem: key => records.get(key),
    setItem(key, record) {
      if (storage.full) throw Error('quota')
      records.set(key, record)
    },
  }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}

const linked = { issued: true, neural: true }
const folder = (bag, s = {}) => pockets(s, bag).find(item => item.slot === 'papers')

test('each kind has a personal, printable face in both languages', t => {
  const initial = english
  t.after(() => { if (english !== initial) toggleLanguage() })
  installCanvas()
  t.mock.method(document, 'createElement', () => ({ getContext: () => paint, toDataURL: () => 'data:image/png;base64,AA==' }))
  const parcel = { id: 'alenka', source: '100,200', dest: '300,400' }
  const evidence = {
    claim: { mark: 'pine' }, postmarks: { night: parcel }, freight: parcel,
    earnings: [{ id: 'rest-alenka', count: 2, amount: 30 }], earningsBonus: 5,
    railway: 2, hatchMask: 3, calendar: { count: 2, empty: 2 }, loopMask: 15, weighbill: 3,
    solvedSketch: () => true, knows: () => true, stamped: ['cliff'], carbonStop: { x: 11, z: 55 },
  }
  const s = { x: 1, z: 2, discoveries: 0 }
  for (const id of paperIds) {
    assert.equal(readGift(JSON.stringify({ k: id })), undefined, id)
    for (const language of ['ru', 'en']) {
      if (english !== (language === 'en')) toggleLanguage()
      const { front, back } = paperFaces(id, s, evidence, [])
      assert.match(front, /^<svg/, id)
      assert.doesNotMatch(front + (back ?? ''), /NaN|undefined|\[object Object\]/, id)
    }
  }
  const sheet = () => paperFaces('impressions', s, evidence)
  assert.match(sheet().back, /23:59/)
  evidence.knows = () => false
  assert.equal(sheet().back, undefined)
})

test('loose papers share one assignable slot and each can be inspected while another is held', () => {
  const { load } = file({ papers: ['fax'] }) // an older unsigned sheet
  const bag = load(), s = { mode: 'walk', paper: 'summitCopy' }
  for (const id of ['summitCopy', 'workOrder', 'tracing-air']) assert.ok(bag.takePaper(id))
  const entries = pockets(s, bag)
  const papers = folder(bag, s)
  assert.equal(entries.filter(item => item.slot === 'papers').length, 1)
  assert.equal(papers.count, 3)
  assert.equal(papers.id, s.paper)
  assert.ok(papers.held)
  assert.notEqual(papers.key, bag.slotFor('fax'))
  assert.equal(inspectionTarget(entries, 'papers'), s.paper)
  assert.equal(inspectionTarget(entries, 'papers', null, 'workOrder'), 'workOrder')
  assert.equal(inspectionTarget(entries, 'papers', null, 'fax'), undefined)
  assert.equal(inspectionTarget(entries, 'papers', null, 'counterfoil'), undefined)
  assert.equal(s.paper, 'summitCopy')
  bag.assignSlot('papers', '8')
  const later = load()
  assert.equal(later.itemAt('8'), 'papers')
  assert.ok(folder(later).items.every(item => item.key === '8' && slotOf(item.id) === 'papers'))
  later.nextDay()
  assert.equal(folder(load()).key, '8')
  assert.deepEqual(load().papers, ['summitCopy', 'workOrder', 'tracing-air'])
})

test('a full bag with every shortcut occupied still fits the complete paper folder', () => {
  const food = Object.fromEntries(foodIds.slice(0, 20).map(id => [id, 1]))
  const { load } = file({ food, learned: ['pinned-date'] })
  const bag = load(), s = { mode: 'walk' }
  const grid = bag => inventoryGrid(pockets(s, bag), space(bag), bag)
  const before = grid(bag).slice(0, 10).map(item => item.id)
  assert.equal(kinds(s, bag).length, space(bag))
  for (const id of ['envelope', 'summitCopy', 'tracing-call']) {
    assert.ok(fits(s, bag, id) && bag.takePaper(id))
    assert.ok(!bag.takePaper(id))
  }
  assert.ok(bag.tearPage(1))
  const after = load(), cells = grid(after)
  assert.equal(kinds(s, after).length, space(after))
  assert.deepEqual(cells.slice(0, 10).map(item => item.id), before)
  assert.equal(cells.find(item => item?.slot === 'papers').count, 4)
  assert.ok(Object.keys(food).every(id => cells.some(item => item?.id === id)))
})

test('daily statements expire while the parcel, pass, and independently earned papers survive', () => {
  const { load } = file({ ...linked, signed: ['school'], stamped: ['school'], railway: 3, receipt: true,
    earnings: [{ id: 'rest-baikal', count: 1, amount: 5 }], earningsBonus: 2500, currency: 2, roubles: 10,
    parcels: [{ id: 'alenka', count: 2, source: '1,2', ready: true, overnight: true }] })
  const bag = load()
  for (const id of ['earnings', 'mail', 'summitCopy']) assert.ok(bag.takePaper(id))
  assert.ok(bag.tearPage(1))
  assert.ok(bag.traceLoop('echo'))
  const earned = ['receipt', 'railTicket', 'summitPass', 'calendarLeaf', 'impressions']
  const later = load()
  for (const id of earned) {
    assert.ok(later.hasPaper(id), id)
    assert.ok(!later.takePaper(id), id)
    assert.ok(!later.state().papers.includes(id), id)
  }
  for (const id of later.papers) assert.ok(readPaper(id, later, 1))
  assert.equal(later.roubles, 10)
  assert.ok(later.hasMail)
  later.nextDay()
  const morning = load()
  assert.deepEqual(new Set(morning.papers), new Set([...earned, 'summitCopy']))
  assert.equal(morning.roubles, 10)
  assert.ok(!morning.takePaper('earnings'))
  assert.ok(morning.takePaper('mail'))
  assert.ok(morning.collect('3,4', 'alenka', true))
  assert.ok(load().hasPaper('mail') && !load().hasMail)
})

test('the envelope, marked duplicate and reply survive only their own transaction boundaries', () => {
  const { load, storage } = file()
  let bag = load()
  const line = [10, 43, -1, 62, 90]
  assert.ok(bag.takePaper('envelope'))
  assert.ok(bag.fileClaim('pine', '1,2', line))
  assert.ok(!load().hasPaper('envelope'))
  for (const source of ['1,2', 'invalid', null]) assert.ok(!bag.takePaper('duplicate', source))
  storage.full = true
  assert.ok(!bag.takePaper('duplicate', '3,4'))
  assert.equal(bag.paperData('duplicate'), undefined)
  storage.full = false
  assert.ok(bag.takePaper('duplicate', '3,4'))
  bag.nextDay()
  bag = load()
  assert.equal(bag.paperData('duplicate'), '3,4')
  assert.equal(bag.claimStage, 'posted')
  storage.full = true
  assert.ok(!readPaper('duplicate', bag, 2))
  for (const copy of [bag, load()]) {
    assert.equal(copy.claimStage, 'posted')
    assert.equal(copy.checkedDate, 0)
    assert.equal(copy.paperData('duplicate'), '3,4')
    assert.deepEqual(copy.pencil, line)
  }
  storage.full = false
  assert.ok(readPaper('duplicate', bag, 2))
  assert.ok(bag.fileClaim('tune', channelFor('pine')))
  assert.ok(bag.fileClaim('feed') && bag.takePaper('fax') && readPaper('fax', bag, 2))
  bag.nextDay()
  bag = load()
  assert.ok(bag.takePaper('reply') && readPaper('reply', bag, 3))
  assert.ok(!bag.knows('fold'))
  assert.ok(bag.liftSlip(3))
  assert.ok(!load().hasPaper('reply') && load().hasPaper('duplicate'))
  assert.deepEqual(load().pencil, line)
})

test('failed saves roll back a tracing and a torn strip, then allow retry', () => {
  const { load, storage } = file()
  const bag = load(), strip = stripId('Tishka')
  assert.ok(bag.takePaper('workOrder'))
  storage.full = true
  assert.ok(!bag.takePaper('tracing-ice'))
  assert.ok(!bag.hear('Tishka', true))
  assert.ok(!bag.traceLoop('echo'))
  for (const check of [bag, load()]) {
    assert.deepEqual(check.papers, ['workOrder'])
    assert.ok(!check.heard.has('Tishka'))
  }
  storage.full = false
  assert.ok(bag.takePaper('tracing-ice'))
  assert.ok(!bag.takePaper(strip))
  assert.ok(bag.hear('Tishka', true))
  assert.ok(bag.traceLoop('echo'))
  bag.nextDay()
  assert.deepEqual(new Set(load().papers), new Set([strip, 'tracing-ice', 'impressions', 'workOrder']))
  assert.ok(!file({ heard: ['Tishka'] }).load().hasPaper(strip))
})

test('bad IDs, unearned rewards and malformed duplicate sources cannot populate the folder', () => {
  const bogus = ['papers', 'constructor', '__proto__', 'toString', 'stripFake', ['fax'], null, true, 1, {}]
  const earned = paperIds.filter(id => !looseIds.includes(id))
  const bag = file({ papers: ['workOrder', 'workOrder', 'duplicate', stripId('Tishka'), ...bogus, ...earned],
    claim: { mark: 'fish', source: '1,2' }, duplicateSource: '1,2' }).load()
  assert.deepEqual(bag.papers, ['workOrder'])
  assert.deepEqual(bag.state().papers, ['workOrder'])
  assert.ok(bogus.every(id => !isPaper(id)))
  for (const id of [...bogus, ...earned]) {
    assert.ok(!bag.hasPaper(id) && !bag.takePaper(id))
    assert.ok(!readPaper(id, bag, 1))
  }
  assert.deepEqual(file({ papers: 'workOrder' }).load().papers, [])
})

test('loose and earned entries stay private to a story slot, including on Explore imports', () => {
  const seed = { ...linked, papers: ['workOrder', 'tracing-ice'], loopMask: 1, receipt: true, weighbill: 3 }
  const { load } = file(seed)
  const mine = load()
  assert.ok(mine.hasPaper('receipt') && mine.hasPaper('waybill') && mine.hasPaper('workOrder'))
  play('tuesday', 'abcdef123456')
  assert.deepEqual(load().papers, [])
  assert.ok(load().takePaper('summitCopy'))
  play('explore')
  assert.deepEqual(mine.papers, [])
  assert.equal(folder(mine), undefined)
  for (const bag of [load(), file(seed).load()]) {
    assert.deepEqual(bag.papers, [])
    assert.equal(folder(bag), undefined)
    for (const id of paperIds) assert.ok(!bag.hasPaper(id) && !bag.takePaper(id))
  }
  play('tuesday')
  assert.ok(load().hasPaper('workOrder') && !load().hasPaper('summitCopy'))
})
