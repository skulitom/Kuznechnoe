import { tr } from './language.js'
import { wallDetail } from './notes.js'
import { earlierReading } from './observerPlan.js'
import { drawPencil, pencilStrip } from './pencil.js'
import { writerFax } from './writerFax.js'

// Uncommitted strokes live only in this close-up. Recheck the day and
// location on submission, since a host can start a new morning too.
export function chalkReply({ frame, note, s, bag, icon, valid, sound }) {
  if (note.id !== 'witness') return writerFax({ frame, note, s, bag, valid, sound })
  if (!earlierReading(s) || bag.wallChalk?.wiped) return
  const day = s.watch.day
  const controls = document.createElement('div')
  controls.className = 'chalkReply'
  frame.append(controls)

  function offer() {
    const before = bag.wallChalk
    const hint = tr('Нарисовать ответ мелом', 'Draw a reply in chalk')
    controls.innerHTML = before ? '' : `<span>${hint}</span>${pencilStrip(icon, hint)}`
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.chalk = before ? 'wipe' : 'leave'
    button.textContent = before ? tr('Стереть мой рисунок', 'Rub out my drawing') : tr('Оставить до утра', 'Leave until morning')
    button.disabled = !before
    controls.append(button)
    const line = !before && drawPencil(controls, points => { button.disabled = !points.length })
    button.onclick = () => {
      if (!valid() || !button.isConnected || day !== s.watch.day || before !== bag.wallChalk) return
      if (!(before ? bag.wipeChalk(day) : bag.leaveChalk(day, line))) return
      sound(before ? 'wipeChalk' : 'chalk')
      const page = wallDetail(note, s)
      page.setAttribute('aria-hidden', 'true')
      frame.querySelector('canvas').replaceWith(page)
      if (bag.wallChalk?.wiped) controls.remove()
      else offer()
    }
  }
  offer()
}
