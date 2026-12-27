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
const walk = place => place && ['x', 'z', 'yaw', 'pitch', 'fov'].every(k => Number.isFinite(place[k]))

// Explore can be left on the atlas or above town without a walker. Only
// keep camera coordinates, never the rest of the simulation or an open UI.
export function exploreView(view) {
  if (!view || story()) return null
  const { mode, x, z, scale, yaw, pitch, r, lift } = view
  if (![x, z].every(Number.isFinite) || Math.abs(x) > 4000 || Math.abs(z) > 4000) return null
  if (mode === 'map' && Number.isFinite(scale) && scale > 0 && scale <= 6) return { mode, x, z, scale }
  if (mode === 'aerial' && [yaw, pitch, r, lift].every(Number.isFinite) && r > 0 && r <= 3000)
    return { mode, x, z, yaw, pitch, r, lift }
  return null
}

// Peek only at the interrupted session in this tab. A local checkpoint
// or the newest entry in Load game can belong to a different visit.
export function resumeGame(browser = window) {
  if (!returned(browser)) return null
  const place = read(placeKey, browser)
  const view = exploreView(place)
  const together = !!savedGroup(browser)
  return together || view || walk(place) ? { together, view } : null
}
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
  return walk(place) ? place : null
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
// The title can be redrawn or translated before the player presses Resume.
// Only the live game can consume the invitation and the walker's identity.
function savedGroup(browser) {
  const group = read(groupKey, browser)
  if (!group || typeof group.code !== 'string' || !invitation(group.code) || typeof group.host !== 'boolean' ||
      !Number.isInteger(group.slot) || !/^[a-f0-9]{32}$/.test(group.me)) return null
  return group
}
export const hadGroup = (browser = window) => returned(browser) && !!savedGroup(browser)
// Read it once. A copy of the tab must not turn up as the same walker.
export function lastGroup(browser = window, back = returned(browser)) {
  const group = savedGroup(browser)
  keepGroup(null, browser)
  if (!back || !group) return null
  const { code, host, slot, me, faces, term, at, sky, waiting } = group
  // The map can retransmit this step before the player walks again.
  // Keep the validated wire IDs for clothing, tools and held items.
  const step = passOn(JSON.stringify(at))
  return { code, host, slot, me, ...([2, 3, 4].includes(waiting) && { waiting }), ...(readFaces(faces) && { faces }), ...(readTerm(term) && { term }), at: step && JSON.parse(step), sky: readConditionsMessage(JSON.stringify(sky) ?? '', true) }
}
