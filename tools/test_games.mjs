import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { codeMark, gameAt, gameLink, gameOfCode, games, openingGame, ownKey, play, resumeKey } from '../src/gameMode.js'
import { showTitle } from '../src/mainMenu.js'
import { loadPreferences, savePreference } from '../src/conditions.js'
import { storyClock } from '../src/storyClock.js'
import { fileStore } from '../src/desktopFiles.js'
import { fitting, toolOf } from '../src/fitPlan.js'
import { bedside, restingPlaces } from '../src/flatSeats.js'
import { findBed } from '../src/seating.js'
import { flatRoom } from '../src/stairPlan.js'
import { pocket } from '../src/pocket.js'
import { exploreView, hadGroup, keepForLater, keepGroup, keepPlace, lastGroup, lastLobby, lastPlace, resumeGame, takeResume, townBook } from '../src/resume.js'
import { deckId, fresh, readDeck, writeDeck } from '../src/tapePlan.js'
import { invitation, inviteText } from '../src/walkParty.js'

afterEach(() => play('explore'))
const shelf = (kept = {}) => ({ kept, getItem: key => kept[key] ?? null, setItem(key, text) { kept[key] = String(text) }, removeItem(key) { delete kept[key] } })
const secret = 'a'.repeat(32) + '-' + 'b'.repeat(32), site = 'https://example.test/Kuznechnoe/'
const at = address => { const { search, hash } = new URL(address, site); return { search, hash } }

test('the bare address remembers the last game behind the menu, and place links use Explore', () => {
  assert.equal(gameAt(at('')), 'explore')
  for (const last of ['tuesday', 'explore', null, 'constructor']) {
    assert.equal(gameAt(at(''), last), last === 'tuesday' ? last : 'explore')
    assert.equal(gameAt(at('?lang=en'), last), last === 'tuesday' ? last : 'explore')
    for (const link of ['#walk=61.12,29.88,90', '?lang=en#view=power', '#map', '?season=winter', '?lang=en&sky=rain', '?game=explore', '#together=nonsense', '#together=K1-' + secret, '?game=tuesday#together=K1-' + secret])
      assert.equal(gameAt(at(link), last), 'explore', link)
    for (const link of ['?game=tuesday', '?lang=en&game=tuesday#walk=61.12,29.88,90', '#together=K2-' + secret, '?game=explore#together=K2-' + secret])
      assert.equal(gameAt(at(link), last), 'tuesday', link)
  }
  assert.equal(gameAt(at('?game=toString'), null), 'explore')
})

test('the way to the other game keeps the language and nothing else', () => {
  const here = site + '?lang=en&season=winter&game=tuesday#walk=1,2,3'
  assert.equal(gameLink('explore', '', here), site + '?lang=en')
  assert.equal(gameLink('tuesday', '', here), site + '?lang=en&game=tuesday')
  assert.equal(gameLink('tuesday', '', site), site + '?game=tuesday')
  assert.equal(gameLink('tuesday', 'together=K2-' + secret, site + '#x'), site + '?game=tuesday#together=K2-' + secret)
  // There and back is always another address, or the browser would stay where it is.
  for (const from of [site, site + '?lang=en', site + '?game=tuesday']) assert.notEqual(gameLink('explore', '', from), gameLink('tuesday', '', from))
})

test('an invitation leads to the game of whoever invites', () => {
  for (const [i, game] of games.entries()) {
    play(game)
    const code = codeMark() + secret, link = inviteText(site + '?lang=en&game=tuesday', code)
    assert.equal(code[1], String(i + 1))
    assert.ok(invitation(link)?.code === code && invitation(' ' + code + '\n')?.code === code)
    assert.ok(gameOfCode(code) === game && gameOfCode(link) === game && gameOfCode(' ' + code) === game)
    assert.equal(gameAt(at(link)), game)
  }
  for (const bad of ['', 'K3-' + secret, 'x K1', '#together=', 'K12-']) assert.equal(gameOfCode(bad), undefined, bad)
  assert.equal(invitation('K3-' + secret), null)
})

test('what was saved before belongs to the one game, and the other begins with nothing', () => {
  const store = shelf({ 'kuznechnoe.pocket.v1': '{"food":{"alenka":4},"rockets":3}' })
  const own = pocket(undefined, () => store)
  assert.ok(own.portions('alenka') === 4 && own.rockets === 3)
  play('tuesday')
  const other = pocket(undefined, () => store)
  assert.ok(!other.portions('alenka') && !other.rockets)
  other.buyFood('buratino')
  assert.ok(store.kept['kuznechnoe.tuesday.v2.pocket.v1'].includes('buratino') && !store.kept['kuznechnoe.pocket.v1'].includes('buratino'))
  play('explore')
  assert.ok(!pocket(undefined, () => store).portions('buratino'))
})

function visitor(type = 'navigate', address = site) {
  const tab = shelf(), home = shelf()
  return { sessionStorage: tab, localStorage: home, document: {}, location: new URL(address), history: { state: null, replaceState() {} }, performance: { getEntriesByType: () => [{ type }] } }
}
test('an ordinary visit opens the menu even with a saved walk in this tab', () => {
  const place = { x: 1, z: 2, yaw: 0, pitch: 0, fov: 60 }
  for (const mode of games) {
    play(mode)
    for (const type of ['navigate', 'reload', 'back_forward']) {
      const browser = visitor(type, site + (mode === 'tuesday' ? '?game=tuesday&lang=en' : '?lang=en'))
      keepPlace(place, browser)
      assert.ok(showTitle(browser))
      assert.deepEqual(resumeGame(browser), type === 'navigate' ? null : { together: false, view: null })
      if (type !== 'navigate') assert.deepEqual(lastPlace(browser), place)
    }
  }
})

test('new invites, saved slots, place links and sky links go directly to play', () => {
  for (const link of ['#walk=61.12,29.88,90', '#view=power', '#map', '#route=42', '?season=winter', '?sky=rain', '#together=K1-' + secret])
    assert.equal(showTitle(visitor('navigate', site + link)), false, link)
  play('tuesday', '123456abcdef')
  assert.equal(showTitle(visitor('navigate', site + '?game=tuesday&crew=123456abcdef')), false)
})

const sky = { season: 3, weather: 'snow', timeOfDay: 'evening', event: 'none' }
const spot = { x: 680, z: 722, yaw: .7, pitch: -.3, fov: 64, flashlight: true }
function reopen(old, link = '') {
  const fresh = { ...visitor('navigate', site + link), localStorage: old.localStorage }
  play(...openingGame(fresh))
  return fresh
}

test('a new tab can explicitly resume the last walk or story with its own bag, even from the bare address', () => {
  const original = visitor()
  for (const [mode, id] of [['tuesday', 'aabbccddeeff'], ['tuesday', ''], ['explore', '']]) {
    play(mode, id)
    const key = ownKey('pocket.v1')
    original.localStorage.setItem('kuznechnoe.game', mode === 'tuesday' ? 'explore' : 'tuesday')
    keepPlace(spot, original)
    keepForLater(sky, original)
    const fresh = reopen(original, '?lang=en')
    assert.equal(ownKey('pocket.v1'), key)
    assert.ok(showTitle(fresh))
    assert.equal(lastPlace(fresh), null)
    const choice = resumeGame(fresh)
    assert.equal(choice.together, false)
    assert.ok(takeResume(choice, fresh))
    if (mode === 'explore') assert.deepEqual(choice.sky, sky)
    assert.deepEqual(lastPlace(fresh), spot)
  }
})

test('a shared visit carries its own world and identity only to the first player to choose Resume', () => {
  for (const mode of games) for (const host of [true, false]) {
    play(mode, '112233445566')
    const original = visitor(), mine = { doors: '111' }, theirs = { doors: '021', own: mine, sketch: 'lake' }
    const group = { code: codeMark() + secret, host, slot: host ? 0 : 2, me: 'd'.repeat(32) }
    townBook(original).keep(theirs, mine)
    keepGroup(group, original)
    keepPlace(spot, original)
    keepForLater(sky, original, false)
    assert.equal(original.localStorage.getItem(resumeKey), null, 'a live player only changed tabs')
    keepForLater(sky, original)
    const fresh = reopen(original), other = reopen(original)
    assert.ok(showTitle(fresh))
    const choice = resumeGame(fresh), duplicate = resumeGame(other)
    assert.ok(choice.together)
    assert.equal(hadGroup(fresh), false)
    assert.deepEqual(townBook(fresh).last(), mine)
    assert.ok(takeResume(choice, fresh))
    assert.ok(hadGroup(fresh))
    assert.deepEqual(townBook(fresh).last(), theirs)
    assert.deepEqual(lastPlace(fresh), spot)
    assert.equal(lastGroup(fresh).me, group.me)
    assert.equal(lastGroup(fresh), null)
    assert.equal(takeResume(duplicate, other), false)
    assert.equal(lastGroup(other), null)
    assert.deepEqual(townBook(other).last(), mine)
  }
})

test('Resume uses the selected position, town and seat even if tab storage is full', () => {
  for (const mode of games) {
    play(mode, '112233445566')
    const original = visitor()
    const guest = { code: codeMark() + secret, host: false, slot: 2, me: 'd'.repeat(32) }
    const shared = { doors: '102', own: { doors: '000' } }
    townBook(original).keep(shared, shared.own)
    keepGroup(guest, original)
    keepPlace(spot, original)
    keepForLater(sky, original)
    const fresh = reopen(original)
    // Same tab, old data from a different visit. No room to replace it.
    keepPlace({ ...spot, x: 15 }, fresh)
    keepGroup({ ...guest, slot: 1, me: 'e'.repeat(32) }, fresh)
    fresh.sessionStorage.setItem(ownKey('town'), '{"doors":"111"}')
    fresh.sessionStorage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
    assert.ok(takeResume(resumeGame(fresh), fresh))
    assert.deepEqual(lastPlace(fresh), spot)
    assert.deepEqual(townBook(fresh).last(), shared)
    assert.equal(lastGroup(fresh).me, guest.me)
    assert.equal(lastGroup(fresh), null)
    assert.equal(resumeGame(reopen(original)), null, 'a second tab cannot take the same seat')
  }
})

test('closing a walk keeps the latest step even after a failed tab write and recovers when space returns', () => {
  const tab = visitor()
  keepPlace(spot, tab)
  const write = tab.sessionStorage.setItem
  tab.sessionStorage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
  const moved = { ...spot, x: 115 }
  assert.equal(keepPlace(moved, tab), false)
  keepForLater(sky, tab)
  const fresh = reopen(tab)
  assert.ok(takeResume(resumeGame(fresh), fresh))
  assert.deepEqual(lastPlace(fresh), moved)
  tab.sessionStorage.setItem = write
  keepPlace(spot, tab)
  keepForLater(sky, tab)
  const next = reopen(tab)
  assert.ok(takeResume(resumeGame(next), next))
  assert.deepEqual(lastPlace(next), spot)
})

test('a closed story never redirects a location, invitation, sky or explicit play to its slot', () => {
  play('tuesday', 'aabbccddeeff')
  const old = visitor()
  keepPlace(spot, old)
  keepForLater(sky, old)
  for (const link of ['#walk=61.12,29.88,90', '#map', '?season=winter', '#together=K2-' + secret,
    '?game=tuesday&play=1', '?game=tuesday&crew=112233445566&play=1']) {
    const fresh = reopen(old, link)
    assert.ok(!ownKey('place').includes('aabbccddeeff'))
    assert.equal(showTitle(fresh), false)
    assert.equal(lastPlace(fresh), null)
  }
  const tab = { ...visitor('reload'), localStorage: old.localStorage }
  keepPlace({ ...spot, x: 813 }, tab)
  assert.ok(takeResume(resumeGame(tab), tab))
  assert.equal(lastPlace(tab).x, 813)
})

test('unavailable storage or damaged saved data cannot start a session', () => {
  const old = visitor()
  for (const value of ['{', 'null', '{"game":"tuesday","crew":"../","at":1}', '{"game":"explore","crew":"","at":7,"place":{}}']) {
    old.localStorage.setItem(resumeKey, value)
    assert.equal(resumeGame(reopen(old)), null)
  }
  const blocked = { ...visitor(), get localStorage() { throw new Error('blocked') } }
  keepPlace(spot, blocked)
  keepForLater(sky, blocked)
  assert.deepEqual(openingGame(blocked), ['explore', ''])
  assert.equal(resumeGame(blocked), null)
})

test('damaged positions cannot strand a returning walker beyond the terrain or ruin a good save', () => {
  for (const mode of games) {
    play(mode)
    const b = visitor('reload')
    keepPlace(spot, b)
    keepForLater(sky, b)
    const previous = b.localStorage.getItem(resumeKey)
    assert.ok(previous)
    for (const bad of [{ x: 1e300, roof: true }, { x: 2770, z: 0 }, { pitch: 400 }, { fov: -5 },
      { fov: 180 }, { stairStep: 'high' }, { y: 'unknown' }, { roof: 'false' }]) {
      keepPlace({ ...spot, ...bad }, b)
      keepForLater(sky, b)
      assert.equal(lastPlace(b), null, JSON.stringify(bad))
      assert.equal(b.localStorage.getItem(resumeKey), previous)
    }
    keepPlace({ ...spot, yaw: 1e300, fov: 90 }, b)
    const restored = lastPlace(b)
    assert.ok(Math.abs(restored.yaw) <= 2 * Math.PI)
    assert.equal(restored.fov, 90)
    assert.ok(Math.abs(Math.cos(restored.yaw) - Math.cos(1e300)) < 1e-12)
  }
})

test('a reload offers the interrupted solo story by id, independently of the most recent save', () => {
  const id = '123456abcdef', other = 'abcdef111111'
  const browser = visitor('reload', site + '?game=tuesday&crew=' + id)
  play('tuesday', id)
  keepPlace({ x: 22, z: 12, yaw: 0, pitch: 0, fov: 60 }, browser)
  assert.equal(showTitle(browser), true)
  assert.equal(resumeGame(browser).together, false)
  play('tuesday', other)
  assert.equal(resumeGame(browser), null)
  play('explore')
  assert.equal(resumeGame(browser), null)
})

test('Resume keeps both host and guest identities until the live walk takes them, even without a local save', () => {
  for (const [i, game] of games.entries()) for (const host of [false, true]) {
    const id = i ? '001122aabbcc' : ''
    play(game, id)
    const browser = visitor('reload', site + (i ? '?game=tuesday&crew=' + id : '?season=winter#walk=61.1,29.8,0'))
    const group = { code: 'K' + (i + 1) + '-' + secret, host, slot: host ? 0 : 1, me: 'c'.repeat(32) }
    keepGroup(group, browser)
    assert.ok(showTitle(browser))
    assert.equal(resumeGame(browser).together, true)
    assert.equal(resumeGame(browser).together, true)
    const restored = lastGroup(browser)
    for (const key of Object.keys(group)) assert.equal(restored[key], group[key])
    assert.equal(lastGroup(browser), null)
    assert.equal(resumeGame(browser), null)
  }
})

test('only the returning lobby takes the waiting seats before a world exists', () => {
  const id = '001122aabbcc', url = site + '?game=tuesday&crew=' + id
  play('tuesday', id)
  for (const host of [false, true]) {
    const group = { code: 'K2-' + secret, host, slot: host ? 0 : 2, me: 'c'.repeat(32), waiting: 4 }
    const browser = visitor('reload', url)
    keepGroup(group, browser)
    assert.equal(resumeGame(browser).lobby, undefined)
    assert.equal(lastLobby(browser), undefined, 'a regular walk uses its own resume path')
    assert.equal(lastGroup(browser).slot, group.slot)
    keepGroup({ ...group, lobby: true }, browser)
    assert.deepEqual(resumeGame(browser).lobby, { host, size: 4 })
    assert.doesNotMatch(JSON.stringify(resumeGame(browser)), new RegExp(secret))
    const restored = lastLobby(browser)
    for (const key of Object.keys(group)) assert.equal(restored[key], group[key])
    assert.equal(lastGroup(browser), null)
    const copy = visitor('navigate', url)
    keepGroup({ ...group, lobby: true }, copy)
    assert.equal(lastLobby(copy), undefined, 'an address cannot start a lobby')
  }
})

test('Explore remembers a map or aerial camera separately from a walk and rejects broken data', () => {
  const browser = visitor('reload')
  for (const view of [{ mode: 'map', x: 1300, z: -220, scale: .4 },
    { mode: 'aerial', x: 540, z: 0, yaw: -1, pitch: .7, r: 240, lift: 3 }]) {
    keepPlace(exploreView({ ...view, unrelated: true }), browser)
    assert.deepEqual(resumeGame(browser).view, view)
    assert.equal(lastPlace(browser), null)
  }
  const aerial = { mode: 'aerial', x: 1, z: 2, r: 70, pitch: .2, lift: 5, yaw: 0 }
  for (const bad of [null, {}, { mode: 'map', x: 1, z: 2, scale: -1 }, { mode: 'aerial', x: '0' },
    { mode: 'map', x: 1, z: 2, scale: Number.MIN_VALUE }, { ...aerial, lift: 1e300 },
    { ...aerial, pitch: 1e300 }, { ...aerial, r: Number.MIN_VALUE }]) {
    keepPlace(bad, browser)
    assert.equal(resumeGame(browser), null)
  }
  keepGroup({ code: 'broken' }, browser)
  assert.equal(resumeGame(browser), null)
  play('tuesday')
  assert.equal(exploreView({ mode: 'map', x: 1, z: 1, scale: .4 }), null)
})

test('explicit play and menu commands last for a single navigation', () => {
  const browser = visitor('navigate', site + '?lang=en&play=1')
  browser.history.replaceState = (_, __, url) => { browser.location.href = url.href }
  assert.equal(showTitle(browser), false)
  assert.equal(browser.location.href, site + '?lang=en')
  assert.ok(showTitle(browser))
  browser.location.href = site + '?lang=en&menu=1#map'
  assert.ok(showTitle(browser))
  assert.equal(browser.location.href, site + '?lang=en#map')
  assert.equal(showTitle(browser), false)
})

test('the town, the walk, the season and the computer are kept apart as well', () => {
  const browser = visitor('reload'), place = { x: 1, z: 2, yaw: 0, pitch: 0, fov: 60 }
  const group = { code: 'K2-' + secret, host: true, slot: 0, me: 'c'.repeat(32) }
  play('tuesday')
  townBook(browser).keep({ doors: 'story' })
  keepPlace(place, browser)
  keepGroup(group, browser)
  assert.equal(loadPreferences(browser).timeOfDay, 'morning')
  storyClock(browser).save()
  savePreference('season', 3, browser)
  savePreference('labels', false, browser)
  const files = fileStore(() => browser.localStorage)
  play('explore')
  assert.deepEqual(townBook(browser).last(), {})
  assert.ok(!lastPlace(browser) && !lastGroup(browser))
  const { season, timeOfDay, labels } = loadPreferences(browser)
  assert.deepEqual([season, timeOfDay, labels], [1, 'daytime', false], 'the names on the map are a setting, and the same in both')
  assert.ok(files && !Object.keys(browser.localStorage.kept).some(key => key === 'kuznechnoe.computer.v1'))
  play('tuesday')
  assert.deepEqual(townBook(browser).last(), { doors: 'story' })
  assert.deepEqual(lastPlace(browser), place)
  assert.equal(lastGroup(browser).code, group.code)
  assert.equal(loadPreferences(browser).season, 3)
  assert.ok(Object.keys(browser.localStorage.kept).every(key => key.startsWith('kuznechnoe.tuesday.v2.') || key === 'kuznechnoe.tuesday.computer.v1' || key === 'kuznechnoe.labels'))
  assert.equal(ownKey('town.v1'), 'kuznechnoe.tuesday.v2.town.v1')
})

test('an aerial goes in only in the story, and stays what it is wherever it is already in', () => {
  assert.equal(fitting(deckId, 'ferrit'), undefined)
  assert.equal(fitting(deckId, 'katushka'), undefined)
  assert.equal(fitting(deckId, 'dinamik'), 2)
  assert.equal(readDeck(writeDeck({ ...fresh(), fit: 0 })).deck.fit, 0)
  assert.ok(toolOf(deckId, 0).far)
  play('tuesday')
  for (const [i, id] of ['ferrit', 'katushka', 'dinamik'].entries()) assert.equal(fitting(deckId, id), i)
})

test('a visit to the story begins beside the made up sofa bed, close enough to lie down in it', () => {
  const s = { ...bedside, mode: 'walk', pitch: 0 }, { beds, couches } = restingPlaces(s)
  assert.equal(flatRoom(s.x, s.z), 'computer')
  const bed = findBed(beds, s, () => false)
  assert.ok(bed?.lying && couches.some(c => c.name === 'sofaBed'))
  assert.equal(findBed(beds, { ...s, yaw: s.yaw + Math.PI }, () => false), undefined)
  // One gets up on the open side, and nobody else lies down on top of you.
  assert.deepEqual(bed.exit, { x: s.x, z: s.z })
  assert.equal(findBed(beds, s, () => false, [{ mode: 'walk', x: bed.x, z: bed.z, seatYaw: 0 }]), undefined)
})

test('the new story retires only prior story progress, including other slots and tab resumes', async () => {
  const { retireStorySaves } = await import('../src/gameMode.js')
  const old = 'kuznechnoe.tuesday.', slot = old + 'crew.123456abcdef.'
  const before = [old + 'groups.v1', old + 'watch.v1', old + 'place', old + 'town', old + 'season', slot + 'pocket.v1', slot + 'discoveries.v2']
  const keep = ['kuznechnoe.pocket.v1', 'kuznechnoe.labels', slot + 'computer.v1', old + 'sketch.v1', old + 'v2.watch.v1', old + 'v2.crew.123456abcdef.pocket.v1']
  const store = () => {
    const items = new Set([...keep, ...before])
    return { items, get length() { return items.size }, key: i => [...items][i], removeItem: key => items.delete(key) }
  }
  const browser = { localStorage: store(), sessionStorage: store() }
  retireStorySaves(browser)
  retireStorySaves(browser)
  for (const data of Object.values(browser)) assert.deepEqual([...data.items], keep)
})
