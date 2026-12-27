import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { cats, visitors } from '../src/cats.js'
import { craftBook } from '../src/craftBook.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'

const at = { x: 1204, z: 85 }
const meal = { ...at, count: 1, when: 'morning' }

function book(game, crafts, data = {}, flags = []) {
  play(game)
  if (!english) toggleLanguage()
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify({ crafts, ...data }), setItem() {} }), null)
  const s = { ...at, mode: 'walk', yaw: 1, season: 1, weather: 'clear', timeOfDay: 'morning' }
  const finder = {
    slot: () => 0, current: () => null, beacons: () => flags,
    canShareBeacon: () => false, canMarkBeacon: () => true,
  }
  const page = reading => craftBook(s, bag, () => '', reading, () => '', false, finder)
  return { s, bag, page, finder }
}

afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

for (const mode of ['explore', 'tuesday']) {
  test(mode + ' · friends can follow a shared flag without making one or receiving someone’s private controls', () => {
    const flags = []
    const { page, finder } = book(mode, {}, {}, flags)
    assert.doesNotMatch(page(), /data-read="beacon"/)
    flags.push({ ...at, name: '<b>Kit & Jo</b>', slot: 2, tag: 'meet', id: 'b9', distance: 1, kind: 'beacon' })
    assert.match(page(), /Shared flags/)
    finder.current = () => flags[0]
    const text = page('beacon')
    assert.match(text, /data-track="b9" aria-pressed="true"/)
    assert.match(text, /data-stop-track/)
    assert.match(text, /&lt;b&gt;Kit &amp; Jo&lt;\/b&gt;/)
    assert.doesNotMatch(text, /<b>Kit|data-flag=|data-mark=/)
    flags.pop()
    finder.current = () => null
    assert.match(page('beacon'), /No shared flags/)
    assert.doesNotMatch(page(), /Shared flags/)
  })
  test(mode + ' · the diary only shows familiar street cats and unlocks directions at grade two', () => {
    const data = { petted: ['Sima', 'Nyusha', 'Zaychik'], catTrust: { Sima: 7 }, catMeals: { Sima: meal, Ryzhik: meal } }
    const first = book(mode, { diary: 1 }, data).page('diary')
    assert.match(first, /Trust 7/)
    assert.match(first, /Crouch/)
    assert.match(first, /Morning · First feeding/)
    assert.doesNotMatch(first, /Nyusha|Zaychik|Ryzhik|data-meal|Solnishko/)
    const { page, s, bag, finder } = book(mode, { diary: 2 }, data)
    assert.match(page('diary'), /data-meal="Sima"/)
    assert.match(page('diary'), /Solnishko/)
    assert.match(page('diary'), /within 4 m/)
    bag.catTrust.feed('Sima', at.x, at.z, 'morning')
    bag.catTrust.set('Sima', 21)
    assert.match(page('diary'), /Regular spot/)
    assert.match(page('diary'), /recognise/)
    bag.catTrust.set('Sima', 42)
    assert.match(page('diary'), /sprig/)
    s.weather = 'rain'
    assert.match(page('diary'), /won’t wait/)
    s.timeOfDay = 'evening'
    assert.match(page('diary'), /Return at the same time/)
    finder.current = () => ({ kind: 'meal', name: 'Sima' })
    finder.guest = () => true
    assert.match(page('diary'), /host’s feeding spots/)
    assert.match(page('diary'), /data-stop-track/)
    s.mode = 'map'
    assert.doesNotMatch(page('diary'), /data-meal|data-stop-track/)
  })
}

test('the lantern controls sharing independently of placing a flag', () => {
  const flags = [{ ...at, name: 'Host', slot: 0, tag: 'camp', id: 'b1', distance: 0, kind: 'beacon' }]
  const first = book('explore', { beacon: 1 }, {}, flags).page('beacon')
  assert.match(first, /data-flag="clear"/)
  assert.doesNotMatch(first, /data-flag="share"/)
  const { page, finder } = book('explore', { beacon: 2 }, {}, flags)
  assert.match(page('beacon'), /data-flag="share" disabled/)
  finder.canShareBeacon = () => true
  assert.doesNotMatch(page('beacon'), /data-flag="share" disabled/)
  flags[0].shared = true
  assert.match(page('beacon'), /data-flag="unshare"/)
  toggleLanguage()
  assert.match(page('beacon'), /Пригласить ещё раз/)
})

test('every street cat has a diary page in both languages, with visitor availability checked before offering advice', () => {
  const petted = [...cats, ...visitors].map(c => c.name)
  const { page, s } = book('explore', { diary: 2 }, { petted, catMeals: { Luna: meal } })
  assert.equal(page('diary').match(/class="catPage"/g).length, petted.length)
  assert.match(page('diary'), /Away for now/)
  s.timeOfDay = 'night'
  assert.doesNotMatch(page('diary'), /Away for now/)
  toggleLanguage()
  assert.match(page('diary'), /Луна/)
  assert.doesNotMatch(page('diary'), /undefined|NaN|Trust/)
})
