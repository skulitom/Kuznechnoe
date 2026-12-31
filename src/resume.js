import { closedGame, crew, game, gameOfCode, ownKey, plainVisit, resumeKey, returningTab, story } from './gameMode.js'
import { openGround } from './outskirts.js'
import { progressRecord } from './progressRecord.js'
import { partySize } from './partyPlayers.js'
import { lastStep } from './stairPlan.js'
import { fitPose, invitation, passOn, readConditionsMessage, readFaces, readTerm } from './walkParty.js'

// A refresh always prefers this tab. A fresh visit only uses the last
// closed game's position and party once the player chooses Resume.
const placeKey = 'place', groupKey = 'group', townKey = 'town', homeKey = 'town.v1'
const resumed = new WeakSet()
// A full tab can still read its previous walk. Keep the newer snapshot
// for this page, both for Resume and for the local save written on exit.
const pending = new WeakMap()

function keep(name, value, browser) {
  const key = ownKey(name)
  let text
  try {
    text = value ? JSON.stringify(value) : null
    if (value) browser.sessionStorage.setItem(key, text)
    else browser.sessionStorage.removeItem(key)
    pending.get(browser)?.delete(key)
    return true
  } catch {
    if (text !== undefined) {
      if (!pending.has(browser)) pending.set(browser, new Map())
      pending.get(browser).set(key, text)
    }
    return false
  }
}
function read(name, browser, store = 'sessionStorage') {
  try {
    const key = ownKey(name)
    const latest = store === 'sessionStorage' && pending.get(browser)
    return JSON.parse(latest && latest.has(key) ? latest.get(key) : browser[store].getItem(key)) || null
  } catch { return null }
}
const returned = browser => resumed.has(browser) || returningTab(browser)

export const keepPlace = (place, browser = window) => keep(placeKey, place, browser)
// A saved rooftop bypasses the ground search, so check the walk boundary
// here too. Reject a broken view before it displaces a good Resume entry.
function walk(place) {
  if (!place || !['x', 'z', 'yaw', 'pitch', 'fov'].every(k => Number.isFinite(place[k]))) return false
  const { x, z, y, pitch, fov, roof, stairStep } = place
  return openGround(x, z) && Math.abs(pitch) <= Math.PI / 2 && fov >= 12 && fov <= 90 &&
    (roof == null || typeof roof === 'boolean') && (y == null || Number.isFinite(y) && y >= -50 && y <= 300) &&
    (stairStep == null || Number.isInteger(stairStep) && stairStep >= 0 && stairStep <= lastStep)
}
// Keep the heading while bringing even very large angles back into a
// range where a small turn of the mouse still makes a difference.
const heading = yaw => Math.abs(yaw) <= 2 * Math.PI ? yaw : Math.atan2(Math.sin(yaw), Math.cos(yaw))

// Explore can be left on the atlas or above town without a walker. Only
// keep camera coordinates, never the rest of the simulation or an open UI.
export function exploreView(view) {
  if (!view || story()) return null
  const { mode, x, z, scale, yaw, pitch, r, lift } = view
  if (![x, z].every(Number.isFinite) || Math.abs(x) > 4000 || Math.abs(z) > 4000) return null
  if (mode === 'map' && Number.isFinite(scale) && scale >= .05 && scale <= 6) return { mode, x, z, scale }
  if (mode === 'aerial' && [yaw, pitch, r, lift].every(Number.isFinite) && r >= 12 && r <= 3000 &&
      Math.abs(pitch) <= Math.PI / 2 && Math.abs(lift) <= 3000)
    return { mode, x, z, yaw: heading(yaw), pitch, r, lift }
  return null
}

// Together stores its final step before the tab goes away. Never publish
// a live player's identity merely for switching tabs.
export function keepForLater(s, browser = window, closing = true) {
  const place = read(placeKey, browser), group = savedGroup(browser)
  if (group && !closing) return
  // Preserve the active tab's position if another copy of this story
  // has moved on. A visitor can be following a different host's watch.
  if (!group && s.watch?.matchesSave?.() === false) return
  if (!group && !walk(place) && !exploreView(place)) return
  const { season, weather, timeOfDay, event } = s
  const save = { game, crew, at: Date.now(), place, sky: { season, weather, timeOfDay, event } }
  if (group) {
    save.group = group
    save.town = read(townKey, browser)
  }
  try {
    browser.localStorage.setItem(resumeKey, JSON.stringify(save))
  } catch {
    // A large shared map can exceed the remaining quota. The group can
    // send the world again on reconnect.
    delete save.town
    if (save.group) delete save.group.things
    try { browser.localStorage.setItem(resumeKey, JSON.stringify(save)) } catch { /* Tab reload still works. */ }
  }
}

function waitingLobby(group) {
  return !!crew && group?.lobby === true && [2, 3, 4].includes(group.waiting) && gameOfCode(group.code) === game
}

// The title needs a label, never the invitation or the player's identity.
function sessionLabel(group) {
  return waitingLobby(group) ? { together: true, lobby: { host: group.host, size: group.waiting } }
    : { together: !!group }
}

export function resumeGame(browser = window) {
  if (returned(browser)) {
    const place = read(placeKey, browser), view = exploreView(place)
    const group = savedGroup(browser)
    if (group || view || walk(place)) return { ...sessionLabel(group), view }
  }
  if (!plainVisit(new URL(browser.location.href))) return null
  const saved = closedGame(browser)
  if (!saved || saved.game !== game || saved.crew !== crew) return null
  if (saved.group && (!validGroup(saved.group) || gameOfCode(saved.group.code) !== game)) return null
  const view = exploreView(saved.place)
  if (!saved.group && !view && !walk(saved.place)) return null
  const sky = !story() && readConditionsMessage(JSON.stringify(saved.sky), true)
  return { ...sessionLabel(saved.group), view, at: saved.at, sky }
}

// Re-read on click. The story might have been deleted or the same player
// might have resumed from another menu while this one was open.
export function takeResume(choice, browser = window) {
  const saved = closedGame(browser)
  if (choice.at != null) {
    if (saved?.at !== choice.at || saved.game !== game || saved.crew !== crew) return false
    keepPlace(saved.place, browser)
    keepGroup(saved.group, browser)
    keep(townKey, saved.group && saved.town, browser)
    resumed.add(browser)
  }
  if (saved?.group && savedGroup(browser)?.me === saved.group.me) {
    try { browser.localStorage.removeItem(resumeKey) } catch { /* Storage became unavailable. */ }
  }
  return true
}

// Only a manual solo save opts into resuming away from home on a fresh
// visit. Match the watch so a newer autosave never opens at an old spot.
export function keepCheckpoint(place, browser = window, { existingOnly = false, watch: expected } = {}) {
  if (!story() || !place) return false
  try {
    const key = ownKey('checkpoint.v1')
    if (existingOnly && !browser.localStorage.getItem(key)) return false
    const watch = browser.localStorage.getItem(ownKey('watch.v1'))
    if (!watch || expected !== undefined && expected !== watch) return false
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
  return walk(place) ? { ...place, yaw: heading(place.yaw) } : null
}

// What lies about, which doors stand open and which fires burn. This tab has a copy of its own for
// a refresh, which may be the town of a walk with friends. The player's own town is there for every
// later visit too.
export function townBook(browser = window) {
  const home = progressRecord(ownKey(homeKey), () => browser.localStorage)
  let known, saved = true
  return {
    last(back = returned(browser)) {
      const tab = back && read(townKey, browser)
      // A visit keeps the fields that differ in 'own'. Rebuild the same
      // private town that was written to disk before checking for edits
      // from another tab. The shared clock and sketch belong to this tab.
      const { own, sketch, watch, ...town } = tab || {}
      try {
        const text = home.read(tab ? JSON.stringify({ ...town, ...own }) : undefined)
        return tab || JSON.parse(text) || {}
      } catch {
        saved = false
        return tab || {}
      }
    },
    // How the town is as this page begins. As long as nothing changes here, another tab may have
    // something newer to say.
    begin(own) { known = JSON.stringify(own) },
    keep(town, own = town, force = false) {
      keep(townKey, town, browser)
      const text = JSON.stringify(own)
      if (force || !saved || text !== known) {
        known = text
        saved = home.write(text)
      }
      return saved
    },
  }
}

export function keepGroup(group, browser = window) {
  // The saved step must fit the same limits as an arriving one.
  if (group?.at) group = { ...group, at: JSON.parse(fitPose(JSON.stringify(group.at))) }
  // Never lose the invitation and identity just because the shared
  // ground snapshot exceeds the remaining session storage.
  if (!keep(groupKey, group, browser) && group?.things) {
    const { things, ...small } = group
    keep(groupKey, small, browser)
  }
}
// The title can be redrawn or translated before the player presses Resume.
// Only the live game can consume the invitation and the walker's identity.
function validGroup(group) {
  if (!group || typeof group.code !== 'string' || !invitation(group.code) || typeof group.host !== 'boolean' ||
      !Number.isInteger(group.slot) || group.slot < 0 || group.slot >= partySize || !/^[a-f0-9]{32}$/.test(group.me)) return null
  return group
}
const savedGroup = browser => validGroup(read(groupKey, browser))
export const hadGroup = (browser = window) => returned(browser) && !!savedGroup(browser)

// Only a refresh or a deliberate Resume can reclaim a waiting seat.
// An ongoing walk still restores its town and pose through lastGroup.
export function lastLobby(browser = window) {
  if (returned(browser) && waitingLobby(savedGroup(browser))) return lastGroup(browser)
}

// Read it once. A copy of the tab must not turn up as the same walker.
export function lastGroup(browser = window, back = returned(browser)) {
  const group = savedGroup(browser)
  keepGroup(null, browser)
  if (!back || !group) return null
  const { code, host, slot, me, faces, term, at, sky, waiting, things } = group
  // The map can retransmit this step before the player walks again.
  // Keep the validated wire IDs for clothing, tools and held items.
  const step = passOn(JSON.stringify(at))
  return { code, host, slot, me, ...(!host && Array.isArray(things) && { things }),
    ...([2, 3, 4].includes(waiting) && { waiting }), ...(readFaces(faces) && { faces }), ...(readTerm(term) && { term }), at: step && JSON.parse(step), sky: readConditionsMessage(JSON.stringify(sky) ?? '', true) }
}
