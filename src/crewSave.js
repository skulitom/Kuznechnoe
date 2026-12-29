import { crew, crewAt, game, gameLink, gameOfCode, ownKey, storyKey } from './gameMode.js'
import { clues, previousDiscoveries, questMask } from './questTracker.js'
import { invitation } from './walkParty.js'
import { progressRecord } from './progressRecord.js'

export const crewIndex = storyKey + 'groups.v1'
export const crewStartKey = storyKey + 'start'
const valid = id => typeof id === 'string' && /^[0-9a-f]{12}$/.test(id)

export function readInvite(text) {
  const ticket = text.trim().split('#together=').at(-1)
  const id = crewAt({ hash: '#together=' + ticket })
  const pass = invitation(id ? ticket.split('~')[0] : ticket)
  return pass && { ...pass, crew: id, ticket }
}

// Join was pressed on our own title screen. Use only the invitation,
// never the address it was copied from. Keep the key out of the query.
export function joinInvite(text, browser = window) {
  const token = readInvite(text)
  if (!token) return false
  const url = new URL(gameLink(gameOfCode(token.code), 'together=' + token.ticket, browser.location.href))
  // Even a first visit to Explore needs a navigation, not just a new hash.
  url.searchParams.set('play', '1')
  try { browser.sessionStorage.setItem(crewStartKey, 'join.' + token.ticket) } catch { /* Confirm on arrival. */ }
  browser.location.assign(url.href)
  return true
}

function listings(list) {
  return list.filter(row => valid(row?.id) && Number.isSafeInteger(row.at) &&
    row.at > 0 && row.at < 8640000000000000 && Number.isInteger(row.bits) && row.bits >= 0 && row.bits <= 0xffffffff)
    .map(row => row.revision === 2 ? row : { ...row, revision: 2, bits: previousDiscoveries(row.bits) })
}
export function hosted(browser = window) {
  try {
    const list = JSON.parse(browser.localStorage.getItem(crewIndex))
    return Array.isArray(list) ? listings(list) : []
  } catch { return [] }
}
export function recordCrew(bits, together, browser = window, previous) {
  if (!crew) return false
  const row = { id: crew, bits, revision: 2, together: !!together, at: Date.now() }
  try {
    // hosted() is a filtered view for display. Its empty fallback on a
    // failed read must never replace the player's other saves.
    const store = browser.localStorage
    const rows = JSON.parse(store.getItem(crewIndex) ?? '[]')
    if (!Array.isArray(rows)) return false
    const current = listings(rows).find(r => r.id === crew)
    // Compare this slot only. Other worlds can come and go between saves.
    // A null baseline means this walk hasn't created its own entry yet.
    if (previous !== undefined) {
      const same = r => r?.bits === current?.bits && !!r?.together === !!current?.together
      if (!same(previous) && !same(row)) return false
    }
    // A system clock correction mustn't send this story down the list.
    if (current) row.at = Math.max(current.at, row.at)
    store.setItem(crewIndex, JSON.stringify([row, ...rows.filter(r => r?.id !== crew)]))
    return true
  } catch { return false }
}

// Change the storage prefix before constructing any part of the town. Only
// a local button press can automatically host a walk after navigation.
export const newCrewId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), n => n.toString(16).padStart(2, '0')).join('')
export function openCrew(id, together = false, browser = window) {
  id ??= newCrewId()
  const url = new URL(gameLink('tuesday', '', browser.location.href))
  let launch = '1'
  if (id) {
    if (!valid(id)) return
    url.searchParams.set('crew', id)
    try { browser.sessionStorage.setItem(crewStartKey, (together ? 'host.' : 'solo.') + id) } catch {
      // An address may request the lobby screen, never permission to host.
      if (together) launch = 'lobby'
    }
  }
  url.searchParams.set('play', launch)
  browser.location.assign(url.href)
}
export function takeStart(browser = window) {
  try {
    const intent = browser.sessionStorage.getItem(crewStartKey)
    browser.sessionStorage.removeItem(crewStartKey)
    if (intent?.startsWith('join.')) {
      const hash = browser.location.hash
      const invite = hash === '#together=' + intent.slice(5) && readInvite(hash)
      return invite && invite.crew === crew && gameOfCode(invite.code) === game ? 'join' : false
    }
    if (!crew || browser.location.hash) return false
    if (intent === 'host.' + crew) return 'host'
    return intent === 'solo.' + crew && 'solo'
  } catch { return false }
}

// A guest keeps a private watch. Remember separately which morning their
// own bag has seen in this particular shared save, across fresh invites.
export function crewCalendar(browser = window) {
  const progress = progressRecord(ownKey('crewDay.v1'), () => browser.localStorage)
  let day = 0
  try {
    const row = progress.read()
    if (/^[1-9]\d{0,5}$/.test(row)) day = Number(row)
  } catch { /* The current walk can still keep count. */ }
  return {
    missed: current => day > 0 && current > day,
    enter(current) {
      if (!Number.isInteger(current) || current <= day || current > 999999) return
      day = current
      progress.write(String(day))
    },
  }
}

// The host calls this only for a completed night. Rejoining or adjusting the
// clock reads the shared journal without advancing anything in it.
export function advanceSample(bits, beforeDay, afterDay) {
  if (!Number.isInteger(beforeDay) || beforeDay < 1 || afterDay !== beforeDay + 1 || afterDay > 999999) return 0
  return bits & (clues.left | clues.right) && !(bits & clues.developed) ? clues.developed : 0
}

// Snapshots carry the whole journal. A returning walker can restore an
// earlier find even when the host has an older copy of this save.
function checkedProgress(bits) {
  if (!(bits & clues.dispatch)) bits &= ~(clues.left | clues.right)
  if (!(bits & (clues.left | clues.right))) bits &= ~clues.developed
  if (!(bits & clues.developed)) bits &= ~clues.weighed
  return bits
}

export function discoveryLog(mask, browser = window) {
  const progress = progressRecord(ownKey('discoveries.v2'), () => browser.localStorage)
  const earlier = progressRecord(ownKey('discoveries.v1'), () => browser.localStorage)
  const valid = value => Number.isInteger(value) && value >= 0 && value <= 0xffffffff && ((value & mask) >>> 0) === value
  const validSnapshot = n => valid(n) && (mask !== questMask || n === checkedProgress(n))
  let bits = 0, saved = true, loaded = false
  try {
    const value = progress.read()
    const text = value ?? earlier.read()
    loaded = true
    const n = JSON.parse(text)
    if (valid(n)) bits = value == null && mask === questMask ? previousDiscoveries(n) : n
    if (mask === questMask) bits = checkedProgress(bits)
  } catch { saved = false }
  function save() {
    // Creating the new journal would also hide an unreadable old one.
    if (!loaded) {
      try {
        if (earlier.read() != null) return false
        loaded = true
      } catch { return false }
    }
    saved = progress.write(JSON.stringify(bits))
    return saved
  }
  return {
    save, validSnapshot,
    get bits() { return bits },
    get saved() { return saved },
    add(n) {
      if (!valid(n)) return false
      const next = (bits | n) >>> 0
      if (bits === next || !validSnapshot(next)) return false
      bits = next
      save()
      return true
    },
  }
}
