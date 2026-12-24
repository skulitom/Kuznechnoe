import { Footprints } from 'lucide'
import './waitingNote.css'

// A few calm words that stay for as long as somebody is being waited for, and then go by
// themselves. They stand where the arrows of the friends are.
export function waitingNote(parent, icon) {
  const note = document.createElement('div')
  note.id = 'waitingNote'
  note.className = 'glass'
  note.setAttribute('role', 'status')
  note.hidden = true
  note.innerHTML = icon(Footprints, 16) + '<span></span>'
  parent.append(note)
  const words = note.querySelector('span')
  let wanted = '', timer
  // What is over within `patience` milliseconds needs no words.
  return (text = '', patience = 0) => {
    if (text === wanted) return
    wanted = text
    clearTimeout(timer)
    const show = () => {
      words.textContent = text
      note.hidden = !text
    }
    // One wait that turns into another only changes the words.
    if (text && patience && note.hidden) timer = setTimeout(show, patience)
    else show()
  }
}
