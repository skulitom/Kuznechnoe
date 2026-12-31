import { crewIndex, crewStartKey, hosted, newCrewId } from './crewSave.js'
import { readDrop } from './fireworks.js'
import { foodIds, isDevice } from './foodPlan.js'
import { closedGame, crew, ownKey, resumeKey, story, storyKey } from './gameMode.js'
import { previousDiscoveries, questMask } from './questTracker.js'
import { savedStoryWatch, storyDate } from './storyClock.js'

const original = storyKey, stamp = 'played.v1'
const prefixFor = id => id ? original + 'crew.' + id + '.' : original
// The original story shares its prefix with the entire list of worlds.
// Only these records travel with a story. Personal computer files stay put.
const progress = ['pocket.v1', 'town.v1', 'walked.v1', 'sketch.v1', 'watch.v1', 'checkpoint.v1',
  'discoveries.v1', 'discoveries.v2', 'crewDay.v1', stamp, 'season', 'weather', 'timeOfDay', 'event']
const records = [...progress, 'place', 'group', 'town']
const startingCrew = (tab, id) => id && ['solo.' + id, 'host.' + id].includes(tab?.getItem(crewStartKey))
export const saveClock = row => storyDate() + ' · ' + row.time
const positive = n => Number.isSafeInteger(n) && n > 0
const savedTime = n => positive(n) && n < 8640000000000000 ? n : 0
const validBits = n => Number.isInteger(n) && n >= 0 && ((n & questMask) >>> 0) === n
const owned = row => !row.guest && validBits(row.bits) && (row.together === undefined || typeof row.together === 'boolean')

function read(browser, key) {
  try { return JSON.parse(browser.localStorage.getItem(key)) } catch { return null }
}

// The original world predates both the crew list and the watch. Merely
// choosing a sky or assigning the starting binoculars a slot earns no row.
function olderSave(browser) {
  const bag = read(browser, original + 'pocket.v1')
  if (positive(bag?.steps) || (bag?.visits ?? bag?.kerchief)?.met === true || bag?.pack === true ||
    bag?.neural === true || bag?.hasToken === true || bag?.issued === true || foodIds.some(id => positive(bag?.food?.[id])) ||
    Array.isArray(bag?.notes?.devices) && bag.notes.devices.some(isDevice)) return true
  const town = read(browser, original + 'town.v1')
  return typeof town?.doors === 'string' && /^[012]+$/.test(town.doors) && /[12]/.test(town.doors) ||
    Array.isArray(town?.items) && town.items.some(item => typeof item === 'string' && readDrop(item))
}

export function menuSaves(browser = window) {
  // Only a host records a numbered world. A guest's watch and bag can
  // remain on this computer indefinitely after a visit.
  const slots = new Map([['', { id: '', at: 0, bits: 0 }]])
  for (const row of hosted(browser)) {
    if (!owned(row)) continue
    if (!slots.has(row.id) || slots.get(row.id).at < row.at) slots.set(row.id, row)
  }
  const saves = []
  for (const slot of slots.values()) {
    const { id } = slot, prefix = prefixFor(id)
    const watch = savedStoryWatch(browser, prefix + 'watch.v1')
    const current = read(browser, prefix + 'discoveries.v2')
    const journal = current ?? read(browser, prefix + 'discoveries.v1')
    const bits = slot.bits | (validBits(journal) ? current == null ? previousDiscoveries(journal) : journal : 0)
    if (!id && !watch && !bits && !olderSave(browser)) continue
    const at = Math.max(slot.at, savedTime(read(browser, prefix + stamp)))
    saves.push({ id, at, day: watch?.day ?? 1, time: watch?.time ?? '06:00', together: slot.together === true, bits })
  }
  return saves.sort((a, b) => b.at - a.at)
}

// Preserve unrecognised entries in the index. Only publish a new slot
// after all its records fit, without changing the running world's id.
export function copyStory(browser = window) {
  if (!story()) return false
  const source = menuSaves(browser).find(row => row.id === crew)
  if (!source || source.together) return false
  const written = []
  try {
    const store = browser.localStorage
    const rows = JSON.parse(store.getItem(crewIndex) ?? '[]')
    const id = newCrewId(), prefix = prefixFor(id)
    if (!Array.isArray(rows) || rows.some(row => row?.id === id) ||
        records.some(key => store.getItem(prefix + key) != null)) return false
    for (const key of progress) {
      const value = store.getItem(ownKey(key))
      if (value == null) continue
      store.setItem(prefix + key, value)
      written.push(prefix + key)
    }
    const row = { id, at: Date.now(), bits: source.bits, revision: 2, together: false }
    store.setItem(crewIndex, JSON.stringify([row, ...rows]))
    return id
  } catch {
    for (const key of written) {
      try { browser.localStorage.removeItem(key) } catch { /* The slot was never listed. */ }
    }
    return false
  }
}

// A second window can keep playing while the question is on screen.
// Compare this slot's records too. The bag can change within one clock tick.
export function prepareDeletion(id, browser = window) {
  const prefix = prefixFor(id)
  function snapshot() {
    try {
      const row = menuSaves(browser).find(row => row.id === id)
      if (!row) return
      const values = progress.map(name => browser.localStorage.getItem(prefix + name))
      return { row, values }
    } catch { /* Cannot confirm progress we couldn't read. */ }
  }
  const opened = snapshot()
  if (!opened) return
  return {
    row: opened.row,
    remove() {
      const latest = snapshot()
      if (!latest) return
      if (JSON.stringify(latest.row) !== JSON.stringify(opened.row) ||
          latest.values.some((value, i) => value !== opened.values[i])) return 'changed'
      if (deleteStory(id, browser)) return 'deleted'
    },
  }
}

export function deleteStory(id, browser = window) {
  // An invitation can leave a private bag on this computer. Only the
  // worlds in Load game belong to this player, including the id ''.
  if (!menuSaves(browser).some(row => row.id === id)) return false
  const prefix = prefixFor(id), removed = []
  try {
    const { localStorage: store, sessionStorage: tab } = browser
    const rows = id && JSON.parse(store.getItem(crewIndex))
    if (id && !Array.isArray(rows)) return false
    function remove(storage, key) {
      const value = storage?.getItem(key)
      if (value != null) {
        storage.removeItem(key)
        removed.push([storage, key, value])
      }
    }
    for (const key of records) {
      remove(tab, prefix + key)
      remove(store, prefix + key)
    }
    const saved = closedGame(browser)
    if (saved?.game === 'tuesday' && saved.crew === id) remove(store, resumeKey)
    if (id) {
      if (startingCrew(tab, id)) remove(tab, crewStartKey)
      store.setItem(crewIndex, JSON.stringify(rows.filter(row => row?.id !== id)))
    }
    return true
  } catch {
    for (const [storage, key, value] of removed) {
      try { storage.setItem(key, value) } catch { /* Storage became unavailable. */ }
    }
    return false
  }
}

// Deletion only clears the deleting window's sessionStorage. Another
// tab can still have a bag to retry, or a place to resume on refresh.
export function watchStoryRemoval(s, leave, browser = window) {
  const current = story() ? ownKey('watch.v1') : null
  function check(key) {
    if (!key?.startsWith(storyKey)) return
    const slot = /^(?:crew\.([0-9a-f]{12})\.)?(?:watch|pocket)\.v1$/.exec(key.slice(storyKey.length))
    if (!slot) return
    const id = slot[1], prefix = prefixFor(id)
    const watch = prefix + 'watch.v1'
    // An older story may have only a bag. Check for a restored record
    // before acting on the notification from a rolled-back deletion.
    try {
      const store = browser.localStorage
      if (store.getItem(watch) != null || key !== watch && store.getItem(key) != null) return
    } catch { return }
    try {
      const tab = browser.sessionStorage
      for (const name of records) tab?.removeItem(prefix + name)
      if (startingCrew(tab, id)) tab.removeItem(crewStartKey)
    } catch { /* A blocked tab store must not keep the deleted story running. */ }
    if (watch === current) leave()
  }
  browser.addEventListener('storage', e => {
    if (e.newValue === null) check(e.key)
  })
  browser.addEventListener('pageshow', e => {
    if (e.persisted && s.watch?.hadSave) check(current)
  })
}

export function rememberPlayed(browser = window) {
  if (!story() || crew && !hosted(browser).some(row => row.id === crew && owned(row))) return false
  try {
    const store = browser.localStorage, key = ownKey(stamp)
    const previous = savedTime(Number(store.getItem(key)))
    store.setItem(key, String(Math.max(previous, Date.now())))
    return true
  } catch { return false }
}
