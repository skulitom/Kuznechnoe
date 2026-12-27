import assert from 'node:assert/strict'
import test from 'node:test'
import { discoveryList, fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { firstAid } from '../src/firstAid.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { loopPage, openLoop, traceLabel } from '../src/loopDesk.js'
import { fullLoop, loopBits, loopNoteIds } from '../src/loopIds.js'
import { mapperId } from '../src/mapperPlan.js'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

function fixture(id) {
  let saved = JSON.stringify({ neural: true, issued: true }), inReach = true, storage = true, recordings = 0
  const db = { getItem: () => saved, setItem: (_, value) => { if (!storage) throw Error(); saved = value } }
  const reload = () => pocket(undefined, () => db, null)
  const bag = reload(), sounds = []
  const control = { focus() {}, setAttribute() {} }, status = {}
  const nodes = { input: control, '[role=status]': status, '[data-offset]': { setAttribute() {} } }
  const page = {
    querySelector: key => key === '[data-file]' && page.innerHTML.includes('data-file') ? { focus() {} } : nodes[key],
  }
  const modal = { open: false, setAttribute() {}, querySelector: () => page,
    contains: elem => elem === control && !page.innerHTML.includes('data-file'), close() { this.open = false } }
  function open() {
    openLoop({ id, bag, modal, dialog: () => { modal.open = true }, valid: () => inReach,
      sound: key => sounds.push(key), recorded: () => recordings++ })
  }
  function slide(to) {
    control.value = to
    control.oninput()
  }
  return { bag, reload, modal, page, status, open, slide, sounds, leave() { inReach = false },
    store(ok) { storage = ok }, get recordings() { return recordings } }
}

test('moving away, closing a slip or losing storage never spends the impression', () => {
  const f = fixture('echo')
  f.open()
  assert.match(f.page.innerHTML, /type="range"/)
  f.slide(-3)
  assert.equal(f.bag.loopMask, 0)
  f.store(false)
  f.slide(2)
  assert.ok(f.status.textContent)
  assert.equal(f.bag.loopMask, 0)
  f.store(true)
  f.modal.close()
  f.slide(2)
  assert.equal(f.bag.loopMask, 0)
  f.open()
  f.leave()
  f.slide(2)
  assert.equal(f.modal.open, false)
  assert.equal(f.reload().loopMask, 0)
  assert.equal(f.recordings, 0)
  play('explore')
  const visitor = fixture('station')
  visitor.open()
  assert.equal(visitor.modal.open, false)
  assert.equal(visitor.sounds.length, 0)
})

test('each print has a working alignment, one save and a read-only revisit', () => {
  for (const [id, target] of Object.entries({ echo: 2, station: -4, scales: 4, fold: -2 })) {
    const f = fixture(id)
    const initial = traceLabel(id, 0)
    f.open()
    f.slide(target)
    f.slide(target)
    assert.deepEqual(f.sounds, ['rustle', 'clunk'])
    assert.equal(f.recordings, 1)
    assert.notEqual(traceLabel(id, f.bag.loopMask), initial)
    assert.equal(f.reload().loopMask, loopBits.echo | loopBits[id])
    f.modal.close()
    f.open()
    assert.match(f.page.innerHTML, /data-file/)
    assert.doesNotMatch(f.page.innerHTML, /type="range"/)
    assert.equal(f.recordings, 1)
  }
})

test('the map and offline notebook retain only discovered evidence and translate it on demand', () => {
  const { bag, reload } = fixture()
  const notes = () => fieldNotes({}, bag, mapperId)
  assert.equal(notes().length, 0)
  bag.traceLoop('fold')
  assert.deepEqual(notes().map(note => note.id), ['carbon-echo', 'carbon-fold'])
  bag.traceLoop('station')
  bag.traceLoop('scales')
  assert.deepEqual(notes().map(note => note.id), loopNoteIds)
  bag.syncNotes(discoveryList({}, bag).flatMap(page => page.notes.map(note => note.id)))
  const archive = reload().archive
  toggleLanguage()
  const page = savedDiscoveries(archive).find(page => page.id === mapperId)
  assert.deepEqual(page.notes, notes())
  assert.match(page.notes.at(-1).detail, /10 seconds/)
  play('explore')
  assert.deepEqual(notes(), [])
})

test('the slip and notebook let a player find all three sites before tackling any route', () => {
  const { bag } = fixture()
  for (const id of ['station', 'scales', 'fold']) bag.traceLoop(id)
  for (const language of ['ru', 'en']) {
    if (language === 'en') toggleLanguage()
    const notes = fieldNotes({}, bag, mapperId)
    for (const id of ['station', 'scales', 'fold']) {
      const note = notes.find(n => n.id === 'carbon-' + id)
      const slip = loopPage(id, bag.loopMask)
      assert.ok(slip.includes(note.detail))
      assert.ok(notes[0].detail.toLowerCase().includes(note.name.toLowerCase()))
      assert.doesNotMatch(slip, /23:59|06:00|18 (?:ч|h)|восемнадцать|eighteen|ЧЕК/i)
    }
  }
})

test('only the completed slip shortens a later split and normal map journeys stay safe', () => {
  const { bag, reload } = fixture()
  const s = { mode: 'walk', x: 0, z: 0 }
  const aid = firstAid({ s, bag })
  bag.traceLoop('scales')
  bag.traceLoop('station')
  aid.applyEffect('shocked')
  assert.ok(aid.mapArrival())
  assert.equal(s.splintered, 30)
  bag.traceLoop('fold')
  assert.equal(bag.loopMask, fullLoop)
  assert.equal(s.splintered, 30)
  aid.dawn()
  const later = firstAid({ s, bag: reload() })
  assert.equal(later.mapArrival(), false)
  later.salvage('ferrit')
  assert.ok(later.mapArrival())
  assert.equal(s.splintered, 10)
  later.step(10)
  assert.deepEqual([s.splintered, s.attuned], [0, 45])
})

test('a tap on an anomaly can never open a different one', () => {
  const offer = { kind: 'anomaly', what: 'echo', at: { x: 3, z: 0 } }
  const mark = { getBoundingClientRect: () => ({ left: 12, top: 3, width: 16, height: 16 }) }
  assert.equal(tappedOffer(offer, mark, { clientX: 20, clientY: 11 }), offer)
  assert.ok(sameOffer(offer, { ...offer }))
  assert.ok(!sameOffer(offer, { ...offer, what: 'station' }))
})
