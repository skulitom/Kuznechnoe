import { tr } from './language.js'
import { subtitleDuration, tuningRange } from './tuning.js'

export const dialogueTitle = () => tr('Недавние разговоры', 'Recent dialogue')

// The same round spectacles, copper fringe and wool cap as in the walk.
function portrait(picker) {
  return `<svg aria-hidden="true" width="48" height="48" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="32" fill="${picker ? '#446762' : '#664247'}"/>
    <path fill="${picker ? '#de872c' : '#ffe8b9'}" d="M13 57Q18 45 32 45T51 57Q33 71 13 57"/>
    <path fill="${picker ? '#c0bdaa' : '#af4827'}" d="M10 37Q6 6 32 6T54 37L48 47H16Z"/>
    <path fill="#f0ad88" d="M14 30C4 24 6 43 16 41H48C58 43 60 24 50 30"/>
    <ellipse fill="#ffca9e" cx="32" cy="34" rx="19" ry="20"/>
    ${picker ? `<path fill="#e6dfc6" d="M12 34Q19 48 32 45T52 34Q51 55 32 59Q12 54 12 34"/>
      <path fill="#ba4928" d="M9 23C1 0 55 -5 56 22Z"/>
      <path fill="#e16b3b" d="M8 17Q28 14 56 16V23L8 24Z"/>
      <path fill="#ebe7d6" d="M15 26L28 23V26L15 29M36 23L49 26V29L36 26"/>`
      : `<path fill="#ce612c" d="M10 33Q6 7 32 5Q56 6 54 33L37 17Q31 24 13 26Z"/>
      <path fill="#e7904c" d="M13 21Q18 8 35 10Q30 18 13 21Z"/>`}
    <g fill="none" stroke="#3a292d" stroke-width="2.5">
      <circle cx="22" cy="34" r="8"/><circle cx="42" cy="34" r="8"/><path d="M30 33Q32 30 34 33"/>
      <path d="M28 46Q32 50 36 46"/>
    </g>
    <g fill="#3a292d"><circle cx="22" cy="34" r="2.2"/><circle cx="42" cy="34" r="2.2"/></g>
    ${picker ? '<path fill="#fff4d8" d="M32 41C23 37 20 47 13 44Q23 54 32 45Q41 54 51 44C44 47 41 37 32 41"/>' : ''}
    <ellipse cx="32" cy="40" rx="${picker ? 5 : 3.5}" ry="${picker ? 4 : 2.7}" fill="#d97e62"/>
  </svg>`
}

export function dialoguePanel(modal, show, icon, recent) {
  const title = dialogueTitle()
  show(`<h2>${icon}${title}</h2>
    <ol tabindex="0"></ol><div class="tuning">${subtitleDuration()}</div>`, 'transcript')
  modal.setAttribute('aria-label', title)
  const list = modal.querySelector('ol')
  let last, group
  for (const { who, words, picker } of recent) {
    if (who !== last) {
      last = who
      group = document.createElement('li')
      group.innerHTML = portrait(picker) + '<b></b>'
      group.lastElementChild.textContent = who
      if (!list.firstElementChild && recent.length > 1) {
        const latest = document.createElement('small')
        latest.textContent = tr('Последнее', 'Latest')
        group.append(latest)
      }
      list.append(group)
    }
    const line = document.createElement('p')
    line.textContent = words
    group.append(line)
  }
  tuningRange(modal.querySelector('[data-tune=subtitles]'))
  if (list.scrollHeight > list.clientHeight) list.focus({ preventScroll: true })
}
