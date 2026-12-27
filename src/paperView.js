import { tr } from './language.js'
import { faxArt } from './faxArt.js'
import { claimPaper } from './claimPaper.js'
import { travelPaper } from './travelPaper.js'
import { worksPaper } from './worksPaper.js'
import { townPaper } from './townPaper.js'
import { readPaper } from './paperReading.js'
import { filterPapers, paperIndex } from './paperIndex.js'

const contents = {
  fax: () => ({ front: faxArt() }),
  envelope: claimPaper, duplicate: claimPaper, reply: claimPaper,
  receipt: travelPaper, postmarks: travelPaper, freight: travelPaper, railTicket: travelPaper,
  luggageTag: travelPaper, summitCopy: travelPaper, summitSketch: travelPaper, summitPass: travelPaper,
  earnings: worksPaper, mail: worksPaper, workOrder: worksPaper, rubbing: worksPaper,
  benchTicket: worksPaper, meterStrip: worksPaper, waybill: worksPaper, counterfoil: worksPaper, carbonCopy: worksPaper,
}

export function paperFaces(id, s, bag, bins) {
  return (contents[id] ?? townPaper)(id, s, bag, bins)
}

// Reuse the regular inspector's mouse, touch and keyboard camera. A turn
// made with a drag and a turn made with F reveal the same face.
export function paperView({ panel, box, paper, view, redraw, s, bag, bins, readOrder, paperAction, nested, icon, surface, pick }) {
  const controls = document.createElement('aside')
  controls.className = 'paperControls'
  controls.innerHTML = `<span role="status"></span>
    <button data-paper-flip aria-keyshortcuts="F" hidden></button>
    <button data-paper-action aria-keyshortcuts="E" hidden></button>`
  panel.querySelector('.inspectStage').after(controls)
  const flip = controls.querySelector('[data-paper-flip]'), use = controls.querySelector('[data-paper-action]')
  const status = controls.firstElementChild
  let id, faces, reversed, failed, index, lit
  paper.classList.add('looseSheet')
  paper.removeAttribute('aria-hidden')

  const folder = panel.querySelector('[data-paper-index]')
  function closeIndex() {
    if (!index) return
    index.remove()
    index = null
    folder.setAttribute('aria-expanded', 'false')
    surface.focus({ preventScroll: true })
  }
  function select(button) {
    const next = button?.dataset.examine
    if (!next || !bag.hasPaper(next)) return
    closeIndex()
    if (next !== id) pick(next)
  }
  if (folder) folder.onclick = () => {
    if (index) return closeIndex()
    panel.insertAdjacentHTML('beforeend', paperIndex(bag, s.paper, icon, { current: id }))
    index = panel.lastElementChild
    folder.setAttribute('aria-expanded', 'true')
    index.onclick = event => {
      const button = event.target.closest('button')
      if (button?.hasAttribute('data-filter-papers')) filterPapers(button)
      else select(button)
    }
    const active = index.querySelector('[aria-current]')
    active?.focus({ preventScroll: true })
    active?.scrollIntoView({ block: 'nearest' })
  }

  const action = () => !nested && s.paper === id && paperAction?.(id)
  use.onclick = () => {
    if (!box.open || use.hidden || !action()) return
    const source = id
    box.addEventListener('close', () => {
      if (!box.open && source === id && s.paper === source) action()?.run()
    }, { once: true })
    box.close()
  }
  flip.onclick = () => {
    const { yaw, pitch } = view.state
    view.turn((reversed ? 0 : Math.PI) - yaw, -pitch)
    redraw()
  }
  function turn(back) {
    const light = view.state.lit
    if (back === reversed && lit === light) return
    const changedSide = reversed !== back
    reversed = back
    lit = light
    if (changedSide) {
      const saved = !back || !faces.back || readPaper(id, bag, s.watch.day, true)
      status.textContent = failed || !saved ? tr('Не удалось сохранить. Осмотрите ещё раз.', 'Couldn’t save. Inspect again.') : ''
    }
    flip.classList.toggle('unread', !!faces.back && !bag.paperSeen(id, true))
    panel.dataset.paperSide = back ? 'back' : 'front'
    flip.textContent = back ? tr('На лицевую', 'Show front') : tr('Перевернуть', 'Turn over')
    const html = back && faces.back || faces.front
    paper.innerHTML = html
    const image = paper.firstElementChild
    image.setAttribute('role', 'img')
    const words = Array.from(image.querySelectorAll('text, svg[aria-label]'), n => n.getAttribute('aria-label') || n.textContent)
    image.setAttribute('aria-label', [image.getAttribute('aria-label'), ...words].filter(Boolean).join(' · '))
    image.classList.toggle('verso', back && !faces.back)
    // Transmitted ink is a reflection of a face already read. Never
    // reveal (or file) a new clue just by switching the lamp on.
    if (lit && faces.back && bag.paperSeen(id, !back)) {
      const bounds = image.viewBox.baseVal
      image.insertAdjacentHTML('beforeend', back ? faces.front : faces.back)
      const ink = image.lastElementChild
      ink.setAttribute('aria-hidden', 'true')
      ink.setAttribute('width', bounds.width)
      ink.setAttribute('height', bounds.height)
      ink.setAttribute('transform', `translate(${bounds.width} 0) scale(-1 1)`)
      ink.classList.add('showThrough')
    }
  }
  return {
    closeIndex,
    get browsing() { return !!index },
    show(next) {
      id = next
      reversed = undefined
      failed = !readPaper(id, bag, s.watch.day, false, readOrder)
      faces = paperFaces(id, s, bag, bins?.())
      flip.hidden = failed || !faces.back
      const option = !failed && action()
      use.hidden = !option
      use.textContent = option?.name ?? ''
      controls.hidden = !failed && flip.hidden && use.hidden
      turn(false)
      redraw()
    },
    draw(width, height) {
      const { yaw, pitch } = view.state
      turn(!failed && Math.cos(pitch) * Math.cos(yaw) < 0)
      const mirror = reversed && faces.back ? ' rotateY(180deg)' : ''
      paper.firstElementChild.style.transform = `perspective(${Math.max(width, height) * 2}px) rotateX(${-pitch}rad) rotateY(${yaw}rad)${mirror}`
    },
    key(k) {
      if (index) {
        if (k === 'escape') closeIndex()
        else if (k === 'r') select(index.querySelector('[data-examine]:hover') ?? index.querySelector('[data-examine]:focus'))
        else if (['arrowdown', 'arrowup', 'home', 'end'].includes(k)) {
          const rows = [...index.querySelectorAll('[data-variant]:not([hidden]) [data-examine]')]
          const position = rows.indexOf(document.activeElement)
          const target = k === 'home' ? 0 : k === 'end' ? rows.length - 1 : position + (k === 'arrowdown' ? 1 : -1)
          rows[Math.max(0, Math.min(rows.length - 1, target))]?.focus()
        } else return false
        return true
      }
      if (k === 'f' && !flip.hidden) flip.click()
      else if (k === 'e' && !use.hidden) use.click()
      else return false
      return true
    },
  }
}
