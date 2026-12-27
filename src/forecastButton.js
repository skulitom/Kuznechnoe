import { bagArt } from './bagArt.js'
import { partIds } from './partPlan.js'
import { titleOf } from './items.js'
import { sockets } from './dialPlan.js'
import { paperBearing } from './routeSlip.js'
import { tr } from './language.js'

const sky = `<svg class="littleRain" viewBox="0 0 108 83" fill="none" aria-hidden="true">
  <g stroke="#446c73" stroke-width="2.8" stroke-linecap="round">
    <path fill="#cee5db" d="M28 43C1 43 5 14 29 18C34 0 67 0 71 20C99 9 108 43 81 43Z"/>
    <path d="M24 35H83" opacity=".45"/>
    ${[0,1,2,3,4].map(i => `<path class="upDrop" style="animation-delay:-${i * .37}s"
      d="M${32 + i * 11} ${49 + i % 3 * 8}v9"/>`).join('')}
  </g></svg>`

export function forecastRange(s, p) {
  const d = Math.round(Math.hypot(p.x - s.x, p.z - s.z))
  return d <= 2 ? tr('Совсем рядом', 'Right here') : d + tr(' м · ', ' m · ') + paperBearing(s, p)
}

function reading(s, part, result) {
  const rain = result === 'rain'
  const words = rain ? tr('Восходящий дождь. Сухо в радиусе одного шага.', 'Rising rain. Dry one step away.')
    : result === 'carried' ? tr('Осадки в кармане. Деталь уже с собой.', 'Showers in your pocket. You have the part.')
    : result === 'dry' ? tr('Поблизости сухо. Дальше прибор не видит.', 'Dry nearby. Beyond that, the forecast gets hazy.')
    : tr('Нет связи с прибором.', 'Instrument offline.')
  return `<div class="weatherPrint" data-result="${result || 'off'}">
    <div class="weatherInk">${rain ? sky : ''}${bagArt({ id: part })}</div>
    <div><b>${titleOf(part)}</b>${rain ? `<strong>${forecastRange(s, s.partForecast)}</strong>` : ''}
    <p>${words}</p></div></div>`
}

export function forecastButton({ panel, s, bag, forecast, updateFacts }) {
  const stage = panel.querySelector('.inspectStage')
  const label = tr('Красная кнопка', 'Red button')
  const name = tr('Местный прогноз', 'Local forecast')
  stage.insertAdjacentHTML('beforeend', `<button type="button" data-test-dial hidden title="${label} · E"
    aria-label="${label}" aria-haspopup="dialog" aria-keyshortcuts="E"></button>`)
  const test = stage.lastElementChild
  const dock = panel.querySelector('.traceDock'), status = dock.querySelector('[role=status]')
  let menu, covered
  function position(rect, paper = false, view) {
    test.hidden = !rect && !paper
    if (rect) {
      test.style.left = rect.left + rect.width / 2 + '%'
      test.style.top = rect.top + rect.height / 2 + '%'
      test.style.width = rect.width + '%'
      test.style.height = rect.height + '%'
    } else if (paper && view) {
      // The printed face is a 48-unit square tilted six degrees.
      const w = stage.clientWidth, h = stage.clientHeight
      const scale = Math.min(w * .48, h * .52) * view.zoom / 48
      const x = w * (.5 + view.panX) + 10.89 * scale, y = h * (.5 + view.panY) - 7.91 * scale
      test.hidden = x < 0 || x > w || y < 0 || y > h
      test.style.left = x + 'px'
      test.style.top = y + 'px'
      test.style.width = test.style.height = 5 * scale + 'px'
    } else test.removeAttribute('style')
    // The underside uses this same dock for the existing rubbing.
    if (test.hidden) return
    dock.hidden = false
    status.textContent = (bag.knows('updraft') ? name : label) + ' · E'
  }
  const active = () => test.isConnected && panel.closest('dialog')?.open
  function dismiss() {
    if (!menu) return
    menu.remove()
    menu = null
    for (const node of covered) node.inert = false
    if (!test.hidden && active()) test.focus({ preventScroll: true })
  }
  function open() {
    if (menu || !active() || test.hidden || stage.inert) return
    const part = sockets[bag.dial]
    const buttons = part ? '' : `<div class="weatherParts">${partIds.map(id =>
      `<button type="button" data-predict="${id}" aria-pressed="false" title="${titleOf(id)}"
        aria-label="${titleOf(id)}">${bagArt({ id })}</button>`).join('')}</div>`
    menu = document.createElement('div')
    menu.className = 'combineShade'
    menu.setAttribute('role', 'dialog')
    menu.setAttribute('aria-modal', 'true')
    menu.setAttribute('aria-label', name)
    menu.innerHTML = `<section class="forecastPaper">
      <div class="weatherHeading">${name}<b>№ 018464</b></div>${buttons}
      <div role="status">${tr('Для какой детали?', 'Weather for which part?')}</div>
      <button type="button" data-fold-forecast>${tr('Свернуть', 'Fold')}</button>
    </section>`
    covered = [...panel.children].filter(node => !node.inert)
    for (const node of covered) node.inert = true
    panel.append(menu)
    function show(id) {
      const result = forecast.read(id)
      menu.querySelector('[role=status]').innerHTML = reading(s, id, result)
      for (const b of menu.querySelectorAll('[data-predict]')) b.setAttribute('aria-pressed', String(b.dataset.predict === id))
      if (result === 'rain') updateFacts()
    }
    menu.onclick = e => {
      e.stopPropagation()
      if (!menu || !active() || !menu.contains(e.target)) return
      if (e.target === menu || e.target.closest('[data-fold-forecast]')) return dismiss()
      const choice = e.target.closest('[data-predict]')
      if (choice) show(choice.dataset.predict)
    }
    if (part) show(part)
    menu.querySelector('button').focus({ preventScroll: true })
  }
  test.onclick = open
  return {
    position,
    key(k) {
      if (!menu && (k !== 'e' || test.hidden || stage.inert)) return false
      if (!menu) open()
      else if (['e', 'r', 'escape'].includes(k)) dismiss()
      else return !['tab', 'enter', ' '].includes(k)
      return true
    },
    dispose() {
      dismiss()
      test.remove()
    },
  }
}
