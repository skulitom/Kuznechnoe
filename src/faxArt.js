import { claimStamp } from './claimPaper.js'
import { carbonLabel } from './pencil.js'
import { rollerMarks } from './homePrint.js'
import { tr } from './language.js'
import { storyDate } from './storyClock.js'

// Cut the feed holes out of the sheet so the surface behind it shows through.
const holes = Array.from({ length: 22 }, (_, i) =>
  `M7 ${10 + 20 * i}a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z
   M326 ${10 + 20 * i}a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z`).join('')

const sketch = `<g transform="translate(53 105) scale(2)" fill="none" stroke="#304961"
    stroke-linejoin="round" stroke-linecap="round" stroke-width="1.5">
  <path stroke-width=".7" d="M7 83l12-1m-1 4 41 2m-9 2h31m-8-5 26-10m-10 6 18-6"/>
  <path opacity=".18" fill="#304961" stroke="none" d="M17 83l51 5 35-15-39-5z"/>
  <path fill="#304961" d="M78 69l1 6a4 4 0 1 0 7-4l-1-6z"/>
  <path fill="#e1dcca" d="M30 76a5 5 0 1 0 6 1m26 1a5 5 0 1 0 6 1"/>
  <path stroke-width="2.6" d="M33 81h.1M65 83h.1"/>
  <path fill="#e1e4d8" d="M12 23l14 54 47 3 19-14 3-44-69-4z"/>
  <path fill="#adbdb6" d="M70 28l3 52 19-14 3-44z"/>
  <path fill="#304961" d="M12 23l58 5 25-6-70-9z"/>
  <path fill="#cad6ce" d="M17 20L11 5l63 1 18 15-21 2z"/>
  <path d="M15 8l48 1 10 11m-57 3 54 5 25-6M13 26l57 5 24-6M69 28l4 51M21 35l9 37 38 3"/>
  <path stroke-width=".85" d="M22 11l3 7m1-7 3 7m3-7 2 5m34-7 12 11M19 29l47 5
    M24 35l7 31m5-19 5 23m6-21 4 21m8-34 3 34M78 35l1 32 8-4 2-32m-7 6v21
    M75 76l15-13m-15 9 7-5m-7 1 2-2M31 74l-2 1m7-1-2 2m7-1-2 1"/>
  <path fill="#faf1d7" d="M30 24l27 3-2 18-27-4zM30 25l11 12 16-10"/>
  <path stroke-width=".9" d="M29 40l9-6m7 1 9 9"/>
  <circle cx="62" cy="29" r="2.2" fill="#faf1d7"/>
  <path stroke-width="1.25" d="M62 29C71 9 100 10 99 26s-12 12-7 6 1 16 14 11"/>
  <g transform="translate(103 35) rotate(13)" stroke-width="1.3">
    <path fill="#e6a642" d="M0 0h7v31H0z"/>
    <path fill="#c6523a" d="M0 0h7v6H0z"/>
    <path fill="#ffdfa4" d="M0 31l3.5 9L7 31z"/>
    <path stroke-width=".8" d="M0 8h7M2 10v19m3-19v19"/>
    <path fill="#304961" d="M2.5 37h2l-1 3z"/>
  </g>
</g>`

function stamp(x, angle, ink, time, label) {
  return `<g transform="translate(${x} 346) rotate(${angle})" fill="${ink}" text-anchor="middle" opacity=".93">
    <g stroke="${ink}" fill="none">
      <rect x="-60" y="-35" width="120" height="70" rx="3" stroke-width="2.6" stroke-dasharray="62 1 14 2 93 1 4 1 50 .7"/>
      <path d="M-56-31H56V31H-56Z M-56 7H56" stroke-width="1.2"/>
    </g>
    <text y="0" font-size="29" letter-spacing="1.5">${time}</text>
    <text y="24" font-size="15">${label}</text>
  </g>`
}

// The train is printed across a perforation. Only the player can move it
// from this sheet to the bare patch of wall next to the study television.
function tearOff() {
  return `<g data-tear-off="" aria-label="${tr('Отрывной календарь', 'Tear-off calendar')}">
    <path d="M25 354H316" stroke="#896e55" stroke-width="2" stroke-dasharray="4 4"/>
    <path fill="#225064" d="M36 366h76v60H36z"/>
    <path fill="#f8edce" d="M38 383h72v41H38z"/>
    <text x="74" y="379" text-anchor="middle" font-size="13" fill="#f8edce">${tr('ИЮНЬ', 'JUNE')}</text>
    <text x="74" y="418" text-anchor="middle" font-size="40" fill="#b53e2c">14</text>
    <path fill="#f8edce" d="M96 407h5v3h-5z"/>
    <g transform="translate(215 409) scale(1.9)">
      <path d="M-40 0v-18h3v-4h21v4h3v15h3v-10h5v-3h14v3h4v10h3v-10h22V0z"/>
      <path fill="#f8edce" d="M-37-15h6v5h-6zm15 0h6v5h-6z"/>
      <path stroke="#f8edce" stroke-width="2" stroke-dasharray="2 4" d="M-7-8h19m7 0h18"/>
      <path stroke="#ab422c" stroke-width="3" d="M-42-6h29"/>
      ${[-35, -19, -6, 8, 20, 34].map(x => `<circle cx="${x}" r="3.5"/>`).join('')}
      <path stroke="#243e50" fill="none" d="M-45 4h90m-90 3h90"/>
    </g></g>`
}

export function faxArt(bag) {
  const signed = bag?.knows?.('addressed'), pinned = signed && bag.pinnedDate
  const header = signed ? tr('ОБРАТНЫЙ АДРЕС', 'RETURN ADDRESS') : tr('ВЫВОЗ', 'COLLECTION')
  const description = signed ? tr('Моя метка рядом с рисунком бака. Обратный адрес — дом.',
    'My mark beside the drawing of a bin. The return address is home.')
    : tr('Бак с конвертом и карандашом на бечёвке', 'Bin with an envelope and a pencil on a string')
  const image = signed ? `<g transform="translate(8 52) scale(.62)">${sketch}</g>
    <g data-address="" color="#274f7a">
      ${claimStamp(bag.claim.mark, 194, 156, .78)}
      <text x="264" y="154" font-size="19" text-anchor="middle">${tr('Дом', 'Home')}</text>
      <text x="264" y="173" font-size="11" text-anchor="middle">${tr('Новостроек, 4', '4 Novostroyek')}</text>
      <svg x="167" y="190" width="138" height="38">${carbonLabel(bag.pencil)}</svg>
      <path stroke="#274f7a" stroke-dasharray="4 3" d="M167 230H304"/>
    </g>` : sketch
  const height = pinned ? 354 : 440
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${height}" width="340" height="${height}" overflow="hidden"
      role="img" aria-label="${description}"
      font-family="DejaVu Sans Mono, monospace" font-weight="bold" fill="#283d50">
    <path fill="#f7eed6" fill-rule="evenodd" d="M0 0H340V440H0Z${holes}"/>
    <path stroke="#aa8d61" opacity=".6" stroke-dasharray="3 3" d="M21 0v440M319 0v440"/>
    <path fill="#d9bb81" opacity=".17" d="M22 0H319V12L22 5zM22 430l297-6v16H22z"/>
    <text x="34" y="37" font-size="15">${storyDate().toUpperCase()}</text>
    <text x="306" y="37" text-anchor="end" font-size="15">№ 7–20</text>
    <path stroke="#283d50" stroke-width="2" d="M34 48h272M34 98h272"/>
    <path stroke="#283d50" d="M34 52h272M34 102h272"/>
    <text x="170" y="86" text-anchor="middle" font-size="${signed ? 24 : 32}" letter-spacing="2.5">${header}</text>
    ${image}
    ${rollerMarks()}
    <g transform="translate(0 ${signed ? -55 : 0})">
    ${stamp(103, -4, '#315f90', '05:59', tr('Принято', 'Received'))}
    ${stamp(237, 3, '#a24233', '06:01', tr('Отправлено', 'Posted'))}
    </g>
    ${signed ? (pinned ? '' : tearOff()) : '<path stroke="#675f51" stroke-width="1.2" stroke-dasharray="2 2" d="M171 412h133"/>'}
    <path opacity=".1" fill="#704e31" d="M0 211l112 8 228-2-215 5L0 219zM0 224l122-2 218-5v11l-96-5z"/>
    <path stroke="#fff9e9" opacity=".48" fill="none" d="M0 220l125 2 215-5"/>
  </svg>`
}
