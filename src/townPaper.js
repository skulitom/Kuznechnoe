import { tr } from './language.js'
import { posterOf } from './posterPlan.js'
import { comparisonId, fullLoop, loopSites } from './loopIds.js'
import { comparisonFor, traced } from './loopNotes.js'
import { loopPrint, thumbprint } from './loopPrint.js'
import { gravelDeparture, storyDate } from './storyClock.js'
import { paperNames } from './paperPlan.js'
import { sketches } from './notePlan.js'
import { wallDetail } from './notes.js'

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

function calendar(id, { count, empty = 0 }) {
  const train = `<g fill="${ink}"><path d="M-22 0v-14h29v-8h13V0zM-38 0v-12h13V0z"/>
    <circle cx="-12" r="4"/><circle cx="12" r="4"/></g>`
  const time = [Math.floor(gravelDeparture / 60), gravelDeparture % 60].map(n => String(n).padStart(2, '0')).join(':')
  const line = Array.from({ length: count }, (_, i) => `<g transform="translate(${170 + (i - (count - 1) / 2) * 100} 347)">
    <path d="M-44 4h88m-88 5h88" stroke="${ink}"/>${empty & (1 << i) ? '' : train}</g>`).join('')
  return sheet(id, `<path fill="${ink}" d="M0 0h340v58H0z"/>
    ${text(40, tr('И Ю Н Ь', 'J U N E'), 27, '#f8edce')}
    <text font-family="Georgia,serif" font-size="225" fill="${red}" x="170" y="231">14</text>
    <path fill="#f8edce" d="M216 175h14v6h-14z"/>${rule(248)}
    ${text(282, tr('ВТОРНИК', 'TUESDAY'), 30)}${text(310, time, 17, red)}${line}`)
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
    return `<g transform="translate(${i * 156} 0)" opacity="${got ? 1 : .25}">
      <path fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="6 3" d="M24 23h136v187H24z"/>
      ${got ? text(60, i ? tr('ЖАРА', 'HEAT') : tr('ХОЛОД', 'COLD'), 22, color, 92) +
        text(116, i ? '☀' : '❄', 48, color, 92) + text(154, '№ 7–20', 19, color, 92) +
        text(187, tr('ПОГАШЕН', 'PAID'), 14, color, 92) : ''}</g>`
  }).join('')
  return sheet(id, halves + '<path d="M170 10v217" stroke="#945b3e" stroke-width="4" stroke-dasharray="7 5"/>', '#eae1c6', 234)
}

function strip(id) {
  const cat = posterOf(id.slice(5))
  const words = tr(...cat.words).split(' '), lines = ['']
  for (const word of words) {
    if (lines.at(-1).length + word.length > 27) lines.push('')
    lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word
  }
  const card = body => sheet(id, '<path d="M24 0v184" stroke="#bd8b64" stroke-width="3" stroke-dasharray="4 6"/>' + body, '#ffe9b2', 184)
  return { front: card(text(45, tr(...cat.title), 17, red) + text(96, tr(...cat.called), 37) +
    '<path fill="none" stroke="#24455a" stroke-width="3" d="M143 149v-34l15 12q12-5 24 0l15-12v34q-27 23-54 0Zm14-12v6m26-6v6m-16 3h6"/>'),
  back: card(lines.map((line, i) => text(96 + (i - (lines.length - 1) / 2) * 25, line, 17, blue, 180)).join('')) }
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
  if (id === 'calendarLeaf') return { front: calendar(id, bag.calendar) }
  if (id === 'ownerNote') return { front: sheet(id, `${text(54, tr('Спасибо за Тишку!', 'Thanks for finding Tishka!'), 18, blue)}
    <g fill="none" stroke-width="3" stroke-linejoin="round">
      <path stroke="${red}" d="M0 138q102-92 95-22t-32-10q6-38 73 10t99-11q-44-49-46 25t153-12"/>
      <path stroke="${ink}" d="M77 177h156l33 29-30 35H124a34 34 0 1 1 0-64M155 178v20h26v-20m-27 39h98m-25-40v61"/>
      <circle cx="98" cy="210" r="16" stroke="${ink}"/><path d="M271 180l15-14m-7 32 22-5m-29 23 19 10" stroke="${red}"/>
    </g>${text(281, tr('Сигнальный свисток', 'Signal whistle'), 21)}`, '#f6eddc', 314) }
}
