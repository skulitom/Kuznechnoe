// Signs in place of sentences: the line over the view and the discs with friends’ numbers.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { app, newPage, status, Tag } from './smallPage.mjs'

const { lineText, lineWords, putLine, sign } = await import('../src/lineSign.js')
const { friendMark, markKinds, markWords } = await import('../src/marks.js')
const { nudge } = await import('../src/nudge.js')
const { toggleLanguage } = await import('../src/language.js')
const icon = shape => `<svg data-shape="${shape}"></svg>`

test('a sign is pictures and a number, and its words are only read out', () => {
  newPage()
  putLine(status, 'plain', icon, text => text + '!')
  assert.deepEqual([status.textContent, status.hidden, lineWords(status)], ['plain!', false, 'plain!'])
  putLine(status, sign(['pin'], 'Fountain · 3 of 25 places', { count: '3 / 25' }), icon)
  assert.ok(status.classList.contains('sign') && status.querySelector('svg'))
  assert.equal(status.querySelector('b').textContent, '3 / 25')
  assert.equal(status.querySelector('.spoken').textContent, 'Fountain · 3 of 25 places')
  assert.equal(lineWords(status), null, 'nothing to read on the view')
  const before = lineText(status)
  putLine(status, sign(['pin'], 'Church · 4 of 25 places', { count: '4 / 25' }), icon)
  assert.notEqual(lineText(status), before, 'the next one is another one')
  // Names of things come from the game, and still nothing in them is taken for a tag.
  putLine(status, sign(['pin'], '<img src=x>'), icon)
  assert.equal(status.querySelector('img'), null)
  putLine(status, '', icon)
  assert.deepEqual([status.hidden, lineText(status), lineWords(status), status.classList.contains('sign')], [true, '', null, false])
})

test('a disc shows what a friend has done for a moment, and beside it what goes on', () => {
  const badge = new Tag('div')
  badge.innerHTML = '<i class="playerNumber">2</i><b></b><em class="mark"></em>'
  const disc = badge.querySelector('.playerNumber'), beside = badge.querySelector('.mark'), mark = friendMark(badge, icon, '2')
  const look = () => [disc.textContent, !!disc.querySelector('svg'), !!beside.querySelector('svg')]
  mark.show(null, 0)
  assert.deepEqual(look(), ['2', false, false])
  mark.put('wave', 2, 1000)
  mark.show(null, 1100)
  assert.deepEqual(look(), ['', true, false])
  assert.equal(mark.kind, 'wave')
  mark.put('rope', Infinity)
  mark.show(null, 2900)
  assert.deepEqual(look(), ['', true, true])
  assert.equal(mark.words, 'машет рукой · на верёвке с вами')
  mark.show(null, 3100)
  assert.deepEqual(look(), ['2', false, true], 'the number is back')
  mark.put(null)
  mark.show('old', 3200)
  assert.deepEqual([look(), mark.words], [['2', false, true], markWords('old')])
  mark.show(null, 3300)
  assert.deepEqual(look(), ['2', false, false])
})

test('every mark has its words in both languages', () => {
  const words = markKinds.map(markWords)
  assert.ok(words.every(text => /[а-я]/i.test(text)))
  toggleLanguage()
  assert.ok(markKinds.map(markWords).every(text => text && !/[а-я]/i.test(text)))
  toggleLanguage()
})

test('a button that is asked twice shakes twice', async () => {
  const button = new Tag('button')
  nudge(button)
  await new Promise(done => setTimeout(done, 300))
  nudge(button)
  await new Promise(done => setTimeout(done, 300))
  assert.ok(button.classList.contains('nudged'), 'the second one is not cut short')
  await new Promise(done => setTimeout(done, 250))
  assert.ok(!button.classList.contains('nudged'))
  assert.doesNotThrow(() => nudge(null))
})

test('each picture asked for in main.js is there', () => {
  const page = readFileSync('src/main.js', 'utf8'), names = [...page.matchAll(/(?:sign|tip)\((?:'\w+', )?\[([^\]]+?)\]/g)].flatMap(([, list]) => list.match(/\b[A-Z]\w+/g) ?? [])
  assert.ok(names.length > 15, names.join())
  for (const name of new Set(names)) assert.match(page.slice(0, page.indexOf('\nconst ')), new RegExp(`\\b${name}\\b`), name + ' is not imported')
})
