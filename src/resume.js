import { invitation, readConditionsMessage, readFaces, readPosition, readTerm } from './walkParty.js'

// A refresh, or a phone that dropped the tab to save memory, puts you back
// where you were walking, together with whoever you were walking with. A new
// visit or a link starts afresh.
const placeKey = 'kuznechnoe.place', groupKey = 'kuznechnoe.group', townKey = 'kuznechnoe.town', goalKey = 'kuznechnoe.goal'

function keep(key, value, browser) {
  try {
    if (value) browser.sessionStorage.setItem(key, JSON.stringify(value))
    else browser.sessionStorage.removeItem(key)
  } catch { /* Storage may be blocked. */ }
}
function read(key, browser) {
  try {
    return JSON.parse(browser.sessionStorage.getItem(key)) || null
  } catch { return null }
}
function returned(browser) {
  const arrival = browser.performance.getEntriesByType('navigation')[0]?.type
  return browser.document.wasDiscarded || arrival === 'reload' || arrival === 'back_forward'
}

export const keepPlace = (place, browser = window) => keep(placeKey, place, browser)
export function lastPlace(browser = window) {
  const place = returned(browser) && read(placeKey, browser)
  return place && ['x', 'z', 'yaw', 'pitch', 'fov'].every(k => Number.isFinite(place[k])) ? place : null
}

// Where they are being shown the way to.
export const keepGoal = (goal, browser = window) => keep(goalKey, goal, browser)
export function lastGoal(browser = window) {
  const goal = returned(browser) && read(goalKey, browser)
  return goal && Number.isFinite(goal.x) && Number.isFinite(goal.z) && [goal.name].flat().every(name => typeof name === 'string') ? goal : null
}

// What lies about, which doors stand open and which fires burn.
export const keepTown = (town, browser = window) => keep(townKey, town, browser)
export const lastTown = (browser = window) => (returned(browser) && read(townKey, browser)) || {}

export const keepGroup = (group, browser = window) => keep(groupKey, group, browser)
// Whether there is a walk to go back to, without reading it yet.
export const hadGroup = (browser = window) => returned(browser) && !!read(groupKey, browser)
// Read it once. A copy of the tab must not turn up as the same walker.
export function lastGroup(browser = window, back = returned(browser)) {
  const group = read(groupKey, browser)
  keepGroup(null, browser)
  if (!back || !group) return null
  const { code, host, slot, me, faces, term, at, sky } = group
  if (typeof code !== 'string' || !invitation(code) || typeof host !== 'boolean' || !Number.isInteger(slot) || !/^[a-f0-9]{32}$/.test(me)) return null
  return { code, host, slot, me, ...(readFaces(faces) && { faces }), ...(readTerm(term) && { term }), at: readPosition(JSON.stringify(at)), sky: readConditionsMessage(JSON.stringify(sky) ?? '', true) }
}
