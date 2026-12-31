import { canSet, dialId } from './dialPlan.js'
import { ownKey, storyKey } from './gameMode.js'
import { tr } from './language.js'
import { offlineTab, progressRecord } from './progressRecord.js'

// A save and a peer both describe the hands' position on the same 2700-tick
// dial. A different watch changes the rate from now on, never the position.
export const periods = ['morning', 'daytime', 'evening', 'night']
export const dayLength = 15 * 60
export const gravelDeparture = 7 * 60 + 15, morningCollection = 8 * 60 + 30
const ticks = 2700
const start = 6 * 60, span = 24 * 60 - start
const begins = [6, 11, 17, 21].map(hour => (hour * 60 - start) * ticks / span)
const phase = elapsed => periods[begins.findLastIndex(value => value <= elapsed)]
const pad = n => String(n).padStart(2, '0')
// Round the same absolute reading that drives the timetable. A fraction
// of a tick either way mustn't put a saved clock one minute behind a lid.
const minutesAt = elapsed => start + elapsed * span / ticks
const minute = elapsed => Math.min(span - 1, Math.floor(minutesAt(elapsed)) - start)
function timeOf(elapsed) {
  const minutes = start + minute(elapsed)
  return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60)
}
function read(row) {
  if (typeof row !== 'string' || !/^[1-9]\d{0,5} (0|[1-9]\d{0,3})$/.test(row)) return
  const [day, elapsed] = row.split(' ').map(Number)
  if (elapsed < ticks) return { day, elapsed }
}

// A standalone refresh may bring back a morning the disk could not fit.
// Don't use it if another window has advanced or deleted that save.
function pendingWatch(tab, key, from) {
  if (!tab) return
  try {
    const copy = JSON.parse(tab.getItem(key))
    if (copy && copy.from === from && read(copy.row)) return copy.row
  } catch { /* Ignore a damaged or unavailable tab copy. */ }
}

// Explore can show the main story's watch without switching saves.
export function savedStoryWatch(browser = window, key = storyKey + 'watch.v1') {
  let row
  try { row = browser.localStorage.getItem(key) ?? null } catch { return }
  const watch = read(pendingWatch(offlineTab(browser), key, row) ?? row)
  if (watch) return { day: watch.day, time: timeOf(watch.elapsed), period: phase(watch.elapsed) }
}

const validTier = value => value === 1 || value === 2 ? value : 0

export function storyClock(browser = window, equipped = () => 0, others = () => []) {
  const key = ownKey('watch.v1'), progress = progressRecord(key, () => browser.localStorage)
  const tab = offlineTab(browser)
  let day, elapsed, last, saved = true, carry = 0
  function tier() {
    let best = validTier(equipped())
    for (const p of others()) {
      if (p.busy !== 'away') best = Math.max(best, validTier(p.watchTier))
    }
    return best
  }
  const duration = () => dayLength * (tier() + 1)
  const rate = () => ticks / duration()
  function row() {
    // An odd minute begins halfway through a tick. Keep that minute on
    // the receiver's face while still sending a whole number.
    const whole = Math.min(ticks - 1, Math.floor(elapsed))
    return day + ' ' + (minute(whole) === minute(elapsed) ? whole : whole + 1)
  }
  function receive(text) {
    const value = read(text)
    if (!value) return false
    ;({ day, elapsed } = value)
    carry = 0
    return true
  }
  function restore() {
    let text
    try {
      text = progress.read()
      saved = true
    } catch { saved = false }
    last = text
    const pending = saved && pendingWatch(tab, key, last)
    if (pending) saved = false
    if (!receive(pending || text)) {
      day = 1
      elapsed = carry = 0
    }
  }
  // Even a stopped watch can be out of date. A different tab may have
  // advanced or deleted the story while this one was in the background.
  function matchesSave() {
    try { return (browser.localStorage.getItem(key) ?? null) === last }
    catch { return false }
  }
  function save() {
    const text = row()
    if (text === last) {
      saved = matchesSave()
    } else {
      saved = progress.write(text)
      if (saved) last = text
    }
    if (!tab) return
    try {
      if (saved) tab.removeItem(key)
      else if (!progress.changed && last !== undefined && last !== text)
        tab.setItem(key, JSON.stringify({ from: last, row: text }))
    } catch { /* The hands still move in memory. */ }
  }
  restore()
  return {
    row, receive, restore, save, matchesSave,
    get day() { return day },
    get saved() { return saved },
    get hadSave() { return last != null },
    get period() { return phase(elapsed) },
    get tier() { return tier() },
    get duration() { return duration() },
    get left() { return Math.ceil((ticks - elapsed) / rate()) },
    get late() { return elapsed >= ticks * (span - 30) / span },
    // Events follow the hands, including half ticks and shared watch upgrades.
    get minutes() { return minutesAt(elapsed) },
    get time() { return timeOf(elapsed) },
    // A manual edit moves the hands and the sky together. Moving them
    // backwards buys more time without starting another day.
    set(next) {
      if (!periods.includes(next) || phase(elapsed) === next) return
      elapsed = begins[periods.indexOf(next)]
      carry = 0
      save()
    },
    step(dt, persist = true) {
      if (!Number.isFinite(dt) || dt <= 0) return elapsed >= ticks
      const before = Math.floor(elapsed / 10)
      // Carry the rounding error so small frame steps reach midnight on
      // the same frame as the equivalent single advance.
      const advance = dt * rate() + carry
      const next = elapsed + advance
      carry = advance - (next - elapsed)
      elapsed = Math.min(ticks, next)
      if (persist && Math.floor(elapsed / 10) !== before && elapsed < ticks) save()
      return elapsed >= ticks
    },
    dawn(persist = true) {
      day = Math.min(999999, day + 1)
      elapsed = carry = 0
      if (persist) save()
    },
  }
}

export function periodName(period) {
  const names = [tr('Утро', 'Morning'), tr('День', 'Daytime'), tr('Вечер', 'Evening'), tr('Ночь', 'Night')]
  return names[periods.indexOf(period)] ?? names[0]
}

const dates = ['Вт, 14 июня', 'Tue, 14 Jun']
export const storyDate = (short = false) => short ? tr('ВТ 14', 'Tue 14') : tr(...dates)
// A page can be printed in one language and read after switching to the other.
export function datedPrint(stamp) {
  return typeof stamp === 'string' && dates.includes(stamp.slice(0, -6)) &&
    /^ (?:0[6-9]|1[0-9]|2[0-3]):[0-5][0-9]$/.test(stamp.slice(-6))
}

// The shared day advances even when neither clock is on the wrist.
export function displayTime(s, bag) {
  const wrist = bag.wornTools().watch
  if (wrist !== 'watch' && !(wrist === dialId && canSet(bag.dial, 'timeOfDay'))) return '--:--'
  return s.watch?.time ?? new Date().toTimeString().slice(0, 5)
}

export function showWatch(root, s, bag) {
  const watch = s.watch
  const phoneTime = watch?.time ?? new Date().toTimeString().slice(0, 5)
  for (const clock of root.querySelectorAll('time')) {
    if (clock.textContent !== phoneTime) clock.textContent = phoneTime
  }
  const face = root.querySelector('[data-watch]')
  if (!face) return
  const time = displayTime(s, bag)
  const name = periodName(s.timeOfDay)
  const label = watch && time !== '--:--' ? storyDate(true) + ' · ' + name : name
  const key = label + time
  if (face.dataset.watch === key) return
  face.dataset.watch = key
  face.innerHTML = watch ? `<strong>${time}</strong><span>${label}</span>` : `<span>${label}</span>`
}
