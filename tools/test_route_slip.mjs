import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket, stampPrice } from '../src/pocket.js'
import { clues, questBits } from '../src/questTracker.js'
import { collectionPanel } from '../src/collection.js'
import { travelPaper } from '../src/travelPaper.js'
import { readPaper } from '../src/paperReading.js'
import { routeRecord, ridgeSketch, notebookInsert, paperBearing } from '../src/routeSlip.js'
import { dispatchPoint, trail } from '../src/quarryPath.js'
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
    assert.match(note(clues.copy), english ? /Express/ : /Срочная/)
    assert.match(notebookInsert(false), english ? /Take a copy/ : /Взять копию/)
    assert.match(notebookInsert(true), english ? /Hold your copy/ : /Достать копию/)
    assert.match(note(all), /0 \/ 12/)
    toggleLanguage()
  }
})

test('the phone only compares the chair legs with the dents after I turn over my own receipt', () => {
  for (let i = 0; i < 2; i++) {
    const bag = load({ neural: true, issued: true, food: { alenka: 1 } })
    const s = { ...state(clues.receipt), sharedJournal: true }
    const slip = () => routeRecord(s, bag)
    const crew = english ? /crew/ : /бригаде/
    const back = english ? /Four dents/ : /четыре вмятины/
    assert.match(slip(), crew)
    assert.doesNotMatch(slip(), back)
    assert.ok(bag.deposit('alenka', 'a'))
    bag.nextDay()
    assert.ok(bag.collect('b'))
    assert.match(slip(), crew)
    assert.ok(readPaper('receipt', bag, 2))
    assert.doesNotMatch(slip(), crew)
    assert.doesNotMatch(slip(), back)
    assert.match(slip(), english ? /empty chair/ : /пустой стул/)
    assert.ok(readPaper('receipt', bag, 2, true))
    assert.match(slip(), back)
    toggleLanguage()
  }
})

test('the printed course stays fixed while the personal bearing changes at the recorder', () => {
  const bag = load({ neural: true })
  const started = clues.receipt, checked = started | questBits({ surveyOn: true }, bag)
  const bearing = at => at === surveyPoint ? '1600 m · N' : '192 m · SE'
  for (let i = 0; i < 2; i++) {
    const print = travelPaper('receipt', state(started), bag).front
    const sketch = ridgeSketch()
    assert.match(print, /ridgeSketch/)
    assert.match(print, /096°/)
    assert.match(sketch, english ? /role="img" aria-label="[^"]*striped poles with red flags[^"]*green tin/ :
      /role="img" aria-label="[^"]*полосатых вешек с красными флажками[^"]*зелёной жестянке/)
    assert.ok(sketch.includes(english ? '247 m · 096°' : '247 м · 096°'))
    assert.doesNotMatch(print, /ridgeBearing/)
    const first = routeRecord(state(started), bag, bearing)
    const next = routeRecord(state(checked), bag, bearing)
    assert.ok(first.includes(sketch) && next.includes(sketch))
    assert.match(first, /ridgeBearing.*1600 m · N/)
    assert.match(next, /ridgeBearing.*192 m · SE/)
    for (const bits of [0, clues.copy, all]) assert.doesNotMatch(routeRecord(state(bits), bag, bearing), /ridgeSketch|ridgeBearing/)
    toggleLanguage()
  }
})

test('a live bearing follows either approach without turning a printed course into a waypoint', () => {
  const bag = load({ neural: true })
  const cliff = topOf('cliff')
  const read = (x, z, target, bits = clues.receipt) => {
    const s = { ...state(bits), x, z }
    return routeRecord(s, bag, (at, precise) => {
      assert.equal(at, target)
      assert.equal(precise, true)
      return paperBearing(s, at)
    })
  }
  assert.match(read(1211, 94, surveyPoint), /ridgeBearing.*351°/)
  assert.match(read(947.1, -1424, surveyPoint), /ridgeBearing.*000°/)
  assert.match(read(cliff.x - 15, cliff.z, cliff), /ridgeBearing.*090°/)
  assert.match(read(cliff.x + 15, cliff.z, cliff), /ridgeBearing.*270°/)
  assert.match(read(cliff.x, cliff.z - 15, cliff), /ridgeBearing.*180°/)
  const used = clues.receipt | questBits({ surveyOn: true }, bag)
  assert.match(read(surveyPoint.x, surveyPoint.z, cliff, used), /ridgeBearing.*096°/)
})

test('the first personal punch prints the turn from the dispatch box to post 01', () => {
  const signed = ['school'], bag = load({ neural: true, signed, stamped: signed })
  const friend = load({ neural: true, signed })
  const paper = (who, bits = all) => routeRecord(state(bits), who)
  assert.doesNotMatch(paper(friend), /transferStub/)
  assert.doesNotMatch(paper(friend, all | clues.dispatch), /transferStub/)
  assert.doesNotMatch(paper(bag, clues.receipt), /transferStub/)
  assert.equal(paperBearing(dispatchPoint, trail[1]), '257°')
  for (let i = 0; i < 2; i++) {
    const stub = paper(bag).split('class="transferStub"')[1]
    assert.ok(stub.includes(topOf('rovnoye').name[Number(english)]))
    assert.match(stub, english ? /west to yellow post 01/ : /на запад к жёлтому столбику 01/)
    assert.ok(stub.includes(english ? '13 m · 257°' : '13 м · 257°'))
    assert.ok(paper(bag, all | clues.dispatch).includes(stub))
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
