// Two games in the same town. In `explore` everything is at hand from the start, as it has always
// been. `tuesday` is the story. Each keeps its own town, bag, map, computer, season and hour. The
// language, the sound, the settings and the tips are the player's, and are the same in both.
export const games = ['explore', 'tuesday']
const chosen = 'kuznechnoe.game'
export let game = 'explore'
export const story = () => game === 'tuesday'
// For tests, which have no address.
export const play = next => { game = next }

// An invitation says itself which game it leads to: K1 to the one, K2 to the other.
export const codeMark = () => 'K' + (games.indexOf(game) + 1) + '-'
export const gameOfCode = text => games[/^(?:.*#together=)?K([12])-/s.exec(text.trim())?.[1] - 1]

// Which game an address opens. The page of the story always says so in its address, thus a refresh
// without a word about it stays out of the story, and so does a link to a place or a season. Only
// the bare address opens what was played last. `last` is that, or nothing after a refresh.
const conditions = ['season', 'sky', 'weather', 'time', 'event']
export function gameAt({ search = '', hash = '' }, last) {
  const params = new URLSearchParams(search), named = params.get('game')
  return gameOfCode(hash) ?? (games.includes(named) ? named :
    !hash && !conditions.some(name => params.has(name)) && games.includes(last) ? last : 'explore')
}
// The address of the other game, or of the same one without a place or a season.
export function gameLink(next, hash = '', from = location.href) {
  const url = new URL(from), english = url.searchParams.get('lang') === 'en'
  url.search = new URLSearchParams({ ...(english && { lang: 'en' }), ...(next !== 'explore' && { game: next }) })
  url.hash = hash
  return url.href
}

// What belongs to one game is kept under a name of its own. The older names are those of `explore`.
export const ownName = name => story() ? 'tuesday.' + name : name
export const ownKey = name => 'kuznechnoe.' + ownName(name)

function lastGame() {
  try {
    const { type } = performance.getEntriesByType('navigation')[0] ?? {}
    return document.wasDiscarded || type === 'reload' || type === 'back_forward' ? undefined : localStorage.getItem(chosen)
  } catch { /* Storage may be blocked. */ }
}
// Into the other game, by one's own choice or after a friend's `hash`, which is only for this visit.
export function enterGame(next, hash) {
  try {
    if (!hash) localStorage.setItem(chosen, next)
  } catch { /* The address says it as well. */ }
  location.assign(gameLink(next, hash))
}
// `location` is missing when this runs outside a browser.
if (globalThis.location?.href) {
  game = gameAt(location, lastGame())
  try {
    const url = new URL(location.href), now = url.searchParams.get('game')
    if (now !== (story() ? game : null)) {
      if (story()) url.searchParams.set('game', game)
      else url.searchParams.delete('game')
      history.replaceState(history.state, '', url)
    }
  } catch { /* Local files may disallow changing the query string. */ }
}
