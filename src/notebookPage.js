import './notebook.css'
import './graphitePage.css'
import { english, tr } from './language.js'
import { oldEntries, remark } from './summitPlan.js'

// One opened page of a notebook from a cairn: what others left there and who has signed in this game.
const pad = n => String(n).padStart(2, '0')
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const seasons = () => tr(['весна', 'лето', 'осень', 'зима'], ['spring', 'summer', 'autumn', 'winter'])
const when = (year, month, day, hour, minute) => (english ? `${day} ${months[month - 1]} ${year}` : `${pad(day)}.${pad(month)}.${year}`) + `, ${pad(hour)}:${pad(minute)}`
function clock(minutes) {
  const at = new Date(minutes * 60000)
  return when(at.getUTCFullYear(), at.getUTCMonth() + 1, at.getUTCDate(), at.getUTCHours(), at.getUTCMinutes())
}
// Everybody has a pen and a slant of their own.
const inks = 4, slants = 5
const handOf = text => { let sum = 0; for (const c of text) sum = (31 * sum + c.codePointAt(0)) % 9973; return sum }

// `entries` are the lines of this game and `mine` tells your own. Names have gone through cleanName.
export function notebookPage(held, { top, level, entries, mine, ready, named }) {
  const line = (time, words, name, hand, kind = '') => `<li class="ink${hand % inks} slant${hand % slants}${kind}">
    <time>${time}</time><p>${words}</p><b>${name}</b></li>`
  const before = oldEntries[top.id].map(([year, month, day, hour, minute, who, words]) =>
    line(when(year, month, day, hour, minute), tr(...words), tr(...who), handOf(who[0])))
  const now = entries.map(entry => line(`${clock(entry.at)} · ${seasons()[entry.season]}`, tr(...remark(entry)),
    entry.name || tr('без подписи', 'unsigned'), handOf(entry.name + entry.hand), mine(entry) ? ' yours' : ''))
  const lines = before.join('') + now.join('')
  const pen = ready ? `<button class="accent pill" data-sign>${tr('Расписаться', 'Sign')}</button>
    ${named ? '' : `<small>${tr('Имя для подписи можно указать в настройках', 'You can set a name to sign with in Settings')}</small>`}`
    : `<button class="pill" data-shut>${tr('Закрыть и положить на место', 'Close it and put it back')}</button>`
  const page = held.querySelector('ol')
  if (page) {
    // Leave the sketch, its hint and the reader's keyboard focus alone.
    page.innerHTML = lines
    if (!!held.querySelector('[data-sign]') !== ready) held.querySelector('.pen').innerHTML = pen
    return
  }
  held.innerHTML = `<div class="page">
    <h2>${tr(...top.name)}<small>${Math.round(level)}${tr(' м', ' m')}</small></h2>
    <ol tabindex="0" aria-label="${tr('Записи', 'Entries')}">${lines}</ol>
  </div>
  <div class="pen">${pen}</div>`
}
