export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
export const skies = ['clear', 'overcast', 'rain', 'snow', 'mist']
export const periods = ['morning', 'daytime', 'evening', 'night']
const seasonIds = seasons.map(name => name.toLowerCase())

// A link overrides only the choices it specifies. Saved values and URL
// parameters are both untrusted, including on older standalone builds.
export function readConditions(params, saved = {}) {
  const pick = (choices, requested, previous, fallback) =>
    choices.includes(requested) ? requested : choices.includes(previous) ? previous : fallback
  return {
    season: seasonIds.indexOf(pick(seasonIds, params.get('season'), saved.season, 'summer')),
    weather: pick(skies, params.get('sky') || params.get('weather'), saved.weather, 'clear'),
    timeOfDay: pick(periods, params.get('time'), saved.timeOfDay, 'daytime'),
  }
}

// Include defaults too, so a recipient's preferences cannot change the view.
export function shareConditions(params, { season, weather, timeOfDay }) {
  params.delete('weather')
  params.set('season', seasonIds[season])
  params.set('sky', weather)
  params.set('time', timeOfDay)
}

const prefix = 'kuznechnoe.'
const fields = { season: 'season', weather: 'sky', timeOfDay: 'time' }

export function loadPreferences(browser = window) {
  const read = key => {
    try {
      const value = browser.localStorage.getItem(prefix + key)
      if (value !== null) return value
    } catch { /* Storage may be blocked. */ }
    try {
      return browser.sessionStorage.getItem(prefix + key)
    } catch { return null }
  }
  const saved = { season: read('season'), weather: read('weather'), timeOfDay: read('timeOfDay') }
  return {
    ...readConditions(new URLSearchParams(browser.location.search), saved),
    labels: read('labels') !== 'false',
  }
}

// Only call for explicit menu choices. Never save another player's settings,
// a link preview, or the markers temporarily shown by a search.
export function savePreference(key, value, browser = window) {
  const text = key === 'season' ? seasonIds[value] : String(value)
  let saved = false
  try {
    browser.localStorage.setItem(prefix + key, text)
    saved = true
  } catch { /* Fall back to the tab if persistent storage is unavailable. */ }
  if (!saved || browser.location.protocol === 'file:') {
    try {
      browser.sessionStorage.setItem(prefix + key, text)
    } catch { /* Settings still work in memory. */ }
  }

  // A stale query parameter would win again on refresh. Keep the walk
  // coordinates and unrelated parameters without adding a history entry.
  const field = fields[key]
  if (!field) return
  const url = new URL(browser.location.href)
  if (saved && !url.searchParams.has(field) && !(key === 'weather' && url.searchParams.has('weather'))) return
  if (key === 'weather') url.searchParams.delete('weather')
  url.searchParams.set(field, text)
  try {
    browser.history.replaceState(browser.history.state, '', url)
  } catch { /* Local files may disallow changing the query string. */ }
}

