import assert from 'node:assert/strict'
import test from 'node:test'
import { claimPaper } from '../src/claimPaper.js'
import { faxArt } from '../src/faxArt.js'
import { play } from '../src/gameMode.js'
import { printFace, printPages, readPrint, rollerMarks } from '../src/homePrint.js'
import { paperFaces } from '../src/paperView.js'
import { readPaper } from '../src/paperReading.js'
import { pocket } from '../src/pocket.js'
import { dayPlan } from '../src/questTracker.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
const sheet = { name: 'Черничный пирог', date: 'Вт, 14 июня 06:19', page: 1, lines: ['черника', 'two cups of flour'] }
function file(initial = {}) {
  let data = JSON.stringify(initial)
  const store = {
    getItem() { return data },
    setItem(k, text) { if (store.full) throw Error('quota'); data = text },
  }
  return { store, load: () => pocket(undefined, () => store, null) }
}

test('a real personal page occupies the tray, then the Papers slot, without waking the service', () => {
  const { load } = file(), first = load()
  assert.ok(!first.takePaper('printout'))
  assert.ok(first.queuePrint(sheet))
  assert.ok(!first.queuePrint(sheet) && !first.hasPaper('printout'))
  const owner = load()
  assert.deepEqual(owner.queuedPrint, sheet)
  assert.ok(owner.takePaper('printout'))
  assert.equal(owner.queuedPrint, undefined)
  assert.ok(!owner.takePaper('printout'))
  assert.deepEqual(owner.papers, ['printout'])
  const bag = load()
  assert.deepEqual(bag.printout, sheet)
  assert.ok(!bag.paperSeen('printout') && readPaper('printout', bag, 1))
  assert.ok(load().paperSeen('printout'))
  assert.deepEqual(dayPlan(0, {}, bag), [])
  assert.equal(bag.claimStage, '')
  assert.ok(!bag.knows('addressed') && !bag.hasToken && !bag.needsFax)
  const { front, back } = paperFaces('printout', {}, bag)
  assert.equal(back, undefined)
  assert.ok(front.includes(sheet.name) && front.includes(sheet.date) && front.includes(sheet.lines[0]))
  assert.doesNotMatch(JSON.stringify(bag.state()), /черника|flour|пирог/)
  assert.equal(file().load().queuedPrint, undefined)
  assert.ok(bag.queuePrint({ ...sheet, page: 2 }))
  assert.deepEqual(bag.printout, sheet)
  bag.nextDay()
  const next = load()
  assert.equal(next.queuedPrint, undefined)
  assert.equal(next.printout, undefined)
  assert.deepEqual(next.papers, [])
  assert.ok(!next.paperSeen('printout') && !next.hasToken)
})

test('a failed print or pickup keeps both old and new pages where the player left them', () => {
  const { load, store } = file(), bag = load()
  store.full = true
  assert.ok(!bag.queuePrint(sheet) && !bag.queuedPrint)
  store.full = false
  assert.ok(bag.queuePrint(sheet) && bag.takePaper('printout') && readPaper('printout', bag, 1))
  const second = { ...sheet, page: 2 }
  assert.ok(bag.queuePrint(second))
  store.full = true
  assert.ok(!bag.takePaper('printout') && bag.paperSeen('printout'))
  assert.deepEqual(bag.printout, sheet)
  assert.deepEqual(bag.queuedPrint, second)
  store.full = false
  assert.ok(bag.takePaper('printout'))
  assert.ok(!bag.paperSeen('printout'))
  assert.deepEqual(load().printout, second)
})

test('only the physical sheet and subsequent deliveries carry the roller mark', () => {
  const bag = { claim: { mark: 'moon' }, knows: () => true }
  const nick = rollerMarks()
  assert.ok(!printFace(sheet, true).includes(nick))
  assert.ok(printFace(sheet).includes(nick))
  assert.ok(faxArt(bag).includes(nick))
  assert.ok(claimPaper('reply', {}, bag).front.includes(nick))
  assert.ok(!claimPaper('duplicate', {}, bag).front.includes(nick))
})

test('long Cyrillic lines, words, blank lines and tabs survive the page break as plain text', () => {
  const text = 'ёж\r\n\tМука\n' + '\n'.repeat(15) + '🔑'.repeat(39)
  const pages = printPages(text)
  assert.equal(pages.length, 2)
  assert.deepEqual(printPages('я'.repeat(34) + ' '), [['я'.repeat(34)]])
  assert.deepEqual(pages[0].slice(0, 3), ['ёж', '    Мука', ''])
  assert.deepEqual(pages[1], ['🔑'.repeat(34), '🔑'.repeat(5)])
  assert.equal(printPages('две '.repeat(250)).flat().join(' ').trim().replace(/ +/g, ' '), 'две '.repeat(250).trim())
  const line = '</text><image href="a" />'
  const art = printFace({ ...sheet, lines: [line, '14 & 14'], name: '<script>' })
  assert.ok(art.includes('&lt;/text&gt;') && art.includes('&amp;') && art.includes('&lt;script&gt;'))
  assert.doesNotMatch(art, /<script|<image/)
})

test('unknown documents cannot put a sheet in the folder or start a print in Explore', () => {
  for (const wrong of [null, {}, { ...sheet, lines: [] }, { ...sheet, page: -9 }, { ...sheet, date: 14 },
    { ...sheet, lines: ['a'.repeat(99)] }, { ...sheet, lines: Array(18).fill('a') }, { ...sheet, lines: [1] }]) {
    const bag = file({ printout: wrong, queuedPrint: wrong, papers: ['printout'] }).load()
    assert.equal(readPrint(wrong), undefined)
    assert.ok(!bag.hasPaper('printout') && !bag.queuedPrint && !bag.queuePrint(wrong))
  }
  play('explore')
  const other = file({ printout: sheet, queuedPrint: sheet }).load()
  assert.ok(!other.queuePrint(sheet) && !other.queuedPrint && !other.printout && !other.hasPaper('printout'))
})

test('a date on a fresh page is personal evidence even without an address or an objective', () => {
  const { load, store } = file(), bag = load()
  assert.ok(!bag.readPrintout(1))
  assert.ok(bag.queuePrint(sheet) && bag.takePaper('printout'))
  assert.ok(!bag.checkedDate)
  assert.ok(readPaper('printout', bag, 1))
  assert.equal(load().checkedDate, 1)
  assert.ok(readPaper('printout', bag, 2))
  assert.ok(!load().noticedRepeat, 'reading yesterday’s paper twice')
  bag.nextDay()
  const later = { ...sheet, date: 'Tue, 14 Jun 10:59' }
  assert.ok(bag.queuePrint(later) && bag.takePaper('printout'))
  store.full = true
  assert.ok(!readPaper('printout', bag, 2))
  assert.ok(!bag.noticedRepeat && !bag.paperSeen('printout'))
  store.full = false
  assert.ok(readPaper('printout', bag, 2))
  const after = load()
  assert.ok(after.noticedRepeat)
  assert.ok(!after.claimStage && !after.hasToken && !after.needsFax && !after.knows('addressed'))
  assert.deepEqual(dayPlan(0, {}, after), [])
  assert.ok(!after.canPinDate && !after.linked)
})

test('a typed date and invalid footer confer no evidence', () => {
  const bag = file().load()
  for (const date of ['', 'Tue, 14 Jun 24:00', 'Tue, 14 Jun 06:60', 'Вт, 14 июня 05:59']) {
    assert.ok(bag.queuePrint({ ...sheet, date, lines: [sheet.date] }))
    assert.ok(bag.takePaper('printout') && readPaper('printout', bag, 4))
    assert.ok(!bag.checkedDate && !bag.noticedRepeat)
  }
})
