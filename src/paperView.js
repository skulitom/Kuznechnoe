import { tr } from './language.js'
import { faxArt } from './faxArt.js'
import { printFace } from './homePrint.js'
import { claimPaper } from './claimPaper.js'
import { travelPaper } from './travelPaper.js'
import { worksPaper } from './worksPaper.js'
import { townPaper } from './townPaper.js'
import { doorOverlay, doorSheet, matchDoors } from './doorOverlay.js'
import { readPaper } from './paperReading.js'
import { filterPapers, paperIndex } from './paperIndex.js'

const contents = {
  fax: (_id, _s, bag) => ({ front: faxArt(bag) }),
  printout: (_id, _s, bag) => ({ front: printFace(bag.printout) }),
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
    <button data-paper-compare aria-keyshortcuts="C" hidden></button>
    <button data-paper-action aria-keyshortcuts="E" hidden></button>`
  panel.querySelector('.inspectStage').after(controls)
  const flip = controls.querySelector('[data-paper-flip]'), use = controls.querySelector('[data-paper-action]')
  const status = controls.firstElementChild
  const guidance = document.createElement('span')
  guidance.className = 'paperDirection'
  guidance.setAttribute('role', 'status')
  controls.append(guidance)
  const compare = controls.querySelector('[data-paper-compare]')
  let id, faces, reversed, failed, index, lit, pair, pose, layer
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
    if (next !== id) {
      pick(next)
      // Animate only an explicit selection. Zoom, rotation and the lamp all
      // redraw the sheet and must leave the player's view alone.
      paper.firstElementChild?.classList.add('fromFolder')
    }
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

  const action = () => !nested && s.paper === id && paperAction?.(id, reversed)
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
  function registration() {
    const { x, y, matched, failed } = pair.state
    layer.setAttribute('transform', `translate(${x} ${y})`)
    panel.dataset.overlay = matched ? 'matched' : 'open'
    if (matched) panel.removeAttribute('data-watermark')
    const message = failed ? tr('Не удалось сохранить. Сдвиньте лист ещё раз.', 'Couldn’t save. Slide again.')
      : matched ? tr('Две бирки', 'Two tags') : ''
    if (status.textContent !== message) status.textContent = message
    const description = matched ? tr('Луч соединяет бирки на шкафу в прихожей и на запертой двери у подъезда.',
      'A beam joins the tags on the hall cupboard and the padlocked door by the entrance.')
      : [x > 4 ? tr('Влево', 'Left') : x < -4 ? tr('Вправо', 'Right') : '',
        y > 4 ? tr('Вверх', 'Up') : y < -4 ? tr('Вниз', 'Down') : ''].filter(Boolean).join(' · ')
    paper.firstElementChild.setAttribute('aria-label', description)
    if (guidance.textContent !== description) guidance.textContent = description
  }
  function separate() {
    pair = layer = null
    delete panel.dataset.overlay
    guidance.textContent = status.textContent = ''
    Object.assign(view.state, pose)
    lit = undefined // Repaint the saved face without marking it read again.
    redraw()
  }
  compare.onclick = () => {
    if (pair) return separate()
    if (!box.open || index || compare.hidden || !doorSheet(id, bag)) return
    pair = matchDoors(bag)
    if (!pair) return
    pose = { ...view.state }
    view.key('home')
    view.state.lit = true
    paper.innerHTML = doorOverlay(bag)
    layer = paper.querySelector('[data-overlay-sheet]')
    compare.textContent = tr('Разделить', 'Separate')
    registration()
    redraw()
    surface.focus({ preventScroll: true })
  }
  function turn(back) {
    const light = view.state.lit
    if (back === reversed && lit === light) return
    const changedSide = reversed !== back
    reversed = back
    lit = light
    if (changedSide) {
      const saved = !back || !faces.back || readPaper(id, bag, s.watch.day, true)
      const option = !failed && saved && action()
      use.hidden = !option
      use.textContent = option?.name ?? ''
      status.textContent = failed || !saved ? tr('Не удалось сохранить. Осмотрите ещё раз.', 'Couldn’t save. Inspect again.') : ''
    }
    flip.classList.toggle('unread', !!faces.back && !bag.paperSeen(id, true))
    panel.dataset.paperSide = back ? 'back' : 'front'
    flip.textContent = back ? tr('На лицевую', 'Show front') : tr('Перевернуть', 'Turn over')
    // The TV sketch is a clue of its own. Keep it legible when the
    // duplicate turns over, even with the lamp on.
    const through = lit && !failed && doorSheet(id, bag)
    const watermark = through && !back
    compare.hidden = !through || !bag.canMatchDoors
    compare.textContent = id === 'duplicate' ? tr('Наложить кальку', 'Overlay tracing') : tr('Наложить копию', 'Overlay duplicate')
    controls.hidden = !failed && flip.hidden && use.hidden && compare.hidden && !status.textContent
    const html = back && faces.back || faces.front
    paper.innerHTML = watermark ? doorOverlay(bag, id) : html
    const image = paper.firstElementChild
    image.setAttribute('role', 'img')
    const words = Array.from(image.querySelectorAll('text, svg[aria-label]'), n => n.getAttribute('aria-label') || n.textContent)
    image.setAttribute('aria-label', [image.getAttribute('aria-label'), ...words].filter(Boolean).join(' · '))
    image.classList.toggle('verso', !watermark && back && !faces.back)
    // Transmitted ink is a reflection of a face already read. Never
    // reveal (or file) a new clue just by switching the lamp on.
    if (watermark || lit && faces.back && bag.paperSeen(id, !back)) {
      const bounds = image.viewBox.baseVal
      image.insertAdjacentHTML('beforeend', watermark ? html : back ? faces.front : faces.back)
      const ink = image.lastElementChild
      ink.setAttribute('aria-hidden', 'true')
      ink.setAttribute('width', bounds.width)
      ink.setAttribute('height', bounds.height)
      if (watermark) {
        ink.setAttribute('x', bounds.x)
        ink.setAttribute('y', bounds.y)
        ink.style.opacity = '.12'
      } else ink.setAttribute('transform', `translate(${bounds.width} 0) scale(-1 1)`)
      ink.classList.add('showThrough')
    }
  }
  return {
    dispose() {
      closeIndex()
      controls.remove()
      paper.classList.remove('looseSheet')
      paper.setAttribute('aria-hidden', 'true')
      delete panel.dataset.paperSide
      delete panel.dataset.watermark
      delete panel.dataset.overlay
    },
    get browsing() { return !!index },
    get hint() {
      if (pair && !pair.state.matched) return tr('Совместите крестики с кольцами', 'Slide the crosses into the rings')
      if (!view.state.lit && panel.hasAttribute('data-watermark')) {
        if (panel.closest('.padded')) return tr('На просвет · X', 'Hold to light · X')
        if (matchMedia('(pointer: coarse)').matches) return tr('Нажмите на лампочку', 'Tap the bulb to see through the paper')
        return tr('На просвет · L', 'Hold to light · L')
      }
    },
    get aligning() { return !!pair && !pair.state.matched },
    slide(dx, dy) {
      if (!pair || index) return false
      if (pair.drag(dx, dy, paper.firstElementChild.getScreenCTM()?.a)) {
        registration()
        if (pair.state.matched) redraw()
      }
      else if (view.state.zoom > 1) return false
      return true
    },
    show(next) {
      pair = layer = null
      delete panel.dataset.overlay
      guidance.textContent = ''
      id = next
      reversed = undefined
      failed = !readPaper(id, bag, s.watch.day, false, readOrder)
      faces = paperFaces(id, s, bag, bins?.())
      flip.hidden = failed || !faces.back
      panel.toggleAttribute('data-watermark', !failed && doorSheet(id, bag) && !bag.knows('door-sketch'))
      turn(false)
      redraw()
    },
    draw(width, height) {
      if (pair) return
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
      if (pair) {
        if (k === 'escape' || k === 'c') separate()
        else if (k === 'l') { separate(); return false }
        else if (pair.key(k)) {
          registration()
          if (k === 'home' || k === '0') view.zoom(1 / view.state.zoom)
          redraw()
        } else return k === 'e' || k === 'f'
        return true
      }
      if (k === 'c' && !compare.hidden) compare.click()
      else if (k === 'f' && !flip.hidden) flip.click()
      else if (k === 'e' && !use.hidden) use.click()
      else return false
      return true
    },
  }
}
