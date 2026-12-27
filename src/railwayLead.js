import { claimSymbol } from './claimDesk.js'
import { boxStamp } from './freightLabel.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { depot, planCoordinates } from './plazas.js'
import { railApproach } from './railwayPath.js'
import { datum, deck, nameBoards, railLocal, railPoint } from './stationPlan.js'
import { slideTicket, ticketSlide } from './ticketSlide.js'
import { booths, hallLevel, inTicketOffice } from './ticketPlan.js'

export const ticketTrays = [0, 1].map(i => {
  const u = booths.left + (i + .5) * booths.width, w = booths.front + .13
  const c = Math.cos(depot.angle), s = Math.sin(depot.angle)
  return { tray: true, x: depot.x + c * u - s * w, z: depot.z + s * u + c * w, y: hallLevel + 1.06 }
})
const boards = nameBoards.map(u => {
  const [x, z] = railPoint(u, -2.45)
  return { x, z, y: datum + deck + 2.6 }
})
const distance = (s, p) => Math.hypot(s.x - p.x, s.z - p.z)
const active = (bag, s) => story() && bag?.neural && (bag.issued || s?.overnight?.gear)
const points = [...ticketTrays, ...boards]

function near(s, bag, at) {
  if (!at || !active(bag, s) || s.mode !== 'walk' || s.ride || s.jump || s.seat || s.target ||
      bag.railway === 3 && (!bag.matched || bag.bay)) return false
  if (at.tray) return ticketTrays.includes(at) && distance(s, at) < 2.65 && inTicketOffice(s.x, s.z) &&
    planCoordinates(depot, s.x, s.z)[1] > booths.front
  if (bag.railway !== 1 || !boards.includes(at) || distance(s, at) > 3.65) return false
  const [, w] = railLocal(s.x, s.z)
  return w >= -2.52 && w < 1.9
}

export function railwayTarget(s, bag, walkEye, offBy) {
  if (!active(bag, s) || Math.abs(s.x - depot.x) > 39 || Math.abs(s.z - depot.z) > 55) return
  let best
  for (const at of points) {
    if (!near(s, bag, at) || Math.abs(walkEye() - at.y) > 1.88) continue
    const off = offBy(at)
    if (off < .72 && (!best || off < best.off)) best = { kind: 'railway', what: at, at, off }
  }
  if (best) {
    best.off = Math.max(0, best.off - .34)
    return best
  }
}

export function railwayLabel(what, bag) {
  if (!what.tray) return tr('Поднять билет к вывеске', 'Hold ticket up to sign')
  if (bag.railway === 3) return tr('Забрать багажную бирку', 'Collect luggage tag')
  if (bag.railway === 2) return tr('Пробить обратный билет', 'Punch the return ticket')
  return tr('Билет в лотке', 'Ticket in the tray')
}

const sign = 'КУЗНЕЧНОЕ'
export const holes = [0, 4, 5]
const visible = holes.map(i => sign[i])
const answer = [...visible].reverse().join('')
const outline = () => {
  const slots = holes.map(i => i + 1).join(', ')
  const label = tr('Вывеска на двух столбах у красной электрички. Девять клеток. Отверстия в клетках ',
    'A sign on two posts beside a red train. Nine spaces. Holes in spaces ') + slots
  return `<svg class="railSketch" viewBox="0 0 340 82" role="img" aria-label="${label}" fill="none"
    stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M5 72l326-2M21 76l193-1m14 1h95M43 49l-1 22m116-22l1 22"/>
    <path d="M8 9l185 1v42L8 51zM11 12l179 1v36L11 48z"/>
    ${[...sign].map((_, i) => `<path d="M${10 + i * 20} 13v35" opacity=".47"/>`).join('')}
    ${holes.map(i => `<circle cx="${20 + i * 20}" cy="31" r="8"/>`).join('')}
    <g stroke="#91372b">
      <path d="M210 65l3-31 7-8 18-1 11 5 76-7 1 38-76 6zM249 31l1 35M214 48l34 2 76-7m-113 9 39 3 74-7"/>
      <path d="M216 46l1-11 11 1v11zm16 1V36h12l1 12zM255 46V35l11-1v11zm16-1V34l11-1v11zm16-1V32l11-1v11zm17-2V31l14-1v11z"/>
      <path d="M261 28l17-11-10-8h24m-16 17 11-10-8-7M220 66l3 4h8l3-3m23 0 5 3h7l4-5m28-1 4 5h8l4-6"/>
    </g>
    <path d="M219 58h4m14 0h4m-13-27h6" stroke-width="3"/>
  </svg>`
}
const overlay = () => `<div class="railOverlay" role="img" aria-label="${tr('В отверстиях слева направо ', 'Through the holes from the left ')}${visible.join(', ')}">${[...sign].map((letter, i) =>
  holes.includes(i) ? `<b>${letter}</b>` : `<span aria-hidden="true">${letter}</span>`).join('')}</div>`
const direction = () => `<span class="railReturn" role="img" aria-label="${tr('Обратно. Стрелка влево.', 'Return. Arrow pointing left.')}">← ${tr('Обратно', 'Return')}</span>`
const passName = () => tr('Бессрочный проездной', 'Lifetime rail pass')
const file = () => tr('В раздел «Цели»', 'File under Objectives')
const sketch = ['Кто-то нарисовал вывеску на платформе у красной электрички. Три дырки прямо на месте букв.',
  'Someone sketched the platform sign beside the red train. Three holes where the letters should be.']
const imprint = ['На обороте проступил штамп той же кассы. Стрелка указывает влево.',
  'The same ticket window stamped the back. The arrow points left.']

export function railwayTask(bag, s) {
  if (!active(bag, s)) return null
  if (bag.railway === 1) return {
    text: ['Найти вывеску с рисунка', 'Find the sign in the sketch'],
    detail: sketch,
  }
  if (bag.railway === 2) return {
    text: ['Вернуться в кассу', 'Return to the ticket window'],
    detail: imprint,
  }
  if (bag.matched && !bag.bay) return {
    text: ['Показать оттиск в кассе', 'Show the print at the station'],
    detail: ['На совмещённых штампах видна касса с двумя окошками. Рядом на стуле моя посылка.',
      'The two marks make a picture of a ticket office. Two windows. My parcel has a seat.'],
  }
  return null
}

export function railwayNote(s, bag, bearingTo) {
  if (!s.watch || !active(bag, s) || !bag.railway && !bag.matched) return ''
  const approach = () => {
    const { title, at } = railApproach(s, bag.railway, ticketTrays, boards)
    return bearingTo ? title + ' · ' + bearingTo(at, true) : title
  }
  if (bag.railway === 3) {
    const ride = (id, name) => `<button type="button" data-return="${id}" ${s.mode === 'walk' ? '' : 'disabled'}>${name}</button>`
    return `<section class="dayRides"><h3>${passName()}</h3>
      <div>${ride('station', tr('На станцию', 'To the station'))}${ride('home', tr('К подъезду', 'To your doorstep'))}</div>
      ${bag.matched && !bag.bay ? `<small>${approach()}</small>` : ''}
      ${bag.bay ? `<small>${tr('Багажная бирка · +1 место в баке', 'Luggage tag · +1 bin slot')}</small>` : ''}
      ${bag.bay && bag.pack && !bag.luggageUsed && bag.luggage?.length && s.mode === 'walk'
        ? `<button type="button" data-examine="backpack">${tr('Звенит бирка на рюкзаке', 'The tag on your backpack is ringing')}</button>` : ''}
      <small role="status">${tr('Мгновенный проезд без карты. Выйди на улицу, отдохни и освободи руки.',
        'Instant travel without a map. Stand outside, rested and empty-handed.')}</small></section>`
  }
  return `<section class="daySaves"><h3>${approach()}</h3>
    ${bag.railway === 1 ? outline() : bag.railway === 2 ? overlay() + direction() : tr(...railwayTask(bag, s).detail)}</section>`
}

const blank = () => tr('Сквозь дырки виден ещё один билет.', 'There’s a second ticket under this one.')

function punchPress(caption) {
  const row = [...sign].map((letter, i) => {
    if (!holes.includes(i)) return `<span aria-hidden="true">${letter}</span>`
    const label = tr('Пробить ', 'Punch ') + letter + tr(', окошко ', ', window ') + (i + 1)
    return `<button type="button" data-punch="${letter}" aria-label="${label}" aria-disabled="false"><b>${letter}</b></button>`
  }).join('')
  return `<h2>${tr('Кассовый компостер', 'Ticket punch')}</h2>
    <div class="railPress">
      <div class="railTicket">
        <div class="railDate">${caption}</div>
        <div class="railDies" role="group" aria-label="${tr('Отверстия в билете', 'Holes in the ticket')}">${row}</div>
        ${direction()}
      </div>
      <div class="railCatch" role="status" aria-live="polite" aria-atomic="true">
        <span data-feed>${blank()}</span>${holes.map(() => '<i></i>').join('')}
      </div>
    </div>
    <button type="button" class="pill" data-clear>${tr('Новый бланк', 'New blank')}</button>`
}

function ticket(bag, icon, puzzle) {
  const stage = bag.railway
  const date = stage === 1 ? tr('Туда · Вт 23:59', 'Outbound · Tue 23:59') : tr('Обратно · Вт 06:00', 'Return · Tue 06:00')
  const caption = tr('Кузнечное', 'Kuznechnoe') + ' · ' + date
  if (puzzle) return punchPress(caption)
  const title = stage === 3 ? passName() : stage === 1 ? tr('Билет в лотке', 'Ticket in the tray') : tr('На просвет', 'Against the light')
  const line = stage === 1 ? tr('Багаж — 1. Пассажир утерян.', 'Bags 1 · Passenger missing.')
    : stage === 3 ? tr('Кузнечное ⇄ Ваш подъезд', 'Kuznechnoe ⇄ Your doorstep')
    : direction()
  const detail = stage === 1 ? tr(...sketch) : stage === 3
    ? tr('Багаж опознал вас. Проездной в разделе «Цели». Карта не нужна.',
      'Your luggage has identified you. Find your pass under Objectives. No map required.')
    : tr(...imprint)
  const stamp = bag.matched && bag.claim?.mark && icon
    ? `<span class="railMark" role="img" aria-label="${tr('Мой штамп с посылки', 'My parcel stamp')}">${claimSymbol(icon, bag.claim.mark, 20)}</span>` : ''
  const clink = stage === 3 && bag.matched ? tr(' Под проездным звякнула бирка.', ' A tag clinked under the pass.') : ''
  return `<h2>${title}</h2>
    <div class="railTicket"><div class="railDate">${stamp}${caption}</div>
      ${stage === 1 ? outline() : stage === 2 ? overlay() : ''}
      <strong>${line}</strong>
    </div>
    <p>${detail}${clink}</p>
    <button type="button" class="pill accent" data-file>${file()}</button>`
}

function baggage(bag, icon) {
  const mark = bag.claim?.mark
  const title = tr('Камера хранения', 'Left luggage')
  const tag = `<span class="railBrass" aria-hidden="true"><i></i>${mark ? claimSymbol(icon, mark, 36) : '№'}<b>7–20</b></span>`
  return `<h2>${title}</h2><div class="railTicket">
    <div class="railDate">${tr('Кузнечное · Вт 05:59', 'Kuznechnoe · Tue 05:59')}</div>
    <strong>${tr('Пассажир · 1 место ручной клади', 'Passenger · 1 piece of hand luggage')}</strong>
    <div class="railSlot" ${bag.bay ? 'data-issued' : ''}>
      ${bag.bay ? tag + boxStamp() : `<button type="button" data-tag aria-label="${tr('Потянуть за бирку', 'Pull the tag')}">${tag}</button>`}
    </div></div>
    ${bag.bay ? `<p>${tr('В каждом баке ещё одно место. Ночная почта возвращает коробку. А на лямке рюкзака появилась эта же бирка.',
      'You have one more slot at every bin. The night post returns the box. There’s a matching tag on your backpack strap.')}</p>
      <button type="button" class="pill accent" data-file>${file()}</button>`
    : `<p role="status">${tr('Владелец багажа · посылка', 'Owner of luggage · parcel')}</p>`}`
}

export function openRailway({ s, bag, what, modal, dialog, blocked, sound, icon }) {
  if (blocked?.() || !near(s, bag, what)) return
  const failed = () => tr('Не удалось записать. Попробуй ещё раз.', 'Couldn’t save. Please try again.')
  const tag = bag.railway === 3
  if (!bag.railway && !bag.railwayStep(1, s.overnight?.gear)) {
    dialog(`<p role="status">${failed()}</p>`, 'railwayLead')
    return
  }
  sound?.('rustle')
  const puzzle = what.tray && bag.railway === 2
  function show() {
    const body = !what.tray && bag.railway === 1 ? ticketSlide(sign, holes)
      : tag ? baggage(bag, icon) : ticket(bag, icon, puzzle && bag.railway === 2)
    dialog(`<section class="railPage">${body}</section>`, 'railwayLead')
    const page = modal.querySelector('.railPage')
    modal.setAttribute('aria-label', page.querySelector('h2').textContent)
    return page
  }
  const page = show()
  const fileAway = node => { node.querySelector('[data-file]').onclick = () => modal.close() }
  if (!what.tray) {
    fileAway(page)
    const valid = strip => modal.open && modal.contains(strip) && !blocked?.() && near(s, bag, what)
    return slideTicket(page, holes, valid, () => {
      if (!bag.railwayStep(2, s.overnight?.gear)) {
        page.querySelector('[role=status]').textContent = failed()
        return false
      }
      sound?.('clink')
      const printed = show()
      fileAway(printed)
      printed.querySelector('[data-file]').focus({ preventScroll: true })
      return true
    })
  }
  if (tag) {
    const pull = page.querySelector('[data-tag]')
    pull.focus({ preventScroll: true })
    pull.onclick = () => {
      if (!modal.open || !modal.contains(pull) || blocked?.() || !near(s, bag, what)) return modal.close()
      if (!bag.claimBay()) {
        page.querySelector('[role=status]').textContent = failed()
        return
      }
      sound?.('clunk')
      const issued = show()
      fileAway(issued)
      issued.querySelector('[data-file]').focus({ preventScroll: true })
    }
    return
  }
  if (!puzzle) return fileAway(page)
  const buttons = [...page.querySelectorAll('[data-punch]')]
  const discs = page.querySelectorAll('.railCatch i'), feed = page.querySelector('[data-feed]')
  let stamps = ''
  function newBlank(message) {
    stamps = ''
    for (const button of buttons) button.setAttribute('aria-disabled', 'false')
    for (const disc of discs) disc.textContent = ''
    feed.textContent = message
    sound?.('rustle')
  }
  page.onkeydown = e => {
    const index = buttons.indexOf(e.target)
    if (index < 0 || e.altKey || e.metaKey || e.ctrlKey) return
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!step) return
    e.preventDefault()
    buttons[index + step]?.focus()
  }
  page.onclick = e => {
    const button = e.target.closest('button')
    if (!button || !modal.open || blocked?.() || !modal.contains(button) || !page.contains(button)) return
    if (bag.railway !== 2 || !near(s, bag, what)) return modal.close()
    if ('clear' in button.dataset) return newBlank(blank())
    if (!buttons.includes(button) || stamps.includes(button.dataset.punch)) return
    sound?.('clink')
    button.setAttribute('aria-disabled', 'true')
    feed.textContent = ''
    discs[stamps.length].textContent = button.dataset.punch
    stamps += button.dataset.punch
    if (stamps.length < holes.length) return
    if (stamps !== answer)
      return newBlank(tr('Чужой багаж. Компостер съел улики.', 'Wrong luggage. The punch ate the evidence.'))
    if (!bag.railwayStep(3, s.overnight?.gear)) return newBlank(failed())
    sound?.('clunk')
    const issued = show()
    fileAway(issued)
    issued.querySelector('[data-file]').focus({ preventScroll: true })
  }
}
