// A refresh, or a phone that dropped the tab to save memory, puts you back
// where you were walking. A new visit or a link starts afresh.
const key = 'kuznechnoe.place'

export function keepPlace(place, browser = window) {
  try {
    if (place) browser.sessionStorage.setItem(key, JSON.stringify(place))
    else browser.sessionStorage.removeItem(key)
  } catch { /* Storage may be blocked. */ }
}

export function lastPlace(browser = window) {
  const arrival = browser.performance.getEntriesByType('navigation')[0]?.type
  if (!browser.document.wasDiscarded && arrival !== 'reload' && arrival !== 'back_forward') return null
  try {
    const place = JSON.parse(browser.sessionStorage.getItem(key))
    const { x, z, yaw, pitch, fov } = place
    return [x, z, yaw, pitch, fov].every(Number.isFinite) ? place : null
  } catch { return null }
}
