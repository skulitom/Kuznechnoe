import assert from 'node:assert/strict'
import test from 'node:test'
import { newPage, Tag } from './smallPage.mjs'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { storySaves } from '../src/storySaves.js'

const now = '12345678abce', other = 'abcd1234defa'
function panel(t, options = {}) {
  newPage()
  play('tuesday', now)
  t.after(() => {
    play('explore')
    if (english) toggleLanguage()
  })
  const store = new Map()
  window.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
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
  for (const button of ['.saveRow', '#newCrew', '#newSolo']) assert.equal(modal.querySelector(button), null)
  const save = modal.querySelector('#saveStory')
  save.fire('click')
  assert.equal(save.textContent, 'Сохранено')
})
