import { benchDistance } from './quarryPath.js'
import { lineDrawing } from './lineDrawing.js'
import { sampleWagon } from './wagonNumbers.js'
import { returnSeal, ticketDrawing } from './benchTicket.js'
import { copyLandscape } from './carbonStop.js'
import { claimStamp } from './claimPaper.js'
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

// The reverse picks up a worn stamp from the other side of the scales.
// An ordinary railway vignette, except for the gap under both heels.
function netWeight() {
  const green = '#245448', ochre = '#bc873a'
  const shoe = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">
    <path fill="${ink}" d="M-12-48h24l2 26q3 6 22 9q9 3 9 9H-14Z"/>
    <path fill="${ink}" d="M-14-2H5v7h-19ZM9-2h37v5l-6 2H11Z"/>
    <path stroke="#ebe0c2" stroke-width="2" d="M-9-42H9M2-30l11-3M4-24l11-3M6-18l12-3"/>
  </g>`
  return `<g transform="translate(170 259) rotate(-6)" opacity=".90">
    <circle r="134" fill="none" stroke="${green}" stroke-width="3.5"/>
    <circle r="127" fill="none" stroke="${green}" stroke-width="2" stroke-dasharray="1 5"/>
    <g transform="translate(50 -55)" stroke="${ink}" fill="none">
      <circle r="40" stroke-width="4"/>
      <path d="M-30-12A32 32 0 0 1-16-28" stroke="${rust}" stroke-width="9"/>
      <path d="M-8-24l-2-6M0-25v-7M8-24l2-6M14-21l4-6" stroke-width="3"/>
      <path d="M22-23q7 7 9 15" stroke="${green}" stroke-width="9"/>
      <circle r="5" fill="${ink}"/><path d="M-8 5L25-15" stroke-width="4"/>
      <path d="M0 40V63" stroke-width="6"/>
    </g>
    ${text(64, -33, '0', 20, 'middle', green)}
    ${shoe(-82, -26, 8)}${shoe(-42, -48, -16)}
    <path stroke="${ochre}" stroke-width="3" d="M-86-12l-1 9M-72-14l5 8M-57-12l9 6"/>
    <path fill="${green}" d="M-112 5H112v7h-224ZM-90 12h7v12h-7ZM85 12h7v12h-7Z"/>
    <g stroke="${ink}" stroke-width="5" fill="none">
      <circle cx="-65" cy="72" r="10"/><circle cx="-42" cy="72" r="10"/>
      <circle cx="42" cy="72" r="10"/><circle cx="65" cy="72" r="10"/>
      <path d="M-91 61H91M-91 51h-21m203 0h21"/>
    </g>
    <path fill="${rust}" d="M-95 22H96v5h-4v32H-91V27h-4Z"/>
    <path d="M-74 27v31M-56 27v31M54 27v31M72 27v31" stroke="#f6d9b4" stroke-width="3"/>
    <rect x="-48" y="28" width="94" height="26" fill="${green}"/>
    ${text(-1, 47, sampleWagon, 17, 'middle', '#fff0c9', 82)}
    <path stroke="#ebe0c2" opacity=".6" stroke-width="2" d="M-113 65l216-42m-204 20L95 5M-92 70l147-28"/>
    <circle cy="103" r="15" stroke="${ochre}" stroke-width="5" fill="none"/>
    <path stroke="${ochre}" stroke-width="7" d="M0 82v10"/>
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
  return sheet('benchTicket', row(116, '23:59 · ' + mark(bits), mass(bits)) +
    row(140, tr('Свидетели', 'Witnesses'), '0 / 1') +
    place(returnSeal(bits, bag), 30, 149, 280, 54) + draw(204) +
    `<rect x="20" y="292" width="300" height="148" fill="#bcd9d1"/>
     <path d="M20 292h300" stroke="${ink}" stroke-width="3" stroke-dasharray="3 6"/>` +
    trip(327) + stamp(tr('Оторвать', 'Tear off')))
}

function waybill(bits, bag) {
  const front = row(128, tr('Отгрузка · ВТ', 'Sent · TUE'), '23:59:59') +
    row(162, tr('Приёмка · ВТ', 'Received · TUE'), '06:00:00') + rule(177) +
    row(209, tr('Гранит ', 'Granite ') + mark(bits), '+' + grams(bits) + tr(' г', ' g')) +
    `<g transform="translate(204 202)">
      <g stroke="${rust}" stroke-width="3" fill="none">
        <circle r="17"/><path d="M-17 0H17M-8.5-15l17 30M8.5-15l-17 30"/>
      </g>
      <circle r="4" fill="${ink}"/><circle cy="-17" r="3" fill="#fff2c4" stroke="${rust}"/>
      <rect x="-9" y="9" width="18" height="10" rx="1" fill="#554f4b"/>
      <path d="M-9 13l18-2" stroke="#bbe7ef" stroke-width="2"/>
      <path d="M-9 17l18-2" stroke="#e6a871" stroke-width="2"/>
    </g>` +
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

function circuit() {
  const mark = tr('ОБРАТНАЯ ЛИНИЯ', 'RETURN LINE')
  const contact = (x, n) => `<circle cx="${x}" cy="248" r="19" fill="#e4b34e" stroke="#7d4d2c" stroke-width="3"/>
    ${text(x, 255, n, 20)}`
  return `${text(170, 127, tr('Старая подстанция', 'Old substation'), 19, 'middle', blue)}
    <path stroke="${blue}" stroke-width="3" fill="none" d="M85 248H255M170 248V203M85 248V271H110V295M255 248V271H230V295"/>
    <g transform="translate(170 219)">
      <path d="M-65 2a65 65 0 0 1 130 0Z" fill="#fff5d6" stroke="${ink}" stroke-width="4"/>
      <path d="M-54 -5Q-52-22 -36-38" fill="none" stroke="#de8a63" stroke-width="11"/>
      <path stroke="${ink}" stroke-width="2.5" d="M0-59V-47M-23-55l4 10M23-55l-4 10M43-39l-7 8"/>
      <path stroke="${rust}" stroke-width="5" d="M0-7L-48-28"/>
      <circle cy="-8" r="7" fill="${ink}"/>
      ${text(0, -28, '0')}${text(-35, -11, '−', 17, 'middle', rust)}${text(35, -11, '+')}
    </g>
    ${contact(85, 'I')}${contact(255, 'II')}
    ${place(lineDrawing(), 45, 280, 250, 90)}
    ${stamp(mark, 399)}`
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
    case 'rubbing': return {
      front: sheet(id, row(133, '23:59 · ' + mark(bits), mass(bits)) + trace(bits) +
        row(294, '06:00', mass(0)) + row(324, tr('Открывали', 'Opened'), '0 ×') +
        text(170, 354, tr('Старая подстанция', 'Old substation'), 16, 'middle', rust) +
        stamp(tr('Счётчик дежурки', 'Duty room meter'), 394, blue)),
      back: sheet(id, netWeight(), '#ebe0c2'),
    }
    case 'meterStrip': return {
      front: sheet(id, row(133, tr('Весовая ', 'Scales ') + mark(bits), '23:59:59') +
        trace(bits, true) + row(298, tr('Подстанция', 'Substation'), '06:00:00') +
        stamp(tr('На дом · факс', 'Home printer'), 348) +
        claimStamp(bag.claim?.mark, 287, 382, .77) + signature(bag)),
      back: sheet(id, circuit()),
    }
    case 'waybill': return waybill(bits, bag)
    case 'counterfoil': return {
      front: sheet(id, row(133, tr('Клеть №7', 'Cage 7'), '23:59:59') +
        row(168, tr('Ход клети', 'Cage travel'), tr('0,00 м', '0.00 m')) +
        row(203, tr('Поднято', 'Load raised'), tr('Кузнечное', 'Kuznechnoe')) +
        row(238, tr('Поверхность', 'Surface'), '↑ ' + benchDistance()) +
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
