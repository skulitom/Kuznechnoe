import { ticketDrawing } from './benchTicket.js'
import { copyLandscape } from './carbonStop.js'
import { food } from './foodPlan.js'
import { punchOrder } from './imprintPlan.js'
import { tr } from './language.js'
import { mailNotice } from './mailNotice.js'
import { money } from './money.js'
import { paperNames } from './paperPlan.js'
import { carbonLabel } from './pencil.js'
import { stampPrice } from './pocket.js'
import { grams, mark, mass, orderSketch, pulse } from './quarryShift.js'
import { clues } from './questTracker.js'
import { paperBearing } from './routeSlip.js'
import { glyph } from './shiftCarbon.js'
import { storyDate } from './storyClock.js'

const blue = '#265687', rust = '#993e2c', ink = '#253f47'
function text(x, y, value, size = 16, anchor = 'middle', color = ink, room = 276) {
  const label = String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const fit = String(value).length * size * .61 > room ? ` textLength="${room}" lengthAdjust="spacingAndGlyphs"` : ''
  return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${color}"${fit}>${label}</text>`
}

const row = (y, label, value) => text(30, y, label, 16, 'start', ink, 143) + text(310, y, value, 16, 'end', blue, 131)
const place = (svg, x, y, width, height) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${height}" `)
const signature = bag => place(carbonLabel(bag.pencil).replace('class="carbonLabel"', 'class="paperPencil"'), 72, 360, 196, 56)
const rule = y => `<path d="M27 ${y}h286" fill="none" stroke="#6b756e" stroke-dasharray="3 3"/>`
function stamp(label, y = 374, color = rust) {
  return `<g transform="translate(170 ${y}) rotate(-4)" opacity=".93">
    <rect x="-118" y="-23" width="236" height="46" rx="4" fill="none" stroke="${color}" stroke-width="3"/>
    <path d="M-113-18h226v36h-226Z" fill="none" stroke="${color}"/>
    ${text(0, 7, label, 20, 'middle', color, 216)}</g>`
}

function sheet(id, body, paper = '#f6eaca', height = 440) {
  const title = tr(...paperNames[id])
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${height}" width="340" height="${height}"
      role="img" aria-label="${title}" font-family="DejaVu Sans Mono, monospace" font-weight="bold" color="${blue}">
    <rect width="340" height="${height}" fill="${paper}"/>
    <path d="M9 9V${height}M331 9V${height}" stroke="#938675" stroke-linecap="round" stroke-width="6" stroke-dasharray=".2 15"/>
    <path d="M19 0v${height}M321 0v${height}" stroke="#857356" stroke-dasharray="2 3" opacity=".55"/>
    ${text(30, 33, storyDate().toUpperCase(), 15, 'start')}${text(310, 33, '№ 7–20', 15, 'end')}
    <path stroke="${ink}" stroke-width="2" d="M28 47h284M28 92h284"/>
    ${text(170, 78, title.toUpperCase(), 24)}
    ${body}
    <path d="M0 209l161 8 179-5v8l-340 4Z" fill="#795d40" opacity=".06"/>
  </svg>`
}

// Use the previous shift's saved figures. Rates and today's wallet may have changed.
function statement(bag) {
  const items = bag.earnings, bonus = bag.earningsBonus
  const total = items.reduce((sum, row) => sum + row.amount, bonus)
  function page(rows, last) {
    const height = Math.max(440, 225 + rows.length * 51)
    const list = rows.map(({ id, count, amount }, i) => {
      const y = 122 + i * 51
      const qty = count + (amount % count ? '' : ' × ' + money(amount / count))
      return text(30, y, tr(...food(food(id).of).name), 16, 'start') + row(y + 21, qty, money(amount)) + rule(y + 29)
    }).join('')
    const end = !last ? text(170, height - 65, tr('Оборот →', 'Turn over →'), 19) :
      (bonus ? row(height - 88, tr('Бонус', 'Bonus'), money(bonus)) : '') +
      stamp(tr('Выплачено ', 'Paid ') + money(total), height - 44)
    return sheet('earnings', list + end, '#fbf0d2', height)
  }
  const length = items.length > 4 ? Math.ceil(items.length / 2) : items.length
  return { front: page(items.slice(0, length), length === items.length),
    ...(length < items.length && { back: page(items.slice(length), true) }) }
}

function notice(bag, bins, at) {
  if (!bag.neural && bag.luggage?.length) return stamp(tr('Надень жетон', 'Equip the token'), 240, blue)
  const deliveries = mailNotice(bag, bins, at)
  const rows = deliveries.map(({ id, item, sender, destination }, i) => {
    const y = 153 + i * 43
    return `<g data-arrived="${id}">${text(30, y, item, 16, 'start')}
      ${text(30, y + 18, sender || '—', 14, 'start', rust)}${sender ? `<path d="M28 ${y + 14}h42" stroke="${rust}"/>` : ''}
      ${text(76, y + 18, '→ ' + destination, 14, 'start', blue, 233)}${rule(y + 24)}</g>`
  }).join('')
  const postmark = `<g transform="translate(261 390) rotate(-12)" stroke="${rust}" fill="none">
    <circle r="29" stroke-width="2.4"/><circle r="24" stroke-dasharray="4 1"/>
    <path stroke-width="2" d="M-16-10h32v20h-32ZM-16-10l16 13 16-13M-16 10l10-11M16 10L6-1"/>
    <path d="M-42-7q7-3 14 0t13 0M-43 0q7-3 14 0t13 0M-42 7q7-3 14 0t13 0"/>
  </g>`
  return text(170, 119, '23:59 → 06:00', 18, 'middle', rust) +
    (rows || stamp(tr('Выдано', 'Collected'), 240, blue)) +
    `<g transform="translate(-36 0)">${signature(bag)}</g>` + postmark
}

function trace(bits, both = false) {
  const path = `M0 41H128${pulse(bits)}H280`
  return `<g transform="translate(30 158)" fill="none" stroke-width="3" stroke-linejoin="round">
    <rect width="280" height="110" fill="white" opacity=".35"/>
    <path d="M0 55h280M128 0v110" stroke="#63736e" stroke-dasharray="3 4" stroke-width="1"/>
    <path d="${path}" stroke="${rust}"/>
    ${both ? `<path d="${path}" transform="translate(0 109) scale(1 -1)" stroke="${blue}"/>` : ''}
  </g>`
}

function ticket(bag, bits) {
  const punched = bag.benchTicket === 'used'
  const draw = y => place(ticketDrawing(bits & clues.left, bits & clues.right), 30, y, 280, 88)
  const trip = y => text(170, y, tr('Бак → Весовая', 'Bin → Quarry scales'), 20)
  if (bag.benchTicket) {
    const punch = punched ? `<circle cx="281" cy="196" r="12" fill="${ink}"/>` : ''
    return sheet('benchTicket', draw(108) + trip(225) + punch +
      stamp(punched ? tr('Погашен', 'Used') : tr('1 поездка', 'One ride'), 275), '#bcd9d1', 324)
  }
  return sheet('benchTicket', row(130, '23:59 · ' + mark(bits), mass(bits)) +
    row(165, tr('Свидетели', 'Witnesses'), '0 / 1') + draw(186) +
    `<rect x="20" y="292" width="300" height="148" fill="#bcd9d1"/>
     <path d="M20 292h300" stroke="${ink}" stroke-width="3" stroke-dasharray="3 6"/>` +
    trip(327) + stamp(tr('Оторвать', 'Tear off')))
}

function waybill(bits, bag) {
  const front = row(128, tr('Отгрузка · ВТ', 'Sent · TUE'), '23:59:59') +
    row(162, tr('Приёмка · ВТ', 'Received · TUE'), '06:00:00') + rule(177) +
    row(209, tr('Гранит ', 'Granite ') + mark(bits), '+' + grams(bits) + tr(' г', ' g')) +
    row(242, tr('Ровное', 'Rovnoye'), tr('−18 ч', '−18 h')) +
    row(275, tr('Кузнечное', 'Kuznechnoe'), tr('+1 вторник', '+1 Tuesday')) + rule(288) +
    text(170, 321, tr('«Попрошу поднять — спроси,', '“If I ask for a lift,')) +
    text(170, 343, tr('на какую поверхность».', 'ask which surface.”')) + signature(bag) +
    `<path d="M300 440l40-40v40Z" fill="${blue}" opacity=".65"/>`
  const back = text(170, 145, tr('Оттиски', 'Rubbings'), 21) +
    punchOrder.map((id, i) => place(glyph(id), 46 + i * 92, 183, 64, 64)).join('') +
    text(170, 291, tr('Две крышки. Одно донышко.', 'Two backs. One underside.')) +
    stamp(tr('Домашний пресс', 'Home press'), 368, blue)
  return { front: sheet('waybill', front, '#e0ebd7'), back: sheet('waybill', back, '#d2dfdf') }
}

export function worksPaper(id, s, bag, bins) {
  const bits = s.discoveries
  const face = (body, color) => ({ front: sheet(id, body, color) })
  switch (id) {
    case 'earnings': return statement(bag)
    case 'mail': return face(notice(bag, bins, s))
    case 'workOrder': return face(place(orderSketch(), 25, 117, 290, 110) +
      text(170, 260, tr('На запад. Жёлтые столбики.', 'West. Yellow posts.')) +
      text(170, 294, tr('Отколоть край пробы.', 'Chip one edge.')) +
      text(170, 316, tr('Оставить на весах.', 'Leave on scales.')) +
      stamp(tr('До 06:00', 'Until 06:00')))
    case 'benchTicket': return { front: ticket(bag, bits) }
    case 'rubbing': return face(row(133, '23:59 · ' + mark(bits), mass(bits)) + trace(bits) +
      row(294, '06:00', mass(0)) + row(324, tr('Открывали', 'Opened'), '0 ×') +
      stamp(tr('Счётчик дежурки', 'Duty room meter'), 384, blue))
    case 'meterStrip': return face(row(133, tr('Весовая ', 'Scales ') + mark(bits), '23:59:59') +
      trace(bits, true) + row(298, tr('Подстанция', 'Substation'), '06:00:00') +
      stamp(tr('На дом · факс', 'Home printer')))
    case 'waybill': return waybill(bits, bag)
    case 'counterfoil': return {
      front: sheet(id, row(133, tr('Клеть №7', 'Cage 7'), '23:59:59') +
        row(168, tr('Ход клети', 'Cage travel'), tr('0.00 м', '0.00 m')) +
        row(203, tr('Поднято', 'Load raised'), tr('Кузнечное', 'Kuznechnoe')) +
        row(238, tr('Поверхность', 'Surface'), tr('↑ 40.05 м', '↑ 40.05 m')) +
        row(273, tr('Прибытие', 'Arrival'), '06:00:00') + rule(287) +
        row(322, tr('Возврат', 'Refund'), '+' + money(stampPrice)) +
        stamp(tr('Карта · 1 рейс', 'Map · One trip'), 378, blue), '#d9e6d9'),
      back: sheet(id, place(copyLandscape(false), 43, 110, 254, 156) +
        text(170, 302, tr('«А если завтра не поднимать?»', '“Leave it down tomorrow?”')) +
        text(170, 345, tr('«Пробовали.', '“Tried it.'), 17, 'middle', blue) +
        text(170, 370, tr('Сверху стучат».', 'They knock from above.”'), 17, 'middle', blue), '#d9e6d9'),
    }
    case 'carbonCopy': {
      const stop = bag.carbonStop
      if (!stop) return
      const distance = Math.round(Math.hypot(s.x - stop.x, s.z - stop.z))
      return face(place(copyLandscape(true), 43, 113, 254, 156) +
        text(170, 310, distance + tr(' м · ', ' m · ') + paperBearing(s, stop), 23) +
        stamp(tr('Один рейс', 'One return'), 375, blue), '#d7e8e8')
    }
  }
}
