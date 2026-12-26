import { periods } from './conditions.js'
import { ownKey } from './gameMode.js'
import { tr } from './language.js'

// The watch covers 06:00 to midnight. A minute on its face takes 2.5 seconds.
export const dayLength = 45 * 60
const start = 6 * 60, span = 24 * 60 - start
const begins = [6, 11, 17, 21].map(hour => (hour * 60 - start) * dayLength / span)
const phase = elapsed => periods[begins.findLastIndex(value => value <= elapsed)]
const pad = n => String(n).padStart(2, '0')
function read(row) {
  if (typeof row !== 'string' || !/^[1-9]\d{0,5} (0|[1-9]\d{0,3})$/.test(row)) return
  const [day, elapsed] = row.split(' ').map(Number)
  if (elapsed < dayLength) return { day, elapsed }
}

export function storyClock(period, browser = window) {
  const key = ownKey('watch.v1')
  const initial = begins[periods.indexOf(period)] ?? 0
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
      elapsed = initial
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
    get time() {
      const minutes = start + Math.min(span - 1, Math.floor(elapsed * span / dayLength))
      return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60)
    },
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

export function showWatch(root, s) {
  const watch = s.watch
  const time = watch?.time ?? new Date().toTimeString().slice(0, 5)
  for (const clock of root.querySelectorAll('time')) {
    const text = !watch && clock.hasAttribute('data-clock') ? '' : time
    if (clock.textContent !== text) clock.textContent = text
  }
  const face = root.querySelector('[data-watch]')
  if (!face) return
  const names = [tr('Утро', 'Morning'), tr('День', 'Daytime'), tr('Вечер', 'Evening'), tr('Ночь', 'Night')]
  const name = names[periods.indexOf(s.timeOfDay)] ?? names[0]
  const label = watch ? tr('День ', 'Day ') + watch.day + ' · ' + name : name
  const left = watch ? Math.ceil(watch.left / 60) : 0
  const key = label + time + left
  if (face.dataset.watch === key) return
  face.dataset.watch = key
  face.innerHTML = watch ? `<strong>${time}</strong><span>${label}</span><small>${tr('До полуночи', 'Until midnight')} · ${left} ${tr('мин игры', 'min of play')}</small>` : `<span>${label}</span>`
}
