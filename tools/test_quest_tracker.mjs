import assert from 'node:assert/strict'
import test from 'node:test'
import { app, newPage } from './smallPage.mjs'
import { sockets } from '../src/dialPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { mapperId } from '../src/mapperPlan.js'
import { pocket } from '../src/pocket.js'
import { knowsWorkshop, morningCups, mountQuest, questBits, questMask, questRows } from '../src/questTracker.js'
import { hookId, wireId } from '../src/strandTools.js'

function walk(t) {
  play('tuesday')
  newPage()
  if (!english) toggleLanguage()
  t.after(() => {
    play('explore')
    if (english) toggleLanguage()
  })
  const saved = new Map()
  window.location = location
  window.localStorage = {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  }
  return pocket(undefined, () => window.localStorage, null)
}
const mount = () => mountQuest({ app, icon: () => '' })
const open = bits => questRows(bits).filter(row => !row.done).map(row => row.text)

test('only the story has a checklist, and it starts close to home', t => {
  const bag = walk(t)
  assert.deepEqual(questRows(questBits({}, bag)), [
    { text: 'Check on Grandma', done: false },
    { text: 'Look by the bins', done: false },
  ])
  bag.stitch('greet')
  const rows = questRows(questBits({}, bag))
  assert.deepEqual(rows[0], { text: 'Check on Grandma', done: true })
  assert.match(rows[1].text, /Tea/)
  play('explore')
  assert.equal(questBits({}, bag), 0)
  mount()(0)
  assert.equal(app.querySelector('#questTracker'), null)
})

test('an early find opens just the next lead, even before going home', t => {
  const bag = walk(t)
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
  const one = walk(t), two = walk(t)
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
  one.stitch('sew')
  one.tryPair('felt')
  assert.ok(one.retrofit('felt'))
  assert.doesNotMatch(open(room | questBits({}, one)).join(' '), /Refit|other side/)
})

test('a complete walk has no more prompts and each find can be the last one', t => {
  const bag = walk(t)
  for (const act of ['greet', 'tea', 'show', 'sew']) bag.stitch(act)
  bag.note('devices', mapperId)
  bag.installChip()
  bag.registerKit()
  bag.buyFood(hookId)
  bag.buyFood(wireId)
  bag.takeDial(3)
  bag.tryPair('felt')
  bag.retrofit('felt')
  const s = { strandPower: true, strandSpan: true, strandLatch: true, foldOn: true, surveyOn: true, feederOn: true }
  const bits = questBits(s, bag)
  assert.equal(bits, questMask)
  assert.deepEqual(questRows(bits), [])
  for (let n = 1; n <= bits; n *= 2) assert.equal(open(bits ^ n).length, 1)
})

test('the panel folds, responds to the language and rests between discoveries', t => {
  const bag = walk(t), update = mount()
  const panel = app.querySelector('#questTracker'), button = panel.querySelector('button')
  const list = panel.querySelector('ul')
  update(0, false)
  assert.ok(panel.hidden)
  update(0)
  assert.ok(!panel.hidden)
  const first = list.firstChild
  update(0)
  assert.equal(list.firstChild, first)
  button.fire('click')
  assert.ok(list.hidden)
  bag.note('devices', mapperId)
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
  bag.stitch('greet')
  bag.buyFood(mapperId)
  bag.installChip()
  bag.registerKit()
  const bits = questBits({}, bag)
  const home = { x: 1211, z: 94 }, street = { x: 1190, z: 115 }
  const todo = (bits, at) => questRows(bits, at, bag).filter(r => !r.done).map(r => r.text)
  assert.match(todo(bits, home).join(' '), /Tea/)
  assert.match(todo(bits, street)[0], /night collection/)
  assert.match(todo(bits, street)[1], /blue ring/)
  assert.doesNotMatch(todo(bits, street).join(' '), /Tea/)
  bag.buyFood(hookId)
  assert.doesNotMatch(todo(questBits({}, bag), street).join(' '), /blue ring/)
  const asleep = todo(bits, { ...home, timeOfDay: 'night' })
  assert.doesNotMatch(asleep.join(' '), /Tea|Show Grandma/)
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
  assert.match(todo(memory, home)[0], /other side/)
  assert.doesNotMatch(todo(memory, home).join(' '), /Refit/)
  bag.stitch('sew')
  assert.doesNotMatch(todo(memory, home).join(' '), /other side/)
})

test('a local fitting or a free overnight slot becomes actionable at the right time', t => {
  const bag = walk(t)
  bag.takeDial(0)
  const bits = questBits({}, bag)
  const s = { x: 462, z: -107, watch: { late: false }, overnight: { limit: 1, gear: false } }
  const leads = () => questRows(bits, s, bag).filter(r => !r.done).map(r => r.text)
  assert.match(leads()[0], /clock/)
  bag.buyFood(sockets[0])
  assert.match(leads()[0], /Fit the capacitor/)
  s.watch.late = true
  assert.match(leads()[0], /Protect/)
  bag.mark(sockets[0], 1, false)
  assert.doesNotMatch(leads().join(' '), /Protect/)
  bag.fitDial(sockets[0])
  assert.doesNotMatch(leads().join(' '), /Protect|Fit the capacitor/)
})

test('a companion’s discovery cannot claim another player’s personal shortcut', t => {
  const bag = walk(t)
  const missing = questRows(questMask, { x: 1211, z: 94 }, bag)
  assert.match(missing.find(row => !row.done).text, /other side/)
  bag.stitch('sew')
  assert.match(questRows(questMask, { x: 1211, z: 94 }, bag).find(row => !row.done).text, /bins/)
  assert.match(questRows(questMask, { x: 1190, z: 115 }, bag).find(row => !row.done).text, /bins/)
  bag.buyFood(mapperId)
  assert.match(questRows(questMask, { x: 1190, z: 115 }, bag).find(row => !row.done).text, /token/)
  bag.installChip()
  assert.match(questRows(questMask, { x: 1190, z: 115 }, bag).find(row => !row.done).text, /night collection/)
  bag.buyFood('alenka')
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay({ gear: true, limit: 3 })
  assert.match(questRows(questMask, { x: 1190, z: 115 }, bag).find(row => !row.done).text, /parcel/)
  assert.ok(bag.collect('b'))
  assert.deepEqual(questRows(questMask, { x: 1190, z: 115 }, bag), [])
})

test('the morning table follows shared milestones and fits a full group', t => {
  const bag = walk(t)
  const cups = n => morningCups(questBits({}, bag), n)
  assert.equal(cups(1), 0)
  bag.stitch('tea')
  assert.equal(cups(1), 1)
  assert.equal(cups(4), 4)
  bag.stitch('sew')
  assert.equal(cups(1), 2)
  assert.equal(cups(4), 5)
})

test('friends unlock storage together but each fits the parts that match their own sockets', t => {
  const lead = walk(t), bag = walk(t)
  lead.takeDial(2)
  lead.buyFood(wireId)
  const bits = questBits({}, lead)
  const todo = (x, z) => questRows(bits, { x, z }, bag).filter(r => !r.done).map(r => r.text)
  const desk = () => todo(457, -103)
  assert.match(desk()[0], /substation/)
  assert.doesNotMatch(desk().join(' '), /weather|season/)
  bag.takeDial()
  bag.buyFood(sockets[0])
  assert.match(desk()[0], /capacitor/)
  bag.fitDial(sockets[0])
  assert.match(desk()[0], /weather/)
  bag.fitDial()
  assert.match(desk()[0], /capacitor/)
  const garages = () => todo(435.5, -110)
  assert.match(garages().join(' '), /garages/)
  assert.doesNotMatch(todo(265, -126).join(' '), /Link the banks/)
  bag.buyFood(wireId)
  assert.match(todo(265, -126)[0], /Link the banks/)
})

test('a guest sees one open personal map lead even after the crew has already found it', t => {
  const bag = walk(t)
  const bits = 131072 | 1 | 2 | 4
  for (const at of [{ x: 1211, z: 94 }, { x: 1190, z: 115 }]) {
    const rows = questRows(bits, at, bag)
    assert.deepEqual(rows.filter(row => /bins/.test(row.text)), [{ text: 'Look by the bins', done: false }])
  }
})

test('the yard keeps its latch lead, the duty room points back to the live meter and remembers the connection', t => {
  const bag = walk(t)
  const s = { x: 429, z: -99, strandWire: true }
  let bits = questBits(s, bag)
  const leads = () => questRows(bits, s, bag).filter(r => !r.done).map(r => r.text)
  assert.match(leads()[0], /latch/)
  assert.match(leads()[1], /return line/)
  Object.assign(s, { x: 458, z: -104 })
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
