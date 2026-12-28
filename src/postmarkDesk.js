import { Fish, Moon, Package, Ticket, TreePine, Zap } from 'lucide'
import { binKey } from './claimPlan.js'
import { titleOf } from './items.js'
import { tr } from './language.js'
import { readPaper } from './paperReading.js'

const marks = {
  moon: [Moon, 'Месяц', 'Moon'],
  pine: [TreePine, 'Ёлка', 'Pine'],
  fish: [Fish, 'Рыба', 'Fish'],
}

export function binNumber(bins, key) {
  const b = bins.find(bin => binKey(bin) === key)
  return b ? String(b.i + 1).padStart(3, '0') : '···'
}

function docket(receipt, express, bins, icon) {
  const label = express ? tr('Срочная', 'Express') : tr('Ночная', 'Overnight')
  return `<div class="postDocket ${express ? 'fast' : ''} ${receipt ? '' : 'absent'}">
    <b>${icon(express ? Zap : Moon, 16)}${label}</b>
    ${receipt ? `<span>${titleOf(receipt.id)}</span><strong>${binNumber(bins, receipt.source)} → ${binNumber(bins, receipt.dest)}</strong>`
      : `<span>${tr('Нет оттиска', 'No impression')}</span>`}
  </div>`
}

const stock = `<path fill-rule="evenodd" stroke-width="1.4" d="M0 6 6 0H360L366 6V219L360 225H6L0 219Z
  M18 112a10 10 0 1 0 20 0 10 10 0 1 0-20 0M328 112a10 10 0 1 0 20 0 10 10 0 1 0-20 0"/>
  <path stroke-dasharray="3 4" d="M49 0v225M317 0v225"/>
  <path opacity=".58" d="M7 8h352v209H7zM55 48h256m-256 126h256"/>
  <circle cx="28" cy="112" r="15"/><circle cx="338" cy="112" r="15"/>
  <path d="M8 112h7m26 0h6m-19-20v7m0 26v7M319 112h6m26 0h7m-20-20v7m0 26v7"/>`

const nightPlate = `<g class="bluePlate">${stock}
  <text stroke="none" fill="currentColor" x="183" y="38" font-size="26">23:59 → 06:00</text>
  <path d="M62 157h242M77 150l-7-55q-1-6 4-7h4q5-1 6 6l3 26h49q6 1 5 8l-1 5H87m-7-3h58m-49 2-5 24m47-23 6 23" stroke-width="3.2"/>
  <path d="M181 154v-45l57-19 57 19v45m-119-46 62-23 62 23M186 116h103v34H186zM238 117v33" stroke-width="2.6"/>
  <path d="M191 121h42v22h-42zM243 121h41v22h-41zM187 146h49m4 0h48"/>
  <path d="M192 144v-10h40v10m12-1v-9h39v9" stroke-dasharray="2 4"/>
  <g transform="translate(26 43) rotate(-90)"><text stroke="none" fill="currentColor" font-size="15">7–20</text></g>
  <g transform="translate(346 180) rotate(90)"><text stroke="none" fill="currentColor" font-size="15">7–20</text></g>
</g>`

// The lamp lenses sit under the same two pictograms as on the cabinet.
const pencil = `<g class="postPencil">${stock}
  <g stroke-width="2.7" transform="rotate(-2 182 115)">
    <path d="M57 57l144 2 1 105-145-2zM62 62l135 2v94l-135-1z"/>
    <circle cx="103" cy="105" r="36"/><circle cx="103" cy="105" r="31"/>
    <path d="M79 93a27 27 0 0 1 11-11" stroke-width="6"/>
    <path d="M78 105h8m33 0h8m-4-4v8m-20-30v6m9-4-2 5m10 0-4 4M84 89l19 20"/>
    <circle cx="103" cy="109" r="3"/><text stroke="none" fill="currentColor" x="103" y="127" font-size="13">A</text>
    <path d="M145 80l9-9 9 9m-15-2v5h12v-5m12-5 15 12m-17-9 5-6m-3 15 14-12m-3-3 6 6"/>
    <circle cx="154" cy="96" r="8"/><circle cx="180" cy="96" r="8"/>
    <path d="M175 112h11v36h-11zm5 21 5 14m-13 2 23-4" stroke-width="4"/>
    <path d="M219 100q-4-21 19-25 27-6 52 0 17 3 16 21l-21 3-4-11q-18-4-37 1l-3 13z"/>
    <path d="M239 104l47-2 13 40v8l-72 2v-8zm-11 40 69-2m-47-53v14m24-16v14"/>
    <ellipse cx="262" cy="123" rx="18" ry="15" stroke-width="5" stroke-dasharray="3 7.4"/>
    <circle cx="262" cy="123" r="7"/>
    <path d="M228 102q-22 15-11 47t39 17q9-6 16-3" stroke-dasharray="3 4"/>
  </g>
  <g transform="translate(178 198) rotate(-4)">
    <path d="M-48-17h96v34h-96zM-43-13h86v26h-86z"/>
    <text stroke="none" fill="currentColor" y="8" font-size="23">7–20</text>
  </g>
  <path d="M138 32h30l-3 8 22-24-3 10h42" stroke-width="3"/>
</g>`

const pencilLabel = () => tr('Счётчик с двумя лампочками напротив дискового телефона. Штамп 7–20.',
  'A meter with two lamps opposite a rotary phone. Stamped 7–20.')

export function meterSketch() {
  return `<svg class="meterSketch" tabindex="-1" viewBox="-2 -2 370 229" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="${pencilLabel()}">${pencil}</svg>`
}

export function foldedPostmark(night) {
  const label = tr('Приподнять уголок ночного штампа', 'Lift the corner of the night postmark')
  return `<button type="button" data-turn-stamp aria-label="${label} · ${titleOf(night.id)}">
    <span class="postTurn"><svg viewBox="-2 -2 370 229" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${nightPlate}</svg></span>
    <span><b>${tr('Ночной штамп', 'Night postmark')}</b><small>${titleOf(night.id)}</small></span>
  </button>`
}

function turnPostmark(root, bag, modal, valid, sound) {
  const button = root.querySelector('[data-lift-post]')
  const sheet = root.querySelector('.postTurn > svg')
  const status = root.querySelector('[role=status]')
  function turn(back) {
    root.toggleAttribute('data-post-line', back)
    button.setAttribute('aria-label', back ? tr('Вернуть лицевой стороной', 'Turn face up') : tr('Приподнять уголок', 'Lift the corner'))
    sheet.setAttribute('aria-label', back
      ? pencilLabel()
      : tr('Ночной штамп с загнутым красным уголком.', 'Night postmark with a folded red corner.'))
    sheet.innerHTML = back ? pencil : nightPlate
    readPaper('postmarks', bag, undefined, back)
    status.textContent = back ? tr('Старая подстанция · Срочная почта', 'Old substation · Express mail')
      : tr('На сгибе красная пыль.', 'Red dust in the crease.')
  }
  turn(bag.knows('post-line'))
  button.onclick = () => {
    if (!modal.open || !modal.contains(root)) return
    if (!valid()) return modal.close()
    const back = !root.hasAttribute('data-post-line')
    turn(back)
    sound('rustle')
  }
  button.focus({ preventScroll: true })
}

const carbon = () => `<g class="redPlate" color="#a53025" stroke="currentColor">${stock}
  <text stroke="none" fill="currentColor" x="183" y="204" font-size="22">7–20 · ${tr('СРОЧНО', 'EXPRESS')}</text>
  <path d="M5 185h26l-7-7m7 7-7 7m305-150h26l-7-7m7 7-7 7" stroke-width="3"/>
  <path d="M145 99q2-10 10-11l34-5 4-7h-27m-6 1 6-5h122M211 84l-14-9 14-10 12 10-12 9m-13-19h26" stroke-width="2.5"/>
  <path d="M145 96l25-4 1 30-30 3zM151 101l5-1v9l-6 1zM159 100l7-1v9l-7 1zM143 115l27-3m-25 14 5 4 13-2 3-5"/>
  <path d="M171 95l23-3m-23 11 13-2m-13 17h10m-35 18h30m-25 5h19"/>
  <path d="M199 153h24l-2-6h-20zm52 0h24l-2-6h-20z" fill="currentColor"/>
  <path d="M85 116h44l-1-25H85zM106 90v27M85 97h44m-29-8q0-13 7-6 8-7 7 6" stroke-width="2.6"/>
</g>`

function impression(symbol) {
  return `<g class="postInk">
    <path d="M88 88l-2-10q1-15 19-16 13 1 15 14l-1 12z" fill="#b24b38"/>
    <circle cx="104" cy="60" r="5" fill="#b24b38"/>
    <path d="M84 84h37m-35 5h36" stroke-width="4"/>
    <path d="M103 135v12l10 4v4H98l-1-20m22 0v12l10 4v4h-16l-1-20" fill="#244465"/>
    <circle cx="158" cy="65" r="21" fill="#ffefc4" stroke-width="3"/>
    <path d="M122 98q28-2 29-13" stroke-dasharray="3 3"/>
    <g transform="translate(145 52)" stroke="none">${symbol}</g>
    <path d="M189 112l49-16 49 16" fill="#fdf2d4"/>
    <rect x="200" y="94" width="76" height="21" rx="1" fill="#8c3028"/>
    <text x="238" y="109" font-size="15" fill="#fff2d6" stroke="none">${tr('КАССА', 'TICKETS')}</text>
    <path d="M218 134a6 6 0 1 0-12 0m63 0a6 6 0 1 0-12 0" stroke-width="2.5"/>
  </g>`
}

// Only the registered result can show the third layer, including the owner's mark.
export function postmarkPrint(kind, symbol) {
  if (kind === 'matched') return nightPlate + carbon() + impression(symbol)
  // The small copy in the folder has the same turned corner as the one
  // under the lid. Flatten it to compare the two impressions.
  if (kind === 'night') return nightPlate + `<path fill="#e1ece7" stroke="none" d="M298 227l70-70v70Z"/>
    <path stroke="#923b2e" fill="#edcbb0" d="M300 225v-65h66Z"/>
    <path stroke="#b24c39" stroke-width="4" d="M308 202v-34h34"/>`
  if (kind === 'express') return carbon()
  return pencil
}

function headline(bag) {
  if (bag.bay) return tr('Багажу выдали отдельное место.', 'The luggage got a seat of its own.')
  return tr('Моя посылка едет сидя. А я?', 'My parcel gets a seat. What about me?')
}

export function openPostmarks({ bag, icon, modal, dialog, sound, valid, bins, onMatch }) {
  const { night, express } = bag.postmarks
  if (!valid() || !night && !express) return
  const [mark, ru, en] = marks[bag.claim?.mark] ?? [Package, 'Посылка', 'Parcel']
  const pair = !!(night && express)
  const heading = tr('Штемпели', 'Postmarks')
  const caption = tr('Посылка в шапке на стуле у двух железнодорожных касс. Моя метка',
    'A parcel in a hat sits by twin railway ticket windows. My mark') + ' · ' + tr(ru, en)
  const description = pair ? tr('Синяя и красная бумага. По два прокола на каждой.',
    'Blue and red paper. Two punches on each sheet.') : tr('Два прокола на бумаге.', 'Two holes punched in the paper.')
  const label = tr('Сдвиг красной копирки', 'Red carbon position')
  dialog(`<section data-postmarks>
    <h2>${icon(Ticket, 22)}${heading}</h2>
    ${docket(night, false, bins, icon)}${docket(express, true, bins, icon)}
    <div class="postLight">
      ${!express ? `<div class="postTurn">
        <svg viewBox="-2 -2 370 229" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" role="img"></svg>
        <button type="button" data-lift-post></button>
      </div>` : `<svg viewBox="0 0 600 251" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="${description}">
        <g transform="translate(117 13)">
          ${night ? nightPlate : ''}
          ${carbon()}
          ${pair ? impression(icon(mark, 26)) : ''}
        </g>
      </svg>`}
      ${pair ? `<input type="range" min="-10" max="10" value="9" aria-label="${label}">` : ''}
    </div>
    <p role="status">${!night ? tr('У проколов синие волокна.', 'Blue fibres around the holes.') : ''}</p>
    <button data-fold>${tr('Убрать', 'Put away')}</button>
  </section>`, 'collection')
  modal.setAttribute('aria-label', heading)
  const root = modal.querySelector('[data-postmarks]')
  const art = root.querySelector('.postLight > svg')
  const range = root.querySelector('input')
  const status = root.querySelector('[role=status]')
  const fold = root.querySelector('[data-fold]')
  fold.onclick = () => modal.close()
  sound('rustle')
  if (!express) return turnPostmark(root, bag, modal, valid, sound)
  readPaper('postmarks', bag)
  if (!pair) return fold.focus({ preventScroll: true })
  function reveal() {
    root.setAttribute('data-aligned', '')
    art.setAttribute('aria-label', caption)
    range.hidden = true
    status.textContent = headline(bag)
    fold.focus({ preventScroll: true })
  }
  if (bag.matched) return reveal()
  let locked = false
  function slide(value) {
    if (locked || !modal.open || !modal.contains(root)) return
    if (!valid()) return modal.close()
    range.value = value
    const offset = range.valueAsNumber
    if (!offset) {
      locked = true
      if (onMatch()) {
        sound('clunk')
        return reveal()
      }
      locked = false
      status.textContent = tr('Копирку заело. Попробуй ещё раз.', 'The carbon jammed. Try again.')
      return slide(2)
    }
    const direction = offset > 0 ? tr('вправо', 'right') : tr('влево', 'left')
    range.setAttribute('aria-valuetext', Math.abs(offset) + ' ' + direction)
    root.style.setProperty('--post-slide', (offset * 11) + 'px')
  }
  slide(range.value)
  range.oninput = () => slide(range.value)
  range.focus({ preventScroll: true })
  let drag
  art.onpointerdown = e => {
    if (locked || e.button !== 0 || drag) return
    art.setPointerCapture(e.pointerId)
    const box = art.getBoundingClientRect()
    drag = { id: e.pointerId, first: e.clientX, step: box.width * 11 / 600, start: range.valueAsNumber }
    sound('rustle')
  }
  art.onpointermove = e => {
    if (drag?.id !== e.pointerId) return
    const delta = (e.clientX - drag.first) / drag.step
    if (Math.abs(delta) >= .5) drag.moved = true
    const value = Math.round(drag.start + delta)
    // Catch a registration hole even when a fast swipe skips a frame.
    slide(value * drag.start < 0 ? 0 : value)
  }
  art.onpointerup = e => {
    if (drag?.id !== e.pointerId || drag.moved) return
    const offset = range.valueAsNumber
    slide(offset - Math.sign(offset) * Math.min(3, Math.abs(offset)))
  }
  art.onlostpointercapture = () => { drag = null }
}
