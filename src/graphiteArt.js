import { impressions } from './graphite.js'
import { tr } from './language.js'

// Impressions left in the paper under the drawings. One prop from each
// visitor's entry makes a second appearance at the other end of the walk.
const lines = {
  lid: ['Крышка термоса', 'A thermos cap',
    'M-22-5a23 17 12 1 0 46 6a23 17 12 1 0-46-6ZM-16-5a17 12 12 1 0 34 5a17 12 12 1 0-34-5ZM-22-4l-2 8q4 18 26 17q15 1 20-11l2-8M-16 11l-1 4m5-2-1 4m6-2v4m5-3v4m6-4v4M16-22l2-4m4 7 6-3m-4 8h5'],
  feet: ['Мокрые следы', 'Wet footprints',
    'M-28 13q8-6 12-4t4 9q-1 4-11 4l-4-1ZM-9 12l6 1q2 7-2 8h-5ZM-14-12q13-9 18 0l-1 5q-3 5-13 4ZM7-12l5-2 3 6-6 2ZM4 5Q16 0 20 5l1 7-5 3H8ZM25 5h5l1 7-6 1ZM-27-3l-1-1m50 21 2 3m-22 2v3M22-17h2'],
  shore: ['Домик на пляже', 'A cabin by the beach',
    'M-19 11v-17l13-9L8-5v15ZM-23-4l16-15 20 1 13 13H10L-7-17M9 8l14-1V-4M-11 10V1h9v9M12-1h6v4h-6ZM-30 12l19 1m19-1 21 1M-23 19q6-5 14 0t14-1t15 1M-18 24h16m10-1h5M-24 0l-2-19-6 11 10-2'],
  bell: ['Школьный звонок', 'A school bell',
    'M-20 13Q-12 9-12-3q0-14 12-14t13 16q0 8 9 14ZM-3-17a4 4 0 1 1 7 0M-4 14q5 13 10 0M-13 8l29-1M-6-5q1-6 5-6M-24-12l-5-4m7 13-8-1m49-10 5-7m-1 15 9-4'],
  dome: ['Купол храма', 'A church dome',
    'M-23 22h48M-17 21V6L-1-3 16 6v15M-8 6V1m15 4v-6M-13-5q-7-10 12-17Q15-17 12-6ZM-1-21v-10m-5 4H4m-9 48V11q5-9 10 0v10M-12 8v4m24-4v4M-27 19l-1-26-4 18m57 7 2-27 5 17'],
  pencil: ['Карандаш', 'The pencil',
    'M-27 17l6-13 33-24 7 10-32 25ZM-21 4l8 11m-11-5 5 5M-16 9L15-15m-2-4 6-5 8 11-7 4M-8-2v-8l-4-3m5 17 3 9 7-1M8-2l4 7 6-1M-30 23q14-7 27-2t27 0'],
  house: ['Вид над улицей', 'A view over the street',
    'M-30 13q24-6 57-1M-26 7V-4h18V8ZM-29-4l11-9L-5-5ZM-22 2h4m4 0h2M1 8V-1h15v10M-2-1l9-6 11 6ZM6 5h4m14 3-1-19-4 9h8M-25 23Q4 10 21 19l4-1M0-16a9 9 0 1 1 17 0ZM-31-16h18m26 3h13'],
  cup: ['Чай в стакане', 'A glass of tea',
    'M-16 17q-27 6 17 6t19-5M-14-10l3 27q17 4 25 0l2-27ZM-14-10q12-6 30 0m-29 6h28M-9-3l3 16M7 1l9-25M-6-17q-4-4 0-9M0-15q3-5 0-9M-23-12l-3 8 4-2'],
  frost: ['Иней', 'Frost',
    'M0-25v50M-22-13l44 26M-22 13l44-26M-8-21l8 7 7-7m0 42-7-8-8 8M-23-4l11-3-2-11m38 22-12 2 2 13M-24 4l12 2-1 11m36-21-11-3 2-11M-5-4l5-3 6 4v6L0 7l-5-3Z'],
  mitten: ['Варежка', 'A mitten',
    'M-9 14q-4-10-13-16-2-12 11-5l4 2q-2-25 12-21 16 1 10 27l-4 14ZM-10 14l23 1-1 9-24-2ZM0-10l10 10M9-10 0 0M-2-5h14M4-12V3M-7 16l-1 5m6-5v5m5-4v5m6-5v5M-11 20q-13 5-16-4t-7-2'],
  lake: ['Озеро под обрывом', 'Lake below the cliff',
    'M-32 8l10-19 11 1 7 18m-18-18 4 11M-28 9l44-2M5 5V-22L-5-5h18L6-18M4-4l-10 7h21l-7-6m13 13-1-22-5 11 12 1-6-10M-22 16q5-4 10-1t11 0t11 0t14-1M-15 22h10m3 1h5M-18 0l-1 4'],
  quarry: ['Уступы карьера', 'Quarry benches',
    'M-30-11h12v9h9v10H2v10h7V7h12v-19h11M-30-3h5V8h9l1 8h11v8m18-2v-9h11V4h5M-12-12l9-7 11 6 8-4M-4 23h22M-21-14v-11m-6 0h13M-27 13v5m6-5v4'],
}

const circle = 'M-35-6l4-12 11-9 13-5 21 2 15 9 5 18-3 16-10 13-18 8-23-7-13-14Z'
const strokes = `<pattern id="leadLines" patternUnits="userSpaceOnUse" width="41" height="13" patternTransform="rotate(-24)">
  <rect width="41" height="13" fill="#53616a"/>
  <path d="M-2 1L40 2M-1 4L31 3M4 7l39-1M-4 10h46M-3 13l21-2" stroke="#313d4a" stroke-width="1.3" opacity=".8"/>
  <path d="M3 4h20m-8 4h21M1 11h13" stroke="#cfbdad" opacity=".25"/></pattern>`
const stub = `<g data-lead-tip transform="translate(22 87) rotate(-35)" pointer-events="none" stroke="#533623" stroke-width="1.2" stroke-linejoin="round">
  <path d="M0 0L21-8H86V8H21Z" fill="#f2cf95"/>
  <path d="M0 0L8-3 7 3Z" fill="#1f3741"/>
  <path d="M86 8H21L16 3l7-4-5-5 3-2h65Z" fill="#e6a332"/>
  <path d="M23-4h61" stroke="#fce6a6" stroke-width="3"/>
  <path d="M17 3h66v4H21Z" fill="#a64d29" stroke="none"/>
  <path d="M77-8h10V8H77Z" fill="#2b5e52"/>
  <path d="M37-2v4m-3-2h6m6 0h17"/>
</g>`

export const drawingName = (id, i) => tr(...lines[impressions[id][i][0]].slice(0, 2))

// The three impressions fit the stub of a route kept in the paper wallet.
export const graphiteStrip = id => impressions[id].map(([key], i) =>
  `<g transform="translate(${18 + i * 35} 0) rotate(${i === 1 ? -9 : 4}) scale(.47)">
    <path d="${circle}" fill="#3c5056"/>
    <path d="${lines[key][2]}" fill="none" stroke="#fff7d6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`).join('')

export function pressureDrawing(id) {
  const clues = impressions[id]
  const pictures = clues.map(([kind, x, y], i) =>
    `<g transform="translate(${x} ${y}) rotate(${[5, -7, 3][i]})"><path d="${lines[kind][2]}"/></g>`).join('')
  const between = 'M' + clues.map(([, x, y]) => x + ' ' + y).join('L')
  const group = (d, colour, width) => `<g transform="translate(0 ${d})" stroke="${colour}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round">${pictures}</g>`
  return `<svg data-graphite viewBox="0 0 340 154" tabindex="0" role="application" aria-label="${tr('Продавленные линии', 'Dents in the paper')}"
    aria-description="${tr('Проведите карандашом по вмятинам. Стрелки выбирают след, пробел заштриховывает.', 'Shade the marks. The arrow keys choose an impression. Space rubs it.')}">
    <defs>${strokes}
      <mask id="leadMarks">
        <path data-shading fill="none" stroke="white" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>
        ${clues.map(([, x, y], i) => `<path data-patch="${i}" d="${circle}" transform="translate(${x} ${y}) scale(1.16)" fill="white"/>`).join('')}
      </mask>
    </defs>
    <path d="${between}" fill="none" stroke="#8c795e" opacity=".27" stroke-dasharray="2 6" stroke-linecap="round" stroke-width="2"/>
    <g stroke-dasharray="12 7 5 4" opacity=".78">${group(1.2, '#fffbdb', 3)}${group(0, '#a79574', 1.1)}</g>
    <g mask="url(#leadMarks)">
      <rect width="340" height="154" fill="url(#leadLines)"/>
      <path d="${between}" stroke="#f4e9b2" stroke-dasharray="2 5" opacity=".54" stroke-width="2" fill="none"/>
      ${group(1, '#242844', 3.5)}${group(0, '#fff5d0', 2.35)}
    </g>${stub}
  </svg>`
}
