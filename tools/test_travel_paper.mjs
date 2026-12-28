import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { unreadFace } from '../src/paperIndex.js'
import { pocket } from '../src/pocket.js'
import { graphite } from '../src/graphite.js'
import { travelPaper } from '../src/travelPaper.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

const bins = [{ i: 25, x: 1, z: 2 }, { i: 8, x: 3, z: 4 }]
const night = { id: 'alenka', source: '100,200', dest: '300,400' }
const express = { id: 'buratino', source: night.dest, dest: night.source }
function visit(seed = {}) {
  let data = JSON.stringify({ neural: true, issued: true, ...seed }), blocked = false
  const store = { getItem: () => data, setItem(_, value) {
    if (blocked) throw new Error('Storage full')
    data = value
  } }
  return { load: () => pocket(undefined, () => store, null), block: value => { blocked = value } }
}

test('the stamp backs only display earned layers, with live opening numbers and no remote registration', () => {
  const sheet = bag => travelPaper('postmarks', {}, bag, bins)
  const red = sheet(visit({ postmarks: { express } }).load())
  assert.match(red.front, /009 → 026/)
  assert.equal(red.back, undefined)
  const bag = visit({ postmarks: { night, express }, claim: { stage: 'sent', mark: 'fish' } }).load()
  const before = bag.state()
  for (let i = 0; i < 2; i++) {
    const { front, back } = sheet(bag)
    assert.match(front, /026 → 009/)
    assert.match(front, /009 → 026/)
    assert.match(back, /postPencil/)
    assert.doesNotMatch(front, /postInk|TICKETS|КАССА/)
    toggleLanguage()
  }
  assert.deepEqual(bag.state(), before)
  assert.ok(bag.matchPostmarks())
  assert.match(sheet(bag).front, /postInk/)
  assert.ok(!bag.bay)
})

test('a carried receipt, pass, luggage tag and freight tag keep independent lifetimes', () => {
  const { load } = visit({ receipt: true, railway: 3, matched: true, bay: true, postmarks: { night, express },
    freight: { id: night.id, source: night.source }, signed: ['school'], stamped: ['school'] })
  const bag = load(), before = bag.state()
  const permanent = ['receipt', 'postmarks', 'railTicket', 'luggageTag', 'summitPass']
  for (const id of [...permanent, 'freight']) {
    assert.ok(bag.hasPaper(id))
    const { front } = travelPaper(id, {}, bag, bins)
    assert.match(front, /^<svg /)
    assert.doesNotMatch(front, /button|data-freight-ride|data-return|data-stamp=/)
  }
  const slip = travelPaper('receipt', {}, bag, bins).front
  assert.match(slip, /096°/)
  assert.match(slip, /№026[^]*№009/)
  assert.match(slip, /Алёнка|Алёнк|Аленка/)
  assert.match(travelPaper('summitPass', {}, bag).front, /1 \/ 12/)
  assert.match(travelPaper('freight', {}, bag, bins).front, /026/)
  assert.deepEqual(bag.state(), before)
  assert.ok(bag.useFreight(night.source, true))
  const spent = load()
  assert.ok(!spent.hasPaper('freight') && !spent.useFreight(night.source, true))
  assert.ok(permanent.every(id => spent.hasPaper(id)))
})

test('a summit copy is separate from signing and the sketch paper only fills from personal rubbings', () => {
  const { load, block } = visit()
  const bag = load()
  block(true)
  assert.ok(!bag.takePaper('summitCopy') && !bag.hasPaper('summitCopy'))
  block(false)
  assert.ok(bag.takePaper('summitCopy'))
  assert.ok(!bag.hasPaper('summitSketch'))
  const school = graphite('school')
  for (const [x, y] of [[45, 106], [173, 37], [285, 104]]) school.stroke(x, y)
  assert.ok(bag.keepSketch('school', school))
  const sheet = () => travelPaper('summitSketch', {}, load()).front
  const trails = () => travelPaper('summitSketch', {}, load()).back
  assert.match(sheet(), /1 \/ 6/)
  assert.match(trails(), /292° · 1903 м/)
  assert.doesNotMatch(trails(), /112°|Костя|Окунёвк/)
  assert.doesNotMatch(sheet(), /Ласты|ласты|Swim fins/)
  const sketch = 'summitSketch'
  assert.ok(bag.markPaperSeen(sketch))
  assert.equal(unreadFace(sketch, load()), 'back')
  assert.ok(bag.markPaperSeen(sketch, true))
  assert.equal(unreadFace(sketch, load()), undefined)
  const beach = graphite('okunovka')
  for (const [x, y] of [[46, 52], [170, 109], [281, 61]]) beach.stroke(x, y)
  assert.ok(bag.keepSketch('okunovka', beach))
  assert.equal(unreadFace(sketch, load()), 'front')
  assert.ok(bag.markPaperSeen(sketch))
  assert.equal(unreadFace(sketch, load()), 'back')
  toggleLanguage()
  assert.match(sheet(), /Swim fins/)
  assert.match(trails(), /Rock above Okunovka/)
  assert.match(trails(), /112° · 1903 m/)
  assert.doesNotMatch(trails(), /Church|western|Zaozyornaya/)
  bag.nextDay()
  const next = load()
  assert.ok(next.hasPaper('summitSketch') && next.hasPaper('summitCopy'))
  assert.equal(next.signed.size, 0)
  assert.ok(!next.hasPaper('summitPass'))
  play('explore')
  assert.ok(!next.hasPaper('summitSketch') && !next.hasPaper('summitCopy'))
})
