import { canSet, dialId } from './dialPlan.js'
import { ownKey, storyKey } from './gameMode.js'
import { tr } from './language.js'

// The watch covers 06:00 to midnight. A minute on its face takes 2.5 seconds.
export const periods = ['morning', 'daytime', 'evening', 'night']
export const dayLength = 45 * 60
const start = 6 * 60, span = 24 * 60 - start
const begins = [6, 11, 17, 21].map(hour => (hour * 60 - start) * dayLength / span)
const phase = elapsed => periods[begins.findLastIndex(value => value <= elapsed)]
const pad = n => String(n).padStart(2, '0')
function timeOf(elapsed) {
  const minutes = start + Math.min(span - 1, Math.floor(elapsed * span / dayLength))
  return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60)
}
function read(row) {
  if (typeof row !== 'string' || !/^[1-9]\d{0,5} (0|[1-9]\d{0,3})$/.test(row)) return
  const [day, elapsed] = row.split(' ').map(Number)
  if (elapsed < dayLength) return { day, elapsed }
}

// Explore can show the main story's watch without switching saves.
export function savedStoryWatch(browser = window, key = storyKey + 'watch.v1') {
  let row
  try { row = browser.localStorage.getItem(key) } catch { return }
  const watch = read(row)
  if (watch) return { day: watch.day, time: timeOf(watch.elapsed), period: phase(watch.elapsed) }
}

export function storyClock(browser = window) {
  const key = ownKey('watch.v1')
  let day, elapsed, last, saved = true
  const row = () => day + ' ' + Math.min(dayLength - 1, Math.floor(elapsed))
  function receive(text) {
    const value = read(text)
    if (!value) return false
    ;({ day, elapsed } = value)
    return true
  }
  function restore() {
    let text
    try { text = browser.localStorage.getItem(key) } catch { /* Keep time in this tab. */ }
    if (!receive(text)) {
      day = 1
      elapsed = 0
    }
    last = text
  }
  function save() {
    const text = row()
    if (text === last) return
    try {
      browser.localStorage.setItem(key, text)
      last = text
      saved = true
    } catch { saved = false }
  }
  restore()
  return {
    row, receive, restore, save,
    get day() { return day },
    get saved() { return saved },
    get period() { return phase(elapsed) },
    get left() { return Math.ceil(dayLength - elapsed) },
    get late() { return elapsed >= dayLength * (span - 30) / span },
    get time() { return timeOf(elapsed) },
    // A manual edit moves the hands and the sky together. Moving them
    // backwards buys more time without starting another day.
    set(next) {
      if (!periods.includes(next) || phase(elapsed) === next) return
      elapsed = begins[periods.indexOf(next)]
      save()
    },
    step(dt, persist = true) {
      const before = Math.floor(elapsed / 10)
      elapsed = Math.min(dayLength, elapsed + dt)
      if (persist && Math.floor(elapsed / 10) !== before && elapsed < dayLength) save()
      return elapsed >= dayLength
    },
    dawn(persist = true) {
      day = Math.min(999999, day + 1)
      elapsed = 0
      if (persist) save()
    },
  }
}

export function periodName(period) {
  const names = [tr('Утро', 'Morning'), tr('День', 'Daytime'), tr('Вечер', 'Evening'), tr('Ночь', 'Night')]
  return names[periods.indexOf(period)] ?? names[0]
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
  const label = watch ? tr('День ', 'Day ') + watch.day + ' · ' + name : name
  const key = label + time
  if (face.dataset.watch === key) return
  face.dataset.watch = key
  face.innerHTML = watch ? `<strong>${time}</strong><span>${label}</span>` : `<span>${label}</span>`
}
