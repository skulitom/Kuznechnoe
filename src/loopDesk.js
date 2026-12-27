import { claimSymbol } from './claimDesk.js'
import { marks } from './claimPlan.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { comparisonId, fullLoop, loopBits, loopSites } from './loopIds.js'
import { comparisonFor, impressions, traced } from './loopNotes.js'
import { loopPrint, thumbprint } from './loopPrint.js'
import { carbonLabel } from './pencil.js'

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

function throughPaper(symbol, line, pair) {
  const punches = [69, 211].map((x, i) => {
    const value = pair ? tr(...pair.stamps[i]) : '7–20'
    const colour = i ? '#a63823' : '#174b7b'
    return `<g transform="translate(${x} 64) rotate(${i ? 3 : -3})" color="${colour}">
      <path d="M-33 -16h66M-33 16h66" stroke="currentColor" stroke-width="1.5"/>
      <text y="6" text-anchor="middle" fill="currentColor" font-family="monospace" font-size="17" font-weight="bold">${value}</text>
    </g>`
  }).join('')
  const ribbon = 'M140 64C97 24 77 13 51 22C10 36 13 98 57 106C104 115 174 12 221 21C270 30 267 98 222 106C192 111 169 91 140 64'
  return `<div class="traceLight">
    <svg class="tracePlate" viewBox="0 0 280 168" aria-hidden="true">
      <g fill="none">
        <path d="${ribbon}" stroke="#275375" stroke-width="14"/>
        <path d="${ribbon}" stroke="#ffeaa8" stroke-width="4" stroke-dasharray="4 5"/>
        <path d="M124 50L156 78" stroke="#fff4d3" stroke-width="20"/>
        <path d="M124 50L156 78" stroke="#275375" stroke-width="14"/>
        <path d="M124 50L156 78" stroke="#ffeaa8" stroke-width="4" stroke-dasharray="4 5"/>
        <path d="M23 145H257" stroke="#814b31" stroke-dasharray="1 3"/>
      </g>${punches}
    </svg>
    <div class="traceSignature">${symbol || '№ 7–20'}${line}</div>
  </div>`
}

function ticket(id, mask, light) {
  const read = traced(mask, id)
  const punches = loopSites.map(site => {
    const done = traced(mask, site)
    return `<div class="tracePunch" ${done ? 'data-punched' : ''}>
      <svg viewBox="0 0 160 108" aria-hidden="true" ${ink} stroke-width="4">${loopPrint(site)}</svg>
      <span>${tr(...impressions[site].name)}</span>
    </div>`
  }).join('')
  const { match, move } = register[id]
  return `<div class="traceTicket">
    <div class="traceSerial"><b>№ 7–20</b><span>${tr('КУЗНЕЧНОЕ', 'KUZNECHNOE')}</span><b>${tr('ВТ', 'TUE')}</b></div>
    ${light || `<svg class="tracePlate" aria-hidden="true" viewBox="-60 -30 280 168" ${ink} stroke-width="2">
      <path stroke-width=".8" stroke-dasharray="2 4" opacity=".45" d="M-56 54H216M80 -26V134"/>
      <path opacity=".55" d="M-52 -8V-22H-38M-52 116V130H-38M198 -22H212V-8M198 130H212V116"/>
      <g transform="${move(match)}"><g id="tracePrint">${loopPrint(id)}</g>
        ${read && id === 'station' ? '<g fill="#fff4ce" stroke="none"><circle cx="70" cy="47" r="3"/><circle cx="93" cy="47" r="3"/></g>' : ''}
      </g>
      ${read ? '' : '<use href="#tracePrint" data-offset/>'}
      ${mask === fullLoop ? thumbprint : ''}
    </svg>`}
    <div class="traceRoute">${punches}</div>
  </div>`
}

function watermark(symbol, line) {
  return {
    name: ['На просвет', 'Against the light'],
    detail: !symbol ? ['С обеих сторон один номер. Между витками проходит свет.',
      'The same number on both sides. A sliver of light between the turns.'] :
      line ? ['На сгибе моя пометка с конверта. Даже там, где дрогнул карандаш.',
        'My pencil line from the envelope is on the fold. Even the bit where my hand slipped.'] :
        ['На сгибе мой знак с конверта. Оттиск проступил с обеих сторон.',
          'My mark from the envelope is on the fold. It shows through both sides.'],
  }
}

export function loopPage(id, bag, icon, lit = false) {
  const mask = bag.loopMask
  const read = traced(mask, id)
  const pair = comparisonFor(id, bag)
  const mark = read && lit && bag.claim?.mark
  const symbol = marks.includes(mark) ? claimSymbol(icon, mark, 30) : ''
  const line = symbol && carbonLabel(bag.pencil)
  const light = read && lit && throughPaper(symbol, line, pair)
  const found = light ? pair ?? watermark(symbol, line) : impressions[id]
  const flip = light ? tr('К рисунку', 'Show print') :
    pair ? tr(...pair.action) : tr('На просвет', 'Hold to light')
  const label = read ? tr(...found.name) : tr('Двойной оттиск', 'Double exposure')
  const task = tr('Совместите два оттиска ползунком.', 'Slide until the two prints line up.')
  const done = impressions.complete
  return `<div class="traceHead"><h2>${title()}</h2><span>${count(mask)} / ${loopSites.length}</span></div>
    ${ticket(id, mask, light)}
    <section aria-live="polite">
      <h3>${label}</h3>
      ${read ? `<details><summary>${tr('Полевые записи', 'Field notes')}</summary><p>${tr(...found.detail)}</p>
        ${!light && mask === fullLoop ? `<div class="traceResult"><b>${tr(...done.name)}</b><p>${tr(...done.detail)}</p></div>` : ''}</details>
        <div class="traceActions">
          <button class="pill" data-light>${flip}</button>
          <button class="pill accent" data-file>${tr('Взять листок', 'Take slip')}</button>
        </div>`
        : `<label>${task}
          <input type="range" min="-8" max="8" value="${register[id].start}" aria-label="${task}">
        </label>
        <small role="status"></small>`}
    </section>`
}

// The view can lose focus, change day or be replaced by a different dialog
// during a drag. Check the original offer again just before committing.
export function openLoop({ id, bag, modal, icon, dialog, valid, sound, recorded, takeSlip }) {
  if (!story() || !Object.hasOwn(loopBits, id) || !valid()) return
  dialog('<article class="traceSheet"></article>', 'loopDesk')
  modal.setAttribute('aria-label', title())
  const page = modal.querySelector('.traceSheet')
  sound('rustle')
  function show(lit = false) {
    page.innerHTML = loopPage(id, bag, icon, lit)
    const file = page.querySelector('[data-file]')
    if (file) {
      file.onclick = () => {
        if (!modal.open || !modal.contains(file)) return
        if (story() && valid()) takeSlip?.()
        modal.close()
      }
      const light = page.querySelector('[data-light]')
      light.onclick = () => {
        if (!modal.open || !modal.contains(light)) return
        if (!story() || !valid()) return modal.close()
        if (!lit && comparisonFor(id, bag) && bag.learn(comparisonId(id))) recorded()
        sound('rustle')
        show(!lit)
      }
      light.focus({ preventScroll: true })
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
