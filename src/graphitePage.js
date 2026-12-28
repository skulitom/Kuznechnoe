import { graphite, impressions } from './graphite.js'
import { drawingName, pressureDrawing } from './graphiteArt.js'
import { tr } from './language.js'
import { oldEntries } from './summitPlan.js'

// The marks sit under a particular hiker's entry in the tin.
const entry = { school: 2, okunovka: 1, church: 1, south: 0, west: 1, pit: 0 }
function tracing(id) {
  const [, month, day, , , who] = oldEntries[id][entry[id]]
  const date = [day, month].map(n => String(n).padStart(2, '0')).join('.')
  return `<div class="tracePage">
    <div class="traceHead"><button data-entries>↶ ${tr('Записи', 'Entries')}</button>
      <strong>${tr(...who)} · ${date}</strong></div>
    <div class="traceLeaf">${pressureDrawing(id)}</div>
    <div class="traceLine">
      <span class="traceWords" role="status">${tr('Карандаш плашмя', 'Side of the pencil')}</span>
      <span class="traceKeys" aria-hidden="true">← → · ${tr('Пробел', 'Space')}</span>
      <button data-keep-tracing hidden>${tr('Забрать оттиск', 'Take tracing')}</button>
    </div>
  </div>`
}

export function openRubbing(held, id, { bag, sound, back, valid, onSolved }) {
  const sheet = graphite(id), marks = impressions[id]
  held.innerHTML = tracing(id)
  const find = selector => held.querySelector(selector)
  const page = find('[data-graphite]'), pencil = find('[data-lead-tip]'), path = find('[data-shading]')
  const patches = [...page.querySelectorAll('[data-patch]')]
  const line = find('[role="status"]'), take = find('[data-keep-tracing]')
  const here = () => page.isConnected && valid()
  let index = 0, last, strokes = []
  function lift() {
    sheet.lift()
    last = null
  }
  function locate(x, y) {
    pencil.setAttribute('transform', `translate(${x} ${y}) scale(${x > 244 ? -1 : 1} 1) rotate(${y < 58 ? 28 : -30})`)
  }
  function shade(x, y) {
    locate(x, y)
    if (last && Math.hypot(x - last.x, y - last.y) < 2) return
    // Bound the freehand trail. The three actual impressions stay on the page.
    if (strokes.length >= 320) strokes = last ? ['M' + last.x + ' ' + last.y] : []
    strokes.push((last ? 'L' : 'M') + x + ' ' + y + (last ? '' : 'l.1 0'))
    path.setAttribute('d', strokes.join(' '))
    last = { x, y }
    if (!sheet.stroke(x, y)) return
    sound('scratch')
    for (const [i, patch] of patches.entries()) {
      if (!sheet.has(i) || patch.classList.contains('marked')) continue
      patch.classList.add('marked')
      index = i
    }
    line.textContent = drawingName(id, index)
    if (sheet.count === marks.length) {
      page.classList.add('shaded')
      take.hidden = false
      find('.traceKeys').hidden = true
    }
  }
  function drag(e) {
    if (!here() || !page.hasPointerCapture(e.pointerId) || !take.hidden) return
    const point = page.createSVGPoint()
    point.x = e.clientX
    point.y = e.clientY
    const p = point.matrixTransform(page.getScreenCTM().inverse())
    if (p.x < 0 || p.x > 340 || p.y < 0 || p.y > 154) return lift()
    shade(Math.round(p.x), Math.round(p.y))
  }
  page.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || !here() || !take.hidden) return
    e.preventDefault()
    page.focus({ preventScroll: true })
    page.setPointerCapture(e.pointerId)
    lift()
    drag(e)
  }
  page.onpointermove = drag
  page.onlostpointercapture = page.onpointercancel = lift
  page.onkeydown = e => {
    if (e.altKey || e.metaKey || e.ctrlKey || !here() || !take.hidden) return
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1, ' ': 0, Enter: 0 }[e.key]
    if (step == null) return
    e.preventDefault()
    lift()
    index = (index + marks.length + step) % marks.length
    const [, x, y] = marks[index]
    if (step) {
      locate(x, y)
      line.textContent = (index + 1) + ' / ' + marks.length + (sheet.has(index) ? ' · ' + drawingName(id, index) : '')
    } else {
      if (e.repeat) return
      shade(x, y)
      lift()
      if (!take.hidden) take.focus({ preventScroll: true })
    }
  }
  function close(kept) {
    held.dataset.sketchOpen = kept ? 'yes' : 'no'
    back()
    find('[data-sketch-toggle]')?.focus({ preventScroll: true })
  }
  find('[data-entries]').onclick = () => {
    if (here()) close(false)
  }
  take.onclick = () => {
    if (!here() || take.hidden) return
    if (!bag.keepSketch(id, sheet)) {
      line.textContent = tr('Не удалось сохранить. Ещё раз?', 'Couldn’t save. Try again?')
      return
    }
    sound('rustle')
    onSolved()
    close(true)
  }
  page.focus({ preventScroll: true })
}
