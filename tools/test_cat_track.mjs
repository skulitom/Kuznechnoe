import assert from 'node:assert/strict'
import test from 'node:test'
import { albumCats } from '../src/cats.js'
import { catLandmark, catTrack } from '../src/catTrack.js'
import { toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { element, installPageImports } from './pageParts.mjs'

const cat = name => albumCats.find(c => c.name === name)
const walk = { mode: 'walk', x: 0, z: 0, season: 1, weather: 'clear', timeOfDay: 'daytime' }
function kit(grade) {
  let saved = JSON.stringify({ food: { 'rest-prosto': 1, 'rest-chudo': 1, 'rest-buratino': 1 } })
  const open = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, data) => { saved = data } }), null)
  const bag = open()
  if (grade) assert.ok(bag.craft('tracker', 1, 'rest-chudo', 'rest-prosto'))
  if (grade === 2) assert.ok(bag.craft('tracker', 2, 'rest-buratino', 'tracker'))
  return open()
}

test('the tracker uses active street positions, never a visitor’s default home or an indoor cat', t => {
  toggleLanguage()
  t.after(toggleLanguage)
  const bag = kit(1), local = cat('Ryzhik'), visitor = cat('Iskra'), home = cat('Nyusha')
  const moving = { name: local.name, x: 0, z: 77 }
  assert.equal(catTrack(walk, kit(0), local, [moving]), '')
  assert.equal(catTrack(walk, bag, local, []), '')
  assert.equal(catTrack(walk, bag, local, [moving]), '50–100 m')
  moving.z = 15
  assert.equal(catTrack(walk, bag, local, [moving]), 'Within 15 m')
  assert.equal(catTrack({ ...walk, mode: 'map' }, bag, local, [moving]), '')
  assert.equal(catTrack(walk, kit(2), home, [home]), '')
  moving.name = visitor.name
  assert.equal(catTrack(walk, bag, visitor, [moving]), '')
  const dusk = { ...walk, timeOfDay: 'evening' }
  assert.equal(catTrack(dusk, bag, visitor, []), '')
  assert.equal(catTrack(dusk, bag, visitor, [moving]), catLandmark(moving) + ' · Within 15 m')
  bag.petCat(visitor.name)
  assert.equal(catTrack(dusk, bag, visitor, [moving]), '')
})

test('only the walker with both a poster strip and the upgraded tracker gets search clues', t => {
  const mine = kit(2), friend = kit(2), basic = kit(1), c = cat('Tishka')
  const near = { ...walk, x: c.x, z: c.z }
  mine.hear(c.name)
  basic.hear(c.name)
  assert.equal(catTrack(near, basic, c, []), '')
  assert.equal(catTrack(near, friend, c, [c]), '')
  assert.equal(catTrack(near, mine, c, [], () => c.y - 6), 'Горячо · посмотрите выше')
  toggleLanguage()
  t.after(toggleLanguage)
  const clue = (d, feet = c.y) => catTrack({ ...near, x: c.x + d }, mine, c, [], () => feet)
  assert.equal(clue(431), 'Cold · 400–450 m')
  assert.equal(clue(150), 'Warm · 100–150 m')
  assert.equal(clue(48), 'Warm · Within 50 m')
  assert.equal(clue(14), 'Hot · check indoors')
  assert.equal(clue(-1, c.y - 6), 'Hot · look higher')
  assert.equal(clue(-1, c.y + 4), 'Hot · look lower')
  assert.equal(clue(-1), 'Very close · look around')
  assert.equal(mine.petted.size, 0)
  mine.petCat(c.name)
  assert.equal(clue(-1), '')
})

test('the Cats screen refreshes the estimate without exposing the map button before petting', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const hooks = installPageImports()
  globalThis.document = { documentElement: {} }
  globalThis.matchMedia = () => ({ matches: false })
  t.after(() => {
    hooks.deregister()
    delete globalThis.document
    delete globalThis.matchMedia
  })
  const { makePhone } = await import('../src/phone.js')
  const bag = kit(2), s = { ...walk, planted: [] }, moving = { name: 'Persik', x: 12, z: 0 }
  const modal = element(), screen = element(), track = { lastElementChild: {} }
  const map = { lastElementChild: {}, nextElementSibling: track }, hint = { nextElementSibling: map }
  screen.querySelectorAll = modal.querySelectorAll = () => []
  modal.querySelector = key => key === '.screen' ? screen : key === '[data-cat="Persik"]' ? hint : null
  const dialog = () => {
    modal.open = true
    modal.classList.add('phone')
  }
  const phone = makePhone({ modal, bag, s, icon: () => '', dialog, catLocations: () => [moving], mapped: () => false })
  phone.open('cats')
  t.after(() => phone.close())
  assert.match(screen.innerHTML, /class="catTrack"/)
  assert.doesNotMatch(screen.innerHTML, /data-cats="hiders"/)
  assert.match(hint.textContent, /Видели рядом/)
  assert.equal(map.hidden, true)
  assert.equal(track.lastElementChild.textContent, 'В пределах 15 м')
  moving.x = 68
  t.mock.timers.tick(1000)
  assert.equal(track.lastElementChild.textContent, '50–100 м')
  assert.equal(map.hidden, true)
  bag.petCat(moving.name)
  t.mock.timers.tick(1000)
  assert.equal(track.hidden, true)
  assert.equal(map.hidden, false)
  assert.equal(map.disabled, true)
  assert.match(map.lastElementChild.textContent, /68 м/)
})
