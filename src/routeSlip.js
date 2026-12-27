import { tr } from './language.js'
import { money } from './money.js'
import { stampPrice } from './pocket.js'
import { clues, knowsRoute, receiptAtCliff } from './questTracker.js'
import { dispatchPoint, trail } from './quarryPath.js'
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
// The printed leg is always from the instrument to the cairn. The reading
// beside the paper is from the walker to the next landmark.
const cliff = topOf('cliff')
export function paperBearing(from, to) {
  const degrees = Math.round(Math.atan2(to.x - from.x, from.z - to.z) * 180 / Math.PI)
  return String((degrees + 360) % 360).padStart(3, '0') + '°'
}
const metres = (from, to) => Math.round(Math.hypot(to.x - from.x, to.z - from.z))
const distance = metres(surveyPoint, cliff)
const heading = paperBearing(surveyPoint, cliff)
const rod = `<path d="M0 0l4 .3-.2 27-4-.2z" fill="#fff6de"/>
  <path d="M1 4h2v6H1zm0 11h2v6H1z" stroke="#ac4327" fill="#ac4327"/>
  <path d="M4 1q6-2 15 1l-5 3 4 5q-7-3-14-1Z" stroke="#993525" fill="#c55937"/>`

function sketch() {
  const label = tr(`От зелёного самописца вдоль полосатых вешек с красными флажками к зелёной жестянке в пирамидке на обрыве. ${distance} м, ${heading}.`,
    `From the green recorder past striped poles with red flags to a green tin in the cliff cairn. ${distance} m at ${heading}.`)
  return `<svg class="ridgeSketch" viewBox="0 0 248 68" role="img" aria-label="${label}" fill="none" stroke="#304848"
      stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
    <path opacity=".6" d="M3 59l13-2 34 1m15-6 14-1 18 2m27 1 18 4 23-1m17 3 42-1 20 3M16 63l16-1m50-5 6 1m57 4h12m48 2 14-1"/>
    <g transform="translate(4 1) rotate(-2 27 34)">
      <path fill="#9eaba3" d="M6 32h4v24H6zM43 32h4v24h-4z"/>
      <path d="M10 49h33M4 56h9m27 0h10"/>
      <path fill="#708f77" d="M1 15h50v22H1zm50 0 6-5v22l-6 5M1 15l6-5h50l-6 5z"/>
      <path fill="#fff1cc" d="M4 18h44v16H4z"/>
      <circle cx="13" cy="26" r="7"/>
      <path d="M10 30l3-4 5 3m8-8h17m-17 3h15m-15 3h12"/>
      <path stroke="#ac4327" stroke-width="3" d="m21 24 4 5"/>
      <path fill="#537762" d="M27 30h18v4H27z"/>
      <path fill="#ce9172" d="M10 9l4-3h6v4l-3 2h-7z"/>
      <path fill="#839293" d="M25 9l4-3h6v4l-3 2h-7z"/>
      <path fill="#c4ae91" d="M40 9l4-3h6v4l-3 2h-7z"/>
    </g>
    <text x="121" y="15" stroke="none" fill="currentColor" font-size="14" font-weight="bold" font-family="monospace" text-anchor="middle">${distance} ${tr('м', 'm')} · ${heading}</text>
    <path stroke="currentColor" stroke-width="2" stroke-dasharray="4 5" d="M63 38l113 12"/>
    <path stroke="currentColor" stroke-width="2" d="M171 44l8 6-9 4"/>
    <g transform="translate(84 23) rotate(-3)">${rod}</g>
    <g transform="translate(143 29) rotate(3)">${rod}</g>
    <g transform="translate(184 1)">
      <path fill="#d5c7a9" d="M1 57l3-7 20-1 4 3 2-3 23-1 6 9-9 2-32-1zm6-7 3-7 27-1 12 1 4 5-8 1-15-1-4 3-3-2z"/>
      <path fill="#e2d4b4" d="M11 43l4-6 16-2 15 2 3 6-8-1zm4-6 1-6 27-1 3 7-15-2z"/>
      <path d="M27 51l-2 6m10-14 2 5m-15-12-2 6m14-11 2 4M7 54l7-1m21 0h6"/>
      <path fill="#507458" d="M18 19l3-3 19-1 2 2v12l-21 2-3-2z"/>
      <path stroke="#ffefc5" d="M20 23l20-2"/>
      <path fill="#d5c7a9" d="M14 14l4-5 18-1 7 2 3 6-29 2zM22 8l3-6 9-1 4 6z"/>
    </g>
  </svg>`
}

function receipt(bits, s, bearingTo) {
  const tin = receiptAtCliff(bits, s)
  const at = tin ? cliff : surveyPoint
  const place = tin ? tr('Обрыв', 'Cliff') : tr('Самописец', 'Recorder')
  return slip(freight(), tr('Посылок — 1. Пассажиров — 1.', 'Parcels 1 · Passengers 1'),
    tr('Вместо подписи четыре вмятины. От самописца копия уехала на восток в зелёной жестянке.',
      'Four dents for a signature. The copy left the recorder heading east in a green tin.'),
    sketch() + (bearingTo ? `<span class="ridgeBearing"><span>${place}</span><span>${bearingTo(at, true)}</span></span>` : ''))
}

function copy() {
  return slip(tr('Копия', 'Carbon copy'), tr('За стул не расписывайся. Всю дорогу на мне сидел.', 'Don’t sign for the chair. It sat on me all the way up.'),
    tr('Распишись за себя в тетради на вершине. Забери ночную посылку из другого бака. По квитанции в баке пробьют билет до любой твоей подписи.',
      'Sign your own name in a summit book. Collect an overnight parcel at a different bin. With the receipt, any bin can issue a ticket to a place you signed.'),
    tr('Срочная почта ходит без пассажиров.', 'Express freight carries no passengers.'), true)
}

function transfer() {
  const first = trail[1], length = metres(dispatchPoint, first), course = paperBearing(dispatchPoint, first)
  const label = tr(`От зелёного ящика на запад к жёлтому столбику 01. ${length} м, ${course}.`,
    `From the green box west to yellow post 01. ${length} m at ${course}.`)
  return `<div class="transferStub">
    <span>${tr('Пересадка', 'Transfer')}<b>${tr(...topOf('rovnoye').name)}</b></span>
    <svg viewBox="0 0 190 54" role="img" aria-label="${label}" fill="none" stroke="#304848"
        stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
      <path opacity=".5" d="M1 51l13-2 19 1m23-6 11 1 17-4m42 6 11-1 6 2 41-1"/>
      <path fill="#839293" d="M15 24h4v24h-4zM143 30h5v16h-5zm32 0h5v16h-5z"/>
      <path fill="#efb638" d="M4 9h26v29H4z"/>
      <path d="M9 32l8-5 8 5" stroke-width="3"/>
      <path fill="#507458" d="M138 4h46v29h-46zM136 3h50v4h-50z"/>
      <path fill="#fff1cc" d="M141 11h40v18h-40z"/>
      <path d="M155 12v16m1-8h24m-29 6-6-1 1-4 4-3-1-4m19 10h8"/>
      <path fill="#efb638" d="M158 13h6v5h-6z"/>
      <circle cx="161" cy="24" r="2.5" fill="#507458"/>
      <path d="M130 21L37 38" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/>
      <path d="M43 31l-7 7 9 3" stroke="currentColor" stroke-width="2"/>
      <g stroke="none" font-size="14" font-family="monospace" font-weight="bold" text-anchor="middle">
        <text x="17" y="24" fill="#203439">01</text>
        <text x="82" y="15" fill="currentColor">${length} ${tr('м', 'm')} · ${course}</text>
      </g>
    </svg></div>`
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
  return slip(title, line, body, punches(bag) + (n ? transfer() : ''))
}

export function routeRecord(s, bag, bearingTo) {
  const bits = s.discoveries
  if (!s.watch || !bag.neural) return ''
  if (knowsRoute(bits)) return pass(bag)
  if (bits & clues.receipt) return receipt(bits, s, bearingTo)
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
    ${receipt(bits)}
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
