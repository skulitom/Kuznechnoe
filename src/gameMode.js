// Two games in the same town. In `explore` everything is at hand from the start, as it has always
// been. `tuesday` is the story. Each keeps its own town, bag, map, computer, season and hour. The
// language, the sound, the settings and the tips are the player's, and are the same in both.
export const games = ['explore', 'tuesday']
const chosen = 'kuznechnoe.game'
export let game = 'explore'
export const story = () => game === 'tuesday'
// For tests, which have no address.
export let crew = ''
const validCrew = id => typeof id === 'string' && /^[0-9a-f]{12}$/.test(id)
export const play = (next, id) => {
  game = next
  crew = story() && validCrew(id) ? id : ''
}

// A group save has its own town and a separate bag on each computer.
// This identifier lasts across invitations. It is never the network key.
export function crewAt({ search, hash = '' }) {
  if (hash.startsWith('#together=')) return /^#together=K2-[a-f0-9]{32}-[a-f0-9]{32}~([a-f0-9]{12})$/.exec(hash)?.[1] ?? ''
  const id = new URLSearchParams(search).get('crew')
  return validCrew(id) ? id : ''
}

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
  // A pasted invite can change saves without changing games. Make that a
  // navigation too, so that the old town and bag cannot follow the guest.
  const id = crewAt(url)
  if (next === 'tuesday' && id) url.searchParams.set('crew', id)
  return url.href
}

// What belongs to one game is kept under a name of its own. The older names are those of `explore`.
export const storyPrefix = 'tuesday.v2.'
export const storyKey = 'kuznechnoe.' + storyPrefix
export const ownName = name => !story() ? name : storyPrefix + (crew ? 'crew.' + crew + '.' : '') + name

// Only retire progress from before the new opening. A tab still running
// the old build cannot reintroduce its town or inventory on a later visit.
export function retireStorySaves(browser) {
  const progress = /^kuznechnoe\.tuesday\.(?:crew\.[0-9a-f]{12}\.)?(?:(?:pocket|town|walked|watch|groups|crewDay|played)\.v1|discoveries\.v[12]|place|group|town|start|season|weather|timeOfDay|event)$/
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      const storage = browser[store]
      for (let i = storage.length - 1; i >= 0; i--) {
        const key = storage.key(i)
        if (progress.test(key)) storage.removeItem(key)
      }
    } catch { /* Storage can be unavailable. New saves use a separate prefix. */ }
  }
}
export const ownKey = name => 'kuznechnoe.' + ownName(name)

// The bag, watch and town are opened before the title screen. Choose their
// namespace up front, but only the Resume button can reclaim a player.
export const resumeKey = 'kuznechnoe.resume.v1'
export function closedGame(browser) {
  try {
    const saved = JSON.parse(browser.localStorage.getItem(resumeKey))
    if (!games.includes(saved?.game) || !Number.isSafeInteger(saved.at) || saved.at <= 0) return null
    if (saved.crew !== '' && (saved.game !== 'tuesday' || !validCrew(saved.crew))) return null
    if (!saved.group && ![saved.place?.x, saved.place?.z].every(Number.isFinite)) return null
    return saved
  } catch { return null }
}

export function returningTab(browser) {
  const type = browser.performance?.getEntriesByType?.('navigation')?.[0]?.type
  return browser.document?.wasDiscarded || type === 'reload' || type === 'back_forward'
}

export const plainVisit = url => !url.hash && !['play', 'menu', ...conditions].some(k => url.searchParams.has(k))

export function openingGame(browser) {
  const url = new URL(browser.location.href)
  const fresh = !returningTab(browser)
  const saved = fresh && plainVisit(url) && !url.searchParams.has('crew') && closedGame(browser)
  let last = saved?.game
  try { if (fresh && !last) last = browser.localStorage.getItem(chosen) } catch { /* Storage may be blocked. */ }
  const mode = gameAt(url, last)
  return [mode, saved?.game === mode ? saved.crew : crewAt(url)]
}

// Deleting the open world ends this visit. Its visibility and unload
// handlers must not recreate the town, bag or map on the way out.
export let discarded = false
export function discardStory(browser = window) {
  if (discarded || !story()) return
  discarded = true
  const url = new URL(gameLink('tuesday', '', browser.location.href))
  url.searchParams.set('menu', '1')
  browser.location.replace(url.href)
}

// Into the other game, by one's own choice or after a friend's `hash`, which is only for this visit.
export function enterGame(next, hash) {
  try {
    if (!hash) localStorage.setItem(chosen, next)
  } catch { /* The address says it as well. */ }
  const url = new URL(gameLink(next, hash))
  if (!hash) {
    url.searchParams.set('game', next)
    url.searchParams.set('play', '1')
  }
  location.assign(url.href)
}
// `location` is missing when this runs outside a browser.
if (globalThis.location?.href) {
  retireStorySaves(globalThis)
  play(...openingGame(globalThis))
  try {
    const url = new URL(location.href), now = url.searchParams.get('game')
    if (now !== (story() ? game : null) || (url.searchParams.get('crew') ?? '') !== crew) {
      if (crew) url.searchParams.set('crew', crew)
      else url.searchParams.delete('crew')
      if (story()) url.searchParams.set('game', game)
      else url.searchParams.delete('game')
      history.replaceState(history.state, '', url)
    }
  } catch { /* Local files may disallow changing the query string. */ }
}
