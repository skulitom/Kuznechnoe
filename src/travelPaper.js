import { claimStamp } from './claimPaper.js'
import { craftArt } from './craftArt.js'
import { craftStep } from './craftPlan.js'
import { boxStamp } from './freightLabel.js'
import { graphiteStrip } from './graphiteArt.js'
import { titleOf } from './items.js'
import { tr } from './language.js'
import { binNumber, postmarkPrint } from './postmarkDesk.js'
import { className, classRunDrawing } from './rollDrawing.js'
import { holes, passName, railSketch, sign } from './railwayLead.js'
import { paperBearing, ridgeSketch, seat, transferSketch } from './routeSlip.js'
import { seatSlip } from './seatSlip.js'
import { topOf, tops } from './summitPlan.js'
import { sketchPairs } from './summitRiddles.js'

const blue = '#25455e', red = '#953e30', green = '#276452'
const text = (y, value, size = 17, ink = blue, x = 170) =>
  `<text x="${x}" y="${y}" fill="${ink}" font-size="${size}">${value}</text>`

// Keep the same artwork, registration holes and bearings as the working desks.
const place = (art, y, width, height, x = (340 - width) / 2) =>
  art.replace(/^<svg[^>]*>/, head => head.replace(/ (width|height)="\d+"/g, '')
    .replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${height}" `))

function sheet(title, art, colour = '#f8ebcd', ink = blue) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 440" width="340" height="440"
      role="img" aria-label="${title}" color="${ink}" font-family="DejaVu Sans Mono, monospace" font-weight="bold" text-anchor="middle">
    <path fill="${colour}" d="M0 0H340V440H0Z"/>
    <g stroke="currentColor" fill="none">
      <path opacity=".46" d="M9 9h322v422H9zM15 65h310"/>
      <path stroke-width="2" d="M15 61h310"/>
      <path opacity=".55" stroke-dasharray="2 4" d="M9 394h322"/>
    </g>
    ${text(44, title, Math.min(25, 475 / title.length), ink)}
    ${art}
    <path fill="#7b5724" opacity=".08" d="M0 216l340 6v6L0 219zM0 430l340-5v15H0Z"/>
    <path stroke="#fff9ee" opacity=".52" d="M0 219l340 9"/>
  </svg>`
}

const folio = () => text(419, tr('РОВНОЕ', 'ROVNOYE') + ' · № 7–20', 15)
const chair = () => `<g transform="rotate(-7 170 155)" color="${red}">
  <circle cx="170" cy="155" r="67" fill="none" stroke="currentColor" stroke-width="3"/>
  <circle cx="170" cy="155" r="60" fill="none" stroke="currentColor" stroke-dasharray="4 3"/>
  ${place(seat, 106, 100, 98)}</g>`

function receipt(bag, bins) {
  // The consignment is ordinary. The extra passenger belongs to that
  // particular trip, even if the player has since emptied the bag.
  const run = bag.postmarks?.night
  const cargo = run && titleOf(run.id)
  const docket = !run ? '' : text(238, cargo, Math.min(16, 445 / cargo.length), green) +
    text(117, '23:59', 16, blue, 56) + text(117, '06:00', 16, blue, 284) +
    text(198, '№' + binNumber(bins, run.source), 16, blue, 56) +
    text(198, '№' + binNumber(bins, run.dest), 16, blue, 284) +
    claimStamp(bag.claim?.mark, 56, 152, .61) +
    `<path d="M249 153h54m-9-8 9 8-9 8" stroke="${blue}" fill="none" stroke-width="2.5"/>`
  return sheet(tr('Ночная смена', 'Night shift'), chair() + docket +
    text(265, tr('Посылок 1 · Пассажиров 1', 'Parcels 1 · Passengers 1')) +
    place(ridgeSketch(), 285, 300, 89) + folio())
}

function copy() {
  return sheet(tr('Копия', 'Carbon copy'), chair() +
    text(257, tr('За стул не расписывайся.', 'Don’t sign for the chair.'), 17, red) +
    text(301, tr('Подпись на вершине', 'Summit signature')) +
    text(331, tr('Ночная почта → другой бак', 'Overnight → another bin')) +
    text(361, tr('Штамп в любом баке', 'Stamp at any bin')) +
    folio(), '#d6e5ec')
}

function pass(bag) {
  const stops = bag.stamped
  const rows = tops.map(({ id, name }, i) => {
    const y = 87 + i * 17
    const punched = stops.includes(id)
    return `<g opacity="${punched ? 1 : .42}">
      <circle cx="29" cy="${y - 5}" r="6" fill="${punched ? red : 'none'}" stroke="${red}"/>
      <g text-anchor="start">${text(y, punched ? tr(...name) : String(i + 1).padStart(2, '0'), 14, blue, 48)}</g></g>`
  }).join('')
  return sheet(tr('Горный проездной', 'Summit pass'), rows +
    text(309, tr('Пересадка · Ровное', 'Transfer · Rovnoye'), 16, green) +
    place(transferSketch(), 314, 245, 74) +
    text(420, tr('Остановки', 'Stops') + ' · ' + stops.length + ' / ' + tops.length, 17, green), '#eef0d2', green)
}

// A missing half must stay blank until that particular entry is solved.
function drawings(bag) {
  const paper = '#f7f0d9'
  const rows = Object.entries(sketchPairs).map(([project, pair]) => {
    const [left, right] = pair.map(top => bag.solvedSketch(top))
    if (!left && !right) return ''
    const caption = left && right ? tr(...craftStep(project, 1).name) :
      '→ ' + tr(...topOf(left ? pair[1] : pair[0]).name)
    return place(craftArt(project, 1), 0, 86, 86) +
      (left && right ? '' : `<path fill="${paper}" d="M${left ? 170 : 126} 0h44v86h-44z"/>`) +
      '<path stroke="#906241" stroke-dasharray="2 4" d="M170 1v83"/>' +
      text(102, caption, Math.min(15, 470 / caption.length))
  }).filter(Boolean)
  return sheet(tr('Наброски', 'Sketches'), rows.map((row, i) =>
    `<g transform="translate(0 ${73 + (3 - rows.length) * 53 + i * 106})">${row}</g>`).join('') +
    text(419, Object.values(sketchPairs).flat().filter(id => bag.solvedSketch(id)).length + ' / 6'), paper)
}

const mark = bag => bag.matched ? claimStamp(bag.claim?.mark, 170, 342) : ''

// Fixed bearings are from the named tin, even if the paper is read at home.
function trails(bag) {
  const rows = Object.values(sketchPairs).flatMap(pair =>
    pair.filter(bag.solvedSketch).map(id => {
      const here = topOf(id), to = topOf(pair.find(top => top !== id))
      const label = tr(...here.name), course = paperBearing(here, to)
      const m = Math.round(Math.hypot(here.x - to.x, here.z - to.z))
      return `<path d="M18 24h304" stroke="#8e7b57" stroke-opacity=".41" stroke-dasharray="2 4"/>
        <g transform="translate(18)">${graphiteStrip(id)}</g>
        ${text(-5, label, Math.min(15, 300 / label.length), blue, 227)}
        <g transform="translate(145 10) rotate(${parseInt(course, 10)})">
          <path d="M0-11L-5 6 0 3 5 6Z" fill="${red}"/>
        </g>${text(17, course + ' · ' + m + tr(' м', ' m'), 16, red, 236)}`
    }))
  const marks = rows.map((row, i) => `<g transform="translate(0 ${96 + (6 - rows.length) * 26 + i * 53})">${row}</g>`).join('')
  return sheet(tr('Оттиски', 'Pencil trails'), marks + text(419, tr('От коробки до коробки', 'From tin to tin'), 16), '#f6e2bb')
}

// The same brass plungers and arrow as the return press, printed between
// the outbound sketch and the three holes. The order is for the rider.
function punchMark() {
  return `<g transform="translate(170 170) rotate(-4)" stroke="${red}" stroke-width="2" fill="none">
    <rect x="-94" y="-30" width="188" height="60" rx="6"/>
    <path d="M-88-24H88V24H-88Z"/>
    <path d="M-80-18H80" stroke-dasharray="14 4" stroke-width="4"/>
    <path d="M65 14H-66l11-6m-11 6 11 6" stroke-width="3"/>
    <g fill="#f5ddb7">${holes.map(i => `<circle cx="${(i - 4) * 18}" cy="-4" r="7"/>`).join('')}</g>
  </g>`
}

function ticket(bag) {
  const stage = bag.railway, outward = stage === 1, done = stage === 3
  const name = tr('Кузнечное', 'Kuznechnoe')
  const title = done ? passName() : outward ? tr('Туда', 'Outbound') : tr('Обратно', 'Return')
  const route = done ? name + tr(' ⇄ Ваш подъезд', ' ⇄ Your doorstep') : name + tr(' · Вт ', ' · Tue ') + (outward ? '23:59' : '06:00')
  const row = [...sign].map((letter, i) => {
    const x = 42 + i * 32
    if (!holes.includes(i)) return `<path d="M${x - 8} 261h16" stroke="${blue}" opacity=".55"/>`
    return `<circle cx="${x}" cy="261" r="15" fill="${blue}" stroke="#b98c4a" stroke-width="2"/>` + (outward ? '' : text(269, letter, 22, '#fdf3cb', x))
  }).join('')
  const footer = outward ? tr('Багаж 1 · Пассажир утерян', 'Bags 1 · Passenger missing')
    : done ? tr('Проезд без карты', 'Travel without a map') : tr('← Обратно', '← Return')
  const perforation = '<path stroke="#ac7141" stroke-dasharray="3 3" d="M9 230h322M9 292h322"/>'
  return sheet(title, text(109, route, 17) + (stage === 2 ? punchMark() : place(railSketch(), 135, 300, 73)) + perforation + row +
    mark(bag) + text(420, footer, outward ? 16 : 19, red), '#f1dbb8', red)
}

function tags(bag, bins, freight) {
  const title = freight ? tr('Обратная тара', 'Returnable packaging') : tr('Багажная бирка', 'Luggage tag')
  const label = freight ? tr('Бак № ', 'Bin № ') + binNumber(bins, bag.freight.source) : tr('Кузнечное · Вт 05:59', 'Kuznechnoe · Tue 05:59')
  const detail = freight ? text(350, titleOf(bag.freight.id), Math.min(17, 470 / titleOf(bag.freight.id).length)) : mark(bag)
  const foot = freight ? tr('1 пассажир · 1 рейс', '1 passenger · 1 ride') : tr('7–20 · +1 место в баке', '7–20 · +1 bin slot')
  return sheet(title, text(100, label) + place(boxStamp(), 116, 196, 166) + detail + text(420, foot, 18, red), '#f5daa4', red)
}

function post(bag, bins) {
  const { night, express } = bag.postmarks
  const title = tr('Штемпели', 'Postmarks')
  const plate = (kind, y, scale) => {
    const ink = kind === 'night' || kind === 'matched' ? blue : red
    const print = postmarkPrint(kind, claimStamp(bag.claim?.mark, 13, 13, .46) || text(18, '№', 15, blue, 13))
    return `<g transform="translate(170 ${y}) scale(${scale}) translate(-183 0)" color="${ink}"
      stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${print}</g>`
  }
  const docket = (item, y, service, colour) => text(y,
    service + ' · ' + binNumber(bins, item.source) + ' → ' + binNumber(bins, item.dest), 16, colour)
  const bluePrint = y => docket(night, y, tr('Ночная', 'Overnight'), blue)
  const redPrint = y => docket(express, y, tr('Срочная', 'Express'), red)
  const pair = night && express
  const separate = pair && !bag.matched
  const front = separate ? bluePrint(92) + plate('night', 104, .55) + redPrint(257) + plate('express', 269, .55)
    : (night ? bluePrint(114) : '') + plate(bag.matched ? 'matched' : night ? 'night' : 'express', 142, .78) + (express ? redPrint(361) : '')
  return {
    front: sheet(title, front + text(420, '№ 7–20'), '#e1ece7'),
    ...(night && { back: sheet(tr('Срочная почта', 'Express mail'), plate('pencil', 134, .8) +
      text(419, tr('Старая подстанция', 'Old substation')), '#f6e8ca', red) }),
  }
}

export function travelPaper(id, s, bag, bins = []) {
  switch (id) {
    case 'receipt': return {
      front: receipt(bag, bins),
      back: sheet(className(), classRunDrawing() + folio(), '#f5efdb'),
    }
    case 'postmarks': return post(bag, bins)
    case 'freight': return bag.freight && { front: tags(bag, bins, true) }
    case 'railTicket': return { front: ticket(bag), ...(bag.railway === 3 && { back: seatSlip(bag) }) }
    case 'luggageTag': return { front: tags(bag, bins, false) }
    case 'summitCopy': return { front: copy() }
    case 'summitSketch': return { front: drawings(bag), back: trails(bag) }
    case 'summitPass': return { front: pass(bag) }
  }
}
