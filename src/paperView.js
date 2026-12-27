import { tr } from './language.js'
import { faxArt } from './faxArt.js'
import { claimPaper } from './claimPaper.js'
import { travelPaper } from './travelPaper.js'
import { worksPaper } from './worksPaper.js'
import { townPaper } from './townPaper.js'
import { readPaper } from './paperReading.js'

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
export function paperView({ panel, box, paper, view, redraw, s, bag, bins, readOrder, paperAction, nested }) {
  const controls = document.createElement('aside')
  controls.className = 'paperControls'
  controls.innerHTML = `<span role="status"></span>
    <button data-paper-flip aria-keyshortcuts="F" hidden></button>
    <button data-paper-action aria-keyshortcuts="E" hidden></button>`
  panel.querySelector('.inspectStage').after(controls)
  const flip = controls.querySelector('[data-paper-flip]'), use = controls.querySelector('[data-paper-action]')
  const status = controls.firstElementChild
  let id, faces, reversed, failed
  paper.classList.add('looseSheet')
  paper.removeAttribute('aria-hidden')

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
    const showBack = !reversed
    view.key('home')
    if (showBack) view.turn(Math.PI, 0)
    redraw()
  }
  function turn(back) {
    if (back === reversed) return
    reversed = back
    if (back && faces.back) readPaper(id, bag, s.watch.day, true)
    panel.dataset.paperSide = back ? 'back' : 'front'
    flip.textContent = back ? tr('На лицевую', 'Show front') : tr('Перевернуть', 'Turn over')
    const html = back && faces.back || faces.front
    paper.innerHTML = html
    const image = paper.firstElementChild
    image.setAttribute('role', 'img')
    const words = Array.from(image.querySelectorAll('text, svg[aria-label]'), n => n.getAttribute('aria-label') || n.textContent)
    image.setAttribute('aria-label', [image.getAttribute('aria-label'), ...words].filter(Boolean).join(' · '))
    image.classList.toggle('verso', back && !faces.back)
  }
  return {
    show(next) {
      id = next
      reversed = undefined
      failed = !readPaper(id, bag, s.watch.day, false, readOrder)
      status.textContent = failed ? tr('Не удалось сохранить. Осмотрите ещё раз.', 'Couldn’t save. Inspect again.') : ''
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
      if (k === 'f' && !flip.hidden) flip.click()
      else if (k === 'e' && !use.hidden) use.click()
      else return false
      return true
    },
  }
}
