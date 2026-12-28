import { binKey } from './claimPlan.js'
import { tr } from './language.js'
import { rollerMarks } from './homePrint.js'
import { carbonLabel } from './pencil.js'
import { storyDate } from './storyClock.js'

export function lidPaper(bag, lid) {
  const { stage, source } = bag.claim
  if (!stage || stage === 'slip') return 'envelope'
  if (source === binKey(lid)) return
  if (stage === 'posted' || stage === 'copy' || ['tuned', 'pending', 'return'].includes(stage) && !bag.hasPaper('duplicate'))
    return 'duplicate'
}

// From the lane, the set is on the left. The open bins alternate with closed ones.
const row = [0, 1, 2, 3].map(i => `<g transform="translate(${112 + 41 * i} ${57 - i}) rotate(${-2 + i})">
  <path fill="#ccd3bb" d="M0 0l35 1-4 33-26-1z"/>
  <path d="M5 4l3 26m22-25-3 25M1 9h-3v4h4m32-3h3v4h-3M8 34v4h4v-4m12 0v4h4v-4"/>
  <path fill="${i % 2 ? '#96a7a1' : '#405568'}" d="M0 0l5-6 26 1 4 6z"/>
  ${i % 2 ? '<path d="M0 2l35 1"/>' : '<path fill="#f6eacc" d="M10 0h13v8H10zM11 1l6 4 5-4"/><path stroke="#ad5a25" d="M25 4l-1 9"/>'}
</g>`).join('')

export function duplicateSketch() {
  const scene = tr('Пятнистый кот на телевизоре и коробка у четырёх баков. Печать «Солнышко».',
    'A patchy cat on a TV and a box beside four bins. A Solnishko stamp.')
  return `<svg viewBox="0 0 280 124" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" role="img" aria-label="${scene}">
      <g opacity=".6" stroke-width="1.3">
        <path d="M94 84l2-46 87-3m-87 9 111-4 66 2v38M7 103l115-5m13-2 138-3M19 110l32-2m141-7 39-2"/>
        <path d="M100 48l166-5" stroke-linecap="butt" stroke-dasharray="1 4" stroke-width="11"/>
        <path d="M93 40l-8-11 8 2-6-11 7 2-4-15 11 16-6-2 11 11-7-1 7 6m4 0 7-10-5 2 10-15 8 13-5-1 9 10"/>
      </g>
      <g transform="translate(225 21) rotate(4) scale(.95)" stroke="#a54f31" stroke-width="1.3">
        <path stroke-dasharray="2 2" d="M-44-18H44V18H-44Z"/>
        <circle r="14" fill="#f1c24e"/><circle r="16" stroke-dasharray="1 4" stroke-width="2.6"/>
        <path fill="#9c402a" d="M-39-6l78-1V7l-78-1z"/>
        <text y="4" stroke="none" fill="#ffeb94" font-family="sans-serif" font-size="11" font-weight="bold" font-style="italic" text-anchor="middle">СОЛНЫШКО</text>
      </g>
      ${row}
      <path fill="#c5a677" d="M83 86l16-7 20 2 14 14-6 13-35 3z"/>
      <path fill="#f0d2a1" d="M83 86l21 2 15-7 10-8 9 4-11 8 11 9-24 2-10-8-9 9-22-3z"/>
      <path d="M104 88l3 20m-11-23q-9-15 1-15t5 10l-1-7 9 3m-4 1 6-11 9 4-6 10"/>
      <g transform="translate(6 54) rotate(-4)">
        <path fill="#d4b78b" d="M1 0l58 1 15-5 3 41-14 9L2 45z"/>
        <path fill="#f7e4bd" d="M1 0l60-1 2 47L2 45z"/>
        <g transform="translate(62 0) scale(-1 1)">
          <path fill="#b5c7bd" d="M10 6q14-3 30 0 5 1 3 26-1 7-32 5Q2 37 6 11Z"/>
          <path d="M11 16l5-5m-5 10 10-10m28 14h8m-8 4h7m-7 4h7m-7 4h8M8 45v5h6v-5m37 1v5h6v-5"/>
          <circle cx="53" cy="9" r="3"/><circle cx="53" cy="18" r="3"/>
          <path fill="#95b4a0" d="M29-1l3-12 21 1 3 12z"/><path d="M35-5h15"/><circle cx="48" cy="-9" r="2" fill="#eeaf39"/>
        </g>
        <path d="M66 4l2 32m3-34 1 22"/>
        <g transform="translate(45 -1) rotate(4)" fill="#f9ebcf" stroke-width="1.4">
          <path fill="none" stroke-width="4" d="M10-6q9-6 12 3c2 7-4 15 3 17"/>
          <path d="M-7-10q-4-11 6-15 11-4 14 11Q21-2 13 0H-8q-5-1 1-4z"/>
          <path fill="#6f6559" d="M6-24q6 3 6 12Q2-6 3-15Z"/>
          <path d="M-12-22l-1-9 6 4q4-1 7 0l6-4-1 10q0 6-8 6t-9-7Z"/>
          <path fill="#be7746" d="M0-27l6-4-2 10-5-3z"/>
          <path d="M-9-22h2m6 0h2m-6 3h1M-2 0v-5"/>
        </g>
        <path stroke="#a4442d" d="M71 25q14 4 1 19t-6 19q13-3 3-7t14 1"/>
        <path d="M71 29q16-2 11 13t8 14m-1-3-2 6"/>
      </g>
    </svg>`
}

export const printerTray = `<path d="M62 58V42h90v16m-91 2h92l14 17v25H47V77zM48 77h118M66 96h82m-85 0-8 20h104l-10-20"/>
    <path d="M68 69h35m13 0h13M77 105h50"/>
    <circle cx="147" cy="86" r="3" fill="currentColor"/>`

// A small rubber stamp and the player's own pencil stroke are separate
// impressions. Only the three known dies can contribute shapes to the SVG.
const dies = [
  ['moon', 'Месяц', 'Moon', 'M2-24A25 25 0 1 0 24 1A21 21 0 0 1 2-24Z'],
  ['pine', 'Ёлка', 'Pine', 'M0-25L15-9H8L21 5H12L24 17H-24L-12 5H-21L-8-9H-15ZM0 17V26'],
  ['fish', 'Рыба', 'Fish', 'M-26 0Q-6-31 16 0Q-6 31-26 0ZM16 0L26-13V13ZM-8-14Q2 1-8 14M-15-3H-14'],
]
function stamp(die, x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale}) rotate(-5)" stroke="#274f7a" fill="none">
    <circle r="34" stroke-width="2.4" stroke-dasharray="34 1 31 2 20 1 15 2"/>
    <path stroke-linejoin="round" stroke-linecap="round" stroke-width="3" d="${die[3]}"/></g>`
}
export function claimStamp(mark, x, y, scale = 1) {
  const die = dies.find(([key]) => key === mark)
  return die ? stamp(die, x, y, scale) : ''
}
export function claimLabel(mark) {
  const die = dies.find(([key]) => key === mark)
  return die ? tr(die[1], die[2]) : ''
}

function face(title, height, stock, scene) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${height}" width="340" height="${height}"
    role="img" aria-label="${title}" font-family="DejaVu Sans Mono, monospace" font-weight="bold" fill="#284862" color="#304d66">
    <rect width="340" height="${height}" fill="${stock}" rx="3"/>${scene}</svg>`
}
const pencil = `<g transform="translate(266 63) rotate(24)" stroke="#70432c" stroke-width="1.6">
  <path d="M6 8c-43-25 26-39 22-69S11-51 22-57" fill="none"/>
  <path d="M0 0h12v105l-6 17-6-17Z" fill="#f4d198"/>
  <path d="M0 13h12v92l-4-4-4 4-4-4Z" fill="#e9a533"/>
  <path d="M0 0h12v12H0Z" fill="#aa503c"/><path d="M4 19v80" opacity=".6"/>
  <path d="M4 116h4l-2 6Z" fill="#384051"/></g>`

export function claimPaper(id, s, bag) {
  const title = tr('Конверт', 'Envelope')
  if (id === 'envelope') return {
    front: face(title, 220, '#eee0c0', `
      <path fill="#dbc394" d="M0 0H340L168 114Z"/><path fill="#f6e9c8" d="M0 0H340L168 106Z"/>
      <path stroke="#ac966c" d="M0 220L123 79M217 79L340 220M0 0L168 106L340 0" fill="none"/>
      <text x="168" y="38" text-anchor="middle" font-size="19">№ 7–20</text>
      <path d="M88 62H243" stroke="#ac966c" stroke-dasharray="3 3"/>
      ${dies.map((d, i) => stamp(d, 83 + i * 72, 157, .83)).join('')}${pencil}`),
  }
  const die = dies.find(([mark]) => mark === bag.claim?.mark)
  if (!die) return
  const mark = tr(die[1], die[2]), blue = '#d3e5dd'
  const heading = `<text x="21" y="32" font-size="15">${storyDate().toUpperCase()}</text>
    <text x="319" y="32" text-anchor="end" font-size="15">№ 7–20</text>
    <path stroke="#537489" stroke-width="1.5" d="M20 44H320M20 48H320"/>`
  const imprint = `${stamp(die, 78, 119, 1.19)}
    <text x="78" y="185" font-size="17" text-anchor="middle">${mark}</text>
    <svg x="136" y="87" width="181" height="56">${carbonLabel(bag.pencil)}</svg>
    <path d="M134 148H314" stroke="#385274" stroke-dasharray="3 3"/>`
  if (id === 'duplicate') return {
    front: face(mark, 238, blue, `${heading}${imprint}
      <path d="M16 209H324" stroke="#537489" stroke-dasharray="2 3"/>
      <path d="M321 193L288 236H336Z" fill="#879fa2" opacity=".45"/>
      <path d="M340 194L291 238L293 201Z" fill="#f7edd3"/>
      <g transform="translate(305 212) rotate(-29)" fill="#885f4e" opacity=".77">
        <path d="M-5 3q5-10 10 0t-5 3q-10 3-5-3Z"/>
        <ellipse cx="-7" cy="-2" rx="1.7" ry="2.5"/><ellipse cx="7" cy="-2" rx="1.7" ry="2.5"/>
        <ellipse cx="-2.6" cy="-6" rx="1.9" ry="2.8"/><ellipse cx="2.6" cy="-6" rx="1.9" ry="2.8"/>
      </g>`),
    back: face(tr('Рисунок на обороте', 'Sketch on the back'), 238, blue, `
      <path fill="#526c83" opacity=".1" d="M167 0L174 238H167Z"/>
      <svg x="14" y="30" width="312" height="168">${duplicateSketch()}</svg>
      ${stamp(die, 302, 205, .56)}`),
  }
  if (id === 'reply') return {
    front: face(mark, 350, blue, `
      <path fill="#f5e5bf" d="M0 0H340V268L251 350H0Z"/>
      ${heading}${imprint}${rollerMarks()}
      <path stroke="#be9568" d="M0 205L170 201L340 205" stroke-width="2" opacity=".5"/>
      <g transform="translate(120 269) rotate(-4)" fill="#973a30" text-anchor="middle">
        <rect x="-76" y="-39" width="152" height="77" rx="4" stroke="#973a30" stroke-width="3" fill="none"/>
        <text y="-10" font-size="16">${tr('Отправлено', 'Posted')}</text>
        <text y="24" font-size="30">06:01</text>
      </g>
      <path fill="#9b704f" opacity=".26" d="M340 268L250 350L233 255Z"/>
      <path fill="#fff5db" stroke="#bfa171" d="M340 268L251 350L244 263Z"/>`),
  }
}
