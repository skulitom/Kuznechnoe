import { canSet, sharedDial } from './dialPlan.js'
import { ownKey, ownName, story } from './gameMode.js'
import { periods, savedStoryWatch } from './storyClock.js'

export { periods }

export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
export const skies = ['clear', 'overcast', 'rain', 'snow', 'mist', 'thunderstorm']
export const raining = weather => weather === 'rain' || weather === 'thunderstorm'

// The same draining curve for droplets and their sound. Start each walk
// dry unless this particular roof has had rain during the session.
export function roofRunoff() {
  let wet = false, end = -Infinity, span = 0
  return (weather, seconds) => {
    if (raining(weather)) {
      wet = true
      span = weather === 'thunderstorm' ? 75 : 45
      return 0
    }
    if (wet) end = seconds + span
    wet = false
    if (weather === 'snow') end = -Infinity
    return seconds < end ? (end - seconds) / span : 0
  }
}
export const events = ['none', 'new-year']
const seasonIds = seasons.map(name => name.toLowerCase())

export const storyStart = Object.freeze({ season: 'summer', weather: 'clear', timeOfDay: 'morning', event: 'none' })

// The town follows a fully repaired dial, even when a guest carries it.
// Everyone wakes to the usual clear sky and hour.
export function dawnConditions(s, others) {
  if (!s.watch) return { timeOfDay: 'morning' }
  const level = sharedDial(s.dial, others)
  return { ...storyStart, season: canSet(level, 'season') ? s.season : seasonIds.indexOf(storyStart.season) }
}

// A link overrides only the choices it specifies. Saved values and URL
// parameters are both untrusted, including on older standalone builds.
export function readConditions(params, saved = {}, initial = {}) {
  const pick = (choices, requested, previous, fallback) =>
    choices.includes(requested) ? requested : choices.includes(previous) ? previous : fallback
  return {
    season: seasonIds.indexOf(pick(seasonIds, params.get('season'), saved.season, initial.season ?? 'summer')),
    weather: pick(skies, params.get('sky') || params.get('weather'), saved.weather, initial.weather ?? 'clear'),
    timeOfDay: pick(periods, params.get('time'), saved.timeOfDay, initial.timeOfDay ?? 'daytime'),
    event: pick(events, params.get('event'), saved.event, initial.event ?? 'none'),
  }
}

// Include defaults too, so a recipient's preferences cannot change the view.
export function shareConditions(params, { season, weather, timeOfDay, event = 'none' }) {
  params.delete('weather')
  params.set('season', seasonIds[season])
  params.set('sky', weather)
  params.set('time', timeOfDay)
  params.set('event', event)
}

const prefix = 'kuznechnoe.'
const fields = { season: 'season', weather: 'sky', timeOfDay: 'time', event: 'event' }
// Each of the two games has a season, a sky and an hour of its own.
const own = key => prefix + (key in fields ? ownName(key) : key)

export function readPreference(key, browser = window) {
  const name = own(key)
  // A full store can still return the value from before a failed write.
  // The tab copy holds the choice this player actually made.
  try {
    const value = browser.sessionStorage.getItem(name)
    if (value !== null) return value
  } catch { /* Storage may be blocked. */ }
  try {
    return browser.localStorage.getItem(name)
  } catch { return null }
}

export function loadPreferences(browser = window) {
  const read = key => readPreference(key, browser)
  const watch = story() && savedStoryWatch(browser, ownKey('watch.v1'))
  const saved = {}
  if (story() && !watch) {
    // An old sky alone is not a saved day. Clear both stores before the
    // first watch save so the old weather cannot return on the next load.
    for (const store of ['localStorage', 'sessionStorage']) {
      try {
        for (const key of Object.keys(fields)) browser[store].removeItem(own(key))
      } catch { /* The new day still starts clear if storage is blocked. */ }
    }
  } else {
    for (const key of Object.keys(fields)) saved[key] = read(key)
    if (watch) saved.timeOfDay = watch.period
  }
  // Invitations get the host's sky over the walk connection.
  const params = new URLSearchParams(story() ? '' : browser.location.search)
  return {
    ...readConditions(params, saved, story() ? storyStart : undefined),
    labels: read('labels') !== 'false',
  }
}

// Only call for explicit menu choices. Never save another player's settings,
// a link preview, or the markers temporarily shown by a search.
export function savePreference(key, value, browser = window) {
  const name = own(key)
  const text = key === 'season' ? seasonIds[value] : String(value)
  let saved = false
  try {
    browser.localStorage.setItem(name, text)
    saved = true
  } catch { /* Fall back to the tab if persistent storage is unavailable. */ }
  try {
    if (!saved || browser.location.protocol === 'file:') browser.sessionStorage.setItem(name, text)
    else browser.sessionStorage.removeItem(name)
  } catch { /* Settings still work in memory. */ }

  // A stale query parameter would win again on refresh. Keep the walk
  // coordinates and unrelated parameters without adding a history entry.
  const field = fields[key]
  if (!field || story()) return
  const url = new URL(browser.location.href)
  if (saved && !url.searchParams.has(field) && !(key === 'weather' && url.searchParams.has('weather'))) return
  if (key === 'weather') url.searchParams.delete('weather')
  url.searchParams.set(field, text)
  try {
    browser.history.replaceState(browser.history.state, '', url)
  } catch { /* Local files may disallow changing the query string. */ }
}

