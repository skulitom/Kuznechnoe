import { story } from './gameMode.js'
import { tr } from './language.js'
import { fullLoop, loopBits, loopSites } from './loopIds.js'
import { impressions, traced } from './loopNotes.js'
import { loopPrint } from './loopPrint.js'

const register = {
  echo:    { start: -7, match:  2, move: n => `translate(${n * 6} 0)` },
  station: { start:  6, match: -4, move: n => `translate(${n * 6} 0)` },
  scales:  { start: -5, match:  4, move: n => `translate(0 ${n * 3})` },
  fold:    { start:  7, match: -2, move: n => `rotate(${n * 4} 80 54)` },
}

const title = () => tr('Синий след', 'Carbon trace')
const count = mask => loopSites.filter(id => traced(mask, id)).length
const ink = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"'
export function traceLabel(id, mask) {
  if (traced(mask, id)) return tr('Рассмотреть оттиск', 'Read the impression')
  return id === 'echo' ? tr('Развернуть петлю', 'Unfold the loop') : tr('Рассмотреть синий след', 'Inspect the blue trace')
}

function ticket(id, mask) {
  const read = traced(mask, id)
  const marks = loopSites.map(site => {
    const done = traced(mask, site)
    return `<div class="tracePunch" ${done ? 'data-punched' : ''}>
      <svg viewBox="0 0 160 108" aria-hidden="true" ${ink} stroke-width="4">${loopPrint(site)}</svg>
      <span>${tr(...impressions[site].name)}</span>
    </div>`
  }).join('')
  const { match, move } = register[id]
  return `<div class="traceTicket">
    <div class="traceSerial"><b>№ 7–20</b><span>${tr('КУЗНЕЧНОЕ', 'KUZNECHNOE')}</span><b>${tr('ВТ', 'TUE')}</b></div>
    <svg class="tracePlate" aria-hidden="true" viewBox="-60 -30 280 168" ${ink} stroke-width="2">
      <path stroke-width=".8" stroke-dasharray="2 4" opacity=".45" d="M-56 54H216M80 -26V134"/>
      <path opacity=".55" d="M-52 -8V-22H-38M-52 116V130H-38M198 -22H212V-8M198 130H212V116"/>
      <g transform="${move(match)}"><g id="tracePrint">${loopPrint(id)}</g></g>
      ${read ? '' : '<use href="#tracePrint" data-offset/>'}
    </svg>
    <div class="traceRoute">${marks}</div>
  </div>`
}

export function loopPage(id, mask) {
  const read = traced(mask, id)
  const found = impressions[id]
  const label = read ? tr(...found.name) : tr('Двойной оттиск', 'Double exposure')
  const task = tr('Совместите два оттиска ползунком.', 'Slide until the two prints line up.')
  const done = impressions.complete
  return `<div class="traceHead"><h2>${title()}</h2><span>${count(mask)} / ${loopSites.length}</span></div>
    ${ticket(id, mask)}
    <section aria-live="polite">
      <h3>${label}</h3>
      ${read ? `<p>${tr(...found.detail)}</p>
        ${mask === fullLoop ? `<div class="traceResult"><b>${tr(...done.name)}</b><p>${tr(...done.detail)}</p></div>` : ''}
        <button class="pill accent" data-file>${tr('Сложить листок', 'Fold the slip')}</button>`
        : `<label>${task}
          <input type="range" min="-8" max="8" value="${register[id].start}" aria-label="${task}">
        </label>
        <small role="status"></small>`}
    </section>`
}

// The view can lose focus, change day or be replaced by a different dialog
// during a drag. Check the original offer again just before committing.
export function openLoop({ id, bag, modal, dialog, valid, sound, recorded }) {
  if (!story() || !Object.hasOwn(loopBits, id) || !valid()) return
  dialog('<article class="traceSheet"></article>', 'loopDesk')
  modal.setAttribute('aria-label', title())
  const page = modal.querySelector('.traceSheet')
  sound('rustle')
  function show() {
    page.innerHTML = loopPage(id, bag.loopMask)
    const file = page.querySelector('[data-file]')
    if (file) {
      file.onclick = () => modal.close()
      file.focus({ preventScroll: true })
      return
    }
    const control = page.querySelector('input')
    const offset = page.querySelector('[data-offset]')
    const status = page.querySelector('[role=status]')
    const { match, move } = register[id]
    function shift() {
      const delta = match - Number(control.value)
      offset.setAttribute('transform', move(Number(control.value)))
      control.setAttribute('aria-valuetext', delta > 0 ? tr('Сдвиньте вправо', 'Slide right') :
        delta < 0 ? tr('Сдвиньте влево', 'Slide left') : tr('Совпало', 'Aligned'))
      return delta
    }
    control.oninput = () => {
      if (!modal.open || !modal.contains(control) || shift() !== 0) return
      if (!story() || !valid()) return modal.close()
      if (!bag.traceLoop(id)) {
        status.textContent = tr('Не удалось записать. Попробуйте ещё раз.', 'Couldn’t save. Try again.')
        control.value = register[id].start
        shift()
        return
      }
      recorded()
      sound('clunk')
      show()
    }
    shift()
    control.focus({ preventScroll: true })
  }
  show()
}
