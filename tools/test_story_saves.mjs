import assert from 'node:assert/strict'
import test from 'node:test'
import { newPage, Tag } from './smallPage.mjs'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { storySaves } from '../src/storySaves.js'
import { menuSaves } from '../src/menuSaves.js'

const now = '12345678abce', other = 'abcd1234defa'
function panel(t, options = {}) {
  newPage()
  play('tuesday', now)
  t.after(() => {
    play('explore')
    if (english) toggleLanguage()
  })
  const store = new Map()
  window.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) }
  window.location = new URL('https://example.test/?game=tuesday&crew=' + now)
  window.location.assign = url => { window.location.href = url }
  const prefix = 'kuznechnoe.tuesday.v2.'
  store.set(prefix + 'watch.v1', '2 750')
  store.set(prefix + 'crew.' + other + '.watch.v1', '7 1655')
  store.set(prefix + 'groups.v1', JSON.stringify([
    { id: now, bits: 4, at: 1640995200000, together: false },
    { id: other, bits: 32, at: 1641081600000, together: true },
  ]))
  const modal = new Tag('dialog')
  storySaves({ modal, dialog: html => { modal.innerHTML = html }, icon: () => '',
    watch: { day: 3, time: '15:45' }, save: () => true, multiplayer: true, ...options })
  return modal
}

test('save rows show the local watch and the saved clocks, with no inferred quests', t => {
  if (!english) toggleLanguage()
  const modal = panel(t), current = modal.querySelector('.storyCard')
  assert.match(current.textContent, /№ ABCE\s+Tue, 14 Jun · 15:45\s+Solo · Saved .*2022/)
  assert.doesNotMatch(modal.textContent, /day \d|bin[s]?\b|clock|token|repair|grandma/i)
  const rows = modal.querySelectorAll('.saveRow')
  assert.deepEqual(rows.map(r => r.dataset.resume), [other, ''])
  assert.match(rows[0].textContent, /№ DEFA\s+Tue, 14 Jun · 17:02\s+Together · Saved .*2022/)
  assert.match(rows[1].textContent, /Original story\s+Tue, 14 Jun · 11:00\s+Solo/)
  assert.doesNotMatch(rows[1].textContent, /1970|Saved/)
  current.querySelector('#saveStory').fire('click')
  assert.match(current.textContent, /Saved here/)
  rows[1].fire('click')
  assert.equal(window.location.searchParams.get('game'), 'tuesday')
  assert.equal(window.location.searchParams.has('crew'), false)
})

test('a guest sees the current time and can save privately without switching stories', t => {
  const modal = panel(t, { active: true, guest: true })
  assert.match(modal.querySelector('.storyCard').textContent, /Вт, 14 июня · 15:45\s+Вместе/)
  assert.doesNotMatch(modal.textContent, /2022/)
  for (const button of ['.saveRow', '#newCrew', '#newSolo', '#copyStory', '.eraseSave']) assert.equal(modal.querySelector(button), null)
  const save = modal.querySelector('#saveStory')
  save.fire('click')
  assert.equal(save.textContent, 'Сохранено')
})

test('a manual copy saves first, shows the new slot and leaves the current story open', t => {
  if (!english) toggleLanguage()
  let saves = 0
  const modal = panel(t, { save() {
    saves++
    window.localStorage.setItem('kuznechnoe.tuesday.v2.crew.' + now + '.watch.v1', '2 750')
    return true
  } })
  modal.querySelector('#copyStory').fire('click')
  assert.equal(saves, 1)
  const copy = modal.querySelector('.saveRow')
  assert.match(copy.textContent, /11:00/)
  assert.match(modal.textContent, /Copy saved/)
  assert.equal(menuSaves().length, 4)
  assert.equal(window.location.searchParams.get('crew'), now)
  assert.notEqual(copy.dataset.resume, now)
  assert.ok(!modal.querySelectorAll('.eraseSave').some(b => b.dataset.erase === now))
})

test('a failed manual save does not create a misleading copy', t => {
  if (!english) toggleLanguage()
  const modal = panel(t, { save: () => false })
  modal.querySelector('#copyStory').fire('click')
  assert.match(modal.querySelector('#copyStory').textContent, /Couldn’t/)
  assert.equal(menuSaves().length, 3)
})

test('cancelling a deletion keeps the save and confirming removes only the chosen entry', t => {
  const modal = panel(t)
  const original = modal.querySelectorAll('.eraseSave').find(b => b.dataset.erase === '')
  original.fire('click')
  assert.equal(document.activeElement, modal.querySelector('.keepSave'))
  modal.querySelector('.erasePrompt').fire('keydown', { key: 'Escape' })
  assert.equal(document.activeElement, original)
  assert.equal(menuSaves().length, 3)
  original.fire('click')
  modal.querySelector('.confirmErase').fire('click')
  assert.deepEqual(menuSaves().map(row => row.id), [other, now])
  assert.deepEqual(modal.querySelectorAll('.saveRow').map(row => row.dataset.resume), [other])
})

test('an old delete prompt cannot erase newer progress, even when the clock looks the same', t => {
  if (!english) toggleLanguage()
  const modal = panel(t), store = window.localStorage, prefix = 'kuznechnoe.tuesday.v2.'
  const original = modal.querySelectorAll('.eraseSave').find(b => b.dataset.erase === '')
  for (const [key, value] of [['pocket.v1', '{"steps":5}'], ['town.v1', '{"doors":"12"}'],
    ['played.v1', '1641081600000'], ['watch.v1', '7 1655']]) {
    original.fire('click')
    store.setItem(prefix + key, value)
    const confirm = modal.querySelector('.confirmErase')
    confirm.fire('click')
    assert.equal(store.getItem(prefix + key), value)
    assert.equal(confirm.disabled, true)
    assert.match(modal.querySelector('.erasePrompt').textContent, /save changed/i)
    assert.equal(document.activeElement, modal.querySelector('.keepSave'))
    modal.querySelector('.keepSave').fire('click')
  }
  original.fire('click')
  assert.match(modal.querySelector('.erasePrompt').textContent, /17:02/)
  store.setItem(prefix + 'crew.' + other + '.watch.v1', '8 750')
  store.setItem(prefix + 'computer.v1', 'private')
  modal.querySelector('.confirmErase').fire('click')
  assert.ok(!menuSaves().some(row => row.id === ''))
  assert.equal(store.getItem(prefix + 'computer.v1'), 'private')
})

test('the delete prompt tracks changes to the selected crew in the world list', t => {
  const modal = panel(t), store = window.localStorage, index = 'kuznechnoe.tuesday.v2.groups.v1'
  const button = modal.querySelectorAll('.eraseSave').find(b => b.dataset.erase === other)
  const rows = JSON.parse(store.getItem(index))
  button.fire('click')
  rows[1].at++
  store.setItem(index, JSON.stringify(rows))
  modal.querySelector('.confirmErase').fire('click')
  assert.equal(store.getItem(index), JSON.stringify(rows))
  modal.querySelector('.keepSave').fire('click')
  button.fire('click')
  rows[0].at++
  store.setItem(index, JSON.stringify(rows))
  modal.querySelector('.confirmErase').fire('click')
  assert.equal(store.getItem(index), JSON.stringify(rows.slice(0, 1)))
})

test('loading a removed story or a changed hosting choice refreshes the list without leaving', t => {
  if (!english) toggleLanguage()
  const modal = panel(t), store = window.localStorage, prefix = 'kuznechnoe.tuesday.v2.'
  const before = window.location.href
  const choose = id => modal.querySelectorAll('.saveRow').find(b => b.dataset.resume === id)
  store.removeItem(prefix + 'watch.v1')
  choose('').fire('click')
  assert.equal(window.location.href, before)
  assert.equal(choose(''), undefined)
  assert.match(modal.textContent, /no longer available/)
  assert.equal(document.activeElement, modal.querySelector('#saveStory'))

  const rows = JSON.parse(store.getItem(prefix + 'groups.v1'))
  rows[1].together = false
  store.setItem(prefix + 'groups.v1', JSON.stringify(rows))
  choose(other).fire('click')
  assert.equal(window.location.href, before)
  assert.equal(choose(other).dataset.together, 'false')
  // The same solo slot can still be opened after its clock has advanced.
  store.setItem(prefix + 'crew.' + other + '.watch.v1', '8 750')
  choose(other).fire('click')
  assert.equal(window.location.searchParams.get('crew'), other)
})
