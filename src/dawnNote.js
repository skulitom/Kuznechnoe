import { Check, Sunrise, X } from 'lucide'
import { story } from './gameMode.js'
import { tr } from './language.js'
import './waitingNote.css'
import './dawnNote.css'

// Friends are asked at the edge of the view with a sign: who it is, a sunrise, yes and no. Whoever
// asked sees the sun wait and can take it back. A no shows whose it was, and goes by itself. The
// words are for those who have the page read out to them.
export function dawnNote(parent, icon, answer) {
  const note = document.createElement('div')
  note.id = 'dawnNote'
  note.className = 'glass'
  note.setAttribute('role', 'status')
  note.hidden = true
  note.innerHTML = `<span></span>${icon(Sunrise, 22)}<button class="agree">${icon(Check, 19)}<kbd aria-hidden="true">Y</kbd></button><button class="refuse">${icon(X, 19)}<kbd aria-hidden="true">N</kbd></button><em>${icon(X, 19)}</em>`
  parent.append(note)
  const who = note.querySelector('span'), yes = note.querySelector('.agree'), no = note.querySelector('.refuse')
  yes.onclick = () => answer(true)
  no.onclick = () => answer(false)
  yes.title = yes.ariaLabel = tr('Пусть настанет новое утро', 'Let a new morning come')
  let shown = '', left = 0
  function show(state, badge, words) {
    note.dataset.state = state
    who.innerHTML = badge
    note.setAttribute('aria-label', words)
    note.hidden = false
  }
  return {
    // In every frame, with the question that is open or nothing.
    ask(question, dt) {
      left -= dt
      const key = question ? [question.badge, question.mine, question.answered].join() : ''
      if (!question && left > 0) return
      if (key === shown && left <= 0) {
        if (!key) note.hidden = true
        return
      }
      shown = key
      left = 0
      if (!question) return void (note.hidden = true)
      const { badge, name, mine, answered } = question
      show(answered ? mine ? 'mine' : 'answered' : 'open', mine ? '' : badge,
        answered ? tr('Ждём, что скажут друзья', 'Waiting for your friends to answer')
          : name + (story() ? tr(' предлагает поспать до утра', ' would like to sleep until morning')
            : tr(' предлагает новое утро: всё вернётся на свои места', ' would like a new morning: everything goes back to its place')))
      no.title = no.ariaLabel = mine ? tr('Отменить', 'Cancel') : tr('Оставить всё как есть', 'Leave everything as it is')
    },
    // It stays as it is, because of this friend.
    refused(badge, name) {
      left = 2.6
      show('over', badge, name + tr(': пока не надо', ' would rather not'))
    },
  }
}
