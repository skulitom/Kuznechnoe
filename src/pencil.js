import { pencilLimit, readPencil } from './claimPlan.js'
import { tr } from './language.js'
import { Pencil, Undo2 } from 'lucide'

function strokes(line) {
  let path = '', fresh = true
  for (const n of line) {
    if (n === -1) fresh = true
    else {
      path += (fresh ? 'M' : 'L') + n % 256 + ' ' + (n >> 8) + (fresh ? 'h.01' : '')
      fresh = false
    }
  }
  return path
}
const title = () => tr('Моя пометка', 'My pencil mark')
const ink = line => `<path stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"
  fill="none" d="${strokes(line)}"/>`

export function pencilInk(line) {
  const digits = readPencil(line)
  return digits ? ink(digits) : ''
}

export function carbonLabel(line) {
  const path = pencilInk(line)
  return path ? `<svg class="carbonLabel" role="img" aria-label="${title()}" viewBox="-2 -2 260 68">${path}</svg>` : ''
}

export function pencilStrip(icon, hint = tr('Пометка на конверте · по желанию', 'Pencil mark · optional')) {
  const keys = tr('Стрелки — двигать, пробел — опустить или поднять карандаш, Backspace — стереть штрих.',
    'Arrow keys move the pencil. Space lowers or lifts it. Backspace undoes a stroke.')
  return `<div class="pencilStrip">
    ${icon(Pencil, 19)}
    <svg data-pencil viewBox="0 0 256 64" preserveAspectRatio="none" role="application" aria-label="${hint}" aria-description="${keys}" tabindex="0">
      <title>${hint}</title>${ink([])}<circle cx="128" cy="32" r="3"/></svg>
    <button type="button" data-undo-pencil disabled aria-label="${tr('Стереть штрих', 'Undo stroke')}">${icon(Undo2, 20)}</button>
  </div>`
}

export function drawPencil(root, onChange) {
  const paper = root.querySelector('[data-pencil]'), undo = root.querySelector('[data-undo-pencil]')
  const path = paper.querySelector('path'), tip = paper.querySelector('circle')
  const line = []
  let pointer, fresh = true, x = 128, y = 32
  function redraw() {
    path.setAttribute('d', strokes(line))
    paper.toggleAttribute('data-full', line.length >= pencilLimit - 1)
    undo.disabled = !line.length
    onChange?.(line)
  }
  function dot() {
    const n = y * 256 + x
    if (line.length + Number(fresh && !!line.length) >= pencilLimit) return
    if (line.length && fresh) line.push(-1)
    if (line.at(-1) !== n) line.push(n)
    fresh = false
    redraw()
  }
  function move(a, b) {
    x = Math.min(255, Math.max(0, Math.round(a)))
    y = Math.min(63, Math.max(0, Math.round(b)))
    tip.setAttribute('cx', x)
    tip.setAttribute('cy', y)
  }
  function trace(e) {
    if (pointer !== e.pointerId) return
    // The sheet is tilted, so the bounding rectangle misses the pencil tip at either end.
    const point = paper.createSVGPoint()
    point.x = e.clientX
    point.y = e.clientY
    const { x: a, y: b } = point.matrixTransform(paper.getScreenCTM().inverse())
    if (!fresh && e.type === 'pointermove' && Math.hypot(a - x, b - y) < 2) return
    move(a, b)
    dot()
  }
  paper.onpointerdown = e => {
    if (pointer !== undefined || e.button !== 0) return
    pointer = e.pointerId
    tip.toggleAttribute('data-down', false)
    paper.setPointerCapture(pointer)
    fresh = true
    trace(e)
  }
  paper.onpointermove = trace
  paper.onpointerup = e => { trace(e); finish(e) }
  paper.onlostpointercapture = paper.onpointercancel = finish
  function finish(e) {
    if (pointer !== e.pointerId) return
    pointer = undefined
    fresh = true
  }
  undo.onclick = () => {
    line.splice(Math.max(0, line.lastIndexOf(-1)))
    fresh = true
    tip.toggleAttribute('data-down', false)
    redraw()
  }
  const steps = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }
  paper.onkeydown = e => {
    if (pointer !== undefined) return
    if (Object.hasOwn(steps, e.key)) {
      const [dx, dy] = steps[e.key]
      move(x + dx, y + dy)
      if (!fresh) dot()
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (!e.repeat) {
        if (fresh) dot()
        else fresh = true
      }
    } else if (e.key === 'Backspace') undo.click()
    else return
    tip.toggleAttribute('data-down', !fresh)
    e.preventDefault()
    e.stopPropagation()
  }
  return line
}
