import { ownKey, story } from './gameMode.js'
import { fitPose, invitation, passOn, readConditionsMessage, readFaces, readTerm } from './walkParty.js'

// A refresh, or a phone that dropped the tab to save memory, puts you back
// where you were walking, together with whoever you were walking with. A new
// visit or a link starts afresh, in the town as you left it.
const placeKey = 'place', groupKey = 'group', townKey = 'town', homeKey = 'town.v1'

function keep(name, value, browser) {
  const key = ownKey(name)
  try {
    if (value) browser.sessionStorage.setItem(key, JSON.stringify(value))
    else browser.sessionStorage.removeItem(key)
  } catch { /* Storage may be blocked. */ }
}
function read(name, browser, store = 'sessionStorage') {
  try {
    return JSON.parse(browser[store].getItem(ownKey(name))) || null
  } catch { return null }
}
function returned(browser) {
  const arrival = browser.performance.getEntriesByType('navigation')[0]?.type
  return browser.document.wasDiscarded || arrival === 'reload' || arrival === 'back_forward'
}

export const keepPlace = (place, browser = window) => keep(placeKey, place, browser)
// Only a manual solo save opts into resuming away from home on a fresh
// visit. Match the watch so a newer autosave never opens at an old spot.
export function keepCheckpoint(place, browser = window, { existingOnly = false } = {}) {
  if (!story() || !place) return false
  try {
    const key = ownKey('checkpoint.v1')
    if (existingOnly && !browser.localStorage.getItem(key)) return false
    const watch = browser.localStorage.getItem(ownKey('watch.v1'))
    if (!watch) return false
    browser.localStorage.setItem(key, JSON.stringify({ watch, place }))
    return true
  } catch { return false }
}
export function lastPlace(browser = window) {
  let place = returned(browser) && read(placeKey, browser)
  if (!place && story() && !browser.location.hash) {
    const check = read('checkpoint.v1', browser, 'localStorage')
    if (check?.watch) {
      try {
        if (check.watch === browser.localStorage.getItem(ownKey('watch.v1'))) place = check.place
      } catch { /* Start at home. */ }
    }
  }
  return place && ['x', 'z', 'yaw', 'pitch', 'fov'].every(k => Number.isFinite(place[k])) ? place : null
}

// What lies about, which doors stand open and which fires burn. This tab has a copy of its own for
// a refresh, which may be the town of a walk with friends. The player's own town is there for every
// later visit too.
export function townBook(browser = window) {
  let known, saved = true
  return {
    last: (back = returned(browser)) => back && read(townKey, browser) || read(homeKey, browser, 'localStorage') || {},
    // How the town is as this page begins. As long as nothing changes here, another tab may have
    // something newer to say.
    begin(own) { known = JSON.stringify(own) },
    keep(town, own = town, force = false) {
      keep(townKey, town, browser)
      const text = JSON.stringify(own)
      if (force || !saved || text !== known) {
        known = text
        try {
          browser.localStorage.setItem(ownKey(homeKey), text)
          saved = true
        } catch { saved = false }
      }
      return saved
    },
  }
}

export function keepGroup(group, browser = window) {
  // The saved step must fit the same limits as an arriving one.
  if (group?.at) group = { ...group, at: JSON.parse(fitPose(JSON.stringify(group.at))) }
  keep(groupKey, group, browser)
}
// Whether there is a walk to go back to, without reading it yet.
export const hadGroup = (browser = window) => returned(browser) && !!read(groupKey, browser)
// Read it once. A copy of the tab must not turn up as the same walker.
export function lastGroup(browser = window, back = returned(browser)) {
  const group = read(groupKey, browser)
  keepGroup(null, browser)
  if (!back || !group) return null
  const { code, host, slot, me, faces, term, at, sky, waiting } = group
  if (typeof code !== 'string' || !invitation(code) || typeof host !== 'boolean' || !Number.isInteger(slot) || !/^[a-f0-9]{32}$/.test(me)) return null
  // The map can retransmit this step before the player walks again.
  // Keep the validated wire IDs for clothing, tools and held items.
  const step = passOn(JSON.stringify(at))
  return { code, host, slot, me, ...([2, 3, 4].includes(waiting) && { waiting }), ...(readFaces(faces) && { faces }), ...(readTerm(term) && { term }), at: step && JSON.parse(step), sky: readConditionsMessage(JSON.stringify(sky) ?? '', true) }
}
