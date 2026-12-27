import { tr } from './language.js'
import { benchFare } from './questTracker.js'
import { benchLanding } from './returnVisit.js'

// The two jaws leave the same bites in the edge of the passenger stub.
const drawing = (left, right) => `<svg viewBox="0 0 320 84" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" role="img"
    aria-label="${tr('От бака через пустой стул к весам на карьере', 'From a bin, via an empty chair, to the quarry scales')}">
  <path stroke-dasharray="4 4" d="M72 45h58m55 0h52"/>
  <path d="M124 40l7 5-7 5m107-10 7 5-7 5"/>
  <g transform="translate(12 21) rotate(-4 25 25)">
    <path fill="#b5c8af" d="M5 15h47l-5 37H11z"/>
    <path fill="#76978b" d="M5 15 1 3l43-3 8 15-10-6-37 6Z"/>
    <path d="M6 15h46M16 23l3 23m22-23-2 23M13 52v3h5v-3m20 0v3h5v-3"/>
    <path fill="#fff1d0" d="M20 11h16v12H20zM20 12l8 6 8-6"/>
    <path stroke="#ae432a" d="M39 12q22-22 19 2l-8 0"/>
  </g>
  <g transform="translate(138 10) rotate(6 18 29)">
    <path fill="#deb375" d="M8 35 9 7l22-3-1 27-22 4Zm0 0 22-4 11 6-20 6Z"/>
    <path d="M8 35 6 57m24-26-1 20m12-14v19m-20-13-1 20M10 23l20-4M8 12l22-4"/>
    <path stroke="#ad422a" d="M1 59h14m-6 7h23M34 59h11M12 29l11-9"/>
  </g>
  <g transform="translate(245 12)">
    <path d="M0 64h71M9 61h52m-45-4h30" stroke-dasharray="2 4"/>
    <path fill="#93afa7" d="M8 28h50v31H8z"/>
    <path fill="#fff2d2" d="M13 33h40v15H13z"/>
    <path fill="#6e7b7b" d="M16 27V19${left ? 'l6-4-6-4' : 'V11'}V7L22 3h21l6 4v3${right ? 'l-6 4 6 4-6 4 6 4' : 'v16'}v1Z"/>
    <path fill="#51799b" d="M5 9h8v16H5z"/><path fill="#b74e32" d="M52 9h8v16h-8z"/>
    <path d="M1 26h64M18 40h30m-6 12h10m-38 0h4"/>
  </g>
</svg>`

const title = () => tr('Возврат отправителю', 'Return to sender')
const trip = () => tr('Бак → Весовая', 'Bin → Quarry scales')
const tear = () => tr('Оторвать талон', 'Tear off ticket')
export const ticketLabel = () => tr('Прочитать обратный талон', 'Read return ticket')

export function ticketFax(bag, mark, mass, left, right) {
  const held = bag.benchTicket === 'held'
  return `<div class="pitPlate">${tr('Ровное · Весовая', 'Rovnoye · Weighbridge')} · 7–20</div>
    <h2>${title()}</h2>
    <div class="freightFax">
      <div class="freightRow"><span>23:59 · ${tr('Проба', 'Sample')} ${mark}</span><b>${mass}</b></div>
      <div class="freightRow"><span>06:00 · ${tr('Свидетели', 'Witnesses')}</span><b>0 / 1</b></div>
      ${drawing(left, right)}
      <span>${tr('Весы требуют свидетеля. Показания весов в расчёт не принимаются.',
        'The scales demand a witness. The scales’ own testimony has been ruled inadmissible.')}</span>
    </div>
    ${held ? `<div class="tornFare" role="status">${tr('Талон в «Целях». Посадка у любого работающего бака.',
      'Ticket filed under Objectives. Board at any active bin.')}</div>`
      : `<button type="button" data-tear-ticket>
        <span><b>${trip()}</b><small>${tr('Один пассажир · Без оплаты', 'One passenger · No fare')}</small></span>
        <strong>${tear()}</strong></button>`}`
}

export function boardingStub() {
  return `<button type="button" data-board-bench>
      <span><b>${trip()}</b><small>7–20 · ${tr('Одна поездка', 'One ride')}</small></span>
      <strong>${tr('Ехать', 'Board')}</strong></button>
    <small role="status" data-board-status></small>`
}

// Validate the landing, including other passengers, before cancelling the stub.
export function boardBench(s, bag, player, others, blocked) {
  if (s.mode !== 'walk' || !s.overnight?.gear || benchFare(s.discoveries, bag) !== 'held') return
  if (blocked) return { error: blocked }
  const at = benchLanding(player, others)
  if (!at) return { error: tr('На весовой тесно. Талон пока у тебя.', 'No room by the scales. You still have your ticket.') }
  if (!bag.changeTicket('used', true)) return { error: tr('Бак не смог пробить талон. Попробуй ещё раз.',
    'The bin couldn’t punch your ticket. Try again.') }
  return { at }
}
