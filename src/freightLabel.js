import { tr } from './language.js'

export function boxStamp() {
  const description = tr('Месяц над открытой посылкой. Внутри пассажирское кресло. Стрелка назад.',
    'A moon above an open parcel. A passenger seat inside. An arrow pointing back.')
  return `<svg class="boxStamp" viewBox="0 0 132 110" fill="none" stroke="#263c4a" stroke-width="2.1"
      stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="${description}">
    <path stroke="#8c472c" opacity=".65" d="M15 94h16m-6 4h19m53-3h15m-23 5h10m-57 6h44"/>
    <path stroke="#9c3926" d="M15 42C3 11 23 3 32 14c7 9-7 17-12 9C12 8 51 1 75 10" stroke-dasharray="3 5"/>
    <path stroke="#9c3926" stroke-width="3" d="M6 35l9 8 5-11"/>
    <path fill="#ebb856" d="M103 5a12 12 0 1 0 10 17 12 12 0 0 1-10-17Z"/>
    <path d="M120 8v6m-3-3h6M85 15v4m-2-2h4"/>
    <path fill="#efd094" d="M25 48 12 34l44-13 13 14 16-9 39 12-16 10Z"/>
    <path fill="#705240" d="M25 48 69 35l39 13-44 17Z"/>
    <path d="M69 35v14m-42-5 19-6m44-6 23 7" opacity=".5"/>
    <g transform="translate(37 13) rotate(-5 22 24)">
      <path d="M10 31v20m22-12v17m16-22v15M28 27v11" stroke-width="3.4"/>
      <path fill="#628d87" d="m8 32-3-21q0-3 4-4l15-3q5-1 5 3l2 20Z"/>
      <path fill="#98b9a3" d="m8 31 21-5 19 6v5l-18 6-22-7Z"/>
      <path d="m9 32 22 6 17-6m-17 6v5M8 15l21-5M11 11l11-3"/>
      <path d="M15 16l1 10m5-12 1 10" stroke="#305457" stroke-width="1.6"/>
      <path d="m17 30 11 4 3-2" stroke="#9c3926" stroke-width="3"/>
    </g>
    <path fill="#dcad6d" d="m25 48 39 16 44-16-2 38-42 17-37-19Z"/>
    <path fill="#bd804c" d="m64 64 44-16-2 38-42 17Z"/>
    <path stroke="#8a522e" d="m75 92 27-11m-13 0 11-5"/>
    <path fill="#fff0bd" d="m51 65 8 3v28l-8-4Z"/>
    <path fill="#f8da98" d="M25 48 64 64l-13 11-42-17Zm39 16 44-16 15 11-45 17Z"/>
    <path d="m17 57 29 12m42-2 22-8" stroke="#b47b3b" stroke-width="1.5"/>
    <path fill="#f4c75a" d="M67 80l7-4 11 10-7 7-11-8Z"/>
    <circle cx="71" cy="82" r="1.4" fill="#70451e" stroke="none"/>
    <path d="M64 65q-5 13 7 17" stroke-width="1.5"/>
    <path stroke="#8c3028" d="m31 75 13 5m-11-6v-6l-2 1m2-1 2 4m6 6v-6l-2 1m2-1 2 4"/>
  </svg>`
}

const text = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function freightLabel(number, name, bearing) {
  return `<section class="freightLabel">
    <div class="boxManifest">${boxStamp()}<div>
      <b>${tr('Ночная почта', 'Night post')} · 7–20</b>
      <s>${text(name)}</s>
      <strong>${tr('1 пассажир · 1 рейс', '1 passenger · 1 ride')}</strong>
    </div></div>
    <button type="button" data-freight-ride>
      <span>${tr('К баку № ', 'To bin ')}${text(number)}<small>${text(bearing)}</small></span>
      <strong>${tr('Ехать обратно', 'Ride back')}</strong>
    </button>
    <small role="status" data-freight-status></small>
  </section>`
}
