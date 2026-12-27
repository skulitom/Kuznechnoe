import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { element, installPageImports } from './pageParts.mjs'

test('only opening Phone home counts as checking its calendar', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const hooks = installPageImports()
  globalThis.document = { documentElement: {} }
  globalThis.matchMedia = () => ({ matches: false })
  const { makePhone } = await import('../src/phone.js')
  play('tuesday')
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const check = t.mock.method(bag, 'observeDate')
  const s = { mode: 'walk', planted: [], watch: { day: 1, time: '08:00' } }
  const screen = element(), modal = element()
  screen.querySelectorAll = modal.querySelectorAll = () => []
  modal.querySelector = key => key === '.screen' ? screen : null
  const dialog = () => {
    modal.open = true
    modal.classList.add('phone')
    screen.dataset = {}
  }
  const phone = makePhone({ modal, bag, s, icon: () => '', dialog })
  function close() {
    modal.open = false
    phone.close()
  }
  t.after(() => {
    close()
    play('explore')
    hooks.deregister()
    delete globalThis.document
    delete globalThis.matchMedia
  })
  phone.open('inventory')
  t.mock.timers.tick(1000)
  assert.equal(check.mock.callCount(), 0)
  phone.open('home')
  assert.match(screen.innerHTML, /Вт, 14 июня/)
  assert.equal(check.mock.callCount(), 1)
  s.watch.day = 2
  t.mock.timers.tick(2000)
  assert.equal(check.mock.callCount(), 1)
  assert.equal(bag.noticedRepeat, false)
  close()
  toggleLanguage()
  t.after(toggleLanguage)
  phone.open()
  assert.match(screen.innerHTML, /Tue, 14 Jun/)
  assert.doesNotMatch(screen.innerHTML, /Day 2/)
  assert.equal(check.mock.callCount(), 2)
  assert.equal(bag.noticedRepeat, true)
  close()
  delete s.watch
  phone.open()
  assert.doesNotMatch(screen.innerHTML, /Tue, 14 Jun/)
  assert.equal(check.mock.callCount(), 2)
})
