import { tr } from './language.js'

// Same two instruments on the back of a meter strip, on the cabinet and
// on the little enamel card under the lamp at the siding.
export function lineDrawing() {
  const phone = (x, body, edge, dial) => `<g transform="translate(${x} 0)" stroke="#233232" stroke-width="3" stroke-linejoin="round">
    <path fill="${body}" d="M-35 61L-25 34V19H-17V29H17V19H25V34L35 61V69H-35Z"/>
    <path fill="${body}" d="M-41 21Q-39 6-18 6H18Q39 6 41 21V30H20L16 19Q0 15-16 19L-20 30H-41Z"/>
    <path fill="none" stroke="${edge}" d="M-32 16Q-24 9-3 10M-30 61H30M21 25H37M-37 25H-21"/>
    <circle cy="45" r="${dial ? 15 : 12}" fill="#ba8848" stroke-width="2"/>
    ${dial ? '<circle cy="45" r="11" fill="none" stroke="#412b1b" stroke-width="6" stroke-dasharray="4 3"/>' : ''}
    <circle cy="45" r="${dial ? 6 : 9}" fill="${dial ? '#f9e3a0' : '#43bf83'}" stroke-width="2"/>
  </g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 78" class="lineDrawing" role="img"
    aria-label="${tr('Чёрный телефон и белый с зелёным глазком. На двоих один провод.',
      'A black phone and an ivory one with a green eye. One wire for the pair.')}">
    <path fill="none" stroke="#b64a29" stroke-width="5" d="M60 51H101Q118 51 118 36A10 10 0 0 0 98 36Q98 51 117 51H160"/>
    ${phone(48, '#273c41', '#637273', true)}${phone(168, '#fff3d2', '#c2b085', false)}
  </svg>`
}
