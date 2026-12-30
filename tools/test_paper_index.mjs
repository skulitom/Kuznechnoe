import assert from 'node:assert/strict'
import test from 'node:test'
import { Hand, RotateCcw, Undo2 } from 'lucide'
import { bagArt } from '../src/bagArt.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage, tr } from '../src/language.js'
import { comparisonId, loopBits } from '../src/loopIds.js'
import { doubleSided, filterPapers, paperIndex, unreadFace } from '../src/paperIndex.js'
import { paperGroups, paperIds, paperNames, stripId } from '../src/paperPlan.js'
import { readPaper } from '../src/paperReading.js'
import { paperFaces } from '../src/paperView.js'
import { pocket } from '../src/pocket.js'
import { installCanvas } from './pageParts.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const icon = shape => shape === Hand ? '[hold]' : shape === Undo2 ? '[stow]' : shape === RotateCcw ? '[flip]' : ''
const rows = html => [...html.matchAll(/<div data-variant="([^"]+)">([^]*?)<\/div>/g)].map(([, id, row]) => [id, row])
const ids = paperIds.filter(id => id !== 'fax')
const night = { id: 'alenka', source: '1,2', dest: '3,4' }
const express = { ...night, id: 'buratino' }

test('the folder lists each owned variant once, skips the fax and never leaves an empty section', () => {
  const papers = [...paperIds, ...paperIds, 'constructor', 'missing', '__proto__']
  const grouped = paperGroups(papers)
  assert.deepEqual(grouped.flatMap(([, group]) => group), ids)
  assert.ok(grouped.every(([label, group]) => label.length === 2 && group.length))
  assert.deepEqual(paperGroups(['fax', 'missing']), [])
  assert.deepEqual(paperGroups(['tracing-ice']).map(([, group]) => group), [['tracing-ice']])
  const selection = ['railTicket', 'benchTicket', 'receipt', 'tracing-call', stripId('Tishka')]
  const html = paperIndex({ papers: selection, paperSeen: () => false }, null, icon)
  assert.deepEqual(rows(html).map(([id]) => id).sort(), [...selection].sort())
  assert.doesNotMatch(html, /data-variant="fax"|data-variant="duplicate"/)
})

test('each variant has a small illustration and a localized name without rendering its evidence', t => {
  const initial = english
  t.after(() => { if (initial !== english) toggleLanguage() })
  const bag = { papers: paperIds, paperSeen: () => false }
  const art = ['papers', 'envelope', 'railTicket', 'receipt', 'postmarks', 'summitCopy', 'rubbing', 'calendarLeaf', stripId('Volt')]
  assert.equal(new Set(art.map(id => bagArt({ id }))).size, art.length)
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    const html = paperIndex(bag, null, icon, { walking: true })
    assert.ok(html.includes(bagArt({ id: 'papers' })))
    assert.ok(html.includes((en ? 'Papers · ' : 'Бумаги · ') + ids.length))
    assert.ok(html.includes((en ? 'Unread · ' : 'Новые · ') + ids.length))
    assert.doesNotMatch(html, /<text|<image|<canvas|data-variant="fax"|undefined/)
    const entries = rows(html)
    assert.deepEqual(entries.map(([id]) => id).sort(), [...ids].sort())
    for (const [id, row] of entries) {
      const picture = bagArt({ id })
      assert.ok(picture && row.includes(picture), id)
      assert.ok(row.includes(tr(...paperNames[id])), id)
      assert.ok(row.includes(`data-examine="${id}"`) && row.includes(`data-hold="${id}"`), id)
      assert.match(row, /data-unread="front"/)
      assert.match(row, en ? /aria-label="Inspect · / : /aria-label="Осмотреть · /)
    }
  }
})

test('inventory can hold and stow, inspection only selects, and browsing never reads or advances the claim', () => {
  const seed = { claim: { stage: 'posted', mark: 'fish', source: '1,2' }, duplicateSource: '3,4',
    papers: ['fax', 'duplicate', 'workOrder', 'tracing-air'], paperSeen: { workOrder: 1 } }
  let writes = 0
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(seed), setItem() { writes++ } }), null)
  const before = bag.state()
  const walk = paperIndex(bag, 'workOrder', icon, { walking: true })
  const list = Object.fromEntries(rows(walk))
  assert.deepEqual(Object.keys(list).sort(), ['duplicate', 'tracing-air', 'workOrder'])
  assert.match(list.workOrder, /data-hold="workOrder" aria-pressed="true"[^>]*>\[stow\]/)
  assert.match(list.duplicate, /data-hold="duplicate" aria-pressed="false"[^>]*>\[hold\]/)
  assert.doesNotMatch(list.workOrder, /data-unread/)
  assert.match(list.workOrder, /data-put="workOrder"/, 'the one in the hand can be thrown away')
  assert.equal(walk.match(/data-put/g).length, 1)
  assert.doesNotMatch(walk, /disabled|aria-current/)
  assert.match(walk, /data-filter-papers[^>]*>[^<]+ · 2</)
  const parked = paperIndex(bag, null, icon, { walking: false })
  assert.equal(parked.match(/data-hold="[^"]+"[^>]*disabled/g).length, 3)
  assert.doesNotMatch(parked, /data-examine="[^"]+"[^>]*disabled/)
  const inspect = paperIndex(bag, 'workOrder', icon, { current: 'duplicate' })
  assert.match(inspect, /data-examine="duplicate" aria-current="true"/)
  assert.equal(inspect.match(/aria-current/g).length, 1)
  assert.doesNotMatch(inspect, /data-hold|data-put/)
  assert.equal(bag.claimStage, 'posted')
  assert.equal(writes, 0)
  assert.deepEqual(bag.state(), before)
})

test('matching bulbs point back to previously read sheets without changing the unread filter', () => {
  const bag = {
    papers: ['duplicate', 'tracing-call', 'tracing-air'], paperSeen: () => true,
    canMatchDoors: false, knows: () => false,
  }
  const render = current => paperIndex(bag, null, icon, { current })
  assert.doesNotMatch(render(), /data-paper-bulb/)
  bag.canMatchDoors = true
  for (const current of [undefined, 'duplicate']) {
    const html = render(current)
    const marked = rows(html).filter(([, row]) => row.includes('data-paper-bulb'))
    assert.deepEqual(marked.map(([id]) => id), ['duplicate', 'tracing-call'])
    assert.ok(marked.every(([, row]) => row.includes(tr('На просвет', 'Hold to light'))))
    assert.doesNotMatch(html, /data-filter-papers|data-unread/)
  }
  bag.paperSeen = (id, back) => !(id === 'duplicate' && back)
  assert.match(render(), /data-unread="back"/)
  bag.knows = id => id === 'door-sketch'
  assert.doesNotMatch(render(), /data-paper-bulb/)
  assert.match(render(), /data-unread="back"/)
})

test('front, reverse and fully read marks follow actual inspection and the filter disappears when done', () => {
  const strip = stripId('Volt')
  const bag = pocket(undefined, () => ({ getItem: () => null, setItem() {} }), null)
  assert.ok(bag.hear('Volt', true))
  const render = () => paperIndex(bag, strip, icon)
  assert.equal(unreadFace(strip, bag), 'front')
  assert.match(render(), /data-unread="front"/)
  assert.ok(readPaper(strip, bag, 1))
  assert.equal(unreadFace(strip, bag), 'back')
  assert.match(render(), /data-unread="back"[^>]*>\[flip\]/)
  assert.ok(readPaper(strip, bag, 1, true))
  assert.equal(unreadFace(strip, bag), undefined)
  assert.doesNotMatch(render(), /data-filter-papers|data-unread/)
})

test('reverse indicators agree with the inspectable artwork, including late and conditional backs', t => {
  const prior = { document: globalThis.document, Path2D: globalThis.Path2D }
  t.after(() => Object.assign(globalThis, prior))
  installCanvas()
  const create = document.createElement
  globalThis.document = { createElement: tag => ({ ...create(tag), toDataURL: () => 'data:image/png;base64,' }) }
  const claim = { mark: 'pine' }, s = { x: 0, z: 0, discoveries: 0 }
  const all = {
    claim, railway: 2, stamped: ['school'], solvedSketch: () => true, freight: night, calendar: { count: 1 },
    postmarks: { night, express }, earnings: [], earningsBonus: 0, carbonStop: { x: 10, z: 30 },
    loopMask: loopBits.station | loopBits.echo, knows: () => true,
  }
  function check(id, bag) {
    const { front, back } = paperFaces(id, s, bag, [])
    assert.match(front, /^<svg/, id)
    assert.equal(doubleSided(id, bag), !!back, id)
    assert.equal(unreadFace(id, { ...bag, paperSeen: (_, reverse) => !reverse }), back ? 'back' : undefined, id)
  }
  for (const id of paperIds) check(id, all)
  for (const postmarks of [{ night }, { express }]) check('postmarks', { postmarks })
  for (const count of [4, 5]) {
    const earnings = Array.from({ length: count }, () => ({ id: 'rest-baikal', count: 1, amount: 5 }))
    check('earnings', { earnings, earningsBonus: 0 })
  }
  const compared = id => id === comparisonId('station')
  for (const railway of [1, 2]) for (const knows of [() => false, compared])
    check('impressions', { ...all, railway, knows })
})

test('the unread filter hides completed rows and empty groups and restores both', () => {
  function group(...unread) {
    const children = unread.map(face => ({ querySelector: () => face }))
    return { children, querySelectorAll: () => children, querySelector: () => children.find(row => !row.hidden) }
  }
  let pressed = 'false'
  const done = group(false), mixed = group('front', false, 'back')
  const list = { children: [done, mixed], scrollTop: 80 }
  const button = {
    getAttribute: () => pressed,
    setAttribute: (_, value) => { pressed = value },
    closest: () => ({ querySelector: () => list }),
  }
  filterPapers(button)
  assert.equal(pressed, 'true')
  assert.equal(list.scrollTop, 0)
  assert.ok(done.hidden && !mixed.hidden)
  assert.deepEqual(mixed.children.map(row => row.hidden), [false, true, false])
  filterPapers(button)
  assert.equal(pressed, 'false')
  assert.ok(list.children.every(section => !section.hidden && section.children.every(row => !row.hidden)))
})
