import assert from 'node:assert/strict'
import { test } from 'node:test'
import { album, pocket, slotKey, slotKeys } from '../src/pocket.js'
import { cats } from '../src/cats.js'
import { carried } from '../src/items.js'
import { secrets } from '../src/secrets.js'

test('number keys cover all ten slots while leaving browser shortcuts and form input alone', () => {
  for (const key of slotKeys) {
    assert.equal(slotKey({ code: 'Digit' + key, key: '!', shiftKey: true }), key)
    assert.equal(slotKey({ code: 'Numpad' + key, key }), key)
  }
  for (const extra of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true },
    { target: { tagName: 'INPUT' } }, { target: { tagName: 'SELECT' } }, { target: { isContentEditable: true } }])
    assert.equal(slotKey({ code: 'Digit2', key: '2', ...extra }), undefined)
  assert.equal(slotKey({ code: 'Numpad1', key: 'End' }), undefined)
})

test('inventory slots are stable across stock changes, exchange numbers and survive a reload', () => {
  let data = JSON.stringify({ rockets: 4, clips: { neck: null } })
  const storage = () => ({ getItem: () => data, setItem: (_, value) => { data = value } })
  const bag = pocket(undefined, storage)
  const s = { planted: [] }
  carried(s, bag)
  assert.deepEqual(Array.from('123', bag.itemAt), ['lens', 'rockets', undefined])
  bag.assignSlot('rockets', '0')
  bag.assignSlot('lens', '3')
  bag.takeSparklers(1)
  carried(s, bag)
  assert.equal(bag.slotFor('sparklers'), '1')
  bag.assignSlot('sparklers', '3')
  for (const bad of [['nothing', '9'], ['lens', '10'], ['lens', 1], ['__proto__', '3']]) bag.assignSlot(...bad)
  const after = pocket(undefined, storage)
  carried(s, after)
  assert.deepEqual(Array.from('0123', after.itemAt), ['rockets', 'lens', undefined, 'sparklers'])
  assert.equal(after.rockets, 4)
  // Two things on one number in a damaged save. A save from before the numbers filled up in
  // order names things that are not carried.
  data = JSON.stringify({ rockets: 4, slots: { lens: '1', rockets: '1', sparklers: '2', snowball: '4', petards: 8 } })
  const mended = pocket(undefined, storage)
  carried(s, mended)
  assert.deepEqual(Array.from('1234', mended.itemAt), ['rockets', undefined, undefined, undefined])
})

test('phone logs each petted cat once, independent of steps and discoveries', () => {
  let data
  const awards = []
  const store = () => ({ getItem: () => data, setItem: (_, text) => { data = text } })
  const bag = pocket(id => awards.push(id), store)
  bag.petCat('unknown')
  assert.equal(bag.seen.size, 0)
  for (const cat of cats) {
    assert.ok(album[cat.name])
    assert.ok(!bag.earned.has('cats'))
    bag.petCat(cat.name)
    bag.petCat(cat.name)
  }
  for (let i = 0; i < 103; i++) bag.step()
  bag.theme('signal')
  assert.equal(bag.wallpaper, null)
  for (const secret of secrets) {
    bag.discover(secret.id)
    bag.discover(secret.id)
  }
  assert.deepEqual(awards, ['pet', 'cats', 'steps', 'secret'])
  bag.theme('signal')
  bag.step()
  const saved = pocket(id => awards.push(id), store)
  assert.equal(saved.steps, 104)
  assert.equal(saved.seen.size, cats.length)
  assert.deepEqual([...saved.petted], cats.map(c => c.name))
  assert.deepEqual(saved.state().seen, saved.state().petted)
  assert.equal(saved.wallpaper, 'signal')
  assert.equal(saved.found.size, secrets.length)
  saved.theme('default')
  assert.equal(saved.wallpaper, null)
  saved.discover('granite')
  saved.unlock('pet')
  assert.equal(awards.length, 4)
})

test('old collectibles leave the phone without resetting other progress or claiming the new secret', () => {
  const data = JSON.stringify({ found: ['lagoon', 'ember', 'lilac'], stored: ['lilac', 'lens'],
    wallpaper: 'ember', steps: 512, earned: ['find', 'eggs', 'steps'], petted: ['Ryzhik'] })
  const bag = pocket(undefined, () => ({ getItem: () => data, setItem() {} }))
  assert.deepEqual(bag.state(), { found: [], wallpaper: 'ember', steps: 512,
    earned: ['steps'], petted: ['Ryzhik'], seen: ['Ryzhik'] })
  assert.ok(!bag.availableThemes().includes('signal'))
  bag.discover('lilac')
  assert.equal(bag.found.size, 0)
})

test('missing or corrupted browser storage leaves phone progress usable in memory', () => {
  const denied = pocket(undefined, () => { throw new Error('blocked') })
  denied.petCat('Ryzhik')
  assert.equal(denied.saved, false)
  assert.ok(denied.earned.has('pet') && denied.seen.has('Ryzhik'))
  for (const raw of ['{', 'null', '{"seen":[123],"stored":["none"],"steps":-7,"wallpaper":"unknown"}']) {
    const bag = pocket(undefined, () => ({ getItem: () => raw }))
    assert.equal(bag.steps, 0)
    assert.equal(bag.seen.size, 0)
    assert.equal(bag.wallpaper, null)
  }
})

test('standalone phone can recover a tab save if local storage disappears on reload', () => {
  let copy
  const tab = { getItem: () => copy, setItem: (_, text) => { copy = text } }
  const empty = () => ({ getItem: () => null, setItem() {} })
  const before = pocket(undefined, empty, tab)
  before.petCat('Busya')
  before.discover('granite')
  before.step()
  const after = pocket(undefined, empty, tab)
  assert.deepEqual(after.state(), before.state())
  assert.equal(after.saved, false)
})

test('a standalone reload can retry the tab copy only against the save it was made from', () => {
  for (const other of ['never', 'before reload', 'after reload']) {
    let raw = JSON.stringify({ steps: 42 }), copy, full = true
    const tab = { getItem: () => copy, setItem: (_, value) => { copy = value } }
    const storage = () => ({ getItem: () => raw, setItem(_, value) {
      if (full) throw Error('quota')
      raw = value
    } })
    const open = () => pocket(undefined, storage, tab)
    const bag = open()
    bag.petCat('Busya')
    assert.ok(!bag.saved && copy)
    full = false
    const elsewhere = () => pocket(undefined, storage, null).petCat('Ryzhik')
    if (other === 'before reload') elsewhere()
    const resumed = open()
    assert.equal(resumed.seen.has('Busya'), other !== 'before reload')
    assert.equal(resumed.saved, other === 'before reload')
    if (other === 'after reload') elsewhere()
    resumed.keepForage()
    assert.equal(open().seen.has('Busya'), other === 'never')
    assert.equal(open().seen.has('Ryzhik'), other !== 'never')
    assert.deepEqual(JSON.parse(raw).petted, [other === 'never' ? 'Busya' : 'Ryzhik'])
    assert.ok(!('pendingFrom' in JSON.parse(raw)))
    if (other === 'never') assert.equal(copy, raw)
  }
})

test('a standalone tab with room for one bag can still rescue a missing save', () => {
  let raw = JSON.stringify({ steps: 128 }), copy
  const tab = { getItem: () => copy, setItem(_, value) {
    if (JSON.parse(value).pendingFrom) throw Error('quota')
    copy = value
  } }
  const open = () => pocket(undefined, () => ({
    getItem: () => raw, setItem() { throw Error('quota') },
  }), tab)
  open().petCat('Busya')
  assert.ok(!open().seen.has('Busya'))
  raw = null
  assert.ok(open().seen.has('Busya'))
})

test('a failed first read cannot replace a packed bag with a new walk', () => {
  const previous = JSON.stringify({ steps: 41238, pack: true, seen: ['Ryzhik'] })
  for (const failures of [1, 2, Infinity]) {
    let raw = previous, missed = 0
    const storage = () => ({
      getItem() {
        if (missed++ < failures) throw new Error('unavailable')
        return raw
      },
      setItem(_, value) { raw = value },
    })
    const bag = pocket(undefined, storage, null)
    bag.petCat('Busya')
    if (failures === 1) {
      assert.equal(bag.steps, 41238)
      assert.equal(bag.saved, true)
      assert.ok(JSON.parse(raw).petted.includes('Busya'))
    } else {
      assert.equal(bag.saved, false)
      assert.equal(bag.save(), false)
      assert.equal(raw, previous)
    }
  }
})

test('leaving retries unsaved progress after storage recovers, unless a different walk saved first', () => {
  for (const other of [false, true]) {
    let raw = JSON.stringify({ steps: 42 }), full = true, writes = 0
    const storage = () => ({ getItem: () => raw, setItem(_, value) {
      if (full) throw Error('full')
      writes++
      raw = value
    } })
    const open = () => pocket(undefined, storage, null)
    const bag = open()
    bag.petCat('Busya')
    // A separate transfer failed and rolled back. Do not replay that pickup.
    const rockets = bag.rockets
    assert.equal(bag.takeRockets(1, true), false)
    bag.keepForage()
    assert.equal(bag.saved, false)
    full = false
    if (other) open().petCat('Ryzhik')
    const before = writes
    bag.keepForage()
    bag.keepForage()
    assert.equal(bag.changedElsewhere, other)
    assert.deepEqual(open().state().petted, [other ? 'Ryzhik' : 'Busya'])
    assert.equal(open().rockets, rockets)
    assert.equal(writes - before, other ? 0 : 1)
  }
})

test('looking at the numbers in a second window does not take over a walk', () => {
  let raw = JSON.stringify({ rockets: 4 })
  const open = () => pocket(undefined, () => ({ getItem: () => raw, setItem: (_, text) => { raw = text } }), null)
  const first = open(), other = open()
  carried({ planted: [] }, other)
  assert.ok(other.slotFor('rockets'))
  first.petCat('Busya')
  assert.equal(first.saved, true)
  assert.ok(open().state().petted.includes('Busya'))
  // A deliberate reassignment in a new window is a real edit.
  const editor = open()
  carried({ planted: [] }, editor)
  editor.assignSlot('rockets', '9')
  first.petCat('Ryzhik')
  assert.equal(first.changedElsewhere, true)
  assert.equal(open().slotFor('rockets'), '9')
})

test('an older walk cannot save over a newer bag from another tab', () => {
  let raw = JSON.stringify({ steps: 42 })
  const storage = () => ({ getItem: () => raw, setItem: (_, value) => { raw = value } })
  const open = () => pocket(undefined, storage, null)
  const a = open(), b = open()
  a.petCat('Busya')
  const saved = raw
  b.petCat('Ryzhik')
  assert.equal(b.saved, false)
  assert.equal(b.changedElsewhere, true)
  assert.equal(b.save(), false)
  assert.equal(raw, saved)
  const c = open()
  c.petCat('Ryzhik')
  assert.equal(c.saved, true)
  assert.deepEqual(new Set(JSON.parse(raw).petted), new Set(['Busya', 'Ryzhik']))
  raw = null
  const fresh = open()
  fresh.petCat('Busya')
  assert.ok(raw)
  raw = null
  assert.equal(fresh.save(), false)
  assert.equal(raw, null)
})

test('an introduction is saved once for each neighbour, including on a second walk', () => {
  let value = JSON.stringify({ greeted: ['Not a neighbour', 'pavel', null] }), writes = 0
  const open = () => pocket(undefined, () => ({ getItem: () => value, setItem: (_, v) => { value = v; writes++ } }))
  const first = open()
  assert.ok(first.greeted('pavel'))
  assert.ok(!first.greeted('Not a neighbour'))
  first.greet('pavel')
  first.greet('vera')
  first.greet('vera')
  first.greet('toString')
  assert.equal(writes, 1)
  assert.deepEqual(JSON.parse(value).greeted, ['pavel', 'vera'])
  assert.ok(open().greeted('vera') && !open().greeted('tamara'))
})
