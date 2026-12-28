import { claimStamp } from './claimPaper.js'
import { tr } from './language.js'
import { clues } from './questTracker.js'
import { mass } from './quarryShift.js'

const ink = '#162836', copper = '#e39565', blue = '#81d0d4', cream = '#fff1c7', gold = '#ffc44e'
const row = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const label = (x, y, text, size, colour = cream) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${colour}">${text}</text>`
const screw = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="${ink}" stroke="#e8cb98"/>
  <path d="M${x - 3} ${y + 3}l6-6" stroke="#90a2a5" stroke-width="2"/>`

// The clamp and lens stay registered while the seams move beneath them.
const rock = 'M33 127L47 74L104 39L167 28L221 33L327 22L392 36L467 30L533 58L565 111L555 150L572 192L558 230L563 275L540 334L487 373L399 379L326 374L222 381L148 376L77 354L41 294L48 239L28 198Z'
const lens = 'M83 129L111 88L157 67L236 59L328 55L399 63L447 59L495 86L524 126L512 165L521 201L500 242L462 261L374 255L299 267L200 257L146 261L101 234L90 202L96 166Z'
function sample(id, cut) {
  const pit = tr('УСТУП 7', 'BENCH 7')
  return `<defs>
      <pattern id="${id}mica" width="47" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(-17)">
        <path fill="#e0d5c1" opacity=".55" d="M6 7l5-3 3 4-4 2zM8 27l5-1-3 5zM27 19l-5 4-3-4zM39 31l3 2-5 1zM31 5h3v2h-3z"/>
        <path fill="#181f29" opacity=".65" d="M4 15l5 3-3 5-5-5zM16 31l8-2 3 4-5 2zM36 11l8-2-5 5zM16 3h3v2h-3zM32 21h3v4h-3z"/>
        <path fill="#dab19c" d="M39 22l6 2-4 3zM27 9l3 5-5-1zM2 32h3v2H2z"/>
      </pattern>
      <clipPath id="${id}glass"><path d="${lens}"/></clipPath>
    </defs>
    <rect x="5" y="5" width="590" height="410" rx="24" fill="#566770" stroke="${ink}" stroke-width="5"/>
    <rect x="14" y="13" width="572" height="390" rx="18" fill="#293d46" stroke="#a9b7b1" stroke-width="2"/>
    <path d="M32 17H568L544 39H56ZM18 32L45 52V351L18 384Z" fill="#132833"/>
    <path d="M17 390L48 365H550L581 390Z" fill="#41555b"/>
    ${[29, 571].map(x => screw(x, 29) + screw(x, 385)).join('')}
    <path d="${rock}" fill="#0e1c25" transform="translate(4 19)"/>
    ${['#303845', blue, '#394c59', copper, '#525b65'].map((fill, i) =>
      `<path fill="${fill}" d="${rock}" transform="translate(0 ${[15, 10, 8, 4, 2][i]})"/>`).join('')}
    <path d="${rock}" fill="#797877"/>
    <path fill="#aca499" d="M47 74L104 39L167 28L221 33L327 22L392 36L290 44L125 61L33 127Z"/>
    <path fill="#48545e" d="M467 30L533 58L565 111L555 150L572 192L558 230L563 275L540 334L487 373L508 248L532 174L530 99Z
      M41 294L48 239L28 198L33 127L79 160L77 239L129 333L148 376L77 354Z"/>
    <path fill="#979794" d="M149 355L197 325L342 330L379 374L222 381ZM467 30L533 58L501 65L410 44Z"/>
    <path fill="url(#${id}mica)" d="${rock}"/>
    <g fill="none" stroke-linejoin="round">
      <path stroke="${blue}" stroke-width="3" d="M37 115L122 69L218 55L278 51L315 37L409 54L464 46L534 78M537 103L542 137L532 171L555 216L514 292L544 319"/>
      <path stroke="${copper}" stroke-width="3" d="M48 82L113 54L188 46L255 44L327 31L432 53M36 204L79 235L84 267L160 293L242 301L367 295L457 283L525 314L553 292"/>
      <g transform="translate(0 ${cut * 6})">
        <path stroke="#3e505e" stroke-width="18" d="M66 281L118 301L191 313L267 307L328 322L412 306L488 316L527 344"/>
        <path stroke="${blue}" stroke-width="3" d="M52 274L118 302L191 315L267 309L328 324L412 308L488 318L527 346"/>
        <path stroke="#f7e2be" d="M85 290L190 309L275 303L314 309L346 302L451 302L530 325"/>
        <path stroke="${copper}" stroke-width="3" d="M85 322L158 346L231 350L314 335L393 341L433 331L509 350"/>
      </g>
      <path d="${lens}" stroke="${ink}" stroke-width="19"/>
      <path d="${lens}" stroke="${cut === 1 ? blue : copper}" stroke-width="12"/>
      <path d="${lens}" stroke="${cream}" stroke-width="4" stroke-dasharray="70 18 10 23" stroke-dashoffset="${cut * 12}"/>
    </g>
    <g transform="translate(44 202) rotate(-90)">
      <path fill="${ink}" d="M-125-26H125V37L114 46H-117L-125 35Z"/>
      <path fill="#908975" d="M-119-28H119V40H-119Z"/>
      <path fill="#ded0ac" d="M-115-25H115V34H-115Z"/>
      <path fill="#f6e5c3" d="M-109-23H107V-18H-109Z"/>
      <path fill="#685e51" d="M-115 30H115V35H-115Z"/>
      ${screw(-98, 4)}${screw(98, 4)}
      ${label(0, -1, pit, 18, ink)}${label(0, 24, '7–20', 26, '#873a29')}
      <path d="M-76-13V22M76-13V22M-58 11h14M58 11H44" stroke="#807567" stroke-width="2"/>
    </g>`
}

function sky() {
  const trees = row(51, i => {
    const x = 76 + i * 9, h = 12 + (i * 27) % 29
    return `M${x} 152l6-${h} 8 ${h}Z`
  })
  return `<path d="M75 53H529V270H75Z" fill="#183954"/>
    <path d="M76 121L235 95L326 103L451 91L531 118V241H76Z" fill="#3e748b"/>
    <path d="M75 98L193 89M344 124L465 99M360 73H484" stroke="#779aaf" stroke-width="3"/>
    <circle cx="185" cy="107" r="23" fill="${cream}"/>
    <path fill="#6eabb2" d="M76 145L127 109L189 138L257 108L315 125L426 112L524 129V185H76Z"/>
    <path fill="#244658" d="${trees}M76 150H528V212H76Z"/>`
}

function bench(bits, id) {
  const left = bits & clues.left, right = bits & clues.right
  const block = `M219 169H381V179${right ? 'l-14 7 14 7-14 7 14 7' : 'v28'}V214H219V198${left ? 'l14-8-14-8' : 'V182'}Z`
  return `${sky()}
    <path fill="#956345" d="M77 134H148V148H215V165H344V152H423V137H533V270H77Z"/>
    <path fill="#cc8d47" d="M79 162H128V176H186V190H390V168H469V155H529V270H79Z"/>
    <path fill="${gold}" d="M78 132H148V137H78ZM148 146H215V151H148ZM382 150H423V155H382ZM423 135H524V140H423ZM79 160H130V165H79ZM128 174H186V179H128ZM389 166H477V171H389Z"/>
    <path fill="#5e4941" d="M83 212L215 200H370L527 184V270H83Z"/>
    <path fill="#91664c" d="M95 231L261 217L501 223V270H95Z"/>
    <path d="M123 183V219M161 158V199M478 176V211" stroke="#ffc644" stroke-width="9"/>
    <path d="M123 190v5m0 6v5M161 164v5m0 6v5M478 182v5m0 6v5" stroke="${ink}" stroke-width="9"/>
    <path stroke="${ink}" stroke-width="5" d="M441 154V83"/>
    <path fill="${gold}" stroke="${ink}" stroke-width="3" d="M416 86H465V130H416Z"/>
    ${label(440, 121, '7', 37, ink)}
    <path fill="${ink}" d="M183 211H417L407 226L381 228V258H219V228H194Z"/>
    <path stroke="${cream}" stroke-width="3" d="M183 216H417M231 225H369"/>
    <path fill="#37658b" d="M182 171H213V207H182Z"/>
    <path fill="#ac3823" d="M387 171H418V207H387Z"/>
    ${label(197, 196, 'I', 20)}${label(403, 196, 'II', 20)}
    <path fill="#c6b9a3" d="M219 169L235 155H366L381 169Z"/>
    <path d="${block}" fill="#999493" stroke="${ink}" stroke-width="2"/>
    <path d="${block}" fill="url(#${id}mica)"/>
    <path d="M${left ? '232 189' : '220 190'}L380 176" stroke="#bbe7ef" stroke-width="3"/>
    <path d="M220 209L${right ? '369 196' : '380 195'}" stroke="#e6a871" stroke-width="3"/>
    <path fill="#3b4e50" d="M262 177H338V205H262Z"/>
    ${label(300, 198, '7–20', 20)}
    ${label(300, 248, mass(bits), 22, '#f7cb6d')}`
}

// A few metres outside the hatch the stone has the same two veins.
// The glove at the turn and the enamel signal are both life-size there.
function wayside() {
  const chips = [[271, 205, 1.3], [251, 221, 1], [209, 230, 1.4], [282, 235, .76],
    [312, 239, 1.16], [369, 231, .9], [398, 215, .92]].map(([x, y, size], i) =>
    `<g transform="translate(${x} ${y}) scale(${size}) rotate(${i % 2 ? 14 : -19})">
      <path d="M-14 3l5-12 13-3 10 8-3 10-12 3Z" fill="#5e5c69" stroke="${ink}" stroke-width="2"/>
      <path d="M-10-8l14-4 5 4-8 4Z" fill="#bdb4ab"/>
      <path stroke="${blue}" stroke-width="2.5" d="M-11-4L13-1"/>
      <path stroke="${copper}" stroke-width="2" d="M-13 1L11 4"/>
    </g>`).join('')
  return `${chips}
    <g transform="translate(159 220) rotate(-53)" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round">
      <path d="M-15 11l-9-19q-2-8 5-4l6 6-2-22q0-7 7-3l2 17v-21q3-7 8-2l1 23 3-19q3-5 7 0l-2 22 4-13q6-5 7 2l-4 26-5 11Z" fill="${gold}"/>
      <path d="M-18 9l33 2v12l-34-1Z" fill="#2a4649"/>
      <path d="M-17 18l30 1" stroke="${gold}" stroke-width="4"/>
    </g>
    <g transform="translate(446 141)" stroke="${ink}" stroke-width="4">
      <path d="M18-21V118" stroke-width="10"/>
      <rect x="-26" y="-31" width="52" height="54" rx="4" fill="#23494a"/>
      <path d="M-31-30h62" stroke="#6f9180" stroke-width="6"/>
      <circle cy="-13" r="10" fill="#df9b38"/>
      <path fill="${cream}" stroke="none" d="M-22 1h44v17h-44Z"/>
      <path d="M-16 10h31m-27 0V6h7v4"/>
      <path d="M0 23v17" stroke="#b6863e" stroke-width="7"/>
      <circle cy="57" r="17" stroke="${ink}" stroke-width="10" fill="none"/>
      <circle cy="57" r="17" stroke="${gold}" stroke-width="6" fill="none"/>
      <path d="M-10 73h20" stroke="${gold}" stroke-width="8"/>
    </g>`
}

function freight() {
  const wagons = ['#477c6a', '#a85137', '#487d72'].map((fill, i) => `
    <g transform="translate(${77 + i * 156} 160)">
      <path d="M7 8L20-5L41-6L56-18L79-23L91-18L104-12L118-12L136 7Z" fill="#b5aaa3"/>
      <path d="M12 9L41-6L64-3L79-23L102-6L118-12L134 6Z" fill="#696673"/>
      <path d="M20 7L49-2L74 3L92-10L123 8Z" fill="#454a55"/>
      <path d="M-8 43H156V53H-8Z" fill="${ink}"/>
      ${[17, 41, 104, 128].map(x => `<circle cx="${x}" cy="57" r="11" fill="${ink}" stroke="#67686a" stroke-width="3"/>`).join('')}
      <path d="M0 4H146L139 49H7Z" fill="${fill}" stroke="${ink}" stroke-width="4"/>
      <path stroke="#081e28" stroke-width="5" opacity=".5" d="${row(6, j => `M${12 + j * 24} 9v35`)}"/>
      <path d="M0 5H146M7 46H139" stroke="#d8b682" stroke-width="3"/>
      <path d="M18 14h10m-10 4h14m82 15h12m-10 4h9" stroke="${cream}" stroke-width="2"/>
      ${i === 1 ? `<path fill="${ink}" d="M42 13H104V38H42Z"/>${label(73, 32, '7–20', 18)}` : ''}
    </g>`).join('')
  return `${sky()}
    <path stroke="#152734" stroke-width="4" fill="none" d="M149 67V174M121 77H173M75 97Q180 59 311 104Q470 63 526 108M450 72V164M425 82H472"/>
    <path fill="#775648" d="M75 202H530V270H75Z"/>
    <g transform="rotate(-3 300 179)">
      ${wagons}
      <path d="M70 230H540" stroke="#acb8b4" stroke-width="5"/>
      <path d="M70 238H540" stroke="${ink}" stroke-width="10" stroke-dasharray="16 10"/>
      <path d="M95 133H184M214 139H259M324 121H419M362 130H503M107 251H444" stroke="${cream}" stroke-width="2" opacity=".68"/>
    </g>
    ${wayside()}`
}

// The study window, printer, white-framed monitor and June leaf match the
// desk at home. Even the missing nib of ink in the 4 is on this copy.
function study(mark) {
  const print = '#1c5262', red = '#b63526'
  return `<path fill="#c4845e" d="M75 53H531V270H75Z"/>
    <path fill="#ffd991" stroke="#744737" stroke-width="8" d="M110 48H372V199H110Z"/>
    <circle cx="185" cy="107" r="27" fill="#fff6bf"/>
    <path fill="#69988b" d="M110 132L145 109L195 139L227 119L306 132L367 112V193H110Z"/>
    <path stroke="${cream}" stroke-width="9" d="M123 60V199M229 54V199M363 53V199M103 164H368"/>
    <path fill="#834139" d="M95 49H162L147 124L166 189H86Z"/>
    <path d="M123 82L131 145L117 178" stroke="#bb6041" stroke-width="8" fill="none"/>
    <path fill="#80452e" d="M90 183H514L540 221V270H83Z"/>
    <path fill="#bc7350" d="M93 188H497L516 223H86Z"/>
    <path stroke="#4b2e28" d="M82 227H535M82 241H525" stroke-width="5"/>
    <path fill="#3c3e44" d="M127 160H204V208H127Z"/>
    <path fill="#efe6d3" d="M140 116H193L198 170H146Z"/>
    ${claimStamp(mark, 168, 136, .39)}
    <path fill="#fff7dd" d="M118 170L129 153H201L215 170Z"/>
    <path fill="#e3d0ae" d="M118 170H215V205H118Z"/>
    <path d="M128 191H204" stroke="${ink}" stroke-width="10"/>
    <path d="M137 190H195L185 219H124Z" fill="#fffbdf"/>
    <path d="M145 198h31m-33 6h15" stroke="#97836c" stroke-width="2"/>
    <circle cx="202" cy="177" r="4" fill="#77ed99" stroke="#568767"/>
    ${[232, 378].map(x => `<g transform="translate(${x} 172)">
      <path fill="${ink}" stroke="#834530" stroke-width="4" d="M-11-19H11V29H-11Z"/>
      <circle cy="14" r="7" stroke="#757577" stroke-width="2"/><circle cy="-7" r="4" stroke="#757577"/>
    </g>`).join('')}
    <path stroke="#e7dcd0" stroke-width="9" d="M305 172V197M284 198H326"/>
    <rect x="255" y="111" width="99" height="74" rx="3" fill="${ink}" stroke="#fff7df" stroke-width="7"/>
    <path d="M260 117H311L260 171Z" fill="#293f51"/>
    <path fill="${ink}" d="M259 205H348L359 222H249Z"/>
    <path stroke="#879195" stroke-dasharray="4 3" stroke-width="3" d="M259 211H348M255 217H352"/>
    <path stroke="#fff6dd" stroke-width="7" d="M418 204L394 165L409 129M402 204H436M404 127L380 116" fill="none"/>
    <g transform="translate(458 128) rotate(3)">
      <path fill="${cream}" stroke="#76462b" stroke-width="5" d="M-40-45H40V50H-40Z"/>
      <path fill="${print}" d="M-39-44H39V-25H-39ZM-39 44H39V48H-39Z"/>
      ${label(0, -29, tr('И Ю Н Ь', 'J U N E'), 14)}
      <g font-family="DejaVu Serif, serif">${label(0, 16, '14', 49, red)}</g>
      <path d="M10 5h5" stroke="${cream}" stroke-width="2"/>
      <path d="M-32 21H32" stroke="${red}" stroke-width="2"/>
      ${label(0, 35, tr('ВТОРНИК', 'TUESDAY'), 13, print)}
    </g>`
}

const band = `<path fill="#733f32" d="M112 297L132 277H463L482 293V355L463 374H124L112 346Z"/>
  <path fill="#d89a6d" d="M116 295L134 279H466L480 293V352L462 370H127L116 347Z"/>
  <path fill="#ffe1ae" d="M125 299L135 284H464L471 293V352L465 365H131L124 353Z"/>
  <path stroke="#fff1ce" stroke-width="3" d="M135 283H462"/>
  <path fill="none" stroke="#3d2a26" stroke-width="6" d="M548 247Q528 306 501 286"/>
  <path fill="none" stroke="#e1a56c" stroke-width="3" d="M548 247Q528 306 501 286"/>
  ${screw(548, 247)}
  <g transform="translate(505 283) rotate(20)">
    <path fill="#8c969a" stroke="#1c2e3a" stroke-width="3" d="M-12 0H12V8H5V67L0 88L-5 67V8H-12Z"/>
    <path stroke="#ffffea" stroke-width="2.5" d="M-8 3H9M-2 11V65"/>
    <path stroke="${copper}" stroke-dasharray="2 2" stroke-width="12" d="M0 8V32"/>
  </g>`

// On a first visit there may be no address to put on the six o'clock load.
// Use the same knotted pencil and three empty dies as the courtyard.
function envelope() {
  return `<path d="M66 38h460v244H66z" fill="#295660"/>
    <g transform="rotate(-6 295 163)" stroke="#8c6740" stroke-width="3" stroke-linejoin="round">
      <path fill="#e4bc7f" d="M160 102h280v140H160z"/>
      <path fill="#fff1c7" d="M160 242l134-101 146 101Z"/>
      <path fill="#f9e2b7" d="M160 102l138 83 142-83Z"/>
      <path stroke="#514d44" d="M222 224h144" stroke-dasharray="5 5"/>
      ${[252,298,344].map(x => `<circle cx="${x}" cy="201" r="12" fill="none" stroke="#a34529"/>`).join('')}
      <circle cx="401" cy="120" r="6" fill="#422c17"/>
      <path d="M401 120q57-42 64 7t-10 15 14-4" fill="none" stroke="#edc58b" stroke-width="4"/>
    </g>
    <g transform="translate(471 103) rotate(13)" stroke="#38241c" stroke-width="2">
      <path fill="#ecac28" d="M-10 0h20v93L0 119l-10-26z"/>
      <path fill="#c4482e" d="M-10 0h20v20h-20z"/>
      <path fill="#fed3aa" d="M-10 93h20L0 119Z"/>
      <path d="M-3 111H3L0 119Z"/><path stroke="#fff3c9" d="M-4 20v70"/>
    </g>`
}

export function granitePlate(cut = 0, bits = 0, addressed = true, mark) {
  if (cut !== 1 && cut !== 2) cut = 0
  const id = 'granite' + cut
  const scene = cut === 2 ? addressed ? study(mark) : envelope() : cut === 1 ? freight() : bench(bits, id)
  const title = cut === 2 ? addressed ? tr('Домашний факс, 14 июня', 'Home fax, June 14')
    : tr('Конверт без адреса и карандаш на бечёвке', 'Unaddressed envelope and a pencil on a string')
    : cut === 1 ? tr('Вагоны со щебнем. Полосатые камни, жёлтая рукавица и кольцо под паровозиком.',
      'Gravel wagons. Striped stones, a yellow glove and a ring below a little locomotive.') : tr('Весовая', 'Quarry scales') + ' · ' + mass(bits)
  const time = cut === 2 ? '06:00' : cut === 1 ? '23:59:59' : '23:59'
  const width = cut === 1 ? 152 : 108
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420"
      role="img" aria-label="${title} · 7–20 · ${time}" font-family="DejaVu Sans Mono, monospace" text-anchor="middle" font-weight="bold">
    ${sample(id, cut)}
    <g clip-path="url(#${id}glass)">
      ${scene}
      <path stroke="#fff2ce" stroke-width="232" stroke-dasharray="1 4" opacity=".11" d="M75 153H540"/>
    </g>
    <rect x="${304 - width / 2}" y="68" width="${width}" height="34" rx="5" fill="${ink}" stroke="${cream}" stroke-width="2"/>
    ${label(304, 94, time, 26, gold)}
    ${cut === 2 ? band : ''}
  </svg>`
}
