import { sampleWagon } from './wagonNumbers.js'
import { tr } from './language.js'
import { materialArt } from './craftMaterials.js'
import { craftArt } from './craftArt.js'
import { pelt } from './catCoat.js'
import { hiders } from './hiders.js'
import { posterOf, posters } from './posterPlan.js'
import { comparisonId, fullLoop, loopSites } from './loopIds.js'
import { comparisonFor, traced } from './loopNotes.js'
import { loopPrint, thumbprint } from './loopPrint.js'
import { gravelDeparture, storyDate } from './storyClock.js'
import { paperNames } from './paperPlan.js'
import { layOut, sketches } from './notePlan.js'
import { wallDetail } from './notes.js'
import { doubleSided } from './paperIndex.js'
import { carbonLabel } from './pencil.js'
import { calendarChalk, signalMarks } from './wallCalendar.js'

const ink = '#243e50', blue = '#265787', red = '#ab422c'
const text = (y, value, size = 18, fill = ink, x = 170) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}">${value}</text>`
const rule = (y, width = 2) => `<path d="M18 ${y}h304" stroke="${ink}" stroke-width="${width}"/>`
function sheet(id, body, paper = '#f8edce', height = 390) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${height}" role="img"
    aria-label="${tr(...paperNames[id])}" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-weight="bold">
    <path fill="${paper}" d="M0 0h340v${height}H0z"/>
    <path stroke="#865b35" opacity=".35" fill="none" d="M9 9h322v${height - 18}H9z"/>
    ${body}</svg>`
}

const scratch = (line, x, y, width, color = '#124d78') => carbonLabel(line).replace('class="carbonLabel"',
  `class="paperPencil" color="${color}" x="${x}" y="${y}" width="${width}" height="${width / 4}"`)

function raisedInk(line, x, y, width) {
  const edge = (v, tone) => scratch(line, x, y + v, width, tone)
    .replace('class="paperPencil" role="img"', 'aria-hidden="true"')
  return edge(1.5, '#9f7654') + edge(-1.2, '#fffef6') + scratch(line, x, y, width)
}

function signalRow(keys) {
  const dots = signalMarks(keys)
  const words = dots.map(({ hit }) => hit ? tr('стук', 'knock') : tr('пауза', 'pause')).join(', ')
  return `<path d="M18 256h67m170 0h67" stroke="${ink}" stroke-width="2"/>
    <svg x="98" y="247" width="144" height="18" viewBox="-96 -12 192 24" role="img"
      aria-label="${words}" stroke="#156963" stroke-width="3.5">
      ${dots.map(({ x, y, hit }) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${hit ? '#156963' : 'none'}"/>`).join('')}
    </svg>`
}

function calendar(id, { count, day, empty = 0, etchings }, s) {
  const chalk = day === s.watch?.day ? calendarChalk(s) : undefined
  const keys = chalk && s.routine.signalKeys
  const month = chalk ? text(40, tr('ИЮНЬ', 'JUNE'), 26, '#f8edce', 55) +
    '<path d="M105 10v40" stroke="#f8edce" stroke-width="2"/>' + scratch(chalk, 121, 8, 192, '#9ffff0')
    : text(40, tr('И Ю Н Ь', 'J U N E'), 27, '#f8edce')
  const train = `<g fill="${ink}">
    <path d="M-40 0v-18h3v-4h21v4h3v15h3v-10h5v-3h14v3h4v10h3v-10h22V0z"/>
    <path fill="#f8edce" d="M-37-15h6v5h-6zm15 0h6v5h-6z"/>
    <path stroke="#f8edce" stroke-width="2" stroke-dasharray="2 4" d="M-7-8h19m7 0h18"/>
    <path stroke="${red}" stroke-width="3" d="M-42-6h29"/>
    ${[-35, -19, -6, 8, 20, 34].map(x => `<circle cx="${x}" r="3.5"/>`).join('')}</g>`
  const time = [Math.floor(gravelDeparture / 60), gravelDeparture % 60].map(n => String(n).padStart(2, '0')).join(':')
  const line = Array.from({ length: count }, (_, i) => `<g transform="translate(${170 + (i - (count - 1) / 2) * 100} 347)">
    <path d="M-44 4h88m-88 5h88" stroke="${ink}"/>${empty & (1 << i) ? '' : train}</g>`).join('')
  return sheet(id, `<path fill="${ink}" d="M0 0h340v58H0z"/>
    <path d="M5 4h330" stroke="#f8edce" stroke-width="2" stroke-dasharray="8 6"/>
    ${month}
    <text font-family="Georgia,serif" font-size="225" fill="${red}" x="170" y="231">14</text>
    <path fill="#f8edce" d="M216 175h14v6h-14z"/>${keys ? signalRow(keys) : rule(248)}
    ${text(keys ? 289 : 282, tr('ВТОРНИК', 'TUESDAY'), 30)}${text(keys ? 314 : 310, time, 17, red)}${line}
    ${etchings?.at(-1) ? `<g transform="rotate(-7 170 211)">
      <path fill="#f9efce" stroke="#bd9c67" d="M65 185h212l-4 53H66Z"/>${raisedInk(etchings.at(-1), 71, 187, 198)}</g>` : ''}`)
}

// A two-ink illustration on the back of a leaf. The cut in the wagon
// matches the third bay from the near end on the platform side.
function quarryTrain(id, s, bag) {
  const page = bag.calendar, line = page.etchings?.at(-1)
  const trees = Array.from({ length: 20 }, (_, i) => {
    const x = 29 + i * 15, h = 10 + i * 11 % 23
    return `M${x - 9} 137l9 -${h} 9 ${h}Z`
  }).join('')
  const wheels = [73, 99, 239, 265].map(x =>
    `<circle cx="${x}" cy="210" r="11" fill="${ink}"/><circle cx="${x}" cy="210" r="4" fill="#b9b7a0"/>`).join('')
  const caught = !(page.empty & (1 << (page.count - 1)))
  const status = page.punched ? tr('ПОГАШЕНО', 'PUNCHED') : !caught ? tr('УШЁЛ В 07:15', 'LEFT AT 07:15')
    : page.day !== s.watch?.day ? tr('РЕЙС ОКОНЧЕН', 'SERVICE ENDED')
    : !bag.weighbill ? tr('ПОРОЖНЯК', 'EMPTY STOCK')
      : !bag.neural ? tr('ЧИП ОТКЛЮЧЁН', 'CHIP OFFLINE') : tr('ОБРАТНО · 1 МЕСТО', 'RETURN · ONE SEAT')
  return sheet(id, `
    <path fill="${ink}" d="M0 0H340V54H0Z"/>${text(36, '7–20   ·   ' + tr('УСТУП 7', 'Bench 7'), 24, '#ffedbf')}
    <path fill="#bed1c3" d="M18 62H322V187H18Z"/><circle cx="243" cy="98" r="24" fill="#f6ce76"/>
    <path fill="#7d9890" d="M18 81l61 18v10l46 5v8l114 10v-11l50-10v-9l33-5v63H18Z"/>
    <path fill="#315c5f" d="${trees}M19 134h302v27H19Z"/>
    <path fill="${ink}" d="M39 159h262v48H39Z"/>${wheels}
    <path fill="#b75a3a" stroke="${ink}" stroke-width="3" d="M43 141h254v56H43Z"/>
    <path stroke="#753926" stroke-dasharray="4 19" stroke-width="52" d="M43 169H298"/>
    <path stroke="${ink}" stroke-width="3" fill="none" d="M41 141l23 54m233-54-23 54M19 222h302m-302 7h302"/>
    <path fill="#285452" stroke="${ink}" d="M229 179h20v13h-20Z"/>
    <path stroke="#ffc450" stroke-width="3" d="M238 182h7m-2 0v7"/>
    ${text(159, sampleWagon, 11, '#fff0bf', 253)}
    <path stroke="#a52418" stroke-width="2" fill="none" d="M221 204Q200 166 239 166T257 204Q241 219 219 202"/>
    ${text(258, tr('РОВНОЕ    →    КУЗНЕЧНОЕ', 'ROVNOYE   →   KUZNECHNOE'), 17)}
    <path d="M16 272h308" stroke="${ink}" stroke-dasharray="5 4"/>
    ${line ? raisedInk(line, 60, 279, 220) + text(362, status, 21, red) :
      text(323, '23:59:59   →   06:00', 24, red) + text(356, tr('ЩЕБЕНЬ', 'CRUSHED STONE'), 17)}
    ${page.punched ? '<circle fill="#503f36" cx="291" cy="294" r="12"/>' : ''}`)
}

function loop(id, bag) {
  const card = (site, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none"
    stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" color="${blue}">${loopPrint(site)}</g>`
  const figures = loopSites.map((site, i) => {
    const x = 65 + i * 105, done = traced(bag.loopMask, site)
    return `<g opacity="${done ? 1 : .32}">${card(site, x - 44, 270, .55)}
      <circle cx="${x}" cy="350" r="12" fill="${done ? red : 'none'}" stroke="${red}" stroke-width="2"/></g>`
  }).join('')
  const pairs = loopSites.map((site, i) => {
    const pair = bag.knows(comparisonId(site)) && comparisonFor(site, bag)
    if (!pair) return ''
    const y = 104 + i * 94
    return card(site, 19, y - 40, .62) + pair.stamps.map((value, n) => text(y + 4, tr(...value), 17, n ? red : blue, 165 + 103 * n)).join('') + rule(y + 42, 1)
  }).join('')
  const front = sheet(id, text(43, '№ 7–20    ' + storyDate(), 19) + rule(57) +
    card('echo', 41, 65, 1.6) + (bag.loopMask === fullLoop ? `<g transform="translate(27 72) scale(1.32)" stroke="${red}" fill="none">${thumbprint}</g>` : '') +
    rule(249) + figures, '#e2e6dc')
  return { front, back: pairs ? sheet(id, text(43, '7–20   ×   7–20') + rule(57) + pairs, '#f9f1d1') : undefined }
}

function coupon(id, mask) {
  const halves = [blue, red].map((color, i) => {
    const got = mask & (1 << i)
    const rays = Array.from({ length: i ? 8 : 6 }, (_, j) =>
      `<path transform="rotate(${j * (i ? 45 : 60)})" d="${i ? 'M0-18v-8' : 'M0 0v-26m-6 5 6 6 6-6'}"/>`).join('')
    const print = `<g transform="translate(92 99)" stroke="${color}" stroke-width="3.6" fill="none" stroke-linecap="round">
      ${i ? '<circle r="12"/>' : ''}${rays}</g>`
    return `<g transform="translate(${i * 156} 0)" opacity="${got ? 1 : .25}">
      <path fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="6 3" d="M24 23h136v187H24z"/>
      ${got ? text(60, i ? tr('ЖАРА', 'HEAT') : tr('ХОЛОД', 'COLD'), 22, color, 92) +
        print + text(154, '№ 7–20', 19, color, 92) +
        `<path stroke="${color}" stroke-width="1.5" fill="none" d="M39 167h106v26H39Z"/>` +
        text(187, tr('ПОГАШЕН', 'PAID'), 14, color, 92) : ''}</g>`
  }).join('')
  return sheet(id, halves + '<path d="M170 10v217" stroke="#945b3e" stroke-width="4" stroke-dasharray="7 5"/>', '#eae1c6', 234)
}

// These are the poster cats' actual coats, including the eyes. The small
// drawings keep the ear tufts, cheek markings and a different pose for each.
const colour = value => '#' + value.toString(16).padStart(6, '0')
const poses = {
  cream: [-6, -2, 0], apricot: [7, 0, 1], ash: [-9, 1, -3],
  soot: [9, 0, 0], patches: [2, 2, -1], brick: [-3, -2, 1],
  chocolate: [10, -2, 2], lynx: [-4, 1, 0], ember: [-7, 0, 2],
}
function portrait(name) {
  const { coat } = hiders.find(cat => cat.name === name)
  const paint = pelt(coat, name), fur = colour(paint.fur), patch = colour(paint.dark)
  const iris = colour(paint.iris), muzzle = colour(paint.muzzle)
  const [tilt, dx, dy] = poses[coat], pen = '#332b33'
  const lynx = coat === 'lynx', soft = coat === 'apricot', sleepy = coat === 'soot'
  const ears = soft ? 13 : lynx ? -5 : 0
  const side = sign => {
    const wink = coat === 'chocolate' && sign === 1
    const eye = wink ? `<path stroke="${pen}" stroke-width="3.5" fill="none" d="M10 0Q20-10 31-3"/>`
      : `<g transform="translate(20 -2) rotate(-8) scale(1 ${sleepy ? .61 : soft ? 1.22 : 1})">
        <ellipse rx="11.6" ry="9.3" fill="${pen}"/>
        <ellipse rx="9.5" ry="7.6" cy=".6" fill="${iris}"/>
        <ellipse rx="${soft ? 7.5 : 5.6}" ry="7.7" cx="${sign * dx}" cy="${dy * .55}" fill="#201d28"/>
        <circle cx="${sign * (dx - 3)}" cy="-3" r="2.4" fill="white"/>
      </g>`
    return `<g transform="scale(${sign} 1)">
      <g transform="rotate(${ears} 28 -25)">
        ${lynx ? `<path stroke="${patch}" stroke-width="3.2" d="M36-41l8-23m-6 22 12-16"/>` : ''}
        <path d="M12-24Q37-54 42-49Q46-45 42-8Z" fill="${fur}" stroke="${pen}" stroke-width="3"/>
        <path d="M22-25L39-43L37-13Z" fill="#dc8b7c"/>
        <path d="M32-18l8-10-3 10 5-2-1 8" fill="${muzzle}"/>
      </g>
      ${eye}
    </g>`
  }
  const pattern = lynx
    ? '<path d="M-4-27h7l-2 8h-4zm-13 5 5-1 3 6-6 1zm28-2 6 1-1 7-7-1zM32 6l7-3-1 5-5 2zm-64 0-7-3 1 5 5 2z"/>'
    : coat === 'patches'
      ? '<path d="M-35-16Q-29-32 1-33Q23-34 35-17Q31-6 23-9Q6-21 0-15Q-13-4-35-16Z"/><path d="M-22-22Q-36-19-40-3Q-16 13-10-11L-4-25Z" fill="#e8aa7a"/>'
      : '<path d="M-5-32l5 17 6-17zm-17 5 14 13-4-16zm34-3-4 16 14-13zM-44-3l12 7-11 1zm88 0L32 4l11 1zM-42 10l13 2-11 4zm84 0-13 2 11 4z"/>'
  return `<g transform="translate(99 99) rotate(${tilt})" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cy="4" rx="58" ry="57" fill="${patch}" opacity=".16"/>
    <path d="M-45-6C-40-44 40-44 45-6L49 9L44 8L46 16Q37 39 0 40Q-37 39-46 16L-44 8L-49 9Z"
      fill="${fur}" stroke="${pen}" stroke-width="3"/>
    <g fill="${patch}">${pattern}</g>
    ${side(-1)}${side(1)}
    <path fill="${muzzle}" d="M0-6C6-3 4 8 17 10Q32 13 29 25Q21 37 0 37Q-21 37-29 25Q-32 13-17 10C-4 8-6-3 0-6Z"/>
    ${coat === 'chocolate' ? `<path d="M-6 25Q0 42 7 25Z" fill="#f18387" stroke="${pen}" stroke-width="2"/>` : ''}
    <path d="M-6 13Q-6 9 0 10Q6 9 6 13L0 18Z" stroke="${pen}" stroke-width="2" fill="#d17977"/>
    <path d="M0 18v3q-7 9-13 2m13-2q7 9 13 2" stroke="${pen}" stroke-width="2.4" fill="none"/>
    <path d="M-23 15l-34-6m36 10-40 3m40 1-30 11M23 15l34-6m-36 10 40 3m-40 1 30 11" stroke="${pen}" stroke-width="1.6"/>
  </g>`
}

const paw = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size}) rotate(-12)" fill="${red}">
  <path d="M-10 6Q-3-9 4-2Q18 11 7 11L0 9Q-13 14-10 6"/>
  <ellipse cx="-13" cy="-5" rx="3" ry="4"/><ellipse cx="-5" cy="-11" rx="3.6" ry="5"/>
  <ellipse cx="5" cy="-11" rx="3.6" ry="5"/><ellipse cx="13" cy="-5" rx="3" ry="4"/></g>`

function strip(id) {
  const cat = posterOf(id.slice(5)), called = tr(...cat.called)
  const paper = ['#f6f4ea', '#f8f2de', '#fdf6c9'][posters.indexOf(cat) % 3]
  const card = body => sheet(id, `<path d="M0 0h23v184H0z" opacity=".09" fill="#ab742e"/>
    <path d="M23 0v184" stroke="#a6805f" stroke-width="2" stroke-dasharray="4 5"/>${body}`, paper, 184)
  const front = card(portrait(cat.name) + text(57, tr(...cat.title), 16, red, 242) +
    text(97, called, 31, ink, 242) + paw(242, 133, .91) +
    `<path fill="none" stroke="${red}" stroke-width="2" d="M181 131l36 1m50-1 35-1"/>`)
  const { size, lines } = layOut(tr(...cat.words), 278, 116, (line, pt) => line.length * Math.min(pt, 18) * .61)
  const font = Math.min(18, size), step = font + 5
  const back = card(paw(176, 30, .68) + lines.map((line, i) =>
    text(108 + (i - (lines.length - 1) / 2) * step, line, font, blue, 176)).join(''))
  return { front, back }
}

export function townPaper(id, s, bag) {
  if (id.startsWith('tracing-')) {
    const note = sketches.find(n => n.id === id.slice(8))
    const image = wallDetail(note).toDataURL()
    return { front: `<svg viewBox="0 0 320 240" aria-label="${tr(...note.words)}"><image href="${image}" width="320" height="240"/></svg>` }
  }
  if (id === 'impressions') return loop(id, bag)
  if (id.startsWith('strip')) return strip(id)
  if (id === 'coupons') return { front: coupon(id, bag.hatchMask) }
  if (id === 'calendarLeaf') return { front: calendar(id, bag.calendar, s),
    ...(doubleSided(id, bag) && { back: quarryTrain(id, s, bag) }) }
  if (id === 'ownerNote') return { front: sheet(id, `${text(54, tr('Спасибо за Тишку!', 'Thanks for finding Tishka!'), 18, blue)}
    <path stroke="${red}" stroke-width="2" stroke-dasharray="3 5" d="M31 77h278M31 246h278"/>
    <g transform="translate(0 70) scale(.92)">${portrait('Tishka')}</g>
    <g transform="translate(162 82) scale(3.2)">${craftArt('signal', 1)}</g>
    ${text(281, tr('Сигнальный свисток', 'Signal whistle'), 21)}`, '#f6eddc', 314),
    back: sheet(id, `${text(42, tr('Банка и стаканчик', 'A tin and a cup'), 21, blue)}
      <g transform="translate(49 66) rotate(-8 39 39) scale(1.65)">${materialArt('tin')}</g>
      <g transform="translate(205 68) rotate(8 39 39) scale(1.65)">${materialArt('cup')}</g>
      <path stroke="${red}" fill="none" stroke-width="3" stroke-linecap="round"
        d="M159 109h22m-11-11v22M90 155q0 32 39 35l-8-9m8 9-11 6M246 155q-5 34-34 32l6-9m-6 9 10 7"/>
      <g transform="translate(132 151) scale(1.52)">${craftArt('signal', 1)}</g>
      ${text(257, tr('Позвала одного.', 'I called one.'), 19, blue)}
      ${text(284, tr('Пришли все остальные.', 'All the others came.'), 19, blue)}`, '#f6eddc', 314) }
}
