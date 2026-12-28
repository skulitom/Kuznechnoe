import { lineDrawing } from './lineDrawing.js'
import { durations } from './ailments.js'
import { feederState, feederReading, flashStamp, lightReserve } from './feeder.js'
import { hasLight } from './wornTools.js'
import { tr } from './language.js'

const plate = () => `<svg viewBox="0 0 146 93" class="relayDrawing" role="img"
  aria-label="${tr('Двое ворот. Красный провод уходит за гаражи.', 'Two doors. A red wire runs behind the garages.')}">
  <g stroke="#483d30" stroke-width="3" fill="none" stroke-linecap="round">
    <path d="M12 27H109M16 28V73H104V28M40 26V16H34M40 16H46"/>
    <path fill="#6a786d" d="M22 72V39H54V72ZM64 72V39H96V72Z"/>
    <path d="M38 39V72M80 39V72"/>
    <path stroke="#b8c4b3" stroke-width="2" d="M30 45V67M46 45V67M72 45V67M88 45V67"/>
    <path stroke="#ad392b" stroke-width="6" d="M108 53H119Q135 53 131 37C129 28 112 28 113 43C114 56 128 66 137 66"/>
    <path d="M139 66h4"/>
  </g>
</svg>`

function scale() {
  const marks = Array.from({ length: 21 }, (_, i) =>
    `<path d="M90 16v${i % 5 ? 7 : 13}" transform="rotate(${(i - 10) * 6.2} 90 88)"/>`).join('')
  return `<svg viewBox="0 0 180 123" class="relayScale" aria-hidden="true">
    <path d="M26 54A72 72 0 0 1 46 31" stroke="#dd8d65" stroke-width="16" fill="none"/>
    <g stroke="#302f2d" stroke-width="2">${marks}</g>
    <g fill="currentColor" font-size="17" font-family="monospace" text-anchor="middle" font-weight="bold">
      <text x="24" y="81">−</text><text x="90" y="48">0</text><text x="156" y="81">+</text><text x="90" y="115">A</text>
    </g>
    <path class="relayNeedle" d="M86 100L89 11H91L94 100Z" fill="#ad3320"/>
    <circle cx="90" cy="88" r="9" fill="#302f2d"/><circle cx="90" cy="88" r="5" fill="#d79f49"/>
  </svg>`
}

function testButton(id, n) {
  return `<button type="button" data-probe="${id}" aria-label="${tr('Проверить контакт ', 'Test contact ') + n}">
    <i></i><b>${n}</b></button>`
}

export function relayPanel() {
  return `<section class="relayPanel">
    <h2>${tr('Обратная линия', 'Return line')} <small>7–20</small></h2>
    <div class="relayPair">${lineDrawing()}</div>
    <div class="relayCase">
      ${scale()}
      <div class="relayLamps">
        <span><svg viewBox="0 0 24 24"><path d="M2 11L12 3L22 11M5 9V21H19V9"/></svg><i></i></span>
        <span><svg viewBox="0 0 24 24"><path d="M3 21L18 6M13 2L22 11M21 21L6 6M11 2L2 11"/></svg><i></i></span>
      </div>
      <div class="relayHandle" aria-hidden="true"></div>
      <button type="button" data-close-line hidden>${tr('Замкнуть', 'Connect')}</button>
      <button type="button" data-charge-light hidden>
        <svg viewBox="0 0 70 40" aria-hidden="true"><path fill="#394547" d="M6 13H38L50 6H57V34H50L38 27H6Z"/>
          <path d="M12 14V26M25 13V27M31 13V27M37 13V27M50 7V33" stroke="#94aa99" stroke-width="3"/>
          <path d="M16 11H22" stroke="#d64a37" stroke-width="4"/>
          <path class="relayRay" d="M58 12L69 5V35L58 28Z" fill="#ffca68"/>
        </svg>${flashStamp()}<span></span>
      </button>
    </div>
    <div class="relayCard">
      ${testButton('a', 'I')}${testButton('b', 'II')}${plate()}
    </div>
    <button type="button" data-ground>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3V13M3 13H21M6 17H18M9 21H15"/></svg>
      <span></span>
    </button>
    <div role="status" aria-live="polite"><span data-reading></span><small data-reserve hidden></small></div>
  </section>`
}

export function openRelay({ s, bag, modal, dialog, valid, sound, connect, ground }) {
  dialog(relayPanel(), 'relay')
  const page = modal.querySelector('.relayPanel')
  modal.setAttribute('aria-label', page.querySelector('h2').textContent)
  const socket = page.querySelector('[data-charge-light]'), lever = page.querySelector('[data-close-line]')
  const earth = page.querySelector('[data-ground]')
  const status = page.querySelector('[data-reading]'), reserve = page.querySelector('[data-reserve]')
  let last
  function sync() {
    if (!modal.open || !page.isConnected) return false
    if (!valid()) {
      modal.close()
      return false
    }
    const { mine, ready, town, engaged } = feederState(s)
    const protection = Math.ceil(s.grounded || 0)
    const key = [protection, mine, ready, town > .5, engaged, !!s.strandA, !!s.strandB, !!s.strandWire, !!s.strandPower,
      s.neural, s.overnight?.gear, bag.flashCell, bag.expressUsed, bag.revision].join()
    if (last === key) return true
    last = key
    page.style.setProperty('--amps', (mine ? -55 : town > .5 ? 50 : 0) + 'deg')
    page.toggleAttribute('data-live', engaged)
    if (engaged && !bag.knows('line-tag')) bag.learn('line-tag', true)
    page.toggleAttribute('data-grid', town > .5)
    page.toggleAttribute('data-mine', mine)
    reserve.textContent = lightReserve(s, bag)
    reserve.hidden = !reserve.textContent
    page.toggleAttribute('data-charged', !reserve.hidden)
    for (const probe of page.querySelectorAll('[data-probe]'))
      probe.toggleAttribute('data-on', !!(s.strandWire || s.strandPower || (probe.dataset.probe === 'a' ? s.strandA : s.strandB)))
    lever.hidden = !ready
    socket.hidden = !engaged || !s.neural || !s.overnight?.gear
    page.querySelector('.relayHandle').hidden = !lever.hidden || !socket.hidden
    socket.disabled = !!bag.flashCell
    socket.querySelector('span').textContent = bag.flashCell ? tr('Заряд · 1', 'Charge · 1') : tr('Поднести фонарь', 'Hold up light')
    earth.disabled = protection > 0
    const label = protection ? tr('Заземление', 'Grounded') : tr('Заземлиться', 'Grounding pulse')
    earth.querySelector('span').textContent = label + ' · ' + (protection || durations.grounded) + tr(' с', 's')
    status.textContent = feederReading(s, bag)
    return true
  }
  page.onclick = e => {
    const button = e.target.closest('button')
    if (!button || !sync() || button.hidden || button.disabled) return
    if (button === lever) {
      connect()
      sync()
    } else if (button === earth) {
      if (!ground()) return
      sound('clunk')
      sync()
      status.textContent = tr('Защита от ударов током. На провода лезть нельзя.',
        'Shocks blocked. Live equipment is still off limits.')
    } else if (button === socket) {
      if (!hasLight(bag)) {
        status.textContent = tr('Пустая прищепка. Фонарь в сумке.', 'Empty clip. The flashlight is in your bag.')
        return
      }
      if (!bag.chargeLight(s.feederOn, s.overnight.gear)) {
        status.textContent = tr('Заряд не сохранился. Ещё раз?', 'Charge failed to save. Try again.')
        return
      }
      sound('clunk')
      sync()
    } else if (button.dataset.probe) {
      const on = button.hasAttribute('data-on')
      const name = button.textContent.trim()
      sound(on ? 'clunk' : 'clink')
      status.textContent = name + ' · ' + (on ?
        tr('Цепь замкнута. Лампа горит.', 'Closed circuit. Lamp lit.') :
        tr('Двор · Разрыв цепи.', 'Yard circuit open.'))
    }
  }
  sync()
  return sync
}
