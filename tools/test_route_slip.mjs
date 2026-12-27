import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket, stampPrice } from '../src/pocket.js'
import { clues, questBits } from '../src/questTracker.js'
import { collectionPanel } from '../src/collection.js'
import { routeRecord, receiptPanel, notebookInsert } from '../src/routeSlip.js'
import { topOf, tops } from '../src/summitPlan.js'
import { surveyPoint } from '../src/surveyPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

const load = save => pocket(undefined, () => ({ getItem: () => JSON.stringify(save), setItem() {} }), null)
const all = clues.copy | clues.receipt
const state = discoveries => ({ watch: { day: 4 }, discoveries, overnight: { gear: true, limit: 0 } })

test('no paper leaks before installation, and the two partial records have distinct readings in both languages', () => {
  const bag = load({ neural: true })
  const note = (bits, near) => routeRecord(state(bits), bag, point => {
    assert.equal(point, near)
    return '1.1 km'
  })
  assert.equal(routeRecord(state(all), load({})), '')
  assert.equal(note(0), '')
  for (let i = 0; i < 2; i++) {
    const slip = note(clues.receipt, surveyPoint)
    assert.match(slip, /096°/)
    assert.match(slip, /1\.1 km/)
    assert.doesNotMatch(slip, /[Pp]unch|[Пп]робить/)
    assert.match(note(clues.receipt | questBits({ surveyOn: true }, bag), topOf('cliff')), /1\.1 km/)
    assert.match(receiptPanel(clues.receipt), /data-file-slip/)
    assert.match(note(clues.copy), english ? /Express/ : /Срочная/)
    assert.match(notebookInsert(false), /aria-expanded="false"/)
    assert.match(notebookInsert(true), /aria-expanded="true"/)
    assert.match(note(all), /0 \/ 12/)
    toggleLanguage()
  }
})

test('only the bin offers a fare, for an unpaid personal signature, in either language', () => {
  const bag = load({ neural: true, signed: ['lovers', 'cliff'], currency: 2, roubles: stampPrice })
  const panel = (bits, paid) => collectionPanel({ x: 2, z: 3, i: 1 }, bag, () => '', 0, state(bits), true, paid)
  assert.doesNotMatch(panel(clues.receipt), /data-stamp/)
  assert.doesNotMatch(panel(clues.copy), /data-stamp/)
  assert.doesNotMatch(routeRecord(state(all), bag), /data-stamp/)
  assert.equal(panel(all).match(/data-stamp=/g).length, 2)
  assert.ok(bag.stampTop('cliff', true, true))
  for (let i = 0; i < 2; i++) {
    const page = panel(all, 'cliff')
    assert.match(page, /routePaid/)
    assert.ok(page.includes(english ? '−2,500 ₽' : '−2\u00a0500 ₽'))
    assert.doesNotMatch(page, /data-stamp="cliff"/)
    assert.match(page, /data-stamp="lovers" disabled/)
    assert.equal(routeRecord(state(all), bag).match(/class="punched"/g).length, 1)
    toggleLanguage()
  }
})

test('every third punch changes the printed message without changing the count of holes', () => {
  const lines = new Set()
  for (const n of [1, 3, 6, 9, 12]) {
    const signed = tops.slice(0, n).map(top => top.id)
    const paper = routeRecord(state(all), load({ neural: true, signed, stamped: signed }))
    assert.equal(paper.match(/class="punched"/g).length, n)
    lines.add(paper.match(/<p>(.+?)<\/p>/)[1])
  }
  assert.equal(lines.size, 5)
})
