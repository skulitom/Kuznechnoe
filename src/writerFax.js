import { tr } from './language.js'
import { copiedChalk } from './observerPlan.js'
import { carbonLabel } from './pencil.js'

// One drawing on two pieces of the same roll. The punched circle and the
// ruled line always cross the tear, even if the player's mark is one dot.
function half(posted, drawing) {
  const label = posted ? tr('Отправлено', 'Posted') : tr('Принято', 'Received')
  return `<div class="faxHalf ${posted ? 'faxPosted' : 'faxReceived'}">
    <div class="faxStamp">${label}<b>${posted ? '06:01' : '05:59'}</b></div>
    <svg aria-hidden="true" class="faxRegister" viewBox="0 0 400 200" fill="none" stroke="currentColor">
      <path d="M20 93H380M21 169H379" stroke-dasharray="3 3"/>
      <path d="M24 182l-1 10m6-10v9m5-9v10m5-10v10m-19-2 22-7m313 8h18m-18-4h18" stroke-width="2"/>
      <circle cx="200" cy="50" r="30" stroke-width="2"/><circle cx="200" cy="50" r="34" stroke-dasharray="2 3"/>
      <path d="M200 11v12m0 54v12M161 50h13m52 0h13" stroke-width="2"/>
    </svg>
    ${drawing}
  </div>`
}

export function stripFace(mark) {
  const part = mark.strip, joined = part === 'joined'
  const drawing = carbonLabel(mark.line)
  const left = part !== 'posted' ? half(false, drawing) : ''
  const right = part !== 'received' ? half(true, drawing) : ''
  const stamp = joined ? '<strong class="faxSix">06:00</strong>' : ''
  let action
  if (part === 'pair') {
    action = `<label>${tr('Совместить края разрыва', 'Line up the torn edges')}
      <input type="range" min="-4" max="4" step="1" value="3" data-align-fax></label>`
  } else {
    const line = joined
      ? tr('В 06:14 я стучу первым. Один раз могут и трубы звякнуть. Два раза — значит, ты дома.',
        'At 06:14 I knock first. One tap could be the pipes. Two means you’re home.')
      : part === 'received'
        ? tr('Вторая половина в руинах. Над моим одеялом.', 'The other half is in the ruins. Above my blanket.')
        : tr('Вторая половина на лестнице. Напротив ложки.', 'The other half is on the stairs. Opposite the spoon.')
    action = `<p>${line}</p>`
    if (joined) action += `<div class="faxCalendar">
      <svg viewBox="0 0 64 78" role="img" aria-label="${tr('Листок календаря за 14 июня', 'A calendar leaf for June 14')}">
        <path fill="#f8e7bf" d="M0 0h64v78H0z"/>
        <path fill="#1c5262" d="M0 0h64v13H0zM5 64h54v3H5zM9 70h46v4H9z"/>
        <path stroke="#f8e7bf" stroke-width="3" stroke-dasharray="3 3" d="M4 6h56"/>
        <path stroke="#b63526" stroke-width="7" fill="none" d="M8 27l10-5v37m-9-2h18m22 3V22h-3L32 46h26"/>
        <path fill="#f8e7bf" d="M39 42l6 3-5 2z"/>
      </svg>
      <span>${tr('У моей четвёрки скол в том же месте. Ответь на клавишах приёмника.', 'My four is chipped in the same place. Tap back on the radio keys.')}</span>
    </div>`
  }
  return `<div class="faxTear" data-strip="${part}">${left}${right}${stamp}</div>${action}`
}

export function writerFax({ frame, note, s, bag, valid, sound }) {
  const stairs = note.id === 'reply'
  if ((!stairs && note.id !== 'count') || !copiedChalk(s)) return
  const day = s.watch.day
  const flap = document.createElement('button')
  const paper = document.createElement('section')
  flap.type = 'button'
  flap.dataset.writerFax = stairs ? 'received' : 'posted'
  paper.className = 'writerFax'
  paper.setAttribute('aria-live', 'polite')
  paper.hidden = true
  frame.append(flap, paper)

  function label() {
    flap.setAttribute('aria-expanded', String(!paper.hidden))
    flap.textContent = !paper.hidden ? tr('К надписи', 'Back to the writing')
      : bag.wallChalk.strip === 'joined' ? tr('Прочитать факс', 'Read the fax')
      : (stairs ? '05:59' : '06:01') + ' · ' + tr('Развернуть обрывок факса', 'Unfold fax strip')
  }
  const nearby = () => valid() && flap.isConnected && s.watch.day === day && copiedChalk(s)
  function unfold() {
    const mark = bag.wallChalk
    paper.innerHTML = stripFace(mark)
    const slider = paper.querySelector('[data-align-fax]')
    if (!slider) return
    const tear = paper.querySelector('.faxTear')
    slider.oninput = () => {
      const offset = slider.valueAsNumber
      tear.style.setProperty('--shift', offset * 4 + '%')
      slider.setAttribute('aria-valuetext', offset === 0 ? tr('Совпало', 'Aligned')
        : offset > 0 ? tr('Справа ниже', 'Right side too low') : tr('Справа выше', 'Right side too high'))
    }
    slider.onchange = () => {
      if (!slider.isConnected || paper.hidden || slider.valueAsNumber !== 0 || !nearby() || mark !== bag.wallChalk) return
      if (!bag.traceStrip(day, 'join')) return
      sound('knock')
      unfold()
      flap.focus()
    }
    slider.oninput()
    slider.focus()
  }
  flap.onclick = () => {
    if (!nearby()) return
    if (paper.hidden) {
      const part = bag.wallChalk.strip
      if (part !== 'joined' && part !== 'pair' && part !== flap.dataset.writerFax && !bag.traceStrip(day, note.id)) return
      paper.hidden = false
      unfold()
    } else paper.hidden = true
    label()
  }
  label()
}
