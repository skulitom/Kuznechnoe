import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { loadPreferences, savePreference } from '../src/conditions.js'
import { savedStoryWatch, storyClock } from '../src/storyClock.js'
import { crewCalendar, crewIndex, discoveryLog, hosted, joinInvite, openCrew, readInvite, recordCrew, takeStart } from '../src/crewSave.js'
import { crewAt, gameAt, gameLink, ownKey, play } from '../src/gameMode.js'
import { questMask } from '../src/questTracker.js'
import { inviteText } from '../src/walkParty.js'

afterEach(() => play('explore'))
const site = 'https://example.test/Kuznechnoe/?lang=en&season=winter&time=night'
const one = '0123456789ab', two = 'fedcba987654'
const code = 'K2-' + 'a'.repeat(32) + '-' + 'b'.repeat(32)
function shelf(kept = {}) {
  return { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = String(v) }, removeItem(k) { delete kept[k] } }
}
function visitor() {
  const location = new URL(site)
  location.assign = url => { location.href = url }
  return { location, localStorage: shelf(), sessionStorage: shelf() }
}

test('a fresh group starts on the same morning for everyone, leaving earlier walks as they were', () => {
  const b = visitor(), morning = { season: 1, weather: 'clear', timeOfDay: 'morning', event: 'none', labels: true }
  play('tuesday')
  assert.deepEqual(loadPreferences(b), morning)
  storyClock(b).set('evening')
  savePreference('timeOfDay', 'evening', b)
  play('tuesday', one)
  assert.equal(ownKey('pocket.v1'), 'kuznechnoe.tuesday.v2.crew.' + one + '.pocket.v1')
  assert.deepEqual(loadPreferences(b), morning)
  storyClock(b).set('night')
  for (const [k, v] of Object.entries({ season: 3, weather: 'snow', timeOfDay: 'night', event: 'new-year' })) savePreference(k, v, b)
  play('tuesday', two)
  assert.deepEqual(loadPreferences(b), morning)
  play('tuesday', one)
  assert.deepEqual(loadPreferences(b), { season: 3, weather: 'snow', timeOfDay: 'night', event: 'new-year', labels: true })
  play('tuesday')
  assert.equal(loadPreferences(b).timeOfDay, 'evening')
  play('explore', one)
  assert.equal(ownKey('pocket.v1'), 'kuznechnoe.pocket.v1')
  assert.equal(loadPreferences(b).timeOfDay, 'night')
})

test('sky settings without a valid watch cannot change a fresh morning or the first reload', () => {
  const fresh = { season: 1, weather: 'clear', timeOfDay: 'morning', event: 'none', labels: false }
  for (const id of ['', one]) for (const row of [null, '0 5', '1 2700', 'yesterday']) {
    const b = visitor()
    play('tuesday', id)
    if (row) b.localStorage.setItem(ownKey('watch.v1'), row)
    b.localStorage.setItem('kuznechnoe.labels', 'false')
    b.localStorage.setItem('kuznechnoe.weather', 'rain')
    for (const store of [b.localStorage, b.sessionStorage]) {
      for (const [key, value] of Object.entries({ season: 'winter', weather: 'snow', timeOfDay: 'night', event: 'new-year' }))
        store.setItem(ownKey(key), value)
    }
    assert.deepEqual(loadPreferences(b), fresh)
    const watch = storyClock(b)
    assert.equal(watch.row(), '1 0')
    assert.equal(watch.time, '06:00')
    watch.step(10)
    assert.equal(storyClock(b).row(), '1 30')
    assert.deepEqual(loadPreferences(b), fresh)
    assert.equal(b.localStorage.getItem('kuznechnoe.weather'), 'rain')
  }
})

test('the saved watch controls the hour, and Explore previews only the default story', () => {
  const b = visitor()
  play('tuesday', one)
  storyClock(b).set('night')
  play('explore')
  assert.equal(savedStoryWatch(b), undefined)
  play('tuesday')
  b.localStorage.setItem(ownKey('watch.v1'), '4 1655')
  b.sessionStorage.setItem(ownKey('weather'), 'mist')
  savePreference('season', 2, b)
  savePreference('timeOfDay', 'night', b)
  assert.deepEqual(loadPreferences(b), { season: 2, weather: 'mist', timeOfDay: 'evening', event: 'none', labels: true })
  const guest = storyClock(b)
  assert.ok(guest.receive('7 450'))
  guest.step(10, false)
  guest.restore()
  assert.equal(guest.row(), '4 1655')
  play('explore')
  assert.deepEqual(savedStoryWatch(b), { day: 4, time: '17:02', period: 'evening' })
  assert.equal(ownKey('weather'), 'kuznechnoe.weather')
  b.localStorage.setItem('kuznechnoe.tuesday.v2.watch.v1', '4 2700')
  assert.equal(savedStoryWatch(b), undefined)
})

test('a fresh invite selects its own save even when the recipient has another one open', () => {
  const ticket = code + '~' + two, link = inviteText(site, ticket)
  const url = new URL(link)
  for (const from of ['https://example.test/?game=tuesday', 'file:///game.html?game=tuesday']) {
    const pasted = new URL(gameLink('tuesday', url.hash, from))
    assert.equal(pasted.searchParams.get('crew'), two)
    assert.equal(pasted.hash, url.hash)
  }
  url.searchParams.set('crew', one)
  assert.equal(gameAt(url), 'tuesday')
  assert.equal(crewAt(url), two)
  assert.deepEqual(readInvite(' ' + ticket + '\n'), readInvite(link))
  assert.deepEqual(readInvite(link), { ...readInvite(code), ticket, crew: two })
  for (const old of [code, code.replace('K2', 'K1')]) {
    assert.equal(readInvite(old).crew, '')
    assert.equal(crewAt({ search: '?crew=' + one, hash: '#together=' + old }), '')
  }
  for (const bad of [code + '~abc', ticket + '~' + one, ticket.replace('K2', 'K1')]) assert.equal(readInvite(bad), null)
})

test('a pasted invitation opens our own copy and only confirms that exact invitation once', () => {
  for (const ticket of [code, code + '~' + one, code.replace('K2', 'K1')]) {
    const b = visitor()
    assert.equal(joinInvite(' https://elsewhere.test/foo#together=' + ticket + ' ', b), true)
    assert.equal(b.location.origin + b.location.pathname, 'https://example.test/Kuznechnoe/')
    assert.equal(b.location.hash, '#together=' + ticket)
    assert.equal(b.location.searchParams.get('play'), '1')
    assert.equal(b.location.searchParams.get('lang'), 'en')
    assert.ok(!b.location.search.includes(ticket))
    play(gameAt(b.location), crewAt(b.location))
    assert.equal(takeStart(b), 'join')
    assert.equal(takeStart(b), false)
    joinInvite(ticket, b)
    b.location.hash = b.location.hash.replace('aaaa', 'bbbb')
    assert.equal(takeStart(b), false)
    b.location.hash = 'together=' + ticket
    assert.equal(takeStart(b), false)
  }
})

test('incomplete or unconfirmed invitations never connect automatically', () => {
  const b = visitor()
  assert.equal(joinInvite(code + '~not-a-save', b), false)
  assert.equal(b.location.href, site)
  b.sessionStorage.setItem = () => { throw new Error('blocked') }
  assert.ok(joinInvite(code + '~' + two, b))
  play(gameAt(b.location), crewAt(b.location))
  assert.equal(takeStart(b), false)
})

test('without tab storage Start together still requests a lobby but cannot authorize hosting', () => {
  const b = visitor()
  b.sessionStorage.setItem = () => { throw new Error('blocked') }
  openCrew(one, true, b)
  assert.equal(b.location.search, '?lang=en&game=tuesday&crew=' + one + '&play=lobby')
  play(gameAt(b.location), crewAt(b.location))
  assert.equal(takeStart(b), false)
  openCrew(two, false, b)
  assert.equal(b.location.searchParams.get('play'), '1')
})

test('only a local choice can start hosting, once and for the matching save', () => {
  const b = visitor()
  for (const host of [true, false]) {
    openCrew(one, host, b)
    assert.equal(b.location.search, '?lang=en&game=tuesday&crew=' + one + '&play=1')
    play(gameAt(b.location), crewAt(b.location))
    assert.equal(takeStart(b), host ? 'host' : 'solo')
    assert.equal(takeStart(b), false)
  }
  openCrew(two, true, b)
  assert.equal(takeStart(b), false)
  openCrew(one, true, b)
  b.location.hash = 'together=' + code
  assert.equal(takeStart(b), false)
  b.location.hash = ''
  assert.equal(takeStart(b), false)
})

test('damaged entries are ignored and returning to a save moves it to the front just once', () => {
  const b = visitor(), key = 'kuznechnoe.tuesday.v2.groups.v1'
  b.localStorage.setItem(key, '{')
  assert.deepEqual(hosted(b), [])
  b.localStorage.setItem(key, JSON.stringify([null, { id: '../', bits: 1, at: 8 }, { id: one, bits: -1, at: 8 }, { id: one, bits: 2, at: 0 }]))
  assert.deepEqual(hosted(b), [])
  assert.equal(recordCrew(1, true, b), false)
  for (const [id, bits] of [[one, 1], [two, 4], [one, 3]]) {
    play('tuesday', id)
    assert.equal(recordCrew(bits, id === one, b), true)
  }
  assert.deepEqual(hosted(b).map(r => [r.id, r.bits, r.together]), [[one, 3, true], [two, 4, false]])
})

test('a failed read of the save list cannot retire other worlds on the next autosave', () => {
  const b = visitor(), store = b.localStorage
  const other = { id: two, at: 123, bits: 1, extra: 42 }
  const rows = [other, null, { newer: true }, { id: one, at: 124, bits: 2 }]
  store.setItem(crewIndex, JSON.stringify(rows))
  play('tuesday', one)
  const read = store.getItem
  store.getItem = key => {
    if (key !== crewIndex) return read(key)
    store.getItem = read
    throw new Error('temporarily unavailable')
  }
  assert.equal(recordCrew(3, false, b), false)
  assert.deepEqual(JSON.parse(read(crewIndex)), rows)
  assert.deepEqual(hosted(b).map(r => r.id), [two, one])
  assert.equal(recordCrew(3, false, b), true)
  assert.deepEqual(hosted(b).map(r => r.id), [one, two])
  assert.deepEqual(JSON.parse(read(crewIndex)).slice(1), rows.slice(0, 3))
})

test('an unreadable save list is never replaced with a single entry', () => {
  const b = visitor()
  play('tuesday', one)
  for (const raw of ['{"saves":[]}', 'null', '[{"id":"' + two + '"']) {
    b.localStorage.setItem(crewIndex, raw)
    assert.equal(recordCrew(3, false, b), false)
    assert.equal(b.localStorage.getItem(crewIndex), raw)
  }
})

test('discoveries merge once per save, ignoring unknown bits and malformed records', () => {
  const b = visitor(), mask = 0x80000003
  play('tuesday', one)
  b.localStorage.setItem(ownKey('discoveries.v1'), '4')
  const log = discoveryLog(mask, b)
  assert.equal(log.bits, 0)
  for (const n of [false, '1', 1.5, 4, -1, 0x100000001]) assert.equal(log.add(n), false)
  assert.ok(log.add(3) && log.add(0x80000000))
  assert.equal(log.add(1), false)
  assert.equal(discoveryLog(mask, b).bits, mask)
  play('tuesday', two)
  assert.equal(discoveryLog(mask, b).bits, 0)
})

test('the last shared morning is scoped to one save and independent of the private watch', () => {
  const b = visitor()
  play('tuesday', one)
  b.localStorage.setItem(ownKey('watch.v1'), '7 100')
  b.localStorage.setItem(ownKey('crewDay.v1'), '4.2')
  const first = crewCalendar(b)
  assert.equal(first.missed(12), false, 'a first visit or an old save')
  first.enter(12)
  for (const bad of [2, null, '19', 13.5, 1000000]) first.enter(bad)
  assert.equal(crewCalendar(b).missed(12), false)
  assert.equal(crewCalendar(b).missed(13), true)
  assert.equal(b.localStorage.getItem(ownKey('watch.v1')), '7 100')
  play('tuesday', two)
  assert.equal(crewCalendar(b).missed(13), false)
})

test('a busy store cannot reset the clock, discoveries or last visit when a crew resumes', () => {
  play('tuesday', one)
  for (const misses of [1, 2, 10]) {
    const b = visitor(), before = b.localStorage.getItem
    const set = (name, value) => b.localStorage.setItem(ownKey(name), value)
    set('watch.v1', '6 150')
    set('discoveries.v2', '5')
    set('crewDay.v1', '8')
    const attempts = new Map()
    b.localStorage.getItem = key => {
      attempts.set(key, (attempts.get(key) ?? 0) + 1)
      if (attempts.get(key) <= misses) throw new Error('busy')
      return before(key)
    }
    const clock = storyClock(b), log = discoveryLog(31, b), calendar = crewCalendar(b)
    clock.step(20)
    log.add(2)
    calendar.enter(2)
    b.localStorage.getItem = before
    assert.equal(storyClock(b).row(), misses === 1 ? '6 210' : '6 150')
    assert.equal(discoveryLog(31, b).bits, misses === 1 ? 7 : 5)
    assert.equal(crewCalendar(b).missed(8), false)
    assert.equal(crewCalendar(b).missed(9), true)
    assert.equal(clock.saved, misses === 1)
    assert.equal(log.saved, misses === 1)
  }
})

test('an unavailable earlier journal cannot be shadowed by a fresh one', () => {
  play('tuesday', one)
  const b = visitor(), before = b.localStorage.getItem
  const earlier = ownKey('discoveries.v1')
  b.localStorage.setItem(earlier, '5')
  b.localStorage.getItem = key => {
    if (key === earlier) throw new Error('busy')
    return before(key)
  }
  const log = discoveryLog(31, b)
  b.localStorage.getItem = before
  assert.ok(log.add(2))
  assert.equal(log.saved, false)
  assert.equal(discoveryLog(31, b).bits, 5)
})

test('blocked storage keeps discoveries in memory and opens the group without auto-hosting', () => {
  const b = visitor(), blocked = () => { throw new Error('blocked') }
  for (const key of ['sessionStorage', 'localStorage']) Object.defineProperty(b, key, { get: blocked })
  openCrew(one, true, b)
  play(gameAt(b.location), crewAt(b.location))
  assert.equal(crewAt(b.location), one)
  assert.equal(takeStart(b), false)
  assert.equal(recordCrew(1, true, b), false)
  assert.deepEqual(hosted(b), [])
  const log = discoveryLog(3, b)
  const days = crewCalendar(b)
  days.enter(1)
  assert.ok(days.missed(2))
  assert.ok(log.add(1))
  assert.equal(log.bits, 1)
  assert.equal(log.saved, false)
  assert.equal(loadPreferences(b).timeOfDay, 'morning')
})

test('old journals keep both milestones while a new registration only activates bins', () => {
  const b = visitor()
  play('tuesday', one)
  b.localStorage.setItem(ownKey('discoveries.v1'), '1')
  b.localStorage.setItem('kuznechnoe.tuesday.v2.groups.v1', JSON.stringify([{ id: one, bits: 1, at: 123 }]))
  const old = discoveryLog(questMask, b)
  assert.equal(old.bits, 1 | 131072)
  assert.equal(hosted(b)[0].bits, old.bits)
  assert.ok(old.save())
  play('tuesday', two)
  assert.ok(discoveryLog(questMask, b).add(1))
  assert.ok(recordCrew(1, true, b))
  assert.deepEqual(hosted(b).map(r => r.bits), [1, old.bits])
  assert.equal(discoveryLog(questMask, b).bits, 1)
  play('tuesday', one)
  assert.equal(discoveryLog(questMask, b).bits, old.bits)
})
