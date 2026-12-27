import { claimStamp } from './claimPaper.js'
import { tr } from './language.js'
import { carbonLabel } from './pencil.js'
import { doorPapers } from './paperPlan.js'
import { paperOverlay } from './paperOverlay.js'

export const doorSheet = (id, bag) => doorPapers.includes(id) &&
  ['pending', 'return', 'sent'].includes(bag.claimStage) && bag.paperSeen(id)

export function matchDoors(bag) {
  if (!bag.canMatchDoors) return
  return paperOverlay({ start: [42, -36], bounds: [60, 48], tolerance: 7, step: 6 },
    bag.knows('door-sketch'), () => bag.canMatchDoors && (bag.knows('door-sketch') || bag.learn('door-sketch', true)))
}

const targets = [[93, 73], [327, 247]]
const grid = Array.from({ length: 26 }, (_, i) =>
  `M${85 + i * 10} 54v212` + (i < 21 ? `M76 ${60 + i * 10}h268` : '')).join('')

const serial = '<text x="242" y="250" font-size="16" fill="#254661" stroke="none">№ 7–20</text>'
const bulb = `<g transform="translate(175 70) rotate(-8)">
    <circle r="10" fill="#ffc555"/><path d="M-3 7l-1-8 4 3 4-3-1 8M-5 8H5L4 16H-4Z"/>
    <path d="M-15-4l-5-3m34 3 6-3M-5 12l10-1" stroke="#b85529"/>
  </g>
  <text x="196" y="81" fill="#254661" stroke="none" font-size="20">06:00</text>`

// Each watermark points to its partner, without supplying its missing lines.
export function doorOverlay(bag, only) {
  const title = only === 'duplicate' ? tr('Два синих кольца. Лампочка, 06:00.', 'Two blue rings. A bulb, 06:00.')
    : only === 'tracing-call' ? tr('Два красных крестика. № 7–20.', 'Two red crosses. № 7–20.')
    : tr('Копия и калька с лампочкой. Два кольца и два крестика.',
      'Duplicate and light bulb tracing. Two rings and two crosses.')
  const frame = only === 'duplicate' ? '46 44 328 232' : only ? '76 54 268 212' : '0 0 420 320'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${frame}" width="100%" height="100%"
    role="img" aria-label="${title}" font-family="DejaVu Sans Mono, monospace" font-weight="bold"
    fill="none" stroke="#254661" stroke-linejoin="round" stroke-linecap="round" stroke-width="2">
    ${only === 'tracing-call' ? '<rect x="76" y="54" width="268" height="212" fill="#f6ecd0" stroke="none"/>' + serial : duplicate(bag)}
    ${only === 'duplicate' ? `<g opacity=".7">${bulb}</g>` : tracing(only ? '' : beams(bag))}
  </svg>`
}

function beams(bag) {
  const tags = [137, 283].map(x => `<g data-door-tag="" transform="translate(${x} 138) rotate(${x < 210 ? -5 : 4})">
    <path d="M-16-8L0-17L16-8M14 6q9 6 1 15" stroke="#926027" stroke-width="1.3"/>
    <circle cy="-17" r="2.5" fill="#f6b44a"/>
    <path d="M-17-9H17V11H-17Z" fill="#fff5c9" stroke-width="1.6"/>
    ${claimStamp(bag.claim.mark, 0, 1, .25)}
  </g>`).join('')
  return `<g data-overlay-reveal="">
    <path fill="#ffe170" fill-opacity=".65" stroke="none" d="M196 156l-78-1 34-42 58 42 58-42 34 42-78 1z"/>
    <path d="M196 155h28" stroke="#fffaab" stroke-width="4"/>
    <path d="M210 139v-18m-10 20-6-10m26 10 7-11" stroke="#cb6724" stroke-width="3"/>
    ${tags}
  </g>`
}

// Solid colours and ring marks on the blue duplicate.
function duplicate(bag) {
  return `<rect x="46" y="44" width="328" height="232" rx="3" fill="#c3dcd9" stroke="#8eacae" stroke-width="1"/>
    <path d="M57 55v213M363 55v213" stroke="#688797" stroke-width="6" stroke-dasharray=".1 14"/>
    <path d="M68 45v230M352 45v230" stroke="#7e9fa5" stroke-width="1" stroke-dasharray="3 4"/>
    <path d="M86 94H334M86 219H334M86 222H334" stroke-width="1" opacity=".62"/>
    ${targets.map(([x, y]) => `<circle data-ring="" cx="${x}" cy="${y}" r="10" stroke-width="3"/>`).join('')}
    <g stroke="none">
      <path fill="#7e9ca0" d="M104 105l64-6 7 8-1 104-68-2zM250 106l8-7 57 5 1 106-64-1z"/>
      <path fill="#fffef8" d="M104 105l64-6-1 106-63 4z"/>
      <path fill="#a04131" d="M257 99l58 5 1 106-58-4z"/>
      <path fill="#722e2b" d="M304 104l11 1 1 105-12-1z"/>
      <path fill="#efa431" d="M201 168h18v34h-18z"/>
      ${serial}
    </g>
    ${claimStamp(bag.claim.mark, 107, 244, .48)}
    <svg x="130" y="231" width="102" height="26">${carbonLabel(bag.pencil)}</svg>
    <path d="M132 259h100" stroke-dasharray="1 4" stroke-width="1"/>`
}

// The graph sheet supplies the missing outlines, hardware and torch.
function tracing(reveal) {
  return `<g data-overlay-sheet="">
    <path d="M76 54H344V266H76Z" fill="#fff2c5" fill-opacity=".25" stroke="#ead9a7" stroke-width="1"/>
    <path d="${grid}" stroke="#407896" stroke-width=".65" opacity=".23"/>
    <path d="M77 54h267M76 54v212" stroke="#fff9dc" stroke-width="1.5"/>
    ${targets.map(([x, y]) => `<path data-cross="" d="M${x - 6} ${y}h12m-6-6v12" stroke="#b33a24" stroke-width="3"/>`).join('')}
    ${bulb}
    <path d="M104 105l64-6-1 106-63 4zM168 99l7 8-1 104-68-2M111 111l50-5-1 93-49 3z"/>
    <path d="M115 114l42-4-1 85-41 3zM120 126l8-9m-8 16 5-6" stroke-width="1" opacity=".6"/>
    <path d="M148 153h7v20h-7z" fill="#a7b8b4"/><path d="M152 160h-19v4h19z" fill="#dfa347"/>
    <path d="M257 99l58 5 1 106-58-4zM257 99l-7 7 2 103 64 1M304 104v105"/>
    <path d="M287 150h23v8h-23z" fill="#e6824d"/><path d="M290 154h.2m16 0h.2" stroke-width="3"/>
    <g transform="translate(298 164) rotate(-17)">
      <path d="M-5 0v-5a5 5 0 0 1 10 0v5" stroke-width="3"/>
      <rect x="-9" width="18" height="14" rx="2" fill="#263349"/>
      <path d="M0 6V9" stroke="#ffcf65" stroke-width="3"/>
    </g>
    <path d="M201 171h18v31h-18zM195 156h30v8l-6 8h-18l-6-8zM201 198h18" stroke-width="3"/>
    <rect x="195" y="155" width="30" height="8" rx="2" fill="#425a70"/>
    <path d="M207 180h6M203 207h14M99 212h45m113 0h65" stroke-width="3"/>
    ${reveal}
  </g>`
}
