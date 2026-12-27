import { claimStamp } from './claimPaper.js'
import { tr } from './language.js'
import { carbonLabel } from './pencil.js'
import { storyDate } from './storyClock.js'

const navy = '#1d4052', red = '#ad392f', ochre = '#b67c41', green = '#206055', paper = '#f5e4bf'
const type = (x, y, words, size, ink = navy) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${ink}">${words}</text>`
const row = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

// Pressure on the heel of the palm leaves two separate arcs. The second
// impression is seen through the other face of the same piece of glass.
function hand(x, y, mirrored, colour, scale) {
  return `<g transform="translate(${x} ${y}) scale(${mirrored ? -scale : scale} ${scale}) rotate(-13)"
      stroke-linecap="round" fill="${colour}">
    <path d="M-10-2Q-8-9 4-6Q12-6 11-1L8 4Q-4 1-10 5ZM-10 7Q-4 3 0 6L-1 15Q-8 17-10 7ZM1 14Q0 4 10 3Q14 12 5 16Z"/>
    <path stroke="${colour}" stroke-width="4.3" stroke-dasharray="5 2" fill="none"
      d="M-11-6l-6-13M-6-9l-3-17M0-10v-19M7-9l6-16M12 3l9-10"/>
  </g>`
}

// From the platform the first cab faces right. The print is on the second
// saloon window beyond the open red doorway, as it is on the real coach.
function coach(stage) {
  const glass = row(4, i => {
    const x = 20 + 43 * i
    return `<g transform="translate(${x} 119)">
      <rect width="35" height="30" rx="4" fill="${navy}"/>
      <path fill="#6b9297" d="M2 4Q2 2 5 2H30L3 24Z"/>
      <path d="M1 7H34" stroke="#244353" stroke-width="2"/>
      <path d="M4 3h17M4 9h9" stroke="#cee4d7" opacity=".6"/>
      ${i === 2 ? `<path d="M2 9H33V27H2Z" fill="#efbb62"/>
        ${hand(11, 19, false, stage ? navy : '#8f5336', .34)}
        ${hand(24, 19, true, stage >= 2 ? red : '#aa6b3e', .34)}
        <path d="M-1-5C38-18 52 20 34 32S-8 38-6 13Q-6-3 8-7" stroke="${red}" stroke-width="1.6" fill="none"/>` : ''}
    </g>`
  })
  const trees = row(13, i => {
    const x = 245 + 6 * i, h = 9 + (i * 13) % 26
    return `M${x} 121l4 -${h} 4 ${h}z`
  })
  return `<path fill="#9fc7c4" d="M14 55H326V189H14Z"/>
    <circle cx="250" cy="97" r="34" fill="#f4be67"/>
    <path fill="#688e91" d="M14 90l29-5 44 13 46-8 27 6 30-10 38 14 78-15 20 6v72H14Z"/>
    <path fill="#345d65" d="${trees}M246 112H326V169H246Z"/>
    <g stroke="${navy}" fill="none">
      <path d="M14 59Q120 88 326 70M14 74H326M169 55V105M160 55V105M130 64H208M168 85l31-21"/>
      <path d="M55 101l25-12-15-13h25M95 102l-16-13" stroke-width="3"/>
      <path d="M51 75h45M39 101h70M160 55V105" stroke-width="4"/>
    </g>
    <path fill="${navy}" d="M14 103H180L190 97H225L233 103H275Q294 103 300 116L315 147V166L306 178H14Z"/>
    <path fill="#c7cdba" d="M14 112H189V167H14Z"/>
    <path d="M14 115H185M14 153H185M14 157H185" stroke="#819596"/>
    <path fill="${red}" d="M14 161H191V165H14Z"/>
    ${glass}
    <path fill="${red}" d="M186 110H237V167H186Z"/>
    <path fill="${navy}" d="M201 115h24v52h-24z"/>
    <path fill="#ebb964" d="M205 117h16v42h-16z"/>
    <path fill="#a0552c" d="M205 117l6 5v31l-6 6z"/>
    <path d="M199 116v50M227 116v50M201 162H225M201 166H225" stroke="${paper}"/>
    <path fill="${red}" d="M239 109H272L286 145H314L315 164L239 167Z"/>
    <path fill="${navy}" d="M243 119h8v27h-8zM256 117h13l8 24h-21z"/>
    <path d="M277 116h19l12 25h-21z" fill="#7a9e9b"/>
    <path d="M277 116h19l-10 18zM256 117h13l-13 16z" fill="#c5e0ca"/>
    <circle cx="306" cy="154" r="4" fill="#ffdb94"/>
    <path d="M293 154H319" stroke="#ffdb94" stroke-width="2"/>
    ${type(265, 161, '01', 15, paper)}
    <path fill="${navy}" d="M14 179H326V191H14Z"/>
    ${row(4, i => `<circle cx="${[36, 66, 244, 274][i]}" cy="174" r="7" fill="#60716d" stroke="${navy}" stroke-width="3"/>`)}
    <path d="M14 184H326" stroke="#a4b5a4" stroke-dasharray="14 3" stroke-width="2"/>`
}

function punch(right, pressed) {
  const ink = right ? red : navy
  return `<g transform="translate(${right ? 250 : 90} 280) rotate(${right ? 3 : -3}) scale(.94 1)">
    <rect x="-58" y="-35" width="116" height="70" rx="11" stroke="${ink}" stroke-width="2.5" fill="none" stroke-dasharray="81 2 34 1 17 1"/>
    <path stroke="${ink}" d="M-55-10H55M-55 24H55" opacity=".8"/>
    ${type(0, -16, storyDate().toUpperCase(), 13, ink)}
    ${type(0, 17, right ? '06:00' : '23:59', 29, ink)}
    <g opacity="${pressed ? .84 : .14}">${hand(right ? -69 : 69, 3, right, ink, .7)}</g>
  </g>`
}

function passenger(bag) {
  const mark = bag.claim?.mark, line = carbonLabel(bag.pencil)
  const stamp = x => claimStamp(mark, x, 384, .78) || type(x, 390, '№', 23)
  const caption = tr('Пассажиров · 1', 'Passengers · 1')
  return {
    caption,
    art: `${stamp(55)}${stamp(285)}
      ${type(170, 371, caption, 17)}
      ${line ? `<svg x="102" y="380" width="136" height="34">${line}</svg>` : type(170, 404, '№ 01 · 7–20', 16, red)}
      <path stroke="${ochre}" stroke-dasharray="2 3" d="M95 417H245"/>`,
  }
}

function reservation(bag) {
  const saved = bag.seatReturn
  const used = !saved && bag.seatUsed
  const ink = used ? red : green
  const label = used ? tr('ПОГАШЕН', 'USED') : tr('ОБРАТНЫЙ ТАЛОН', 'RETURN STUB')
  const route = saved ? tr('С платформы · у второго окна', 'From the platform · window 2')
    : used ? tr('Следующий рейс утром', 'Next trip in the morning')
      : tr('Первая поездка на станцию', 'First trip to the station')
  const stay = saved ? saved.overnight ? tr('До рассвета', 'Until dawn') : tr('Действует и завтра', 'Also valid tomorrow')
    : used ? '№ 01 · 7–20' : tr('Место посадки сохранится', 'Saves your boarding spot')
  return {
    caption: [label, route, stay].join('. '),
    art: `<path fill="${ink}" opacity=".1" d="M14 342H326V427H14Z"/>
      <path stroke="${ink}" fill="none" stroke-width="2" d="M20 372V348H44M320 372V348H296M20 397V421H44M320 397V421H296"/>
      ${claimStamp(bag.claim?.mark, 40, 364, .39)}${claimStamp(bag.claim?.mark, 300, 364, .39)}
      ${type(170, 371, label, 21, ink)}
      ${type(170, 393, route, 16)}
      ${type(170, 415, stay, 16, ink)}
      ${used ? '<path stroke="#ad392f" stroke-width="4" opacity=".6" d="M32 420L304 348"/>' : ''}`,
  }
}

export function seatSlip(bag) {
  const stage = bag.coachPrint
  const stub = stage === 3 ? reservation(bag) : passenger(bag)
  const car = tr('ВАГОН 01', 'COACH 01'), seat = tr('МЕСТО 7–20', 'SEAT 7–20')
  const prints = stage >= 2 ? tr('Синий отпечаток и его красное отражение', 'A blue handprint and its red mirror image')
    : stage === 1 ? tr('Синий отпечаток ладони', 'A blue handprint') : tr('Два следа ладоней', 'Two faint handprints')
  const pane = tr('на втором окне от открытой двери красной электрички', 'on the second window from the open door of the red train')
  const caption = [car, seat, prints + ' ' + pane, '23:59 · 06:00', stub.caption].join('. ')
  // Both clock punches and the centre perforations cut through the paper.
  const punchOut = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 -${r * 2} 0`
  const cut = row(38, i => punchOut(22 + 8 * i, 332, 1.45))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 440" width="340" height="440"
      role="img" aria-label="${caption}" color="${navy}" font-family="DejaVu Sans Mono, monospace" font-weight="bold" text-anchor="middle">
    <path fill="${paper}" fill-rule="evenodd" d="M0 0H340V323a9 9 0 0 0 0 18V440H0V341a9 9 0 0 0 0-18Z
      ${punchOut(23, 280, 6)}${punchOut(317, 280, 6)}${cut}"/>
    <path d="M9 320V9H331V320M9 344V431H331V344" stroke="${ochre}" fill="none"/>
    <path d="M16 25h38m-33 6h29m-24 6h19M324 25h-38m33 6h-29m24 6h-19" stroke="${red}" stroke-width="3"/>
    <g font-family="DejaVu Sans, sans-serif" letter-spacing="1">${type(170, 43, tr('КУЗНЕЧНОЕ', 'KUZNECHNOE'), 26)}</g>
    ${coach(stage)}
    ${type(83, 220, car, 19)}
    ${type(240, 220, seat, 19)}
    <path d="M14 232H326M161 196V227" stroke="${ochre}"/>
    ${punch(false, stage > 0)}${punch(true, stage >= 2)}
    ${stub.art}
  </svg>`
}
