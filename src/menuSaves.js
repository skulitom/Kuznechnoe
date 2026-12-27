import { hosted } from './crewSave.js'
import { readDrop } from './fireworks.js'
import { foodIds, isDevice } from './foodPlan.js'
import { crew, ownKey, story, storyKey } from './gameMode.js'
import { previousDiscoveries, questMask } from './questTracker.js'
import { savedStoryWatch, storyDate } from './storyClock.js'

const original = storyKey, stamp = 'played.v1'
export const saveClock = row => storyDate() + ' · ' + row.time
const positive = n => Number.isSafeInteger(n) && n > 0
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
    const { id } = slot, prefix = id ? original + 'crew.' + id + '.' : original
    const watch = savedStoryWatch(browser, prefix + 'watch.v1')
    const current = read(browser, prefix + 'discoveries.v2')
    const journal = current ?? read(browser, prefix + 'discoveries.v1')
    const bits = slot.bits | (validBits(journal) ? current == null ? previousDiscoveries(journal) : journal : 0)
    if (!id && !watch && !bits && !olderSave(browser)) continue
    const played = read(browser, prefix + stamp)
    const at = positive(played) && played < 8640000000000000 ? Math.max(slot.at, played) : slot.at
    saves.push({ id, at, day: watch?.day ?? 1, time: watch?.time ?? '06:00', together: slot.together === true, bits })
  }
  return saves.sort((a, b) => b.at - a.at)
}

export function rememberPlayed(browser = window) {
  if (!story() || crew && !hosted(browser).some(row => row.id === crew && owned(row))) return false
  try {
    browser.localStorage.setItem(ownKey(stamp), String(Date.now()))
    return true
  } catch { return false }
}
