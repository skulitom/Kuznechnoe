import assert from 'node:assert/strict'
import test from 'node:test'
import { discoveryList, fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { foodItem } from '../src/items.js'
import { play } from '../src/gameMode.js'
import { toggleLanguage } from '../src/language.js'
import { archiveIds, knownActions } from '../src/noteIds.js'
import { notebook } from '../src/notebook.js'
import { pocket } from '../src/pocket.js'
import { readPaper } from '../src/paperReading.js'
import { observationSheet } from '../src/paperLinks.js'
import { clues } from '../src/questTracker.js'
import { deckId } from '../src/tapeList.js'
import { breakfastDishes, glass } from '../src/teaPlan.js'

const art = () => ''
const keys = rows => rows.map(row => row.id)
const ids = pages => pages.flatMap(page => keys(page.notes))
const bagFrom = data => pocket(() => {}, () => ({ getItem: () => JSON.stringify(data), setItem() {} }), null)

test('a right click cannot supply the results of experiments or the locations on the reel', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const bag = bagFrom({ neural: true, food: { karta: 1, kryuk: 1, nitka: 1, pogoda: 1 } })
  const tip = id => foodItem(id, bag).use
  for (let i = 0; i < 2; i++) {
    assert.match(tip('kryuk'), /шерстяные петельки|loops of wool/)
    assert.match(tip('nitka'), /четырёх винтах|four screws/)
    assert.match(tip('karta'), /следы|trail/)
    assert.match(tip('pogoda'), /Красная кнопка|red button/)
    for (const id of ['kryuk', 'nitka', 'karta', 'pogoda'])
      assert.doesNotMatch(tip(id), /подтяг|reel yourself|болот|карьер|marsh|quarry|телепорт|teleport|выберете погоду|choose the weather/i)
    toggleLanguage()
  }
  assert.ok(bag.learn('wire-stamp'))
  assert.doesNotMatch(tip('nitka'), /вторую|other/)
  for (const [id, experiment] of [['kryuk', 'hook'], ['nitka', 'wire'], ['karta', 'map'], ['pogoda', 'updraft']]) {
    const before = tip(id)
    assert.ok(bag.learn(experiment))
    assert.notEqual(tip(id), before)
  }
  play('explore')
  assert.match(tip('karta'), /телепорт|teleport/)
})

test('a shared bin slot and a personal Forecast can be compared in either order', () => {
  play('tuesday')
  for (const lidFirst of [true, false]) {
    const bag = bagFrom({ neural: true, issued: true })
    const clock = () => ids(discoveryList({}, bag)).includes('clock-slot')
    for (const lid of [lidFirst, !lidFirst]) {
      assert.ok(!clock())
      assert.ok(lid ? bag.learn('mail-clock') : bag.takeDial())
    }
    assert.ok(clock())
    assert.ok(bag.syncNotes(ids(discoveryList({}, bag))))
    bag.nextDay()
    assert.equal(bag.dial, undefined)
    assert.ok(clock())
    assert.ok(ids(savedDiscoveries(bag.archive)).includes('clock-slot'))
  }
})

test('each strand tool describes only the effects of this walker’s successful casts', () => {
  play('tuesday')
  const bag = bagFrom({ neural: true })
  assert.ok(bag.learn('hook-latch') && bag.learn('wire-survey'))
  assert.deepEqual(keys(fieldNotes({}, bag, 'kryuk')), ['hook-latch'])
  assert.deepEqual(keys(fieldNotes({}, bag, 'nitka')), ['wire-survey'])
  assert.ok(bag.learn('hook-brace'))
  assert.deepEqual(keys(fieldNotes({}, bag, 'kryuk')), ['hook-latch', 'hook-brace'])
})

test('a saved observation can open a personal sheet offline and reverts to its text when the sheet expires', () => {
  play('tuesday')
  const bag = { linked: true, neural: false, archive: ['slip', 'rock'], hasPaper: id => id === 'fax' }
  const offline = notebook({}, bag, art)
  assert.match(offline, /data-observation="slip"[^]*data-examine="fax"/)
  assert.doesNotMatch(offline, /data-examine="rubbing"/)
  const expired = notebook({}, { ...bag, hasPaper: () => false }, art)
  assert.match(expired, /data-observation="slip"/)
  assert.doesNotMatch(expired, /data-examine/)
})

test('the phone first syncs on wear, while the inspector keeps only what the walker has seen', () => {
  play('tuesday')
  const bag = bagFrom({ hasToken: true })
  bag.learn('watch')
  assert.deepEqual(keys(fieldNotes({}, bag, 'token')), ['brass'])
  assert.equal(bag.studyToken(), true)
  assert.deepEqual(keys(fieldNotes({}, bag, 'token')), ['brass', 'seal'])
  assert.deepEqual(discoveryList({}, bag), [])
  assert.equal(notebook({}, bag, art), '')
  assert.equal(bag.installChip(), true)
  const rows = ids(discoveryList({}, bag))
  assert.equal(rows[0], 'install')
  assert.ok(rows.includes('watch'))
  assert.ok(!rows.includes('carry'))
  assert.doesNotMatch(notebook({}, bag, art), /data-observation="(carry|compass|marker|bin)"/)
  bag.learn('carry')
  assert.ok(keys(fieldNotes({}, bag, 'token')).includes('carry'))
})

test('an offline phone shows exactly the last copy even when more personal evidence is available', () => {
  play('tuesday')
  const bag = { linked: true, neural: false, archive: ['install', 'window'], knows: id => id === 'wire' }
  assert.deepEqual(keys(fieldNotes({}, bag, 'nitka')), ['wire'])
  const offline = notebook({}, bag, art)
  assert.match(offline, /data-notebook-offline/)
  assert.match(offline, /data-observation="window"/)
  assert.doesNotMatch(offline, /data-observation="wire"/)
  const online = notebook({}, { ...bag, neural: true }, art)
  assert.doesNotMatch(online, /data-notebook-offline/)
  assert.match(online, /data-observation="window"/)
  assert.match(online, /data-observation="wire"/)
  assert.deepEqual(bag.archive, ['install', 'window'])
})

test('a stamp reveals its own digit only, and a reading never explains the next test', () => {
  play('tuesday')
  const bag = bagFrom({ neural: true, tracings: ['watch'], weighbill: 1, railway: 1, paperSeen: { railTicket: 1 }, fitted: ['lens'],
    kerchief: { met: true, tea: true }, notes: { devices: ['karta'] }, learned: ['posted', 'duplicate', 'slip'] })
  const rows = ids(discoveryList({ discoveries: clues.dispatch }, bag))
  for (const id of ['stamp-watch', 'rock', 'dispatch', 'outbound', 'range', 'cups', 'paths', 'slip', 'posted', 'duplicate'])
    assert.ok(rows.includes(id), id)
  for (const id of ['stamp-karta', 'stamp-pogoda', 'pulse', 'print', 'counterfoil', 'return', 'rail', 'reverse', 'cushion', 'map', 'bin', 'carry'])
    assert.ok(!rows.includes(id), id)
  assert.deepEqual(keys(fieldNotes({}, bag, 'watch')), ['stamp-watch'])
})

test('a fitted part records its appearance. A successful use earns a separate entry', () => {
  play('tuesday')
  const bag = bagFrom({ neural: true, pairs: ['felt'], fitted: ['lens', 'felt'] })
  for (const [item, stamp, use] of [['lens', 'range', 'measured'], ['felt', 'cushion', 'soft-step']]) {
    const read = () => keys(fieldNotes({}, bag, item))
    assert.deepEqual(read(), [stamp])
    assert.ok(bag.learn(use))
    assert.deepEqual(read(), [stamp, use])
    assert.ok(ids(savedDiscoveries([stamp, use])).includes(use))
  }
})

test('each seasonal dish and the tea earn separate recovery notes on first taste', () => {
  play('tuesday')
  const menu = [glass, ...breakfastDishes]
  const bag = bagFrom({ neural: true, food: Object.fromEntries(menu.map(id => [id, 1])) })
  for (const item of menu) {
    assert.deepEqual(fieldNotes({}, bag, item), [])
    assert.ok(!notebook({}, bag, art).includes(`data-note-item="${item}"`))
    assert.ok(bag.learn(item))
    const [entry] = fieldNotes({}, bag, item)
    assert.match(entry.detail, /60 ед. здоровья/)
    assert.equal(entry.detail.includes('Танк'), item === 'home-borsch')
    assert.ok(notebook({}, bag, art).includes(`data-note-item="${item}"`))
  }
  assert.ok(bag.syncNotes(ids(discoveryList({}, bag))))
  assert.deepEqual(keys(savedDiscoveries(bag.archive)).filter(item => menu.includes(item)), menu)
  assert.match(savedDiscoveries(['vatrushka'])[0].notes[0].detail, /12 ед. здоровья/)
  play('explore')
  for (const item of menu) assert.deepEqual(fieldNotes({}, bag, item), [])
  assert.deepEqual(discoveryList({}, bag), [])
})

test('the saved keys are unique, translatable, grouped by item and safe to display after an update', () => {
  play('tuesday')
  const all = savedDiscoveries([...archiveIds, 'install', 'unknown'])
  assert.deepEqual(ids(all).sort(), [...archiveIds].sort())
  assert.equal(keys(all).length, new Set(keys(all)).size)
  assert.equal(archiveIds.length, new Set(archiveIds).size)
  assert.ok(knownActions.every(key => archiveIds.includes(key)))
  const bag = { linked: true, neural: false, archive: new Set(archiveIds) }
  assert.equal(notebook({}, bag, art).match(/data-observation=/g).length, archiveIds.length)
  toggleLanguage()
  try {
    const translated = savedDiscoveries(bag.archive)
    assert.deepEqual(ids(translated), ids(all))
    for (const [i, page] of translated.entries()) {
      for (const [j, note] of page.notes.entries()) {
        assert.ok(note.name && note.detail)
        assert.notEqual(note.detail, all[i].notes[j].detail)
      }
    }
    assert.match(notebook({}, bag, art), /The token synced my notes to the phone/)
  } finally {
    toggleLanguage()
  }
})

test('an actual bag syncs newly learned facts only while the token is worn, even across reloads', () => {
  play('tuesday')
  let saved = null
  const storage = { getItem: () => saved, setItem(key, value) { saved = value } }
  const load = () => pocket(() => {}, () => storage, null)
  const bag = load()
  for (const [act, value] of [['read'], ['moon', '12,3'], ['copy', '14,4'], ['tune', 2]]) {
    assert.equal(bag.fileClaim(act, value), true)
  }
  assert.ok(bag.takePaper('duplicate', '14,4') && bag.fileClaim('feed'))
  assert.ok(bag.takePaper('fax') && bag.readFax(1))
  assert.ok(!bag.takeToken())
  bag.observeDate(1)
  bag.nextDay()
  bag.observeDate(2)
  assert.ok(!bag.takeToken() && bag.liftSlip(2))
  assert.ok(bag.takeToken())
  bag.studyToken()
  assert.equal(bag.syncNotes(['slip']), false)
  assert.equal(bag.installChip(), true)
  assert.equal(bag.syncNotes(ids(discoveryList({}, bag))), true)
  assert.ok(['slip', 'posted', 'duplicate', 'install', 'same-date'].every(id => bag.archive.includes(id)))
  // This walker recognised the set without turning the duplicate over.
  assert.ok(!bag.archive.includes('cat-sketch'))
  assert.deepEqual(savedDiscoveries(bag.archive), discoveryList({}, bag))
  assert.equal(bag.clip('ear', null), true)
  assert.ok(readPaper('duplicate', bag, 2, true))
  bag.learn('light')
  assert.equal(bag.syncNotes(ids(discoveryList({}, bag))), false)
  const old = load()
  assert.equal(old.linked, true)
  assert.equal(old.neural, false)
  assert.equal(old.knows('light'), true)
  assert.ok(!old.archive.includes('light'))
  assert.ok(!old.archive.includes('cat-sketch'))
  assert.equal(old.clip('ear', 'token'), true)
  assert.equal(old.syncNotes(ids(discoveryList({}, old))), true)
  assert.ok(load().archive.includes('light'))
  assert.ok(load().archive.includes('cat-sketch'))
  assert.equal(observationSheet('cat-sketch'), 'duplicate')
  assert.equal(old.syncNotes(ids(discoveryList({}, old))), false)
})

test('the strap observation appears only after mounting and outlasts the borrowed receiver', () => {
  play('tuesday')
  const bag = bagFrom({ neural: true })
  bag.takePack()
  bag.borrow(deckId)
  assert.deepEqual(fieldNotes({}, bag, 'backpack'), [])
  assert.equal(bag.attachReceiver(0), true)
  assert.equal(bag.knows('receiver'), true)
  bag.detachReceiver()
  bag.giveBack(deckId)
  assert.deepEqual(keys(fieldNotes({}, bag, 'backpack')), ['receiver'])
  assert.match(notebook({}, bag, art), /data-note-item="backpack"/)
  assert.deepEqual(ids(savedDiscoveries(['receiver'])), ['receiver'])
})

test('the phone records impressions separately and archives the match only on use', () => {
  play('tuesday')
  const bag = bagFrom({ neural: true, issued: true, railway: 3, food: { alenka: 1 } })
  const entries = () => ids(discoveryList({}, bag)).filter(key => key.startsWith('post-') || key === 'luggage')
  assert.deepEqual(entries(), [])
  assert.ok(bag.deposit('alenka', 'a') && bag.expedite() && bag.collect('b'))
  assert.deepEqual(entries(), [])
  assert.ok(readPaper('postmarks', bag, 1))
  assert.deepEqual(entries(), ['post-express'])
  bag.syncNotes(entries())
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay()
  assert.ok(bag.collect('b'))
  assert.deepEqual(entries(), ['post-express'])
  assert.ok(readPaper('receipt', bag, 2))
  const receipt = () => ids(discoveryList({}, bag)).filter(id => observationSheet(id) === 'receipt')
  assert.deepEqual(receipt(), ['receipt'])
  assert.ok(readPaper('receipt', bag, 2, true))
  assert.deepEqual(receipt(), ['receipt', 'class-list'])
  assert.deepEqual(ids(savedDiscoveries(receipt())), receipt())
  assert.deepEqual(entries(), ['post-express'])
  assert.ok(readPaper('postmarks', bag, 2))
  assert.deepEqual(entries(), ['post-night', 'post-express'])
  assert.ok(bag.matchPostmarks() && bag.claimBay())
  assert.deepEqual(entries(), ['post-night', 'post-express', 'post-match', 'luggage'])
  assert.deepEqual(ids(savedDiscoveries(entries())), entries())
  assert.ok(entries().every(key => archiveIds.includes(key)))
  play('explore')
  assert.deepEqual(entries(), [])
})

test('the watch and night print keep personal observations after the loose parts are gone', () => {
  play('tuesday')
  const bag = bagFrom({ neural: true, issued: true, threadMask: 1 })
  const watch = () => keys(fieldNotes({}, bag, 'watch'))
  assert.ok(!watch().includes('watch-pads'))
  bag.learn('watch-pads')
  assert.ok(watch().includes('watch-pads'))
  assert.ok(!watch().includes('watch-pins'))
  assert.ok(!keys(fieldNotes({}, bag, 'bin')).includes('post-line'))
  bag.learn('post-line')
  bag.syncNotes(ids(discoveryList({}, bag)))
  bag.nextDay()
  const saved = ids(savedDiscoveries(bag.archive))
  assert.ok(saved.includes('watch-pads') && saved.includes('post-line'))
  assert.ok(!saved.includes('watch-pins'))
})

test('the brass loop precedes the first hand delivery in the inspector and phone archive', () => {
  play('tuesday')
  const bag = { linked: true, bay: true, knows: () => false }
  assert.deepEqual(keys(fieldNotes({}, bag, 'backpack')), [])
  bag.paperSeen = id => id === 'luggageTag'
  assert.deepEqual(keys(fieldNotes({}, bag, 'backpack')), ['bag-tag'])
  bag.paperSeen = () => false
  bag.knows = id => id === 'tag-ring'
  assert.deepEqual(keys(fieldNotes({}, bag, 'backpack')), ['bag-tag', 'tag-ring'])
  bag.knows = id => id === 'bag-pull'
  const pages = discoveryList({}, bag)
  assert.deepEqual(keys(pages.find(row => row.id === 'backpack').notes), ['bag-tag', 'bag-pull'])
  assert.deepEqual(savedDiscoveries(ids(pages)), pages)
  play('explore')
  assert.deepEqual(fieldNotes({}, bag, 'backpack'), [])
})
