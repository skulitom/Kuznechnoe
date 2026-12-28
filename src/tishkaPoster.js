import './tishkaPoster.css'
import { tr } from './language.js'
import { stairThread, trailStops } from './tishkaCase.js'
import { clueDrawing, knots, stairDrawing } from './tishkaDrawing.js'

const name = id => tr(...{
  prints: ['Мокрые лапы', 'Wet paws'],
  thread: ['Нитка на перилах', 'Wool on the rail'],
  spool: ['Катушка у батареи', 'Spool by the radiator'],
  cat: ['Тишка', 'Tishka'],
}[id])

function poster() {
  const ends = knots.map(([x, y], i) => `<button data-knot="${trailStops[i]}" aria-label="${name(trailStops[i])}"
    style="left:${100 * x / 328}%;top:${100 * y / 372}%">${clueDrawing(trailStops[i])}</button>`)
  return `<section class="threadSheet">
    <div class="threadTitle"><strong>${tr('Пропал кот', 'Missing cat')}</strong><i>${tr('Тишка', 'Tishka')}</i></div>
    <div class="threadGift" aria-hidden="true">${tr('Спасибо!', 'Thanks!')}</div>
    <div class="threadSteps">${stairDrawing()}${ends.join('')}</div>
    <div class="threadEnd"><span role="status">${tr('Куда он пошёл?', 'Which way did he go?')}</span>
      <button data-tishka-found hidden>${tr('Написать «Нашёлся!»', 'Write “Found!”')}</button>
    </div>
  </section>`
}

export function markTrail({ bag, open, valid, sound, collect }) {
  const line = stairThread(bag)
  if (!line) return
  const sheet = open(poster())
  const map = sheet.querySelector('.threadSteps'), write = sheet.querySelector('[data-tishka-found]')
  const words = sheet.querySelector('[role="status"]')
  const pins = [...map.querySelectorAll('[data-knot]')], wool = [...map.querySelectorAll('[data-wool]')]
  const here = () => sheet.isConnected && valid()

  function join(i, keys = false) {
    if (!here() || line.complete) return
    const id = trailStops[i]
    if (line.end === id) return
    if (!line.touch(id)) {
      words.textContent = line.end ? tr('Нитка зацепилась.', 'The wool caught.') :
        tr('Один конец у двери, другой у Тишки.', 'One end at the door, one with Tishka.')
      return
    }
    sound('scratch')
    pins.forEach((pin, index) => pin.setAttribute('aria-pressed', String(line.has(trailStops[index]))))
    wool.forEach((part, index) => part.classList.toggle('drawn', line.has(trailStops[index]) && line.has(trailStops[index + 1])))
    words.textContent = line.complete ? tr('Пятый этаж', 'Fifth floor') : name(id)
    write.hidden = !line.complete
    sheet.classList.toggle('threaded', line.complete)
    if (keys && line.complete) write.focus({ preventScroll: true })
  }
  pins.forEach((pin, i) => {
    pin.onclick = e => { if (!e.detail) join(i, true) }
    pin.onkeydown = e => {
      const step = { ArrowUp: 1, ArrowDown: -1 }[e.key]
      if (!step || e.altKey || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      pins[i + step]?.focus({ preventScroll: true })
    }
  })
  function draw(e) {
    if (!map.hasPointerCapture(e.pointerId)) return
    const { left, width, top, height } = map.getBoundingClientRect()
    const u = 328 * (e.clientX - left) / width, v = 372 * (e.clientY - top) / height
    const i = knots.findIndex(([x, y]) => Math.hypot(x - u, y - v) < 32)
    if (i >= 0) join(i)
  }
  map.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || !here()) return
    e.preventDefault()
    map.setPointerCapture(e.pointerId)
    draw(e)
  }
  map.onpointermove = draw
  write.onclick = () => {
    if (!here() || !line.complete) return
    if (bag.markPoster(line)) return collect()
    words.textContent = tr('Не удалось сохранить. Ещё раз?', 'Couldn’t save. Try again?')
  }
  pins[0].focus({ preventScroll: true })
}
