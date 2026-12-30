import { addressPrinter, collectToken, deliver } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { app, newPage } from './smallPage.mjs'
import { chipCard, collectionNote } from '../src/collection.js'
import { daySheet } from '../src/daySheet.js'
import { dialId, sockets } from '../src/dialPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { mapperId } from '../src/mapperPlan.js'
import { readPaper } from '../src/paperReading.js'
import { pocket } from '../src/pocket.js'
import { shiftRecord } from '../src/quarryShift.js'
import { clues, dayContext, dayPlan, knowsWorkshop, morningCups, mountQuest, questBits, questMask, questRows } from '../src/questTracker.js'
import { hookId, wireId } from '../src/strandTools.js'

function walk(t, settings = {}) {
  play('tuesday')
  newPage()
  if (!english) toggleLanguage()
  t.after(() => {
    play('explore')
    if (english) toggleLanguage()
  })
  const saved = new Map([['kuznechnoe.tuesday.v2.pocket.v1', JSON.stringify(settings)]])
  window.location = location
  window.localStorage = {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  }
  return pocket(undefined, () => window.localStorage, null)
}
const registered = t => walk(t, { neural: true, issued: true, delivered: true })
const mount = () => mountQuest({ app, icon: () => '' })
const open = bits => questRows(bits).filter(row => !row.done).map(row => row.text)

test('a new morning and every neighbourhood are quiet before the first discovery', t => {
  const bag = walk(t)
  assert.deepEqual(questRows(0), [])
  for (const [x, z] of [[1211, 94], [1188, 114], [427, -97], [464, -110], [579, -113], [265, -126], [947, -1524], [0, 0]]) {
    for (const timeOfDay of ['morning', 'daytime', 'night']) {
      const s = { x, z, timeOfDay, grandma: { basket: timeOfDay === 'daytime' } }
      assert.deepEqual(questRows(questBits(s, bag), s, bag), [])
    }
  }
  play('explore')
  assert.equal(questBits({}, bag), 0)
  mount()(0)
  assert.equal(app.querySelector('#questTracker'), null)
})

test('both lists turn personal observations into objectives, even with the whole crew log', t => {
  const bag = walk(t), s = { x: 1211, z: 94, watch: { day: 1 } }
  const update = mountQuest({ app, s, bag, icon: () => '' })
  const panel = app.querySelector('#questTracker'), button = panel.querySelector('button')
  const check = (en, ru) => {
    const rows = dayPlan(questMask, s, bag)
    assert.deepEqual(rows.map(r => r.text), [[ru, en]])
    for (const [label, goal] of [['Objectives', en], ['Цели', ru]]) {
      update(questMask)
      assert.equal(button['aria-label'], label)
      assert.equal(button.textContent, label)
      assert.equal(panel.querySelector('ul').textContent, goal)
      toggleLanguage()
    }
  }
  update(questMask)
  assert.ok(panel.hidden)
  assert.ok(!bag.takePaper('fax'))
  assert.ok(bag.takePaper('envelope'))
  check('Examine the envelope', 'Разобраться с конвертом')
  assert.ok(bag.fileClaim('pine', '118541,11423'))
  check('Find the source of the knock', 'Выяснить, откуда стучали')
  assert.ok(bag.takePaper('duplicate', '118830,11534'))
  assert.ok(readPaper('duplicate', bag, 1))
  check('Check the back of the duplicate', 'Заглянуть на оборот копии')
  assert.ok(readPaper('duplicate', bag, 1, true))
  check('Find the TV in the sketch', 'Найти телевизор с рисунка')
  bag.observeDate(1)
  assert.ok(bag.fileClaim('tune', 5))
  check('Try the duplicate in a printer', 'Попробовать копию в принтере')
  assert.ok(bag.fileClaim('feed'))
  check('Check the printer tray', 'Проверить лоток')
  assert.ok(bag.takePaper('fax'))
  check('Examine the printout', 'Осмотреть распечатку')
  assert.ok(bag.readFax(1))
  check('Check the date tomorrow', 'Завтра проверить дату')
  bag.nextDay()
  s.watch.day++
  check('Compare the dates on the slips', 'Сверить даты на листках')
  assert.ok(bag.observeDate(s.watch.day))
  check('Check the tray again', 'Проверить лоток ещё раз')
})

test('starting at the lids never invents an earlier fax reading', t => {
  const bag = walk(t), s = { watch: { day: 1 } }
  bag.observeDate(1)
  assert.ok(bag.fileClaim('moon', '118541,11423'))
  assert.ok(bag.fileClaim('copy', '118830,11534'))
  assert.ok(bag.fileClaim('tune', 2))
  const [row] = dayPlan(0, s, bag)
  assert.doesNotMatch(row.detail.join(' '), /fax|факс|repeat|повтор/i)
  assert.doesNotMatch(row.detail.join(' '), /05:59|06:01|lamp|ламп/)
  assert.match(row.detail[1], /return address is blank/)
  assert.equal(bag.noticedRepeat, false)
})

test('shared clues do not expose the token, or reveal what is inside before the player investigates', t => {
  const bag = walk(t), s = { x: 1211, z: 94 }
  const leads = bits => questRows(bits | questBits(s, bag), s, bag).filter(row => !row.done).map(row => row.text)
  assert.deepEqual(leads(questMask), [])
  assert.equal(bag.installChip(), false)
  assert.ok(deliver(bag) && bag.takeToken())
  assert.deepEqual(leads(0), ['Inspect the warm seam on the token'])
  assert.deepEqual(leads(questMask), leads(0))
  assert.doesNotMatch(JSON.stringify(dayPlan(questMask, s, bag)), /chip|install|TV|contacts|compass|чип|контакт|телевизор/i)
  assert.ok(!bag.installChip() && bag.studyToken())
  assert.deepEqual(leads(0), ['Try on the insert'])
  assert.ok(bag.installChip())
  assert.deepEqual(leads(0), ['Check the stamp on the old TV'])
  assert.deepEqual(leads(clues.air), leads(0))
  bag.buyFood(mapperId)
  assert.deepEqual(leads(clues.air), leads(0))
  assert.ok(bag.registerKit())
  assert.deepEqual(leads(0), ['Check the lids that answered'])
  assert.deepEqual(leads(clues.call), leads(0))
  assert.deepEqual(open(questBits(s, bag)), [])
})

test('a token can be inspected again in either language without installing or identifying the insert', t => {
  const bag = walk(t), card = () => chipCard({ mode: 'walk', watch: {} }, bag, () => '')
  assert.equal(card(), '')
  assert.ok(deliver(bag) && bag.takeToken())
  assert.match(card(), /thin seam/)
  assert.doesNotMatch(card(), /thin insert/)
  assert.ok(bag.studyToken())
  for (let i = 0; i < 2; i++) {
    assert.match(card(), /data-inspect-token/)
    assert.match(card(), /thin insert|тонкая пластинка/)
    assert.doesNotMatch(card(), /data-install-chip|neural|behind your ear|compass|old TV|нейро|за ухом|компас|телевизор/i)
    toggleLanguage()
  }
  assert.ok(bag.installChip())
  assert.doesNotMatch(card(), /data-inspect-token/)
  assert.match(card(), /Compass/)
})

test('ordinary repairs stay off the tracker and only concrete observations supply leads', t => {
  const bag = registered(t), s = { x: 1211, z: 94 }
  const leads = bits => questRows(bits | questBits(s, bag), s, bag).filter(row => !row.done).map(row => row.text)
  assert.deepEqual(leads(clues.air), [])
  assert.deepEqual(leads(clues.call), [])
  assert.deepEqual(leads(clues.shift), ['Check the duty desk'])
  assert.deepEqual(leads(clues.ice), [])
  assert.deepEqual(leads(clues.meter).sort(), ['Look behind the garages', 'Power the yard'])
  bag.buyFood(mapperId)
  assert.deepEqual(leads(clues.air), [])
})

test('the telephone circuit follows a real diagram or an actual ring, never just a shared power flag', t => {
  const bag = walk(t, { issued: true, neural: true, weighbill: 2, delivered: true })
  const s = { x: 458, z: -104, watch: { day: 4 }, sharedJournal: true }
  const leads = () => dayPlan(questBits(s, bag), s, bag, Infinity)
  assert.ok(readPaper('meterStrip', bag, 4))
  assert.ok(!leads().some(row => row.task === 'circuit'))
  s.feederOn = true
  assert.ok(!leads().some(row => row.task === 'handsets'))
  assert.ok(readPaper('meterStrip', bag, 4, true))
  assert.equal(leads()[0].text[1], 'Try the paired phones')
  assert.equal(leads()[0].paper, 'meterStrip')
  s.feederOn = false
  assert.equal(leads()[0].text[1], 'Check the meter contacts')
  assert.doesNotMatch(JSON.stringify(leads()), /garage|stamp hides|lamp|chair/)
  s.direct = { age: 0 }
  assert.equal(leads()[0].text[1], 'Answer the ringing phone')
  s.direct.answered = true
  assert.ok(!leads().some(row => row.task === 'handsets'))
  assert.ok(!bag.knows('direct-line'))
  assert.ok(bag.learn('direct-line'))
  delete s.direct
  assert.ok(!leads().some(row => ['circuit', 'handsets'].includes(row.task)))
  assert.ok(!bag.knows('line-tag'))
})

test('tea, the hook and the mark follow the actual conversation', t => {
  const bag = registered(t), s = { x: 1211, z: 94 }
  const todo = () => questRows(questBits(s, bag), s, bag).filter(row => !row.done).map(row => row.text)
  bag.rememberGrandma('greet')
  assert.deepEqual(todo(), ['Share tea with Grandma'])
  bag.rememberGrandma('tea')
  assert.deepEqual(todo(), [], 'a plain breakfast gave no hook clue')
  bag.learn('hook-knot')
  assert.deepEqual(todo(), ['Search by the blue ring'])
  bag.buyFood(hookId)
  assert.deepEqual(todo(), ['Show Grandma the hook'])
  bag.rememberGrandma('show')
  assert.deepEqual(todo(), ['Follow the quarry mark'])
})

test('a hook found after an ordinary toast lets a walker choose who to ask', t => {
  const bag = registered(t), s = { x: 1211, z: 94 }
  bag.rememberGrandma('tea')
  bag.buyFood(hookId)
  const text = () => dayPlan(questBits(s, bag), s, bag, 100).map(goal => goal.text[1])
  assert.ok(!text().some(line => line.includes('Grandma')), 'no unexplained instruction on pickup')
  bag.rememberGrandma('show')
  assert.ok(text().includes('Follow the quarry mark'), 'a spontaneous conversation still works')
})

test('a single switch is enough to explain the search for the other one', t => {
  const bag = registered(t)
  const s = { x: 427, z: -97, strandA: true }
  assert.deepEqual(dayPlan(questBits(s, bag), s, bag).map(row => row.text[1]), ['Power the yard'])
  assert.match(dayPlan(questBits(s, bag), s, bag)[0].detail[1], /other yard switch/)
})

test('an early find opens just the next lead, even before going home', t => {
  const bag = registered(t)
  bag.takeDial()
  let bits = questBits({}, bag)
  for (const [i, hint] of [/clock/, /weather/, /season/].entries()) {
    assert.match(open(bits)[0], hint)
    bag.buyFood(sockets[i])
    assert.ok(bag.fitDial(sockets[i]))
    bits |= questBits({}, bag)
  }
  assert.ok(bag.fitDial())
  bits |= questBits({}, bag)
  assert.doesNotMatch(open(bits).join(' '), /clock|weather|season/)
})

test('the group follows the yard from either side, even if the tools change hands', t => {
  const one = registered(t), two = registered(t)
  one.buyFood(wireId)
  two.buyFood(hookId)
  two.eatFood(hookId)
  const bits = questBits({}, one) | questBits({}, two)
  assert.match(open(bits)[0], /Power/)
  const together = questBits({ strandA: true, strandB: true }, one)
  assert.equal(together, questBits({ strandWire: true }, one))
  assert.match(open(bits | together)[0], /latch/)
  const yard = together | questBits({ strandLatch: true }, two)
  assert.match(open(yard)[0], /door/)
  const room = yard | questBits({ foldOn: true }, two)
  assert.match(open(room).join(' '), /Refit/)
  one.rememberGrandma('sew')
  one.tryPair('felt')
  assert.ok(one.retrofit('felt'))
  assert.doesNotMatch(open(room | questBits({}, one)).join(' '), /Refit|7–20/)
})

test('a complete walk retires every clue, including optional papers', t => {
  const bag = registered(t)
  for (const act of ['greet', 'tea', 'show', 'sew']) bag.rememberGrandma(act)
  bag.note('devices', mapperId)
  bag.buyFood(hookId)
  bag.buyFood(wireId)
  bag.takeDial(3)
  bag.tryPair('felt')
  bag.retrofit('felt')
  const s = { strandPower: true, strandSpan: true, strandLatch: true, foldOn: true, surveyOn: true, feederOn: true }
  const bits = questBits(s, bag)
  assert.equal(Object.values(clues).reduce((seen, bit) => seen | bit, bits), questMask)
  assert.deepEqual(questRows(bits), [])
  assert.deepEqual(questRows(questMask), [])
})

test('the panel folds, responds to the language and rests between discoveries', t => {
  const bag = walk(t), update = mount()
  const panel = app.querySelector('#questTracker'), button = panel.querySelector('button')
  const list = panel.querySelector('ul')
  update(0, false)
  assert.ok(panel.hidden)
  update(0)
  assert.ok(panel.hidden)
  update(clues.air)
  assert.ok(panel.hidden)
  update(clues.shift)
  assert.ok(!panel.hidden)
  const first = list.firstChild
  update(clues.shift)
  assert.equal(list.firstChild, first)
  button.fire('click')
  assert.ok(list.hidden)
  bag.rememberGrandma('greet')
  toggleLanguage()
  update(questBits({}, bag))
  assert.ok(list.hidden)
  assert.match(list.textContent, /бабушке/)
  assert.equal(list.querySelectorAll('.done').length, 1)
  panel.remove()
  const next = mount()
  next(0)
  assert.ok(app.querySelector('#questList').hidden)
  next(questMask)
  assert.ok(app.querySelector('#questTracker').hidden)
})

test('home, roadside and yard give local leads from the same discoveries', t => {
  const bag = walk(t)
  bag.rememberGrandma('greet')
  assert.ok(collectToken(bag) && bag.installChip())
  bag.buyFood(mapperId)
  bag.registerKit()
  const bits = questBits({}, bag)
  const home = { x: 1211, z: 94 }, street = { x: 1190, z: 115 }
  const todo = (bits, at) => questRows(bits, at, bag).filter(r => !r.done).map(r => r.text)
  assert.match(todo(bits, home).join(' '), /Share tea/)
  assert.deepEqual(todo(bits, street), ['Check the lids that answered'])
  const tea = dayPlan(bits, street, bag, Infinity).find(r => r.text[1] === 'Share tea with Grandma')
  assert.ok(tea && bag.focusOn(String(tea.task)))
  assert.deepEqual(todo(bits, street), ['Share tea with Grandma'])
  assert.ok(bag.focusOn(''))
  assert.doesNotMatch(todo(bits, street).join(' '), /blue ring/)
  bag.buyFood(hookId)
  assert.doesNotMatch(todo(questBits({}, bag), street).join(' '), /blue ring/)
  const asleep = todo(bits, { ...home, timeOfDay: 'night' })
  assert.doesNotMatch(asleep.join(' '), /Share tea|Show Grandma/)
  bag.rememberGrandma('show')
  bag.buyFood(wireId)
  const yard = { x: 429, z: -99 }
  const previous = questBits({ strandWire: true, strandLatch: true }, bag)
  assert.match(todo(previous, yard)[0], /Restore/)
  yard.strandPower = true
  assert.match(todo(previous, yard)[0], /latch/)
  yard.strandLatch = true
  assert.match(todo(previous, yard)[0], /door/)
  const memory = previous | questBits({ foldOn: true }, bag)
  assert.ok(knowsWorkshop(memory))
  assert.match(todo(memory, home)[0], /7–20/)
  assert.doesNotMatch(todo(memory, home).join(' '), /Refit/)
  bag.rememberGrandma('sew')
  assert.doesNotMatch(todo(memory, home).join(' '), /7–20/)
})

test('a local fitting and an active bin both need a real supply in hand', t => {
  const bag = registered(t)
  bag.buyFood('alenka')
  bag.nextDay()
  assert.ok(bag.knows('carry-loss'))
  bag.takeDial(0)
  const bits = questBits({}, bag)
  const s = { x: 462, z: -107, watch: { late: false }, overnight: { limit: 0, gear: true } }
  const leads = () => questRows(bits, s, bag).filter(r => !r.done).map(r => r.text)
  assert.match(leads()[0], /clock/)
  bag.buyFood(sockets[0])
  assert.match(leads()[0], /Fit the capacitor/)
  s.watch.late = true
  assert.match(leads()[0], /in a bin/)
  assert.ok(bag.deposit(sockets[0], 'a'))
  bag.buyFood('alenka')
  assert.doesNotMatch(leads().join(' '), /in a bin|Fit the capacitor/)
  s.overnight.limit = 1
  assert.match(leads()[0], /in a bin/)
  assert.ok(bag.collect('a', sockets[0]))
  bag.fitDial(sockets[0])
  assert.ok(bag.deposit('alenka', 'a'))
  assert.doesNotMatch(leads().join(' '), /in a bin|Fit the capacitor/)
})

test('a companion’s discovery cannot claim another player’s personal shortcut', t => {
  const bag = walk(t)
  const home = { x: 1211, z: 94 }
  assert.deepEqual(questRows(questMask, home, bag), [])
  assert.ok(collectToken(bag) && bag.installChip())
  const personal = () => questRows(questMask, home, bag).map(row => row.text).join(' ')
  assert.doesNotMatch(personal(), /7–20|Share tea with Grandma|Clock in/)
  assert.match(personal(), /own map/)
  bag.buyFood(mapperId)
  bag.rememberGrandma('greet')
  assert.match(personal(), /Share tea with Grandma/)
  bag.rememberGrandma('tea')
  assert.doesNotMatch(personal(), /blue ring/)
  bag.learn('hook-knot')
  assert.match(personal(), /blue ring/)
  bag.buyFood(hookId)
  assert.match(personal(), /Show Grandma/)
  bag.rememberGrandma('show')
  assert.match(personal(), /7–20/)
  bag.rememberGrandma('sew')
  assert.doesNotMatch(personal(), /7–20/)
  assert.doesNotMatch(personal(), /lids that answered/)
  assert.match(personal(), /Restart the recorder/)
  bag.buyFood('alenka')
  assert.ok(bag.deposit('alenka', 'a', 3, true))
  bag.nextDay({ gear: true, limit: 3 })
  assert.match(questRows(questMask, { x: 1190, z: 115 }, bag).find(row => !row.done).text, /parcel/)
  assert.ok(bag.collect('b', 'alenka', true))
  const nearby = () => questRows(questMask, { x: 1190, z: 115 }, bag)
  assert.match(nearby().find(row => !row.done).text, /recorder/)
  assert.ok(bag.retrofit('lens'))
  assert.deepEqual(nearby().filter(row => !row.done).map(row => row.text), ['Check the weight'])
  assert.equal(bag.weighbill, 0)
  const unsigned = questRows(questMask & (clues.dispatch - 1), { x: 1190, z: 115 }, bag)
  assert.deepEqual(unsigned.filter(row => !row.done).map(row => row.text), ['Sign the notebook'])
})

test('the morning table follows shared milestones and fits a full group', t => {
  const bag = walk(t)
  const cups = n => morningCups(questBits({}, bag), n)
  assert.equal(cups(1), 0)
  bag.rememberGrandma('tea')
  assert.equal(cups(1), 1)
  assert.equal(cups(4), 4)
  bag.rememberGrandma('sew')
  assert.equal(cups(1), 2)
  assert.equal(cups(4), 5)
})

test('friends unlock storage together but each fits the parts that match their own sockets', t => {
  const lead = registered(t), bag = registered(t)
  lead.takeDial(2)
  lead.buyFood(wireId)
  const bits = questBits({}, lead)
  const todo = (x, z) => questRows(bits, { x, z }, bag).filter(r => !r.done).map(r => r.text)
  const desk = () => todo(457, -103)
  assert.deepEqual(desk(), ['Find your own device'])
  assert.doesNotMatch(desk().join(' '), /weather|season/)
  bag.takeDial()
  bag.buyFood(sockets[0])
  assert.deepEqual(desk(), ['Fit the capacitor'])
  bag.fitDial(sockets[0])
  assert.deepEqual(desk(), ['Check the weather symbol'])
  bag.fitDial()
  assert.match(desk()[0], /capacitor/)
  const garages = () => todo(435.5, -110)
  assert.match(garages()[0], /own wire rocket/)
  assert.doesNotMatch(garages().join(' '), /capacitor/)
  const here = { x: 435.5, z: -110 }
  assert.ok(dayPlan(bits, here, bag, Infinity).some(row => row.text[1] === 'Fit the capacitor'))
  assert.notEqual(dayContext(here, bag), dayContext({ ...here, food: dialId }, bag))
  const inHand = questRows(bits, { ...here, food: dialId }, bag).filter(r => !r.done)
  assert.deepEqual(inHand.map(r => r.text), ['Fit the capacitor'])
  assert.doesNotMatch(todo(265, -126).join(' '), /Link the banks/)
  bag.buyFood(wireId)
  assert.doesNotMatch(todo(265, -126).join(' '), /Link the banks|quarry mark/)
  assert.ok(lead.learn('wire-stamp'))
  assert.doesNotMatch(todo(265, -126).join(' '), /Link the banks|quarry mark/)
  const reel = dayPlan(bits, { x: 265, z: -126 }, bag, Infinity).find(row => row.task === 'reel')
  assert.equal(reel.inspect, wireId)
  assert.ok(bag.learn('wire-stamp'))
  assert.match(todo(265, -126)[0], /Link the banks/)
})

test('a guest sees one open personal map lead even after the crew has already found it', t => {
  const bag = registered(t)
  play('tuesday', '0123456789ab')
  const bits = 131072 | 1 | 2 | 4
  for (const at of [{ x: 1211, z: 94 }, { x: 1190, z: 115 }]) {
    at.sharedJournal = true
    const rows = questRows(bits, at, bag)
    assert.deepEqual(rows.filter(row => /own map/.test(row.text)), [{ text: 'Find your own map', done: false }])
    assert.doesNotMatch(rows.map(row => row.text).join(' '), /Clock in|bins/)
    assert.match(dayPlan(bits, at, bag).find(row => /own map/.test(row.text[1])).detail[1], /group found/)
  }
})

test('the yard keeps its latch lead, the duty room points back to the live meter and remembers the connection', t => {
  const bag = registered(t)
  const s = { x: 429, z: -99, strandWire: true }
  let bits = questBits(s, bag)
  const leads = () => questRows(bits, s, bag).filter(r => !r.done).map(r => r.text)
  assert.match(leads()[0], /latch/)
  assert.doesNotMatch(leads().join(' '), /return line/)
  Object.assign(s, { x: 458, z: -104 })
  assert.doesNotMatch(leads().join(' '), /return line/)
  bits |= clues.meter
  assert.match(leads()[0], /return line/)
  s.feederOn = true
  bits |= questBits(s, bag)
  assert.doesNotMatch(leads().join(' '), /return line/)
  Object.assign(s, { strandWire: false, feederOn: false, surveyOn: true })
  assert.doesNotMatch(leads().join(' '), /return line/)
  bag.buyFood('alenka')
  assert.ok(bag.deposit('alenka', '123,456'))
  assert.match(leads()[0], /return line/)
  s.surveyOn = false
  assert.doesNotMatch(leads().join(' '), /return line/)
})

test('receipt first, copy first and express post give different leads with the same eventual route', t => {
  const bag = walk(t, { neural: true, issued: true, food: { alenka: 2 } })
  const street = { x: 1188, z: 115 }
  const leads = (bits, place = street) => dayPlan(bits | questBits(place, bag), place, bag).map(row => row.text[1])
  const both = clues.receipt | clues.copy
  assert.ok(bag.deposit('alenka', 'a'))
  assert.ok(bag.expedite() && bag.collect('b'))
  assert.deepEqual(leads(0), ['Collect an overnight parcel'])
  assert.deepEqual(leads(clues.copy), ['Try the overnight post'])
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay()
  assert.deepEqual(leads(clues.copy)[0], 'Collect your parcel')
  assert.ok(bag.collect('b'))
  assert.deepEqual(leads(0), ['Examine the night receipt', 'Compare postmarks at a bin'])
  assert.deepEqual(leads(clues.copy), leads(0))
  assert.ok(readPaper('receipt', bag, 2))
  assert.deepEqual(leads(0), ['Compare postmarks at a bin', 'Check the departure point'])
  assert.ok(bag.matchPostmarks())
  assert.deepEqual(leads(0), ['Show the print at the station', 'Check the departure point'])
  for (const step of [1, 2, 3]) assert.ok(bag.railwayStep(step))
  assert.equal(leads(0)[0], 'Show the print at the station')
  assert.ok(bag.claimBay())
  assert.deepEqual(leads(0), ['Check the departure point'])
  const recorder = { x: 947, z: -1524, surveyOn: true }
  assert.deepEqual(leads(0, recorder), ['Check the tin', 'Refit the binoculars'])
  const hill = { x: 1193, z: -1498 }
  assert.deepEqual(leads(0, hill), ['Check the tin'])
  assert.deepEqual(leads(both, hill), ['Sign the notebook'])
  assert.doesNotMatch(leads(both).join(' '), /dispatch|lids that answered|receipt/)
})

test('reaching the cairn first uses the sketch without marking the recorder for another walker', t => {
  const bag = walk(t, { neural: true, issued: true })
  const cliff = { x: 1205, z: -1498 }, town = { x: 1188, z: 115 }
  const lead = (s, extra = 0) => dayPlan(1 | clues.receipt | extra, s, bag)[0]
  const here = lead(cliff)
  assert.equal(here.task, clues.copy)
  assert.equal(here.after, clues.receipt)
  assert.match(here.detail[1], /between the stones/)
  assert.doesNotMatch(here.detail[1], /recorder|east/)
  assert.equal(lead(town).text[1], 'Check the departure point')
  const started = questBits({ surveyOn: true }, bag)
  assert.match(lead(town, started).detail[1], /red flags/)
  assert.deepEqual(lead(cliff, started).detail, here.detail)
})

test('the cost and first ticket are grounded in this walker’s own signatures and wallet', t => {
  const bag = walk(t, { neural: true, signed: ['school'] })
  const s = { x: 1188, z: 115, discoveries: 1 | clues.copy | clues.receipt }
  const leads = () => dayPlan(s.discoveries, s, bag).map(row => row.text[1])
  assert.deepEqual(leads(), ['Find banknotes or recycle empties'])
  assert.ok(bag.recycle(5, true))
  assert.deepEqual(leads(), ['Punch a ticket at a bin'])
  assert.ok(bag.stampTop('school', true, true))
  assert.deepEqual(leads(), ['Check the transfer'])
})

test('coming back to the lids with a signature follows the pass even on a live line', t => {
  const bag = walk(t, { issued: true, neural: true, signed: ['school'], food: { alenka: 2 } })
  const s = { x: 1188, z: 115, feederOn: true }
  const bits = () => questBits(s, bag) | (bag.paperSeen('summitCopy') ? clues.copy : 0)
  const plan = () => dayPlan(bits(), s, bag, Infinity).map(row => row.text[1])
  const walkList = () => questRows(bits(), s, bag).filter(row => !row.done).map(row => row.text)
  bag.rememberGrandma('tea')
  bag.learn('hook-knot')
  assert.ok(bag.deposit('alenka', 'a'))
  assert.deepEqual(walkList(), ['Check the morning post'])
  bag.nextDay()
  assert.ok(bag.collect('b'))
  assert.deepEqual(walkList(), ['Examine the night receipt'])
  assert.ok(readPaper('receipt', bag, 2))
  assert.equal(plan()[0], 'Try express delivery')
  assert.ok(bag.takePaper('summitCopy'))
  assert.deepEqual(walkList(), ['Examine the insert from the tin'])
  assert.ok(readPaper('summitCopy', bag, 2))
  assert.ok(bag.recycle(5, true))
  assert.equal(walkList()[0], 'Punch a ticket at a bin')
  assert.ok(bag.stampTop('school', true, true))
  assert.deepEqual(walkList(), ['Check the transfer'])
  assert.ok(plan().includes('Try express delivery'))
  assert.ok(plan().includes('Search by the blue ring'))
  assert.ok(bag.focusOn('post'))
  assert.equal(walkList()[0], 'Try express delivery')
  assert.ok(bag.focusOn(''))
  assert.equal(walkList()[0], 'Check the transfer')
})

test('throwing away an unread quarry strip does not show the next destination', t => {
  const bag = walk(t, { issued: true, neural: true, delivered: true, signed: ['school'], stamped: ['school'] })
  const bits = 1 | 512 | 1024 | clues.receipt | clues.copy | clues.dispatch | clues.left | clues.right | clues.developed | clues.weighed
  const s = { x: 573, z: -1481, watch: { day: 4 }, discoveries: bits }
  const lead = () => dayPlan(bits, s, bag, Infinity).find(row => row.task === 'quarry')
  for (const [stage, id] of [[1, 'rubbing'], [2, 'meterStrip']]) {
    assert.ok(bag.fileWeighing(stage))
    const before = lead()
    assert.equal(before.paper, id)
    assert.ok(bag.crumple(id))
    assert.deepEqual(lead(), before)
    assert.equal(shiftRecord(s, bag), '')
    assert.ok(bag.unfold(id) && readPaper(id, bag, 4))
    const after = lead()
    assert.notDeepEqual(after, before)
    assert.ok(bag.crumple(id))
    assert.deepEqual(lead(), after)
    assert.ok(shiftRecord(s, bag))
  }
})

test('the scale, the meter and the phones follow the side of the strip I saw', t => {
  const bag = walk(t, { issued: true, neural: true, delivered: true, signed: ['school'], stamped: ['school'] })
  const s = { x: 573, z: -1481, sharedJournal: true }
  let bits = 1 | 512 | 1024 | clues.receipt | clues.copy | clues.dispatch | clues.left | clues.right
  const hud = () => questRows(bits, s, bag)
  const active = () => hud().filter(row => !row.done).map(row => row.text)
  assert.deepEqual(hud()[0], { text: 'Chip both edges', done: true })
  assert.deepEqual(active(), ['Leave the sample overnight'])
  bits |= clues.developed | clues.weighed
  assert.ok(bag.fileWeighing(1))
  s.paper = 'rubbing'
  assert.deepEqual(active(), ['Examine the scale strip'])
  assert.ok(readPaper('rubbing', bag, 4))
  assert.deepEqual(active(), ['Check the duty room meter'])
  const stamp = dayPlan(bits, s, bag)[0]
  assert.match(stamp.detail[1], /stamp.*old substation/i)
  assert.doesNotMatch(stamp.detail.join(' '), /align|second strip|same paper|совмест|вторую лент/i)
  assert.equal(bag.hasPaper('meterStrip'), false)
  Object.assign(s, { x: 458, z: -104, paper: 'meterStrip' })
  assert.ok(bag.fileWeighing(2))
  assert.deepEqual(active(), ['Examine the meter strip'])
  assert.ok(readPaper('meterStrip', bag, 4))
  assert.deepEqual(active(), ['Check the printer at home'])
  assert.ok(readPaper('meterStrip', bag, 4, true))
  assert.deepEqual(active(), ['Check the meter contacts'])
  assert.ok(dayPlan(bits, s, bag, Infinity).some(row => row.task === 'quarry'))
  Object.assign(s, { x: 1211, z: 94 })
  assert.deepEqual(active(), ['Check the printer at home'])
})

test('an earlier group fitting neither spends someone else’s refit nor hides their other bench', t => {
  const bag = registered(t), other = registered(t)
  const box = { x: 947, z: -1524, surveyOn: true, foldOn: true }
  const workshop = { ...box, x: 423, z: -89 }
  other.retrofit('lens')
  bag.tryPair('felt')
  const group = questBits(box, other)
  const leads = place => dayPlan(group, place, bag).map(row => row.text[1])
  assert.ok(leads(box).includes('Refit the binoculars'))
  assert.ok(leads(workshop).includes('Refit the slippers'))
  bag.retrofit('felt')
  assert.ok(leads(box).includes('Refit the binoculars'))
  bag.retrofit('lens')
  assert.doesNotMatch(leads(box).join(' '), /Refit/)
})

test('personal mail leads survive a morning and never assume a shared stamp is yours', t => {
  const bag = walk(t, { neural: true, issued: true, food: { alenka: 2 } })
  const s = { x: 1188, z: 115 }
  const leads = () => dayPlan(questBits(s, bag) | clues.receipt, s, bag).map(row => row.text[1])
  assert.ok(bag.deposit('alenka', 'a') && bag.expedite())
  assert.equal(leads()[0], 'Collect your parcel')
  assert.ok(bag.collect('b'))
  bag.nextDay()
  assert.ok(!bag.expressUsed)
  assert.equal(leads()[0], 'Collect an overnight parcel')
  assert.ok(!leads().includes('Compare postmarks at a bin'))
})

test('the second service is suggested only after seeing a delivery and powering the line', t => {
  const bag = walk(t, { neural: true, issued: true, food: { alenka: 2 } })
  const s = { x: 1188, z: 115, feederOn: true }
  const leads = () => dayPlan(questBits(s, bag), s, bag).map(row => row.text[1])
  assert.ok(!leads().includes('Try express delivery'))
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay()
  assert.ok(bag.collect('b'))
  assert.ok(readPaper('receipt', bag, 2))
  s.feederOn = false
  assert.ok(!leads().includes('Try express delivery'))
  s.feederOn = true
  assert.equal(leads()[0], 'Try express delivery')
})

test('the folded print gives a personal lead that hands off to the yard, meter and next pickup', t => {
  const bag = walk(t, { neural: true, issued: true, food: { alenka: 2 } })
  const s = { x: 1188, z: 115 }
  const panel = mountQuest({ app, s, bag, icon: () => '' })
  const hud = () => app.querySelector('#questList').textContent
  assert.ok(bag.deposit('alenka', '118541,11423'))
  bag.nextDay()
  assert.ok(bag.collect('118830,11534'))
  assert.ok(readPaper('receipt', bag, 2))
  let bits = questBits(s, bag)
  const plan = () => dayPlan(bits, s, bag, Infinity).map(row => row.text[1])
  panel(bits)
  assert.match(hud(), /Examine the night postmark/)
  assert.doesNotMatch(hud(), /meter in the sketch/)
  bag.learn('post-line')
  panel(bits)
  assert.match(hud(), /meter in the sketch/)
  assert.ok(plan().slice(0, 2).includes('Find the meter in the sketch'))
  Object.assign(s, { x: 458, z: -105 })
  bits |= clues.meter
  assert.equal(plan()[0], 'Power the yard')
  assert.ok(plan().includes('Look behind the garages'))
  assert.ok(!plan().includes('Find the meter in the sketch'))
  s.strandWire = true
  bits |= questBits(s, bag)
  assert.equal(plan()[0], 'Check the return line')
  s.feederOn = true
  assert.equal(plan()[0], 'Try express delivery')
  Object.assign(s, { x: 1188, z: 115 })
  assert.equal(plan()[0], 'Try express delivery')
  assert.ok(bag.deposit('alenka', '118541,11423') && bag.expedite())
  assert.equal(plan()[0], 'Collect your parcel')
  assert.ok(bag.collect('118830,11534'))
  assert.equal(plan()[0], 'Compare postmarks at a bin')
})

test('putting the token away remembers the sync and leaves a way back after sleeping', t => {
  const bag = registered(t), s = { x: 1211, z: 94 }
  const current = () => dayPlan(questMask, s, bag)[0].text[1]
  assert.ok(bag.clip('ear', null))
  assert.equal(current(), 'Put the token back on')
  bag.nextDay()
  assert.equal(current(), 'Recover your token')
  assert.ok(bag.takeToken())
  assert.equal(current(), 'Put the token back on')
  assert.ok(bag.clip('ear', 'token'))
  assert.notEqual(current(), 'Try on the insert')
})

test('the personal pin ranks only open leads, survives dawn and cannot reveal an undiscovered route', t => {
  const bag = registered(t), s = { x: 1190, z: 115 }
  assert.equal(bag.focusOn('<img>'), false)
  assert.ok(bag.focusOn('post-line'))
  assert.deepEqual(dayPlan(1, s, bag), [])
  const bits = 1 | 4 | clues.meter | clues.receipt
  const panel = mountQuest({ app, s, bag, icon: () => '' })
  const all = dayPlan(bits, s, bag, Infinity)
  assert.ok(all.length > 2)
  const map = all.find(row => row.task === 4)
  assert.doesNotMatch(map.detail[1], /crew|group/)
  const last = all.at(-1)
  panel(bits)
  assert.ok(!app.querySelector('#questList').textContent.includes(last.text[1]))
  assert.ok(bag.focusOn(String(last.task)))
  panel(bits)
  assert.ok(app.querySelector('#questList').textContent.includes(last.text[1]))
  assert.equal(dayPlan(bits, s, bag).length, 2)
  bag.nextDay()
  const loaded = pocket(undefined, () => window.localStorage, null)
  assert.equal(dayPlan(bits, s, loaded)[0].task, last.task)
  assert.deepEqual(dayPlan(1, s, loaded), [])
  assert.ok(loaded.focusOn(''))
  assert.equal(dayPlan(bits, s, loaded)[0].task, all[0].task)
  play('explore')
  assert.equal(loaded.focusOn('32'), false)
})

test('the first lid, supplies, posting, recall and pickup change both lists as they happen', t => {
  const bag = walk(t, { neural: true, issued: true })
  const s = { x: 1188, z: 115, overnight: { gear: true, limit: 0 } }
  const track = mountQuest({ app, s, bag, icon: () => '' })
  const expect = phrase => {
    const bits = questBits(s, bag)
    track(bits)
    assert.equal(dayPlan(bits, s, bag)[0].text[1], phrase)
    assert.ok(app.querySelector('#questList').textContent.includes(phrase))
  }
  expect('Check the lids that answered')
  bag.learn('bin')
  expect('Find something to post')
  bag.buyFood('alenka')
  expect('Send a test parcel')
  assert.ok(bag.deposit('alenka', 'a'))
  expect('Check the morning post')
  assert.ok(bag.collect('a'))
  expect('Send a test parcel')
  assert.ok(bag.deposit('alenka', 'a', 0, true, true))
  expect('Check the morning post')
  assert.ok(!bag.expedite())
  bag.nextDay()
  expect('Collect your parcel')
  assert.ok(bag.collect('b'))
  expect('Examine the night receipt')
  assert.ok(readPaper('receipt', bag, 2))
  expect('Check the departure point')
})

test('a late start and a shared carbon copy cannot skip a personal visit to the lid', t => {
  const s = { x: 1188, z: 115, watch: { late: true }, overnight: { gear: true, limit: 1 } }
  const solo = walk(t, { neural: true, issued: true, food: { alenka: 1 } })
  assert.equal(dayPlan(1, s, solo)[0].text[1], 'Check the lids that answered')
  const service = () => collectionNote({ ...s, neural: true }, solo, () => '', () => '', [])
  assert.doesNotMatch(service(), /Night collection|Pickup|Delivery/)
  assert.ok(solo.learn('bin'))
  assert.match(service(), /Night collection/)
  const bag = walk(t, { neural: true })
  s.sharedJournal = true
  const copy = 1 | clues.copy
  const active = (bits = copy) => questRows(bits, s, bag).filter(row => !row.done).map(row => row.text)
  assert.deepEqual(active(), ['Check the bins by the TV'])
  bag.learn('bin')
  assert.deepEqual(active(), ['Find something to post'])
  bag.buyFood('alenka')
  assert.deepEqual(active(1), ['Send a test parcel'])
  assert.deepEqual(active(), ['Try the overnight post'])
  assert.deepEqual(questRows(copy, s, bag)[0], { text: 'Crew found the carbon copy', done: true })
  assert.ok(bag.deposit('alenka', 'a', 1, true, true))
  bag.buyFood('buratino')
  assert.deepEqual(active(), ['Check the morning post'])
  bag.nextDay()
  assert.deepEqual(active(), ['Collect your parcel'])
})

test('collecting an express parcel before my first night cannot predict an empty pocket', t => {
  const s = { x: 1188, z: 115, watch: { late: true }, overnight: { gear: true, limit: 1 } }
  const bag = walk(t, { neural: true, issued: true, food: { alenka: 2 } })
  const reminder = () => dayPlan(questBits(s, bag), s, bag, Infinity).find(row => row.task === 'store')
  assert.ok(bag.learn('bin') && bag.deposit('alenka', 'a') && bag.expedite())
  assert.ok(bag.collect('b') && bag.delivered && !bag.receipt)
  assert.equal(reminder(), undefined)
  bag.nextDay()
  assert.ok(bag.knows('carry-loss') && !bag.portions('alenka'))
  assert.equal(reminder(), undefined)
  bag.buyFood('alenka')
  assert.match(reminder().detail[1], /my pockets.*23:59/)
  assert.equal(reminder().after, 0)
  s.watch.late = false
  assert.equal(reminder(), undefined)
})

test('a crew receipt opens the quarry without skipping my first lid, parcel or pickup', t => {
  const bag = walk(t, { neural: true })
  const s = { x: 1188, z: 115, sharedJournal: true, overnight: { gear: true, limit: 1 }, watch: { late: false } }
  const bits = 1 | clues.receipt
  const track = mountQuest({ app, s, bag, icon: () => '' })
  const mail = (phrase, shared = bits) => {
    track(shared)
    const plan = dayPlan(shared, s, bag, Infinity)
    const jobs = plan.filter(row => ['dispatch', 'parcel', 'store', 'post'].includes(row.task))
    assert.deepEqual(jobs.map(row => row.text[1]), phrase ? [phrase] : [])
    if (phrase) {
      assert.equal(plan[0].text[1], phrase)
      assert.ok(app.querySelector('#questList').textContent.includes(phrase))
    }
    return plan
  }
  const first = mail('Check the bins by the TV')
  assert.match(first[0].detail[1], /shared manifest/)
  assert.equal(first[1].text[1], 'Check the departure point')
  assert.deepEqual(questRows(bits, s, bag)[0], { text: 'Crew received the night receipt', done: true })
  s.watch.late = true
  bag.buyFood('alenka')
  mail('Check the bins by the TV')
  mail('Check the bins by the TV', 1 | clues.copy)
  bag.nextDay()
  s.watch.late = false
  bag.learn('bin')
  mail('Find something to post')
  bag.buyFood('alenka')
  mail('Send a test parcel')
  const both = bits | clues.copy
  assert.equal(mail('Send a test parcel', both)[1].text[1], 'Sign the notebook')
  assert.ok(bag.deposit('alenka', 'a', 1, true, true))
  bag.buyFood('buratino')
  s.watch.late = true
  mail('Check the morning post', both)
  s.watch.late = false
  assert.ok(bag.collect('a', 'alenka', true))
  mail('Send a test parcel', both)
  assert.ok(bag.deposit('alenka', 'a', 1, true, true))
  bag.nextDay()
  mail('Collect your parcel', both)
  assert.ok(bag.collect('b', 'alenka', true))
  assert.deepEqual(dayPlan(both, s, bag).map(row => row.text[1]), ['Sign the notebook', 'Examine the night postmark'])
  assert.ok(bag.receipt && bag.postmarks.night && !bag.postmarks.express)
})

test('receiving a crew discovery while holding my own unread sheet lets me look or put it away', t => {
  const bag = walk(t, { issued: true, neural: true, food: { alenka: 1 } })
  const s = { x: 1188, z: 115, sharedJournal: true, watch: { day: 4 }, overnight: { gear: true }, discoveries: 1 | clues.receipt }
  const track = mountQuest({ app, s, bag, icon: () => '' })
  const hud = () => {
    track(s.discoveries)
    return app.querySelector('#questList').textContent
  }
  const row = task => dayPlan(s.discoveries, s, bag, Infinity).find(x => x.task === task)
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay()
  assert.ok(bag.collect('b'))
  s.paper = 'receipt'
  assert.match(hud(), /Examine the night receipt/)
  s.paper = null
  assert.match(hud(), /Crew received/)
  s.paper = 'receipt'
  assert.ok(row('receipt') && !bag.paperSeen('receipt'))
  assert.ok(readPaper('receipt', bag, 4))
  assert.match(hud(), /Check the departure point/)
  assert.doesNotMatch(hud(), /Crew received/)
  assert.match(daySheet(s, bag, () => '', () => '100 m', []), /data-examine="receipt"/)
  s.discoveries |= clues.copy
  assert.equal(row('stamp').paper, undefined)
  assert.ok(bag.takePaper('summitCopy'))
  s.paper = 'summitCopy'
  assert.match(hud(), /Examine the insert/)
  s.paper = null
  assert.match(hud(), /Crew found the carbon copy/)
  assert.equal(row('stamp').paper, 'summitCopy')
  s.paper = 'summitCopy'
  assert.ok(readPaper('summitCopy', bag, 4))
  assert.match(hud(), /Read the carbon copy/)
  s.discoveries |= clues.dispatch
  assert.ok(bag.takePaper('workOrder'))
  s.paper = 'workOrder'
  assert.match(hud(), /Inspect the work order/)
  s.paper = null
  assert.match(hud(), /Crew read the shift order/)
  s.paper = 'workOrder'
  assert.match(hud(), /Inspect the work order/)
  assert.ok(readPaper('workOrder', bag, 4))
  assert.match(hud(), /Read the shift order/)
})

test('a new crew member at home gets a personal lid lead but no borrowed postmark or sketch', t => {
  const bag = walk(t, { neural: true })
  const s = { x: 1211, z: 94, sharedJournal: true, neural: true, overnight: { gear: true },
    discoveries: 1 | 4 | 32 | clues.meter | clues.receipt }
  const tasks = () => dayPlan(s.discoveries, s, bag).map(row => row.text[1])
  assert.equal(tasks()[0], 'Check the bins by the TV')
  assert.ok(bag.focusOn('4'))
  assert.match(tasks()[0], /own map/)
  assert.equal(tasks()[1], 'Check the bins by the TV')
  assert.doesNotMatch(collectionNote(s, bag, () => ''), /data-turn-stamp|meterSketch|Old parcel stub/)
})

test('the objective links only to a sheet I still own and never reads it on render', t => {
  const bag = walk(t)
  const s = { x: 1211, z: 94, timeOfDay: 'morning' }
  const sheet = () => daySheet(s, bag, () => '', () => '100 m', [])
  assert.ok(addressPrinter(bag))
  assert.doesNotMatch(sheet(), /data-examine="fax"/)
  assert.ok(bag.takePaper('fax'))
  assert.match(sheet(), /data-examine="fax"/)
  assert.ok(!bag.paperSeen('fax'))
  assert.ok(bag.readFax(1))
  bag.nextDay()
  assert.match(sheet(), /data-examine="fax"/)
  assert.equal(bag.claimStage, 'pending')
})

test('a real night print can be revisited after leaving the bin and through the next morning', t => {
  let bag = walk(t, { neural: true, issued: true, food: { alenka: 2 } })
  const s = { x: 1211, z: 94, neural: true, overnight: { gear: true }, discoveries: 1, timeOfDay: 'morning' }
  const sheet = () => daySheet(s, bag, () => '', () => '100 m', [])
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay()
  assert.doesNotMatch(sheet(), /data-turn-stamp|meterSketch|night postmark/)
  assert.ok(bag.collect('b'))
  s.discoveries = questBits(s, bag)
  bag.nextDay()
  bag = pocket(undefined, () => window.localStorage, null)
  const folded = sheet()
  assert.match(folded, /data-turn-stamp[^>]+Lift the corner of the night postmark/)
  assert.match(folded, /class="bluePlate"/)
  assert.doesNotMatch(folded, /meterSketch|postPencil|rotary phone|Old substation|Express mail/)
  assert.ok(!bag.knows('post-line') && bag.focusOn('post'))
  assert.equal(dayPlan(s.discoveries, s, bag)[0].text[1], 'Examine the night postmark')
  assert.ok(bag.learn('post-line'))
  const opened = sheet()
  assert.doesNotMatch(opened, /data-turn-stamp|data-stamp-back|Examine the night postmark/)
  assert.equal(opened.match(/class="meterSketch"/g)?.length, 1)
  assert.match(opened, /rotary phone/)
  s.discoveries |= clues.meter
  assert.match(sheet(), /data-stamp-back/)
  assert.equal(sheet().match(/class="meterSketch"/g)?.length, 1)
  bag.buyFood('alenka')
  assert.ok(bag.deposit('alenka', 'a') && bag.expedite() && bag.collect('b'))
  assert.doesNotMatch(sheet(), /data-turn-stamp|data-stamp-back|meterSketch/)
  assert.match(sheet(), /Compare postmarks at a bin/)
})

test('an old receipt keeps its route and earns a real print only after a fresh pickup', t => {
  const bag = walk(t, { neural: true, issued: true, delivered: true, receipt: true })
  const s = { x: 1188, z: 115, neural: true, overnight: { gear: true } }
  const bits = questBits(s, bag), panel = mountQuest({ app, s, bag, icon: () => '' })
  const hud = () => { panel(bits); return app.querySelector('#questList').textContent }
  const note = () => collectionNote(s, bag, () => '', () => '', [])
  assert.match(hud(), /Check the departure point/)
  assert.match(note(), /Old parcel stub/)
  assert.doesNotMatch(note(), /data-turn-stamp|meterSketch/)
  assert.ok(bag.learn('bin'))
  assert.match(hud(), /Find something to post/)
  bag.buyFood('alenka')
  assert.match(hud(), /Check the stamp on a new parcel/)
  assert.ok(bag.deposit('alenka', 'a'))
  assert.match(hud(), /Check the morning post/)
  bag.nextDay()
  assert.match(hud(), /Collect your parcel/)
  assert.deepEqual(bag.postmarks, {})
  assert.ok(bag.collect('b'))
  assert.match(hud(), /Check the departure point/)
  assert.match(note(), /data-turn-stamp/)
  assert.doesNotMatch(note(), /Old parcel stub/)
  assert.deepEqual(bag.postmarks.night, { id: 'alenka', source: 'a', dest: 'b' })
})

test('a personal express pickup leaves only the night postmark to try, even with a shared route', t => {
  const bag = walk(t, { neural: true, food: { alenka: 2 } })
  const s = { x: 1188, z: 115, sharedJournal: true, overnight: { gear: true } }
  const bits = 1 | clues.receipt | clues.copy
  const plan = () => dayPlan(bits, s, bag, Infinity).map(row => row.text[1])
  assert.ok(bag.deposit('alenka', 'a', 0, true) && bag.expedite(true))
  assert.deepEqual(plan(), ['Collect your parcel', 'Sign the notebook'])
  assert.ok(bag.collect('b', 'alenka', true))
  assert.deepEqual(plan(), ['Collect an overnight parcel', 'Sign the notebook'])
  assert.ok(!bag.receipt && bag.postmarks.express)
})

test('a numbered solo save has personal memories, even when the player left a map behind', t => {
  const bag = registered(t)
  play('tuesday', '0123456789ab')
  const s = { x: 1211, z: 94, sharedJournal: false }
  const rows = dayPlan(questBits(s, bag) | 4, s, bag)
  assert.match(rows[0].detail[1], /Last time/)
  assert.doesNotMatch(rows[0].detail[1], /group/)
})

test('both gate sketches can be read early, in either order, without naming unseen spares', t => {
  const bag = registered(t)
  const s = { x: 457, z: -104, timeOfDay: 'morning', overnight: {} }
  const update = () => { s.discoveries = questBits(s, bag) | clues.ice | clues.shift }
  const lead = () => dayPlan(s.discoveries, s, bag)[0]
  const page = () => daySheet(s, bag, () => '', () => '')
  assert.ok(bag.takeDial())
  update()
  assert.match(lead().detail[1], /470/)
  assert.doesNotMatch(page(), /capacitor|circuit board|transformer|stake by|sliding gate/)
  bag.buyFood(sockets[0])
  assert.match(lead().text[1], /capacitor/)
  assert.ok(bag.fitDial(sockets[0]))
  update()
  assert.match(lead().text[1], /sliding gate/)
  assert.doesNotMatch(page(), /data-examine="tracing-/)
  assert.ok(bag.takePaper('tracing-shift'))
  assert.match(page(), /data-examine="tracing-shift"[^]*data-examine="pogoda"/)
  bag.learn('west-gate')
  assert.match(lead().detail[1], /Copper tracks/)
  assert.doesNotMatch(page(), /sliding gate|circuit board/)
  bag.buyFood(sockets[1])
  assert.ok(bag.fitDial(sockets[1]))
  update()
  assert.match(lead().detail[1], /fishing box.*orange stake/)
  assert.doesNotMatch(page(), /transformer|data-examine="tracing-ice"/)
  assert.ok(bag.takePaper('tracing-ice'))
  assert.match(page(), /data-examine="tracing-ice"/)
  bag.buyFood(sockets[2])
  assert.match(lead().text[1], /transformer/)
  assert.doesNotMatch(page(), /stake by|sliding gate/)
  s.discoveries = questBits(s, bag)
  bag.eatFood(sockets[2])
  assert.match(lead().detail[1], /Red, yellow, blue, green/)
  assert.doesNotMatch(page(), /transformer|Zelyonaya/)
})

test('rain is a personal repair lead only while a real component is marked', t => {
  const bag = registered(t)
  assert.ok(bag.takeDial())
  const s = { x: 457, z: -104, discoveries: questBits({}, bag), timeOfDay: 'morning', overnight: {} }
  const lines = () => dayPlan(s.discoveries, s, bag).map(row => row.text[1])
  const page = () => daySheet(s, bag, () => '', () => 'By the desk')
  assert.doesNotMatch(page(), /Local forecast/)
  assert.match(page(), /data-examine="pogoda"[^]*Inspect the device/)
  for (const id of sockets) {
    assert.doesNotMatch(lines().join(' '), /rain/)
    s.partForecast = { id, x: 456, z: -103 }
    assert.match(lines()[0], /in the rain/)
    assert.match(page(), /data-examine="pogoda"[^]*By the desk/)
    bag.buyFood(id)
    assert.match(lines()[0], /^Fit the/)
    delete s.partForecast
    assert.ok(bag.fitDial(id))
    s.discoveries |= questBits(s, bag)
  }
  s.partForecast = { id: 'ferrit', x: 471, z: -103 }
  assert.doesNotMatch(lines().join(' '), /rain/)
  assert.match(page(), /Local forecast/)
})
