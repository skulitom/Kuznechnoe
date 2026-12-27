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

function fixture(id, data = {}) {
  let saved = JSON.stringify({ neural: true, issued: true, ...data }), inReach = true, storage = true, recordings = 0
  const db = { getItem: () => saved, setItem: (_, value) => { if (!storage) throw Error(); saved = value } }
  const reload = () => pocket(undefined, () => db, null)
  const bag = reload(), sounds = []
  const control = { focus() {}, setAttribute() {} }, status = {}
  const light = { focus() {} }
  const nodes = { input: control, '[role=status]': status, '[data-offset]': { setAttribute() {} }, '[data-light]': light }
  const page = {
    querySelector: key => key === '[data-file]' && page.innerHTML.includes('data-file') ? { focus() {} } : nodes[key],
  }
  const modal = { open: false, setAttribute() {}, querySelector: () => page,
    contains: elem => elem === light || elem === control && !page.innerHTML.includes('data-file'), close() { this.open = false } }
  function open() {
    openLoop({ id, bag, modal, dialog: () => { modal.open = true }, valid: () => inReach,
      sound: key => sounds.push(key), recorded: () => recordings++ })
  }
  function slide(to) {
    control.value = to
    control.oninput()
  }
  return { bag, reload, modal, page, status, open, slide, sounds, flip: () => light.onclick(), leave() { inReach = false },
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
      const slip = loopPage(id, bag)
      assert.ok(slip.includes(note.detail))
      assert.match(slip, /traceThumb/)
      assert.ok(notes[0].detail.toLowerCase().includes(note.name.toLowerCase()))
      assert.doesNotMatch(slip, /23:59|06:00|18 (?:ч|h)|восемнадцать|eighteen|ЧЕК/i)
    }
  }
})

test('a backlit slip uses only my validated envelope and preserves the breaks in my pencil line', () => {
  const claim = { stage: 'sent', mark: 'pine' }
  const read = data => {
    const { bag } = fixture('echo', { loopMask: 1, ...data })
    return loopPage('echo', bag, () => '<svg data-personal></svg>', true)
  }
  const printed = read({ claim, pencil: [256, 258, -1, 518] })
  assert.match(printed, /data-personal/)
  assert.match(printed, /M0 1h\.01L2 1M6 2h\.01/)
  assert.doesNotMatch(printed, /traceThumb/)
  assert.doesNotMatch(read({ claim, pencil: ['<script>'] }), /carbonLabel|script/)
  assert.doesNotMatch(read({ claim: { mark: 'fake' }, pencil: [300] }), /data-personal|carbonLabel/)
  assert.match(read({}), /7–20/)
})

test('route evidence becomes a personal observation only after comparing the two papers', () => {
  for (const [site, target, proof, words] of [
    ['station', -4, { railway: 2 }, /23:59.*06:00/s],
    ['scales', 4, { weighbill: 3 }, /−18 ч.*\+1 ВТ/s],
    ['fold', -2, { hatchMask: 3 }, /ХОЛОД.*ЖАРА/s],
  ]) {
    const key = 'compare-' + site
    const f = fixture(site, proof)
    assert.equal(loopPage(site, f.bag, null, true).includes('traceLight'), false)
    f.open()
    f.slide(target)
    assert.doesNotMatch(f.page.innerHTML, words)
    const hasNote = () => fieldNotes({}, f.bag, mapperId).some(note => note.id === key)
    assert.equal(hasNote(), false)
    const before = f.bag.archive
    f.flip()
    assert.match(f.page.innerHTML, words)
    assert.equal(hasNote(), true)
    f.flip()
    f.flip()
    assert.equal(f.recordings, 2)
    assert.equal(f.bag.loopMask, loopBits.echo | loopBits[site])
    f.bag.syncNotes(discoveryList({}, f.bag).flatMap(page => page.notes.map(n => n.id)))
    f.bag.nextDay()
    const later = f.reload()
    assert.ok(later.knows(key))
    toggleLanguage()
    const live = fieldNotes({}, later, mapperId).find(n => n.id === key)
    const archived = ids => savedDiscoveries(ids).flatMap(p => p.notes).find(n => n.id === key)
    assert.ok(live)
    assert.equal(archived(before), undefined)
    assert.deepEqual(archived(later.archive), live)
    toggleLanguage()
  }
})

test('a first visit can precede the route, and no shared clue, stale dialog or partial evidence can stand in for it', () => {
  const partial = { railway: 1, weighbill: 2, hatchMask: 1, loopMask: fullLoop }
  for (const site of ['station', 'scales', 'fold']) {
    const f = fixture(site, partial)
    f.open()
    f.flip()
    assert.doesNotMatch(f.page.innerHTML, /23:59|06:00|−18|ХОЛОД|ЖАРА/)
    assert.equal(f.recordings, 0)
    const shared = { discoveries: -1, foldOn: true, sharedJournal: true }
    assert.ok(!fieldNotes(shared, f.bag, mapperId).some(n => n.id.startsWith('compare-')))
  }
  const f = fixture('station', partial)
  assert.ok(f.bag.railwayStep(2))
  f.open()
  f.flip()
  assert.match(f.page.innerHTML, /23:59.*06:00/s)
  const stale = fixture('station', { ...partial, railway: 3 })
  stale.open()
  stale.leave()
  stale.flip()
  assert.equal(stale.modal.open, false)
  assert.equal(stale.recordings, 0)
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
