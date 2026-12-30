import assert from 'node:assert/strict'
import test from 'node:test'
import { badges, chapters } from '../src/badges.js'
import { foodIds } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { element, installPageImports } from './pageParts.mjs'

async function handset(t) {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const hooks = installPageImports()
  globalThis.document = { documentElement: {} }
  globalThis.matchMedia = () => ({ matches: false })
  const { makePhone } = await import('../src/phone.js')
  play('tuesday')
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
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
  return { bag, phone, screen, s, close, modal }
}

test('the spare of a worn piece can be held or dropped but is already equipped', async t => {
  const { bag, phone, screen } = await handset(t)
  toggleLanguage()
  t.after(toggleLanguage)
  const pieces = ['summerTee', 'starterTrousers', 'trainers', 'starterBoots']
  for (const id of pieces) assert.ok(bag.takeWear(id, false))
  phone.open('inventory')
  let html
  screen.querySelector('.inventoryBag').insertAdjacentHTML = (_, text) => { html = text }
  for (const id of pieces) {
    const tile = element()
    tile.dataset.item = id
    screen.oncontextmenu({ preventDefault() {}, target: { closest: () => tile } })
    const action = html.match(/data-clip="([^"]+)"[^>]*>\s*([^<]+)/)
    assert.equal(action[1], id)
    const worn = id !== 'starterBoots'
    assert.equal(action[0].includes('disabled'), worn)
    assert.equal(action[2], worn ? 'Already equipped' : 'Equip')
    assert.ok(html.includes(`data-hold="${id}"`) && html.includes(`data-put="${id}"`))
  }
})

test('a refused pickup releases the pocket on an open phone without rebuilding the page', async t => {
  const { bag, phone, screen, modal } = await handset(t)
  for (const page of ['inventory', 'home']) {
    const release = bag.reserve('alenka')
    phone.open(page)
    const markup = screen.innerHTML, tile = { innerHTML: '1<small> / 20</small>' }
    const bar = {
      value: '1', nextElementSibling: { textContent: '1 / 20' },
      getAttribute(key) { return this[key] },
      setAttribute(key, value) { this[key] = String(value) },
    }
    const find = modal.querySelector
    modal.querySelector = key => key === '.packMeter progress' ? bar : key === '[data-app="inventory"] span' ? tile : find(key)
    release()
    t.mock.timers.tick(1000)
    if (page === 'inventory') {
      assert.equal(bar.value, '0')
      assert.equal(bar.nextElementSibling.textContent, '0 / 20')
    } else assert.equal(tile.innerHTML, '0<small> / 20</small>')
    assert.equal(screen.innerHTML, markup)
    modal.querySelector = find
  }
})

test('the phone counts pending pockets separately from clothes going straight on', async t => {
  const { bag, phone, screen } = await handset(t)
  const check = used => {
    phone.open('home')
    assert.equal(screen.innerHTML.match(/data-app="inventory">[^]*?<span>(\d+)<small>/)?.[1], String(used))
    phone.open('inventory')
    assert.ok(screen.innerHTML.includes(`<progress value="${used}" max="20"`))
    assert.ok(screen.innerHTML.includes(`<span>${used} / 20</span>`))
  }
  for (const id of foodIds.slice(0, 19)) bag.buyFood(id)
  assert.ok(bag.dropWear('summerTee', false))
  assert.ok(bag.dropWear('trainers', false))
  check(19)
  const shirt = bag.reserve('summerTee')
  check(20)
  const shoes = bag.reserve('trainers')
  check(20)
  shirt()
  shoes()
  check(19)
  // Older saves can have more than twenty stacks. Keep that visible.
  for (const id of foodIds.slice(19, 22)) bag.buyFood(id)
  check(22)
  const release = bag.reserve('trainers')
  check(22)
  release()
})

test('only opening Phone home counts as checking its calendar', async t => {
  const { bag, phone, screen, s, close } = await handset(t)
  const check = t.mock.method(bag, 'observeDate')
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

test('the story phone reveals hints from discoveries while keeping every achievement in the totals', async t => {
  const { bag, phone, screen, s } = await handset(t)
  toggleLanguage()
  t.after(toggleLanguage)
  const view = page => {
    phone.open(page)
    return screen.innerHTML
  }
  const ids = ['radio', 'rare', 'quarry', 'secret']
  const veteran = pocket(() => {}, () => ({ getItem: () => JSON.stringify({ earned: ids }) }), null)
  assert.ok(ids.every(veteran.revealed))
  const hidden = view('achievements')
  assert.equal(hidden.match(/<details class="medalBook"/g).length, chapters.length)
  assert.doesNotMatch(hidden, /class="medalBook" open/)
  assert.match(hidden, /<summary>.*First tracks.*<\/b>/)
  assert.doesNotMatch(hidden, /data-badge="(radio|rare|quarry|secret)"/)
  assert.equal(hidden.match(/data-badge=|aria-hidden="true">\?<\/i>/g).length, Object.keys(badges).length)
  const hint = view('secrets')
  assert.match(hint, /three spokes/)
  assert.doesNotMatch(hint, /Solnishko|starship|prompt appears/)
  assert.equal(bag.checkedDate, 0)

  play('explore')
  const watch = s.watch
  delete s.watch
  assert.ok(ids.every(bag.revealed))
  assert.match(view('secrets'), /Solnishko/)
  play('tuesday')
  s.watch = watch
  bag.taste('rezistory')
  assert.deepEqual(ids.filter(bag.revealed), ['radio'])
  bag.visit('quarry')
  bag.observeDate(1)
  assert.deepEqual(ids.filter(bag.revealed), ['radio', 'quarry'])
  bag.observeDate(2)
  assert.ok(bag.revealed('rare'))
  bag.discover('granite')
  assert.ok(ids.every(bag.revealed))
  assert.match(view('secrets'), /granite starship/)
  assert.match(view('achievements'), /First contact/)
})
