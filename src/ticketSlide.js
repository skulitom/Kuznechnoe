import { tr } from './language.js'

const pitch = 32, x = i => 88 + pitch * i, start = -2
const row = (list, draw) => list.map(draw).join('')

export function ticketSlide(sign, holes) {
  const cells = [...sign]
  const aperture = i => `M${x(i) - 13} 82a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z`
  const label = tr('Сдвинуть билет', 'Slide ticket')
  return `<h2>${tr('На просвет', 'Against the light')}</h2>
    <div class="railSlide" data-slide tabindex="0" role="slider" aria-label="${label}"
      aria-valuemin="-2" aria-valuemax="2">
      <svg viewBox="0 0 432 160" aria-hidden="true" fill="none">
        <g stroke="#0e2426" stroke-width="13"><path d="M93 10v150M339 10v150"/></g>
        <rect x="57" y="8" width="318" height="105" rx="7" fill="#195651" stroke="#bbcbc0" stroke-width="3"/>
        <rect x="62" y="13" width="308" height="95" rx="4" stroke="#ece4c9"/>
        <g fill="#fff3cd" text-anchor="middle" font-family="sans-serif" font-size="21" font-weight="bold">
          ${row(cells, (c, i) => `<text x="${x(i)}" y="90">${c}</text>`)}
        </g>
        <path d="M78 30H354" stroke="#153e3d" stroke-width="5"/>
        ${row(holes, i => `<circle cx="${x(i)}" cy="30" r="9" stroke="#edbb62" stroke-width="4" fill="#113134"/>
          <path d="M${x(i)} 44v32" stroke="#edbb62" stroke-width="2" stroke-dasharray="4"/>`)}
        <g data-stencil>
          <path d="M66 51H366V125l-8 8H74l-8-8Z${row(holes, aperture)}" fill="#f5deb6" fill-rule="evenodd"/>
          ${row(cells, (_, i) => `<path d="M${x(i) - 11} 59h22" stroke="#973729" stroke-width="5"/>`)}
          ${row(holes, i => `<circle cx="${x(i)}" cy="82" r="14" stroke="#ac6a24" stroke-width="3"/>`)}
          <g fill="#9c3627"><path d="M100 120v-11l7-5h38l4 3H316v13zM158 103l6-5h12l5 5z"/>
            <path stroke="#f5deb6" stroke-width="6" stroke-dasharray="11 6" d="M108 112h204"/>
            <path stroke="#9c3627" stroke-width="3" d="M90 114H77l5-5m-5 5 5 5m260-5h13l-5-5m5 5-5 5"/>
            <path stroke="#794937" stroke-width="4" stroke-dasharray="9 28" d="M108 123h202"/>
          </g>
        </g>
      </svg>
    </div>
    <div class="railAdjust">
      <button type="button" data-left aria-label="${tr('Влево', 'Slide left')}">‹</button>
      <span role="status">${tr('Те же три латунных кольца.', 'The same three brass rings.')}</span>
      <button type="button" data-right aria-label="${tr('Вправо', 'Slide right')}">›</button>
    </div>
    <button type="button" class="pill" data-file>${tr('Убрать билет', 'Put ticket away')}</button>`
}

export function slideTicket(page, holes, valid, stamp) {
  const strip = page.querySelector('[data-slide]'), paper = page.querySelector('[data-stencil]')
  const left = page.querySelector('[data-left]'), right = page.querySelector('[data-right]')
  let offset, drag
  function move(value) {
    offset = Math.max(-2, Math.min(2, value))
    paper.setAttribute('transform', `translate(${offset * pitch} 0)`)
    strip.setAttribute('aria-valuenow', offset)
    const n = holes.filter(i => holes.includes(i + offset)).length
    strip.setAttribute('aria-valuetext', tr('Колец совпало — ', 'Rings aligned · ') + n + ' / ' + holes.length)
    left.disabled = offset === -2
    right.disabled = offset === 2
  }
  function release(value) {
    if (!valid(strip)) return
    move(value)
    if (!offset && !stamp()) move(start)
  }
  left.onclick = () => release(offset - 1)
  right.onclick = () => release(offset + 1)
  strip.onkeydown = e => {
    if (drag || e.altKey || e.metaKey || e.ctrlKey) return
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -4, End: 4 }[e.key]
    if (!step) return
    e.preventDefault()
    release(offset + step)
  }
  strip.onpointerdown = e => {
    if (drag || e.button !== 0 || !valid(strip)) return
    strip.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, offset, unit: strip.clientWidth * pitch / 432 }
  }
  strip.onpointermove = e => {
    if (drag?.id === e.pointerId) move(drag.offset + Math.round((e.clientX - drag.x) / drag.unit))
  }
  strip.onpointerup = e => {
    if (drag?.id !== e.pointerId) return
    strip.onpointermove(e)
    drag = null
    release(offset)
  }
  strip.onlostpointercapture = e => {
    if (drag?.id !== e.pointerId) return
    move(drag.offset)
    drag = null
  }
  move(start)
  strip.focus({ preventScroll: true })
}
