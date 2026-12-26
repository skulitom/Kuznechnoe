import { tr } from './language.js'

const svg = (w, h, art) => `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${art}</svg>`
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

// The same hen, flowers and plants can be stamped across the whole field.
const stamp = (id, x, y, size = 1) => `<use href="#farm-${id}" transform="translate(${x} ${y}) scale(${size})"/>`
const scenery = `
  <defs>
    <g id="farm-cloud" fill="#fffbe4">
      <path d="M0 9h3V6h6V3h4V0h10v3h4v3h7v3h4v4H0z"/>
      <path fill="#c3ebed" d="M3 11h11V9h6v2h15V9h3v4H0v-2z"/>
    </g>
    <g id="farm-pine">
      <path fill="#75532e" d="M8 14h4v17H8z"/>
      <path fill="#205f51" d="M9 0h2v4h2v4h2v4h-2v2h2v3h2v3h-2v2h2v2h3v3H0v-3h3v-2h2v-2H3v-3h2v-3h2v-2H5V8h2V4h2z"/>
      <path fill="#31956b" d="M9 2h2v5h2v3H7V7h2zM7 12h4v2h2v3H6v-3h1zM6 20h5v2h2v2H4v-2h2z"/>
      <path fill="#8bbf57" d="M9 2h2v4H9zM7 8h2v2H7zM7 14h2v2H7zM5 22h3v2H5z"/>
    </g>
    <g id="farm-fence">
      <path fill="#935135" d="M0 3h11v3H0zM0 9h11v3H0zM2 1h4v13H2z"/>
      <path fill="#ffedaf" d="M0 3h11v2H0zM0 9h11v2H0zM3 0h2v1h1v12H2V1h1z"/>
      <path fill="#d69650" d="M5 2h1v11H5zM3 4h1v1H3zM3 10h1v1H3z"/>
    </g>
    <g id="farm-hen">
      <path fill="#4d903b" d="M2 16h15v2H2z"/>
      <path fill="#71371b" d="M3 7V5H1V3H0v8h2v2h2v2h9v-2h2V6h-2V3H9v2H7v2z"/>
      <path fill="#fffde1" d="M2 6v2h6V6h2V4h3v2h1v6h-2v2H5v-2H3v-2H2z"/>
      <path fill="#f6c870" d="M5 9h5v2H9v1H5zM7 15h1v2H7zM11 15h1v2h-1zM14 8h3v2h-3z"/>
      <path fill="#df3a32" d="M8 2h2V0h2v1h2v3H8zM13 10h2v2h-2z"/>
      <path fill="#402f2e" d="M11 6h2v2h-2z"/>
    </g>
    <path id="farm-spark" fill="#fff9b9" d="M2 0h1v2h2v1H3v2H2V3H0V2h2z"/>
  </defs>
  <path fill="#85d8f3" d="M0 0h160v70H0z"/>
  <path fill="#afe6f4" d="M0 29h160v33H0z"/>
  <g fill="#fff6b5"><path d="M13 13h8v3h4v4h3v9h-3v4h-4v2h-8v-2H9v-4H6v-9h3v-4h4z"/>
    <path d="M16 7h2v4h-2zM1 23h3v2H1zM30 23h4v2h-4zM4 12h3v3H4zM27 12h3v3h-3z"/></g>
  <path fill="#ffcd52" d="M13 16h8v2h3v4h2v6h-3v3h-3v2h-7v-2h-3v-4H8v-5h2v-4h3z"/>
  ${stamp('cloud', -7, 28)}${stamp('cloud', 107, 18, .8)}${stamp('cloud', 137, 29)}
  <path fill="#77b7ae" d="M0 52h160v15H0zM21 52V41h15v5h5V35h21v17zm75 0V40h16v-4h17v16z"/>
  <path fill="#dfefcc" d="M24 43h9v2h-9zM44 38h14v2H44zM44 42h14v2H44zM114 39h12v2h-12z"/>
  <path fill="#4e9f6b" d="M0 44h12v-5h13v5h6v4h12v5h39v5h20v-7h17v-5h7v-5h23v4h11v21H0z"/>
  <path fill="#b7db60" d="M0 61h21v-4h16v-3h22v3h29v6h25v-6h17v-3h30v35H0z"/>
  <path fill="#7eb841" d="M0 61h29v3h32v5h43v-3h18v-5h24v-4h14v37H0z"/>
  ${stamp('pine', 29, 36)}${stamp('pine', 9, 31, 1.2)}${stamp('pine', -13, 22, 1.8)}
  ${stamp('pine', 112, 37)}${stamp('pine', 137, 21, 1.6)}${stamp('pine', 125, 34, 1.2)}
  <path fill="#5b9336" d="M38 69h74v5H38z"/>
  <path fill="#ffd073" d="M69 71h17v3h7v3h8v4h8v6h-2v7H83v-5h7v-5h-3v-3h-9v-3h-9z"/>
  <path fill="#de9650" d="M72 76h7v1h-7zM91 81h4v2h-4zM100 85h3v1h-3zM94 90h6v1h-6z"/>
  <g transform="translate(46 25)">
    <path fill="#622f29" d="M4 47V24H0v-5h6v-6h5V9h6V4h5V1h25v4h5v5h4v6h4v4h4v5h-3v22z"/>
    <path fill="#a3372d" d="M41 22h18v23H41z"/>
    <path fill="#db4d2e" d="M6 21h38v24H6zM10 21v-5h5v-4h5V8h4V5h3v3h4v4h5v4h5v5z"/>
    <path fill="#ff8a45" d="M8 22h2v20H8zM13 20h2v21h-2zM36 21h2v20h-2zM40 23h2v18h-2z"/>
    <path fill="#3b5362" d="M29 3h17v4h4v5h4v6h4v3H46v-3h-4v-5h-4V9h-5V6h-4z"/>
    <path fill="#6f9a9c" d="M31 4h14v2H31zM39 10h10v2H39zM45 17h9v2h-9z"/>
    <path fill="#fff1c7" d="M2 20h5v-5h6v-5h6V6h4V3h5v3h4v4h5v5h5v5h5v3h-5v-2h-3v-4h-4v-4h-5v-3h-3V8h-3v2h-3v3h-6v4h-5v5H2zM18 45V25h16v20h-2V27H20v18zM6 42h12v3H6zM34 42h10v3H34zM21 14h9v8h-9zM48 26h8v9h-8z"/>
    <path fill="#533246" d="M23 16h5v4h-5zM50 28h4v5h-4zM20 27h12v18H20z"/>
    <path fill="#d69d49" d="M20 27h6v18h-6z"/><path stroke="#fff0c2" stroke-width="1.5" d="m20 28 6 16m0-16-6 16"/>
  </g>
  ${repeat(6, i => stamp('fence', i * 11, 63))}${repeat(6, i => stamp('fence', 98 + i * 11, 63))}
  <g class="farmHen">${stamp('hen', 42, 73)}</g>${stamp('hen', 124, 74, .8)}
  <path fill="#ffdd4a" d="M32 83h4v2h2v3h-7v-4h1zM115 83h4v2h1v3h-6v-4h1z"/>
  <path fill="#422d26" d="M35 84h1v1h-1zM118 84h1v1h-1z"/>
  <path fill="#ffe9a2" d="M12 82h2v2h-2zM18 86h2v2h-2zM28 89h2v2h-2zM70 85h2v2h-2zM141 79h2v2h-2zM149 84h2v2h-2z"/>
`

const leaf = '<path fill="#2c582b" d="M6 10V7H2V5H0V1h5v2h3v2h2V3h2V1h5v5h-3v2h-4v3z"/><path fill="#b3ee4c" d="M1 2h3v1h2v2H4V4H2v-1H1zM12 4h2V2h2v2h-1v1h-3z"/><path fill="#51ad39" d="M3 5h4v2h3v2H8V7H4zM10 5h3v2h-3z"/>'
const crops = [
  `<path fill="#753d26" d="M2 8h13v6h-2v3h-2v4H6v-3H4v-4H2z"/>
   <path fill="#f86f1c" d="M3 9h11v4h-2v3h-2v3H7v-3H5v-3H3z"/><path fill="#ffce47" d="M4 10h4v2H4zM6 14h3v1H6z"/>${leaf}`,
  `<path fill="#234931" d="M0 9h4V6h9v2h4v11H3v-3H0z"/><path fill="#64ae35" d="M1 10h4V8h7v2h4v7H4v-3H1z"/>
   <path fill="#c8eb50" d="M5 7h7v2h2v2h-3v2H7v-2H5zM2 11h3v2H2zM10 15h4v1h-4z"/><path fill="#438635" d="M6 12h2v3h2v2H8v-2H6zM13 11h3v2h-3z"/>`,
  `${leaf}<path fill="#8f2433" d="M1 9h7v7H6v2H3v-2H1zM9 11h7v6h-2v3h-3v-2H9z"/>
   <path fill="#fc4936" d="M2 10h5v5H5v2H4v-2H2zM10 12h5v4h-2v2h-2v-2h-1z"/><path fill="#ffeeb8" d="M3 11h1v2H3zM5 13h1v2H5zM11 14h1v1h-1zM13 15h1v1h-1z"/>`,
]
const actions = [
  '<path fill="#94532d" d="M1 9h14v3h-2v2H3v-2H1z"/><path fill="#33733a" d="M1 2h4v2h3v3h1V4h2V2h4v4h-3v2H9v4H7V8H4V6H1z"/>',
  '<path fill="#135584" d="M3 6h1V3h1V2h5v1h1v3h1V5h1V3h3v3h-2v3h-2v2h-1v3H3v-2H0V7h3zM6 4v2h3V4zM2 8v2h1V8z"/><path fill="#e5fffb" d="M4 7h5v2H4zM14 9h1v2h1v2h-3v-2h1z"/>',
  '<path fill="#435434" d="M3 1h10v2h-1v3h-2v4h2v3h1v2H3v-2h1v-3h2V6H4V3H3z"/><path fill="#ffffc5" d="M5 3h6v2H9v2H7V5H5zM6 11h4v2H6z"/>',
  '<path fill="#713320" d="M1 6h3V3h2v3h4V3h2v3h3v3h-1v4h-2v2H4v-2H2V9H1zM6 1h4v2H6z"/><path fill="#ee942c" d="M2 7h12v1H2zM4 10h2v3H4zM7 10h2v3H7zM10 10h2v3h-2z"/>',
]

function bed(kind, stage) {
  const name = [tr('Морковь', 'Carrots'), tr('Капуста', 'Cabbage'), tr('Клубника', 'Strawberries')][kind]
  const task = [tr('Посадить', 'Plant'), tr('Полить', 'Water'), tr('Растёт', 'Growing'), tr('Собрать', 'Pick')][stage]
  const plant = stage === 3 ? crops[kind] : stage === 2 ? leaf : ''
  const earth = svg(104, 37, `
    <path fill="#946033" d="M7 11h90v4h4v6h2v12H0V20h3v-5h4z"/>
    <path fill="${stage === 2 ? '#773b2a' : '#b55d30'}" d="M8 11h88v3h4v6h2v9H2v-9h3v-6h3z"/>
    <path fill="#e08646" d="M9 11h12v2H9zM30 11h42v2H30zM78 11h15v2H78zM8 17h4v2H8zM31 16h5v2h-5zM95 24h4v2h-4z"/>
    <path fill="#864627" d="M0 28h15v2H0zM21 28h37v2H21zM71 28h28v2H71z"/>
    ${repeat(3, i => `<g transform="translate(${10 + 33 * i} 1)">
      <path fill="#612f28" d="M-4 17H0v-2h17v2h3v3h-4v2H0v-2h-4z"/>
      ${stage === 0 ? '<path fill="#af6236" d="M0 16h8v2H0z"/>' : stage === 1 ? `<g transform="translate(3 12) scale(.62)">${leaf}</g>` :
        `<g transform="translate(0 ${stage === 2 ? 7 : 0})">${plant}</g>`}
    </g>`)}
    ${stage === 3 ? `<g class="farmStars">${stamp('spark', 29, 4)}${stamp('spark', 67, 10)}${stamp('spark', 95, 3)}</g>` : ''}`)
  return `<button type="button" data-plot="${kind}" data-stage="${stage}" aria-label="${name} · ${task}"${stage === 2 ? ' disabled' : ''}>
    <span class="farmBed">${earth}<b>${name}</b></span>
    <span class="farmKey">${svg(16, 16, actions[stage])}${task}</span>
  </button>`
}

export function farmScreen({ plots, harvest, day = 1 }) {
  return `<div class="farmGame">
    <div class="farmSky">${svg(160, 94, scenery)}
      <h2>${tr('Моя дача', 'My Dacha')}</h2>
      <button type="button" data-farm-close aria-label="${tr('Закрыть', 'Close')}">${svg(15, 15, '<path stroke="currentColor" stroke-width="3" d="M3 3l9 9m0-9-9 9"/>')}</button>
    </div>
    <div class="farmBeds">${plots.map((stage, kind) => bed(kind, stage)).join('')}</div>
    <div class="farmTotal" aria-live="polite">
      <span>${tr('День', 'Day')} ${day}</span>${svg(16, 16, actions[3])}${tr('Собрано', 'Harvest')} <b>${harvest}</b></div>
  </div>`
}
