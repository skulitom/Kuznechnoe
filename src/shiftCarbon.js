import { tr } from './language.js'
import { completeSet, imprintDigits, punchOrder } from './imprintPlan.js'
import { money } from './money.js'
import { stampPrice } from './pocket.js'

const symbols = {
  watch: '<circle cx="16" cy="16" r="12"/><path d="M16 5v2m0 18v2M5 16h2m18 0h2M16 10v6l5 3"/>',
  karta: '<path d="M2 10Q7 2 16 6t14 2M2 14l4-3m21 11 3-4M2 25q6-3 11 1t17-1M10 23l4-11 9-3-4 11Z"/><path d="m10 23 6-7 7-7-4 11Z" fill="currentColor"/>',
  pogoda: '<path d="M9 18H7a5 5 0 0 1 0-10 8 8 0 0 1 15 0 5.1 5.1 0 1 1 2 10h-2"/><path d="m15 12-4 9h4l-2 8 8-12h-4l2-5Z" fill="currentColor"/>',
}
const names = {
  watch: ['Часы', 'Clock'], karta: ['Стрелка на карте', 'Map needle'], pogoda: ['Гроза', 'Storm'],
}
function glyph(id) {
  return `<svg role="img" aria-label="${tr(...names[id])}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${symbols[id]}</svg>`
}

// Paper holes and registration pins use the same template, at the same scale.
const pins = { karta: [5, 13, 37], pogoda: [5, 29, 37], watch: [13, 21, 29] }
function pattern(id) {
  return `<svg class="pinHoles" aria-hidden="true" viewBox="0 0 42 6" fill="currentColor">${pins[id]
    .map(x => `<circle cx="${x}" cy="3" r="2.2"/>`).join('')}</svg>`
}

function stamp(id) {
  return glyph(id) + '<b>' + imprintDigits.get(id) + '</b>'
}

export function reverseTab(bag) {
  if (bag.weighbill !== 3) return ''
  if (!bag.counterfoil && !bag.knows?.('roll-back'))
    return `<button type="button" class="carbonTab folded" data-carbon-roll
      aria-label="${tr('Отогнуть уголок с синим пятном', 'Lift the blue-smudged corner')}">
      <span aria-hidden="true">№ 7–20</span><span aria-hidden="true"><i></i><i></i><i></i></span></button>`
  const label = bag.counterfoil ? tr('Открыть корешок', 'Read counterfoil') : tr('На обороте', 'On the reverse')
  return `<button type="button" class="carbonTab" data-carbon-roll>${label}<span>${punchOrder.map(glyph).join('')}</span></button>`
}

const hint = () => tr('Синие следы от клейм. Два на задних крышках приборов, третий на донышке.',
  'Blue smudges from three maker’s marks. Two on the backs of the instruments, one on the underside.')

export function carbonNote(bag) {
  const order = bag.weighbill === 3 && (bag.knows?.('roll-back') || bag.counterfoil)
  if (!bag.tracingCount && !order) return ''
  const heading = bag.counterfoil ? tr('Корешок · Подъём № 7', 'Counterfoil · Lift 7') : tr('Оттиски · 7–20', 'Rubbings · 7–20')
  const text = bag.counterfoil ? tr('По корешку клеть стояла на месте. А поверхность поднялась на 40,05 м. За лишнего пассажира вернули ',
    'The slip says the cage stood still. The surface rose 40.05 m. Excess fare refunded · ') + money(stampPrice)
    : !order ? tr('Под скрещёнными молотками выбито «7–20».', 'Under the crossed hammers, a tiny “7–20”.')
    : completeSet(bag.tracings) ? tr('Оттиски подходят к накладной. Корешок остался в принтере у дивана.',
      'The rubbings fit the waybill. Its counterfoil is still in the printer by the sofa bed.') : hint()
  return `<section class="carbonNote"><b>${heading}</b>
    ${order && !bag.counterfoil ? '<span class="carbonOrder">' + punchOrder.map(glyph).join('') + '</span>' : ''}
    <div class="rubbings">${bag.tracings.map(id => '<span>' + stamp(id) + '</span>').join('')}</div>
    <small>${text}</small></section>`
}

function counterfoil() {
  return `<div class="scaleLog endRoll" data-impression>
    <div>${tr('Клеть № 7', 'Cage 7')}<b>23:59:59</b></div>
    <div>${tr('Ход клети', 'Cage travel')}<b>0.00 ${tr('м', 'm')}</b></div>
    <div>${tr('Поднято', 'Load raised')}<b>${tr('Кузнечное', 'Kuznechnoe')}</b></div>
    <div>${tr('Ход поверхности', 'Surface travel')}<b>↑ 40.05 ${tr('м', 'm')}</b></div>
    <div>${tr('Прибытие', 'Arrival')}<b>06:00:00</b></div>
    <div>${tr('Возврат проезда', 'Fare refunded')}<b>+${money(stampPrice)}</b></div>
    <div class="carbonCopy">${glyph('karta')}${tr('Карта завтрашнего дня · Копия места, где стоишь. Одна копия — один обратный рейс.',
      'Map of Tomorrow · A carbon copy of where you stand. One return trip per copy.')}</div></div>
    <p>${tr('Карандашом на полях, в две руки.', 'Two hands have written in the margin.')}</p>
    <blockquote>${tr('«А если завтра не поднимать?»', '“What if we leave it down tomorrow?”')}<br>
    ${tr('«Пробовали. Сверху стучат».', '“Tried it. They knock from above.”')}</blockquote>`
}

// Only the rubbings and the printed counterfoil belong to the save.
export function carbonPress(bag) {
  const fitted = new Map()
  const loose = id => imprintDigits.has(id) && bag.tracings.includes(id) && !fitted.has(id)
  return {
    selected: '', missed: '', fresh: '',
    fitted: id => fitted.has(id),
    get ready() { return fitted.size === punchOrder.length },
    select(id) {
      if (!loose(id)) return
      this.selected = this.selected === id ? '' : id
      this.missed = this.fresh = ''
    },
    place(id, target) {
      if (!loose(id) || !imprintDigits.has(target) || fitted.has(target)) return false
      const matches = id === target
      this.selected = matches ? '' : id
      this.missed = matches ? '' : target
      this.fresh = matches ? target : ''
      if (matches) fitted.set(target, id)
      return matches
    },
    print() {
      return this.ready && bag.punchRoll(punchOrder.map(id => imprintDigits.get(fitted.get(id))).join(''))
    },
  }
}

function feed(press) {
  if (press.missed) return tr('Штырьки не попали в отверстия.', 'The pins missed the holes.')
  if (press.ready) return tr('Замок щёлкнул.', 'The catch clicked shut.')
  if (press.fresh) return tr('Оттиск лёг ровно.', 'A perfect fit.')
  return press.selected ? tr(...names[press.selected]) : ''
}

function assembly(bag, press) {
  const dies = punchOrder.map(id => {
    const fitted = press.fitted(id)
    const label = tr(...names[id]) + ' · ' + (fitted ? tr('На месте', 'Fitted') : tr('Штырьки', 'Pins'))
    return `<button type="button" data-die="${id}" aria-label="${label}"
      ${fitted ? 'class="inked"' : ''} ${press.fresh === id ? 'data-fresh' : ''} ${press.missed === id ? 'data-miss' : ''}
      ${fitted || !press.selected ? 'disabled' : ''}>${pattern(id)}${fitted ? stamp(id) : glyph(id)}</button>`
  })
  // Leave each space in collection order so the other pieces stay put.
  const blank = '<span aria-hidden="true"></span>'
  const tray = bag.tracings.map(id => {
    if (press.fitted(id)) return blank
    const label = tr('Оттиск', 'Rubbing') + ' · ' + tr(...names[id]) + ' · ' + imprintDigits.get(id)
    return `<button type="button" data-rubbing="${id}" aria-label="${label}"
      aria-pressed="${press.selected === id}">${pattern(id)}${stamp(id)}</button>`
  })
  while (tray.length < dies.length) tray.push(blank)
  return `<div class="punchGuide">${dies.join('')}</div>
    <div class="rubbings">${tray.join('')}</div>`
}

export function reversePage(bag, press = carbonPress(bag)) {
  const sheet = bag.counterfoil ? counterfoil() : `<div class="punchCard">
    <div class="carbonAssembly">${assembly(bag, press)}</div>
    <div class="punchStatus" aria-live="polite" id="punchFeed">${feed(press)}</div>
    ${completeSet(bag.tracings)
      ? `<button type="button" data-press-carbon ${press.ready ? '' : 'disabled'}>${tr('Опустить пресс', 'Lower the press')}</button>`
      : '<small>' + hint() + '</small>'}
    </div>`
  return `<section data-works="printer"><div class="pitPlate">7–20 · ${tr('ЭКЗ. 2', 'COPY 2')}</div>
    <h2>${tr('Корешок накладной', 'Waybill counterfoil')}</h2>
    ${sheet}
    <p role="status" hidden></p>
    <div class="carbonActions"><button data-face>${tr('На лицевую', 'Turn over')}</button>
    <button data-leave>${tr('Закрыть', 'Close')}</button></div></section>`
}

export function openCarbon({ page, bag, valid, sound, failed, back, printed }) {
  const press = carbonPress(bag)
  const dialog = page.closest('dialog')
  function show() {
    page.innerHTML = reversePage(bag, press)
    dialog.setAttribute('aria-label', page.querySelector('h2').textContent)
    dialog.scrollTop = 0
    page.querySelector('[data-rubbing], [data-face]').focus({ preventScroll: true })
    page.querySelector('[data-face]').onclick = e => {
      e.stopPropagation()
      sound('rustle')
      back()
    }
  }
  show()
  if (bag.counterfoil) return
  const card = page.querySelector('.punchCard')
  const board = card.querySelector('.carbonAssembly')
  const handle = card.querySelector('[data-press-carbon]')
  const live = () => valid() && page.contains(card) && bag.weighbill === 3 && !bag.counterfoil
  function redraw(focus) {
    board.innerHTML = assembly(bag, press)
    card.querySelector('#punchFeed').textContent = feed(press)
    if (handle) handle.disabled = !press.ready
    const next = board.querySelector(focus) || board.querySelector('[data-rubbing]') ||
      handle || page.querySelector('[data-face]')
    next.focus({ preventScroll: true })
  }
  function place(id, target) {
    const fitted = press.place(id, target)
    sound(fitted ? 'clink' : 'rustle')
    redraw(fitted ? '[data-rubbing]' : '[data-die="' + target + '"]:enabled')
  }

  card.onclick = e => {
    e.stopPropagation()
    const button = e.target.closest('button')
    if (!button || button.disabled || !live()) return
    const { rubbing, die } = button.dataset
    if (rubbing) {
      press.select(rubbing)
      sound('rustle')
      redraw(!e.detail && press.selected ? '[data-die]:enabled' : '[data-rubbing="' + rubbing + '"]')
    } else if (die) place(press.selected, die)
    else if (button === handle && press.ready) {
      if (!press.print()) {
        failed()
        return handle.focus({ preventScroll: true })
      }
      sound('clunk')
      printed?.()
      show()
    }
  }
  board.onkeydown = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const row = [...e.target.parentElement.querySelectorAll('button:enabled')]
    e.preventDefault()
    row[row.indexOf(e.target) + (e.key === 'ArrowLeft' ? -1 : 1)]?.focus()
  }

  // A short tap remains a native click. Pointer capture keeps a dragged slip
  // under the finger even when it crosses a gap between pins.
  board.onpointerdown = e => {
    const piece = e.target.closest('[data-rubbing]')
    if (!piece || e.button !== 0 || !e.isPrimary || !live()) return
    piece.setPointerCapture(e.pointerId)
    let over
    function target(event) {
      const die = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-die]')
      return die && board.contains(die) && !press.fitted(die.dataset.die) ? die : null
    }
    piece.onpointermove = event => {
      if (event.pointerId !== e.pointerId) return
      const dx = event.clientX - e.clientX, dy = event.clientY - e.clientY
      if (!piece.hasAttribute('data-lifted') && Math.hypot(dx, dy) < 6) return
      piece.setAttribute('data-lifted', '')
      piece.style.translate = dx + 'px ' + dy + 'px'
      over?.removeAttribute('data-over')
      over = target(event)
      over?.setAttribute('data-over', '')
    }
    piece.onpointerup = event => {
      if (event.pointerId !== e.pointerId || !piece.hasAttribute('data-lifted') || !live()) return
      const die = target(event)
      if (die) place(piece.dataset.rubbing, die.dataset.die)
      else redraw('[data-rubbing="' + piece.dataset.rubbing + '"]')
    }
    piece.onlostpointercapture = event => {
      if (event.pointerId !== e.pointerId) return
      piece.onpointermove = piece.onpointerup = piece.onlostpointercapture = null
      piece.removeAttribute('data-lifted')
      piece.style.translate = ''
      over?.removeAttribute('data-over')
    }
  }
}
