import { tr } from './language.js'
import { money } from './money.js'
import { stampPrice } from './pocket.js'
import { clues, knowsRecorder, knowsRoute } from './questTracker.js'
import { topOf, tops } from './summitPlan.js'
import { surveyPoint } from './surveyPlan.js'

// Keep the same punch positions even if the signatures were made in a different order.
const punches = bag => {
  const stops = bag.stamped
  return '<span class="punchRow" aria-hidden="true">' + tops.map(({ id }, i) =>
    '<i' + (stops.includes(id) ? ' class="punched"' : '') + '>' + (i + 1) + '</i>').join('') + '</span>'
}

const seat = `<svg width="47" height="45" viewBox="0 0 52 50" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">
  <g stroke-width="2.3">
    <path d="m11 26 21 3 10-5-19-3zM11 26 8 7l12-4 3 18m-11 6-2 14m22-11 2 16m7-22 3 14M22 23l-1 12"/>
    <path d="M9 12 21 8M15 21l-1-10M11 26v3l21 4 10-5v-4"/>
  </g><path d="M4 45h15m18-3h11M5 19h20m-17 3h11" stroke-dasharray="3 2"/>
</svg>`

function slip(title, line, body, foot, copy = false) {
  return `<section class="routeSlip${copy ? ' carbon' : ''}">
    <div class="slipHead"><span>${tr('Ровное', 'Rovnoye')} · ${title}</span><b>№ 7–20</b></div>
    <div class="slipInk"><div><strong>${line}</strong><p>${body}</p></div><span class="seatSeal">${seat}</span></div>
    ${foot ? '<div class="slipFoot">' + foot + '</div>' : ''}
  </section>`
}

const freight = () => tr('Ночная смена', 'Night shift')
const sketch = () => `<svg viewBox="0 0 142 28" width="142" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
  <path d="M3 5h22v14H3zM6 19v7m16-7v7M3 5l3-3h16l3 3M17 10h5m-5 3h5"/>
  <circle cx="10" cy="12" r="4"/><path d="m10 9 1 3-2 2m20-1h86m-5-4 5 4-5 4M119 22l3-5h15l3 5zM122 17l3-5h9l3 5zM125 12l2-5h5l2 5z"/>
  <g stroke="none" fill="currentColor" font-size="9.8" font-weight="bold" font-family="monospace" text-anchor="middle"><text x="72" y="10">247 ${tr('м', 'm')} · 096°</text></g>
</svg>`

function receipt(bearingTo, bits) {
  const recorder = knowsRecorder(bits)
  const at = recorder ? topOf('cliff') : surveyPoint
  const place = recorder ? tr('Обрыв', 'Cliff') : tr('Самописец', 'Recorder')
  return slip(freight(), tr('Посылок — 1. Пассажиров — 1.', 'Parcels 1 · Passengers 1'),
    tr('Вместо подписи четыре вмятины. Второй экземпляр в жестянке к востоку от самописца на карьере.',
      'Four dents where the signature should be. Carbon copy in a tin east of the quarry recorder.'),
    sketch() + (bearingTo ? `<span>${place}<br>${bearingTo(at)}</span>` : ''))
}

function copy() {
  return slip(tr('Копия', 'Carbon copy'), tr('За стул не расписывайся. Всю дорогу на мне сидел.', 'Don’t sign for the chair. It sat on me all the way up.'),
    tr('Распишись за себя в тетради на вершине. Забери ночную посылку из другого бака. По квитанции в баке пробьют билет до любой твоей подписи.',
      'Sign your own name in a summit book. Collect an overnight parcel at a different bin. With the receipt, any bin can issue a ticket to a place you signed.'),
    tr('Срочная почта ходит без пассажиров.', 'Express freight carries no passengers.'), true)
}

function pass(bag) {
  const n = bag.stamped.length
  const title = tr('Горный проездной', 'Summit pass')
  const line = tr('Остановки', 'Stops') + ' · ' + n + ' / ' + tops.length
  const body = !n ? tr('Распишись в тетради на вершине. Оплати штамп в любом баке. Карта запомнит остановку навсегда.',
    'Sign a summit notebook. Pay for a stamp at any bin. The map keeps that stop for good.')
    : n === tops.length ? tr('За рейс перевезено 12 вершин. Пассажир всё время стоял на месте.',
      'Twelve summits transported. The passenger never moved.')
    : n >= 9 ? tr('По просьбе пассажира следующая остановка — среда. По вторникам её проезжаем.',
      'By request, our next stop is Wednesday. This service runs straight through on Tuesdays.')
    : n >= 6 ? tr('С карьера звонят. У них гора пропала. У тебя под сиденьем нет?',
      'The quarry called. They’re missing a hill. Could you check under your seat?')
    : n >= 3 ? tr('Кондуктор попросил гранит предъявить билет. Гранит предъявил.',
      'The conductor asked the granite for its ticket. It had one.')
    : tr('Надень карту и выбери вершину. Билет на один вторник. Срок действия бессрочный.',
      'Equip the map and choose a summit. Valid for one Tuesday. Expires never.')
  return slip(title, line, body, punches(bag))
}

export function routeRecord(s, bag, bearingTo) {
  const bits = s.discoveries
  if (!s.watch || !bag.neural) return ''
  if (knowsRoute(bits)) return pass(bag)
  if (bits & clues.receipt) return receipt(bearingTo, bits)
  if (bits & clues.copy) return copy()
  return ''
}

export function notebookInsert(open) {
  return `<button type="button" data-carbon aria-expanded="${open}" aria-controls="carbonLeaf">
      <span>7–20</span>${open ? tr('Сложить листок', 'Fold the slip') : tr('Развернуть листок', 'Unfold the slip')}
    </button>
    <div id="carbonLeaf" ${open ? '' : 'hidden'}>${copy()}</div>`
}

export function receiptPanel(bits) {
  return `<div class="collectionPanel slipPrinter"><h2>${tr('На дне посылки', 'Under the parcel')}</h2>
    ${receipt(null, bits)}
    <p>${knowsRoute(bits) ? tr('Номер совпал. Открыт горный маршрут.', 'Matching numbers. Summit line open.')
      : tr('Квитанция в разделе «Цели».', 'Receipt filed under Objectives.')}</p>
    <button class="pill accent" data-file-slip>${tr('Убрать квитанцию', 'Put receipt away')}</button></div>`
}

export function stampDesk(s, bag, paid) {
  if (!bag.neural || !knowsRoute(s.discoveries)) return ''
  const stamped = bag.stamped, available = bag.signedTops.filter(id => id === paid || !stamped.includes(id))
  const message = !bag.signed.size
    ? tr('Распишись в тетради на любой вершине. Здесь пробьют билет до твоей подписи.',
      'Sign any summit notebook to add your stop here.')
    : bag.signed.size === stamped.length ? tr('Все твои остановки на карте.', 'All your signed stops are on the map.')
    : tr('Один штамп на все вторники. Для поездки надень карту и открой раздел «Цели».',
      'One stamp covers every Tuesday. Equip your map and open Objectives to travel.')
  return `<section class="stampDesk">
    <h3>${tr('Горный маршрут', 'Summit line')}<span>${money(bag.roubles)}</span></h3>
    ${punches(bag)}
    <p>${message}</p>
    ${stamped.length && !(s.discoveries & clues.dispatch) ? '<p class="transferNote">' +
      tr('Пересадка · Край карьера «Ровное». Наряды у каменной пирамидки.',
        'Transfer · Rim of Rovnoye quarry. Shift orders beside the cairn.') + '</p>' : ''}
    ${available.map(id => id === paid
      ? `<div class="routePaid" role="status"><span>${tr(...topOf(id).name)} · −${money(stampPrice)}</span><strong>${tr('Пробито', 'Punched')}</strong></div>`
      : `<button type="button" data-stamp="${id}" ${bag.roubles < stampPrice ? 'disabled' : ''}>
        <span>${tr(...topOf(id).name)}</span><strong>${tr('Пробить', 'Punch')} · ${money(stampPrice)}</strong></button>`).join('')}
  </section>`
}
