import { tr } from './language.js'

export const columns = 6, rows = 4, absent = 2 * columns + 3
export const className = () => tr('6 «Б»', 'Class 6B')
const ink = '#204d69', rust = '#a23b2a', teal = '#266e64'
const slants = [-3, 4, 1, -2, -5, 1, 2, -1, 6]

// All but one name has been inked in. Four dents survive at the blank
// place. In transmitted light the stamp on the front falls onto them.
export const desks = (draw, gap = absent) => Array.from({ length: columns * rows }, (_, i) =>
  draw(i, i % columns, Math.floor(i / columns), i === gap)).join('')

export function register(i, empty) {
  if (empty) return `<g fill="none" stroke="${rust}" stroke-width="1.65">
    ${[[-12, -7], [9, -9], [-7, 11], [13, 9]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="2.3"/>`).join('')}</g>`
  const tilt = slants[i % slants.length]
  return `<g transform="rotate(${tilt})" stroke="${ink}" fill="none" stroke-width="1.65" stroke-linejoin="round">
    <path d="M-14-9h27l2 17h-28Zm15 .5L2 8M-7 11q8 4 15 0" fill="#d3dfd544"/>
    <path d="M-10-5l6 3 2-4M-9 1h${4 + i % 4}m7-5h${5 + i % 3}m-7 4h6m-16 5h6" opacity=".8"/>
  </g>`
}

export const stool = colour => `<g stroke="${colour}" stroke-width="2.5" fill="none" stroke-linejoin="round">
  <path d="M-12-7l-2-13 20-3 3 14m-21 2l5 18 20-2-4-18ZM-7 11v8m20-10v8m-25-24v14m21-16V5"/>
  <path d="M-12-7l21-2 4 18-20 2Z" fill="${colour}" opacity=".68"/>
  <path d="M-13-17l19-3M-12-14l19-3"/>
</g>`

function landmark(x, y, number, colour) {
  return `<g transform="translate(${x} ${y}) rotate(-9)" fill="${colour}">
    <circle r="16" fill="#f6ecd4" stroke="${colour}" stroke-width="2"/>
    <text y="6" font-size="18">${number}</text></g>`
}

export function classRunDrawing() {
  const description = tr('Двадцать три тетради и четыре вмятины. Над школой — зелёная жестянка. За стадионом — две вешки и самописец.',
    'Twenty-three exercise books and four dents. A green tin above the school. Two survey poles and the recorder beyond the running track.')
  return `<svg x="0" y="0" width="340" height="440" viewBox="0 0 340 440" role="img" aria-label="${description}">
    ${desks((i, col, row, empty) =>
      `<g transform="translate(${170 + (col - 3) * 38} ${155 + (row - 2) * 33})">${register(i, empty)}</g>`)}
    <g transform="translate(282 116) rotate(8)" fill="none" stroke="${rust}" stroke-width="2.5" stroke-linecap="round">
      <path d="M-15-8l12-6q10-2 13 5q1 7-25 20q16-4 21-3M11-11q18-7 14 3l-9 4Q34-4 19 9l-6 1M-18 16l47-6"/>
    </g>
    <g stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" fill="none">
      <path stroke-dasharray="2 6" d="M27 213h286"/>
      <g transform="translate(47 320) rotate(-19)">
        <rect width="86" height="43" rx="21" fill="#a4be9c"/>
        <rect x="5" y="5" width="76" height="33" rx="16" stroke="#fbf4d6"/>
        <path d="M20 10h46v23H20Zm23 0v23m-23-7h6v-9h-6m46 9h-6v-9h6" stroke-width="1.3"/>
        <circle cx="43" cy="21" r="5" stroke-width="1.3"/>
      </g>
      <g transform="translate(188 310) rotate(6)">
        <path d="M0 20V7l24-7 64 3v38l-59-1-27-3Z" fill="#edc783"/>
        <path d="M-3 9l27-12 68 4-14 10-81-2ZM78 11l1 28" fill="#8b6360"/>
        <path d="M10 18h60M12 26h60" stroke-width="5" stroke-dasharray="4 4"/>
        <path d="M33 39V26h16v14" fill="${ink}"/>
      </g>
      <path d="M290 379q-42 5-94-1q-24-1-28-22l-17-51-48-21-43-15-6-15" stroke="${teal}" stroke-width="4" stroke-dasharray="5 6"/>
      <path d="M151 304l10-24 35-22 20-5" stroke="${rust}" stroke-dasharray="6 4" stroke-width="3"/>
      <g transform="translate(208 230)">
        <path d="M-26 34l19-9 47-2 15 13-8 4-69-1zM-6 24l7-11 28 1 7 9z" fill="#b0bebe"/>
        <path d="M4 2h24v15H4Zm0 5h24" fill="#699274"/>
        <path d="M2 1l5-5 14-1 6 6z" fill="#c8cdc2"/>
      </g>
      <g transform="translate(37 226)">
        <path d="M5 20v16m24-14v14M0 2h34v22H0Z" fill="#5f967b"/>
        <circle cx="9" cy="13" r="7" fill="#fff5d9"/><path d="M9 13l3-4m8-1h10m-10 4h8m-8 6h10"/>
      </g>
      <path d="M102 277l3-34m24 40l3-34" stroke-width="4"/>
      <path d="M102 277l3-34m24 40l3-34" stroke="#f5c639" stroke-width="4" stroke-dasharray="5 5"/>
      <path d="M160 239q-2-9 9-11t10 11l3 6h-25Z" fill="#db9844"/><path d="M167 249q3 4 6 0m-4-23v-4m-16 12-4-3m36 3 5-3"/>
    </g>
    <text x="231" y="367" font-size="13" fill="${ink}">${tr('ШКОЛА', 'SCHOOL')}</text>
    ${landmark(272, 257, 24, rust)}
    ${landmark(83, 234, 7, teal)}
  </svg>`
}
