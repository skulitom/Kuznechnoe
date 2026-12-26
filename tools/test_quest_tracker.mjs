import assert from 'node:assert/strict'
import test from 'node:test'
import { app, newPage } from './smallPage.mjs'
import { sockets } from '../src/dialPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { mapperId } from '../src/mapperPlan.js'
import { pocket } from '../src/pocket.js'
import { mountQuest, questBits, questMask, questRows } from '../src/questTracker.js'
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
  bag.buyFood(hookId)
  bag.buyFood(wireId)
  bag.takeDial(3)
  bag.tryPair('felt')
  bag.retrofit('felt')
  const s = { strandPower: true, strandSpan: true, strandLatch: true, foldOn: true, surveyOn: true }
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
