import './rollPage.css'
import { tr } from './language.js'
import { classReceipt, rollCall } from './rollCall.js'
import { absent, className, columns, desks, register, rows, stool } from './rollDrawing.js'

const square = drawing => `<svg viewBox="-25 -25 50 50" aria-hidden="true">${drawing}</svg>`
const seat = square(stool('#9b3624'))
const lamp = `<svg viewBox="0 0 69 52" aria-hidden="true">
  <g stroke="#164548" stroke-width="2" stroke-linejoin="round">
    <path d="M13 46V22q0-10 13-10h8" stroke-width="5" fill="none"/>
    <path d="M2 49q10-14 25 0Z" fill="#24665c"/>
    <circle cx="47" cy="25" r="8" fill="#ffe471"/>
    <path d="M27 29Q18 5 38 5q14-2 20 13l-31 14Z" fill="#31776b"/>
    <path d="M27 22L54 10" stroke="#8bbf9f"/>
    <path d="M60 24l5 1M58 30l5 4M48 37v6" stroke-linecap="round"/>
  </g>
</svg>`

const address = i => (Math.floor(i / columns) + 1) + '–' + (i % columns + 1)
const places = () => desks((i, x, y, empty) => {
  const label = empty ? tr('Четыре вмятины', 'Four dents') : tr('Тетрадь', 'Exercise book')
  return `<button data-desk="${i}" aria-label="${label} ${address(i)}" tabindex="-1">${square(register(i, empty))}</button>`
})

const slip = () => `<div class="rollPage">
  <div class="rollHead"><button data-entries>↶ ${tr('Записи', 'Entries')}</button><strong>${className()}</strong></div>
  <div class="rollLeaf">
    <button data-lamp aria-keyshortcuts="F">${lamp}<kbd>F</kbd></button>
    <div class="rollDate">14.05 · 12.10 <i>23</i></div>
    <div class="rollGrid" role="group" aria-label="${tr('Рассадка', 'Seating plan')}">
      ${places()}
      <span class="rollCast">${square(stool('currentColor'))}</span>
      <span class="rollSeat">${seat}</span>
    </div>
    <div class="rollMark"><b>24</b> ${tr('Ровное', 'Rovnoye')}</div>
  </div>
  <div class="rollLine"><span role="status"></span><button class="pill" data-register hidden></button></div>
</div>`

function position(node, i) {
  node.style.visibility = i == null ? 'hidden' : ''
  if (i != null) node.style.transform = `translate(${i % columns * 100}%, ${Math.floor(i / columns) * 100}%)`
}

export function insertRoll(held, { s, bag, book, valid, sound, board, back }) {
  if (!classReceipt(s, bag)) return
  const find = selector => held.querySelector(selector)
  find('h2').insertAdjacentHTML('afterend', `<button class="rollTab" data-roll-open>${seat}
    ${tr('Приложить квитанцию', 'Lay receipt on page')} <b>23</b></button>`)
  find('[data-roll-open]').onclick = () => {
    if (!valid()) return
    const roll = rollCall(s, bag)
    sound('scratch')
    held.innerHTML = slip()
    const page = find('.rollPage'), grid = find('.rollGrid'), chair = find('.rollSeat'), shadow = find('.rollCast')
    const desks = [...grid.querySelectorAll('button')], light = find('[data-lamp]')
    const line = find('[role="status"]'), action = find('[data-register]')
    const here = () => page.isConnected && valid()

    function draw(focus = false) {
      page.classList.toggle('rightLamp', roll.side < 0)
      page.classList.toggle('inRegister', roll.aligned)
      light.setAttribute('aria-label', roll.side === 1 ? tr('Переставить лампу вправо', 'Move lamp right') : tr('Переставить лампу влево', 'Move lamp left'))
      for (const [i, button] of desks.entries()) {
        button.tabIndex = i === roll.chair ? 0 : -1
        button.setAttribute('aria-pressed', String(i === roll.chair))
      }
      position(chair, roll.chair)
      position(shadow, roll.shadow)
      action.hidden = !roll.aligned
      if (roll.aligned) {
        action.textContent = roll.signed ? tr('Место № 24 · В Ровное', 'Take seat 24 · Rovnoye') : tr('Расписаться в тетради', 'Sign the notebook')
        line.textContent = tr('24-й. Здесь.', 'Number 24. Present.')
      } else {
        const caption = roll.chair === absent ? tr('А тень опять опаздывает.', 'My shadow’s late again.')
          : tr('Смотрел, как вы меня считаете. — 24-й', 'Been watching you count. — Number 24')
        const cast = roll.shadow == null ? tr('За краем', 'Off page') : address(roll.shadow)
        line.innerHTML = `<span class="rollOnly">${tr('Стул', 'Chair')} ${address(roll.chair)}. ${tr('Тень', 'Shadow')} ${cast}. ${tr('Вмятины', 'Dents')} ${address(absent)}.</span>${caption}`
      }
      if (focus) desks[roll.chair].focus({ preventScroll: true })
    }

    function move(i) {
      if (!here() || !roll.move(i)) return
      draw(true)
      if (roll.aligned) sound('clink')
    }
    light.onclick = () => {
      if (!here() || !roll.switchLamp()) return
      draw()
      sound(roll.aligned ? 'clink' : 'clunk')
    }
    page.onkeydown = e => {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      if (e.code === 'KeyF') {
        e.preventDefault()
        if (!e.repeat) light.click()
      }
      if (!grid.contains(e.target)) return
      const i = roll.chair, x = i % columns
      const next = { ArrowUp: i - columns, ArrowDown: i + columns, ArrowLeft: x ? i - 1 : i,
        ArrowRight: x + 1 < columns ? i + 1 : i, Home: i - x, End: i - x + columns - 1 }[e.key]
      if (next == null) return
      e.preventDefault()
      move(next)
    }
    grid.onclick = e => {
      const button = e.target.closest('[data-desk]')
      if (button) move(Number(button.dataset.desk))
    }
    function drag(e) {
      if (!grid.hasPointerCapture(e.pointerId)) return
      const box = grid.getBoundingClientRect()
      const col = Math.floor((e.clientX - box.left) / box.width * columns)
      const row = Math.floor((e.clientY - box.top) / box.height * rows)
      if (col >= 0 && col < columns && row >= 0 && row < rows) move(row * columns + col)
    }
    grid.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return
      e.preventDefault()
      grid.setPointerCapture(e.pointerId)
      drag(e)
    }
    grid.onpointermove = drag
    action.onclick = e => {
      if (!here() || !roll.aligned || e.detail > 1) return
      if (roll.signed) {
        const error = board(roll)
        if (error) line.textContent = error
      } else if (roll.sign(book)) {
        sound('scratch')
        draw()
        // A second tap at the signature should not take the trip for you.
        desks[roll.chair].focus({ preventScroll: true })
      }
    }
    find('[data-entries]').onclick = () => {
      if (!here()) return
      back()
      find('[data-roll-open]')?.focus({ preventScroll: true })
    }
    draw(true)
  }
}
