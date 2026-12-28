import { tr } from './language.js'
import { catPortrait } from './phoneArt.js'
import { flights, lastStep } from './stairPlan.js'
import { tishkaClues } from './tishkaPlan.js'

// A side view looking across the stairwell. Windows face the porch at
// the left, doors are on the right, including the flat one floor up.
const y = flight => 336 - 33 * flight
const x = flight => flight % 2 ? 220 : 108
const landing = flight => [flight % 2 ? 276 : 52, y(flight)]
const steps = [...tishkaClues.map(mark => mark.step), lastStep].map(step => step / 8)
export const knots = steps.map(landing)
const paw = `<g fill="#355565">
  <path d="M-11 5q5-13 12-9q2-2 10 10q5 9-10 6q-17 4-12-7"/>
  <ellipse cx="-12" cy="-3" rx="3.2" ry="4.2"/><ellipse cx="-5" cy="-10" rx="3.6" ry="5"/>
  <ellipse cx="5" cy="-10" rx="3.6" ry="5"/><ellipse cx="12" cy="-3" rx="3.2" ry="4.2"/>
</g>`
const rail = `<g fill="none" stroke-linecap="round" stroke-width="4">
  <path d="M-18 8L6-9Q19-14 16-3L14 4M-10 4v12M7-7v19" stroke="#365964"/>
  <path d="M-19-10q6 0 12 5q7 9 2 10t-2-6q5-9 8-2t7 13q2 7 10 4" stroke="#bb3222" stroke-width="3"/>
</g>`
const spool = `<g transform="rotate(-23)" stroke-linejoin="round">
  <path d="M-14-15h28v4l-4 2V9l4 2v4H-14v-4l4-2V-9l-4-2Z" fill="#d79e63" stroke="#704430" stroke-width="2"/>
  <path d="M-12-10h24v20h-24Z" fill="#af3824"/>
  <path d="M-10-8L10-6-10 1 9 5-10 7" fill="none" stroke="#f87c51" stroke-width="2"/>
  <path d="M7 3q-8-8-12 1q-7 4-11 4t-3 8" fill="none" stroke="#ae3520" stroke-width="2.5"/>
</g>`
const pictures = {
  prints: `<g transform="translate(-9 6) rotate(34) scale(.7)">${paw}</g><g transform="translate(10 -8) rotate(22) scale(.64)">${paw}</g>`,
  thread: rail, spool,
  cat: catPortrait('ash').replace('<svg ', '<svg x="-26" y="-23" '),
}
export const clueDrawing = id => `<svg viewBox="-31 -31 62 62" aria-hidden="true">
  <circle r="28" fill="#ffefc8" stroke="#845741" stroke-width="1" stroke-dasharray="2 4"/>
  ${pictures[id]}</svg>`

function flight(i) {
  const dir = i % 2 ? -1 : 1
  return `<g transform="translate(${x(i)} ${y(i)}) scale(${dir} 1)">
    <path d="M-31 0H0${'h14v-4.125'.repeat(8)}H139M-32 4H2L113-29H139" stroke="#635c4f" fill="none" stroke-width="2"/>
    <path d="M-24-1v-17H0L112-51h19M9-4v-14m24 4v-11m23 4v-12m21 5v-11m23 5v-11" stroke="#234757" stroke-width="1.6" fill="none"/>
  </g>`
}

function floor(i) {
  return `<g transform="translate(0 ${y(i * 2)})">
    ${i === 0 || i === 3 ? '' : `<g fill="#c1d6d2" stroke="#5e7377" stroke-width="1.5">
      <rect x="34" y="-24" width="32" height="29"/><path d="M49-24V5M34-14H66"/></g>`}
    ${i === 0 || i === 4 ? '' : `<g transform="translate(262 -65)">
      <path d="M0 31V0h25v31" fill="#937660" stroke="#604636" stroke-width="2"/>
      <path d="M2 4H22V27H2Z" fill="#607b75"/><circle cx="7" cy="17" r="2" fill="#ffda70"/></g>`}
  </g>`
}

function yarn(i) {
  const [u, v] = knots[i], [a, b] = knots[i + 1]
  let d = `M${u} ${v}Q${(u + x(steps[i])) / 2} ${v - 21} ${x(steps[i])} ${v - 8}`
  for (let j = steps[i] + 1; j <= steps[i + 1]; j++) {
    d += `L${x(j)} ${y(j) - 9}`
    if (j < steps[i + 1]) {
      const loop = j % 2 ? 26 : -26
      d += `c${loop} -13 ${loop} 12 0 3`
    }
  }
  return d + `Q${(a + x(steps[i + 1])) / 2} ${b + 13} ${a} ${b}`
}

export function stairDrawing() {
  return `<svg class="threadSketch" viewBox="0 0 328 372" aria-hidden="true">
    <path d="M17 359V15H310V360H120" fill="none" stroke="#8b8a77" stroke-width="1.5" stroke-dasharray="5 5"/>
    ${Array.from({ length: Math.ceil(flights / 2) }, (_, i) => floor(i)).join('')}
    ${Array.from({ length: flights }, (_, i) => flight(i)).join('')}
    <g stroke-linecap="round" stroke-linejoin="round" fill="none">
      ${steps.slice(1).map((_, i) => `<g data-wool="${i}">
        <path d="${yarn(i)}" stroke="#ffedcc" stroke-width="6"/>
        <path d="${yarn(i)}" stroke="#bc381c" stroke-width="4"/>
        <path d="${yarn(i)}" stroke="#ffa16d" stroke-dasharray="1 5" stroke-width="2"/>
      </g>`).join('')}
    </g>
    <text x="75" y="304" font-size="12" fill="#8e2b24" font-style="italic" font-family="Georgia, serif">${tr('Вход', 'Entry')}</text>
  </svg>`
}
