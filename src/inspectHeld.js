import { Minus, Plus, RotateCcw, X, Scan, Move3d } from 'lucide'
import { tr } from './language.js'
import { inspectionName } from './pocketMirror.js'
import { inspectSnapshot, inspectedId } from './inspectModel.js'
import { previewFrames } from './previewFrames.js'
import { inspectionView, inspectGestures } from './inspectView.js'
import { mapperId } from './mapperPlan.js'
import { bagArt } from './bagArt.js'
import { story } from './gameMode.js'
import { imprintDigits } from './imprintPlan.js'
import { paperPlate } from './inspectFace.js'
import { inspectionDrawing } from './inspectionDrawing.js'

export const canInspect = s => s.mode === 'walk' && inspectedId(s) && !s.crackerLit && !s.sparkTime &&
  !s.tapes && !s.ride && !s.climb && !s.hang && !s.wave && !s.binoculars && !(s.fling < Infinity)

export function itemInspector({ s, bag, modal, icon, dialog, freeCursor, mapPicture }) {
  let active
  function open(id = inspectedId(s)) {
    if (active || !id) return
    const nested = modal.open
    const title = inspectionName(id), view = inspectionView()
    const marked = story() && imprintDigits.has(id)
    const label = tr('Осмотреть', 'Inspect')
    const hint = tr('Тяните, чтобы повернуть. Колесо или два пальца меняют масштаб.',
      'Drag to rotate. Scroll or pinch to zoom.')
    const button = (attr, shape, text) => `<button data-${attr} title="${text}" aria-label="${text}">${icon(shape, 20)}</button>`
    const html = `<section data-inspection data-item="${id}">
      <div class="inspectTop"><div>${icon(Scan, 21)}<h2></h2></div>
        ${button('close-inspection', X, tr('Закрыть', 'Close'))}</div>
      <div class="inspectStage">
        <div class="inspectPaper" aria-hidden="true">${bagArt({ id }) || icon(Move3d, 60)}</div>
        <canvas aria-label="${hint}" tabindex="0"></canvas>
      </div>
      <div class="inspectDock"><span>${hint}</span>
        ${marked ? `<aside class="traceDock" hidden>
          <span role="status"></span>
          <button data-trace aria-keyshortcuts="E" hidden>${tr('Снять оттиск', 'Trace stamp')} · E</button>
        </aside>` : ''}<div>
        ${button('zoom-out', Minus, tr('Отдалить', 'Zoom out'))}
        <output>100%</output>
        ${button('zoom-in', Plus, tr('Приблизить', 'Zoom in'))}
        ${button('reset-view', RotateCcw, tr('Исходное положение', 'Reset view'))}
      </div></div>
    </section>`
    const box = nested ? document.createElement('dialog') : modal
    if (nested) {
      box.className = 'glass inspection'
      box.innerHTML = html
      modal.append(box)
    } else {
      freeCursor()
      dialog(html, 'inspection')
    }
    box.setAttribute('aria-label', label + ' · ' + title)
    const panel = box.querySelector('[data-inspection]'), surface = panel.querySelector('canvas')
    const counter = panel.querySelector('output'), paper = panel.querySelector('.inspectPaper')
    const minus = panel.querySelector('[data-zoom-out]'), plus = panel.querySelector('[data-zoom-in]')
    panel.querySelector('h2').textContent = title
    const picture = modal.querySelector(`[data-equipped="${id}"] svg, .slot[data-item="${id}"] svg`)
    if (nested && picture) paper.replaceChildren(picture.cloneNode(true))
    const subject = inspectSnapshot(s, bag, id)
    const image = id === mapperId && mapPicture?.()
    const dock = panel.querySelector('.traceDock'), trace = dock?.querySelector('[data-trace]')
    const status = dock?.querySelector('[role=status]')
    let width, height, frames, back
    function reveal(clear) {
      if (!dock) return
      dock.hidden = !clear
      if (!clear) {
        trace.hidden = true
        return
      }
      const copied = bag.tracings.includes(id)
      trace.hidden = copied || view.state.zoom < 1.5
      status.toggleAttribute('data-traced', copied)
      status.textContent = copied ? tr('Оттиск в «На сегодня»', 'Filed in Today') + ' · ' + imprintDigits.get(id)
        : trace.hidden ? tr('Мелкое клеймо · Приблизить', 'Tiny stamp · Zoom in') : ''
    }
    if (trace) trace.onclick = () => {
      if (active?.panel !== panel || !box.open || trace.hidden || dock.hidden) return
      if (bag.traceImprint(id)) reveal(true)
      else status.textContent = tr('Не удалось сохранить', 'Couldn’t save')
    }
    const failed = () => {
      frames?.stop()
      frames = null
      paper.hidden = false
      panel.classList.add('paperOnly')
      if (marked) {
        paper.insertAdjacentHTML('beforeend', inspectionDrawing(id))
        back = paper.lastElementChild
        back.classList.add('inspectBack')
      }
      redraw()
    }
    function redraw() {
      const { yaw, pitch, zoom, panX, panY } = view.state
      Object.assign(panel.dataset, { zoom, yaw, pitch })
      counter.textContent = Math.round(zoom * 100) + '%'
      minus.disabled = zoom <= 1
      plus.disabled = zoom >= 6
      if (!width || !height) return
      if (frames) {
        reveal(false)
        frames.draw({ kind: 'item', subject, width, height, ...view.state }, image)
      } else if (back) {
        const face = paperPlate(id, view.state, width, height)
        paper.classList.toggle('reversed', face.back)
        reveal(face.clear)
      }
      if (!paper.hidden) paper.style.transform = `translate(${panX * 100}%, ${panY * 100}%) scale(${zoom})`
    }
    function key(k) {
      if (k === 'escape' || k === 'r') {
        box.close()
        return true
      }
      if (k === 'e' && trace && !trace.hidden) {
        trace.click()
        return true
      }
      if (!view.key(k)) return false
      redraw()
      return true
    }
    function resize() {
      const { clientWidth: w, clientHeight: h } = surface
      if (!w || !h) return
      const scale = Math.min(2, 1600 / w, 1350 / h, window.devicePixelRatio || 1)
      width = Math.round(w * scale)
      height = Math.round(h * scale)
      redraw()
    }
    const observer = new ResizeObserver(resize)
    function end() {
      if (active?.panel !== panel) return
      active = null
      observer.disconnect()
      frames?.stop()
      if (nested) {
        modal.removeEventListener('close', closeChild)
        box.remove()
      } else panel.remove()
    }
    const closeChild = () => box.close()
    active = { panel, key, box, nested, end, id }
    box.addEventListener('close', end, { once: true })
    if (nested) {
      modal.addEventListener('close', closeChild, { once: true })
      box.showModal()
    }
    panel.querySelector('[data-close-inspection]').onclick = () => box.close()
    panel.querySelector('[data-reset-view]').onclick = () => key('home')
    minus.onclick = () => key('-')
    plus.onclick = () => key('+')
    inspectGestures(surface, view, redraw)
    frames = previewFrames(surface, (visible, frame) => {
      paper.hidden = true
      // A worker may still be drawing the last angle when the next drag starts.
      if (visible && frame.width === width && frame.height === height &&
        Object.keys(view.state).every(key => frame[key] === view.state[key])) reveal(true)
    }, failed)
    if (!frames) failed()
    observer.observe(surface)
    redraw()
    surface.focus({ preventScroll: true })
  }
  return {
    open,
    get active() { return !!active },
    close() { active?.box.close() },
    sync() {
      if (!active) return
      if (!active.box.open || !active.panel.isConnected) active.end()
      else if (!active.nested && (s.mode !== 'walk' || inspectedId(s) !== active.id)) active.box.close()
    },
    key(e, k) {
      if (!active) return false
      if (e.repeat && (k === 'r' || k === 'escape') || active.key(k)) e.preventDefault()
      return true
    },
  }
}
