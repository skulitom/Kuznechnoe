import assert from 'node:assert/strict'
import test from 'node:test'
import { closedGame, crew, play, storyKey } from '../src/gameMode.js'
import { copyStory, deleteStory, menuSaves, watchStoryRemoval } from '../src/menuSaves.js'
import { keepCheckpoint, keepForLater, keepPlace, lastPlace } from '../src/resume.js'
import { storyClock } from '../src/storyClock.js'
import { pocket } from '../src/pocket.js'

const solo = '001122334455', host = 'abcdef123456', guest = 'ffee11223344'
const index = storyKey + 'groups.v1', start = storyKey + 'start'
const prefix = id => id ? storyKey + 'crew.' + id + '.' : storyKey
const groups = [
  { id: solo, at: 100, bits: 4, revision: 2, together: false },
  { id: host, at: 200, bits: 2, together: true },
  { id: guest, at: 300, bits: 0, guest: true },
  null,
]
const checkpoint = JSON.stringify({ x: 53, z: 82, yaw: .8, pitch: 0, fov: 60 })

function storage() {
  const rows = new Map()
  return {
    rows,
    get length() { return rows.size },
    key: i => [...rows.keys()][i] ?? null,
    getItem: k => rows.get(k) ?? null,
    setItem: (k, v) => rows.set(k, String(v)),
    removeItem: k => rows.delete(k),
  }
}

function browser() {
  const localStorage = storage(), sessionStorage = storage()
  localStorage.setItem(index, JSON.stringify(groups))
  localStorage.setItem('kuznechnoe.labels', 'false')
  localStorage.setItem('kuznechnoe.pocket.v1', '{"steps":800}')
  for (const [i, id] of ['', solo, host, guest].entries()) {
    const p = prefix(id)
    localStorage.setItem(p + 'watch.v1', (i + 1) + ' 750')
    localStorage.setItem(p + 'pocket.v1', JSON.stringify({ steps: i + 12 }))
    localStorage.setItem(p + 'checkpoint.v1', checkpoint)
    localStorage.setItem(p + 'town.v1', '{"doors":"120"}')
    localStorage.setItem(p + 'weather', 'mist')
    localStorage.setItem(p.replace('tuesday.v2.', 'tuesday.') + 'computer.v1', 'personal notes')
    sessionStorage.setItem(p + 'town', '{"doors":"000"}')
    sessionStorage.setItem(p + 'place', checkpoint)
    sessionStorage.setItem(p + 'group', 'old connection')
    sessionStorage.setItem(p + 'pocket.v1', 'tab copy')
  }
  return { localStorage, sessionStorage, crypto: globalThis.crypto }
}

test.afterEach(() => play('explore'))

test('a copy loads at the saved spot, without overriding newer progress, an invite or a walk link', () => {
  play('tuesday', solo)
  const b = { ...browser(), location: { hash: '' }, document: {}, performance: { getEntriesByType: () => [] } }
  const place = JSON.parse(checkpoint)
  b.localStorage.removeItem(prefix(solo) + 'checkpoint.v1')
  const onExit = { existingOnly: true }
  assert.equal(keepCheckpoint(place, b, onExit), false)
  assert.equal(lastPlace(b), null)
  assert.equal(keepCheckpoint(place, b), true)
  const id = copyStory(b)
  b.localStorage.setItem(prefix(solo) + 'watch.v1', '3 120')
  assert.equal(lastPlace(b), null)
  const moved = { ...place, x: 95 }
  assert.equal(keepCheckpoint(moved, b, onExit), true)
  assert.deepEqual(lastPlace(b), moved)
  play('tuesday', id)
  assert.deepEqual(lastPlace(b), place)
  for (const hash of ['#together=invite', '#walk=1,2,3']) {
    b.location.hash = hash
    assert.equal(lastPlace(b), null)
  }
})

test('closing a paused story preserves the other tab’s Resume position and manual checkpoint', () => {
  play('tuesday', solo)
  const b = { ...browser(), location: { hash: '' }, document: {}, performance: { getEntriesByType: () => [] } }
  const other = { ...b, sessionStorage: storage() }
  const place = JSON.parse(checkpoint), moved = { ...place, x: 95 }
  const paused = storyClock(b), active = storyClock(other)
  active.dawn()
  active.step(.5)
  keepPlace(moved, other)
  keepForLater({ watch: active }, other)
  active.save()
  assert.equal(keepCheckpoint(moved, other, { watch: active.row() }), true)

  keepPlace(place, b)
  keepForLater({ watch: paused }, b)
  paused.save()
  assert.equal(paused.saved, false)
  assert.equal(keepCheckpoint(place, b, { existingOnly: true, watch: paused.row() }), false)
  assert.deepEqual(closedGame(b).place, moved)
  assert.deepEqual(lastPlace(b), moved)
})

test('the standalone watch keeps a blocked morning on reload only while the same save is on disk', () => {
  play('tuesday', solo)
  const key = prefix(solo) + 'watch.v1'
  for (const other of [undefined, '7 900', null]) {
    const b = { ...browser(), location: { protocol: 'file:' } }
    const { localStorage: disk, sessionStorage: tab } = b
    const write = disk.setItem
    write(key, '9 0')
    const watch = storyClock(b)
    disk.setItem = () => { throw Error('full') }
    watch.dawn()
    assert.equal(watch.saved, false)
    assert.equal(disk.getItem(key), '9 0')
    disk.setItem = write
    if (other === null) disk.removeItem(key)
    else if (other) write(key, other)
    const resumed = storyClock(b)
    assert.equal(resumed.row(), other === undefined ? '10 0' : other ?? '1 0')
    assert.equal(resumed.saved, other !== undefined)
    assert.equal(menuSaves(b).find(row => row.id === solo).day, resumed.day)
    if (other === undefined) {
      resumed.save()
      assert.ok(resumed.saved)
      assert.equal(tab.getItem(key), null)
      assert.equal(disk.getItem(key), '10 0')
    }
  }
})

test('a pending standalone watch cannot leak to the website or overwrite a later save', () => {
  play('tuesday', solo)
  const key = prefix(solo) + 'watch.v1'
  const b = { ...browser(), location: { protocol: 'file:' } }
  const { localStorage: disk, sessionStorage: tab } = b
  const write = disk.setItem
  const watch = storyClock(b)
  disk.setItem = () => { throw Error('full') }
  watch.step(100)
  watch.step(100)
  disk.setItem = write
  const resumed = storyClock(b)
  assert.equal(resumed.row(), watch.row())
  const website = { ...b, location: { protocol: 'https:' } }
  assert.equal(storyClock(website).row(), '2 750')
  assert.equal(menuSaves(website).find(row => row.id === solo).time, '11:00')
  write(key, '4 5')
  resumed.save()
  assert.equal(resumed.saved, false)
  assert.equal(disk.getItem(key), '4 5')
  for (const damaged of ['{', JSON.stringify({ from: '4 5', row: '9 2700' })]) {
    tab.setItem(key, damaged)
    assert.equal(storyClock(b).row(), '4 5')
  }
})

test('an unchanged watch can recover from a failed read but cannot revive a deleted story', () => {
  play('tuesday', solo)
  const b = browser(), watch = storyClock(b), store = b.localStorage
  const read = store.getItem
  store.getItem = () => { throw new Error('unavailable') }
  watch.save()
  assert.equal(watch.saved, false)
  store.getItem = read
  watch.save()
  assert.equal(watch.saved, true)
  store.removeItem(prefix(solo) + 'watch.v1')
  keepForLater({ watch }, b)
  watch.save()
  assert.equal(watch.saved, false)
  assert.equal(store.getItem(prefix(solo) + 'watch.v1'), null)
  assert.ok(!closedGame(b))
})

test('saving the bag retries a failed write and clears the failure on success', () => {
  const store = storage()
  let full = true
  const bag = pocket(undefined, () => full ? { getItem: () => null, setItem() { throw new Error('full') } } : store)
  bag.step()
  assert.equal(bag.save(), false)
  assert.equal(bag.saved, false)
  full = false
  assert.equal(bag.save(), true)
  assert.equal(bag.saved, true)
  assert.equal(pocket(undefined, () => store).steps, bag.steps)
})

test('deleting one story removes its progress and tab copies without touching other saves or personal files', () => {
  for (const id of ['', solo, host]) {
    play('tuesday', id)
    const b = browser(), p = prefix(id)
    b.sessionStorage.setItem(start, id === solo ? 'solo.' + solo : 'host.' + host)
    for (const name of ['walked.v1', 'sketch.v1', 'discoveries.v1', 'discoveries.v2', 'played.v1', 'crewDay.v1'])
      b.localStorage.setItem(p + name, '1')
    const local = new Map(b.localStorage.rows), tab = new Map(b.sessionStorage.rows)
    for (const name of ['watch.v1', 'pocket.v1', 'checkpoint.v1', 'town.v1', 'weather', 'walked.v1', 'sketch.v1',
      'discoveries.v1', 'discoveries.v2', 'played.v1', 'crewDay.v1']) local.delete(p + name)
    for (const name of ['town', 'place', 'group', 'pocket.v1']) tab.delete(p + name)
    if (id) {
      local.set(index, JSON.stringify(groups.filter(row => row?.id !== id)))
      tab.delete(start)
    }
    assert.equal(deleteStory(id, b), true)
    assert.deepEqual(b.localStorage.rows, local)
    assert.deepEqual(b.sessionStorage.rows, tab)
    assert.equal(menuSaves(b).some(row => row.id === id), false)
    assert.equal(deleteStory(id, b), false)
  }
})

test('a story deleted in another window cannot return from a tab bag when the menu loads', () => {
  for (const id of ['', solo, host]) {
    play('tuesday', id)
    const b = browser(), tab = b.sessionStorage, key = prefix(id) + 'watch.v1'
    const other = { ...b, sessionStorage: storage() }
    const events = {}
    b.addEventListener = (name, fn) => { events[name] = fn }
    let left = 0
    watchStoryRemoval({ watch: storyClock(b) }, () => { left++ }, b)
    const open = () => pocket(undefined, () => b.localStorage, tab)
    open().petCat('Busya')
    tab.setItem(prefix(id) + 'computer.v1', 'work')
    tab.setItem(key, 'pending')
    tab.setItem(start, 'solo.' + solo)
    const kept = new Map(tab.rows)
    for (const name of ['watch.v1', 'pocket.v1', 'town', 'place', 'group']) kept.delete(prefix(id) + name)
    if (id === solo) kept.delete(start)
    events.storage({ key, newValue: null }) // A deletion that rolled back.
    assert.ok(tab.getItem(key))
    assert.equal(left, 0)
    assert.ok(deleteStory(id, other))
    events.storage({ key, newValue: null })
    assert.equal(left, 1)
    assert.deepEqual(tab.rows, kept)
    const fresh = open()
    assert.ok(!fresh.seen.has('Busya'))
    fresh.keepForage()
    assert.equal(b.localStorage.getItem(prefix(id) + 'pocket.v1'), null)
  }
})

test('deleting an older bag without a watch also retires the standalone backup', () => {
  play('tuesday')
  const b = browser(), events = {}, key = storyKey + 'pocket.v1'
  b.localStorage.removeItem(storyKey + 'watch.v1')
  b.addEventListener = (name, fn) => { events[name] = fn }
  let left = 0
  watchStoryRemoval({ watch: storyClock(b) }, () => { left++ }, b)
  events.storage({ key, newValue: null })
  assert.equal(left, 0)
  assert.ok(b.sessionStorage.getItem(key))
  assert.ok(deleteStory('', { ...b, sessionStorage: storage() }))
  events.storage({ key, newValue: null })
  assert.equal(left, 1)
  assert.equal(b.sessionStorage.getItem(key), null)
})

test('a deleted background save loses only its tab copies and a new walk survives Back', () => {
  play('tuesday', solo)
  const b = browser(), events = {}, tab = b.sessionStorage
  b.addEventListener = (name, fn) => { events[name] = fn }
  const s = { watch: storyClock(b) }
  let left = 0
  watchStoryRemoval(s, () => { left++ }, b)
  const removed = key => events.storage({ key, newValue: null })
  for (const key of [null, 'kuznechnoe.watch.v1', storyKey + 'crew.unknown.watch.v1']) removed(key)
  const other = { ...b, sessionStorage: storage() }
  assert.ok(deleteStory(host, other))
  removed(prefix(host) + 'watch.v1')
  assert.equal(tab.getItem(prefix(host) + 'place'), null)
  assert.equal(tab.getItem(prefix(solo) + 'place'), checkpoint)
  assert.ok(deleteStory(solo, other))
  const before = s.watch
  s.watch = storyClock(b)
  events.pageshow({ persisted: true })
  assert.equal(left, 0)
  assert.equal(tab.getItem(prefix(solo) + 'place'), checkpoint)
  s.watch = before
  events.pageshow({ persisted: true })
  assert.equal(left, 1)
  assert.equal(tab.getItem(prefix(solo) + 'place'), null)
})

test('only deleting the story being offered removes its closed-tab resume', () => {
  for (const id of ['', solo]) {
    const b = browser()
    play('tuesday', id)
    keepForLater({}, b)
    assert.equal(deleteStory(host, b), true)
    assert.equal(closedGame(b).crew, id)
    assert.equal(deleteStory(id, b), true)
    assert.equal(closedGame(b), null)
  }
})

test('a guest, an unlisted watch or malformed id cannot select a save for deletion', () => {
  const b = browser()
  b.localStorage.setItem(prefix('555555555555') + 'watch.v1', '2 420')
  const local = new Map(b.localStorage.rows), tab = new Map(b.sessionStorage.rows)
  for (const id of [guest, '555555555555', null, undefined, '../', 'crew.' + solo, ' '])
    assert.equal(deleteStory(id, b), false)
  assert.deepEqual(b.localStorage.rows, local)
  assert.deepEqual(b.sessionStorage.rows, tab)
})

test('a manual copy keeps the solo checkpoint and inventory independent of the live story', () => {
  for (const source of ['', solo]) {
    play('tuesday', source)
    const b = browser(), p = prefix(source)
    b.localStorage.setItem(p + 'discoveries.v2', '4')
    const local = new Map(b.localStorage.rows), tab = new Map(b.sessionStorage.rows)
    const id = copyStory(b)
    assert.match(id, /^[a-f0-9]{12}$/)
    assert.ok(!groups.some(row => row?.id === id))
    assert.equal(crew, source)
    const copy = menuSaves(b).find(row => row.id === id)
    assert.equal(copy.together, false)
    assert.equal(copy.bits, 4)
    assert.deepEqual(JSON.parse(b.localStorage.getItem(index)).filter(row => row?.id !== id), groups)
    for (const [key, value] of local) if (key !== index) assert.equal(b.localStorage.getItem(key), value)
    assert.deepEqual(b.sessionStorage.rows, tab)
    const dest = prefix(id)
    for (const name of ['watch.v1', 'pocket.v1', 'town.v1', 'weather', 'checkpoint.v1', 'discoveries.v2'])
      assert.equal(b.localStorage.getItem(dest + name), local.get(p + name))
    for (const name of ['town', 'group', 'place', 'computer.v1']) assert.equal(b.localStorage.getItem(dest + name), null)
    assert.equal(b.localStorage.getItem(dest.replace('tuesday.v2.', 'tuesday.') + 'computer.v1'), null)
    b.localStorage.setItem(p + 'pocket.v1', '{"steps":999}')
    assert.equal(b.localStorage.getItem(dest + 'pocket.v1'), local.get(p + 'pocket.v1'))
  }
})

test('Explore, shared games and visits cannot produce a solo copy', () => {
  const b = browser(), local = new Map(b.localStorage.rows)
  for (const [mode, id] of [['explore'], ['tuesday', host], ['tuesday', guest], ['tuesday', '111111111111']]) {
    play(mode, id)
    assert.equal(copyStory(b), false)
  }
  assert.deepEqual(b.localStorage.rows, local)
})

test('blocked storage reports unavailable instead of claiming success', () => {
  play('tuesday')
  const b = { get localStorage() { throw new Error('blocked') } }
  assert.equal(copyStory(b), false)
  assert.equal(deleteStory('', b), false)
})

test('a quota error during a copy leaves no new row and no orphaned progress', () => {
  play('tuesday', solo)
  for (const fail of [key => key.endsWith('town.v1'), key => key === index]) {
    const b = browser(), local = new Map(b.localStorage.rows), tab = new Map(b.sessionStorage.rows)
    const write = b.localStorage.setItem
    b.localStorage.setItem = (k, v) => {
      if (fail(k)) throw new DOMException('Full', 'QuotaExceededError')
      write(k, v)
    }
    assert.equal(copyStory(b), false)
    assert.deepEqual(b.localStorage.rows, local)
    assert.deepEqual(b.sessionStorage.rows, tab)
  }
})

test('a failed index update restores the selected story and its tab data', () => {
  const b = browser()
  play('tuesday', host)
  keepForLater({}, b)
  b.sessionStorage.setItem(start, 'host.' + host)
  const local = new Map(b.localStorage.rows), tab = new Map(b.sessionStorage.rows)
  const write = b.localStorage.setItem
  b.localStorage.setItem = (key, value) => {
    if (key === index) throw new Error('unavailable')
    write(key, value)
  }
  assert.equal(deleteStory(host, b), false)
  assert.deepEqual(b.localStorage.rows, local)
  assert.deepEqual(b.sessionStorage.rows, tab)
})
