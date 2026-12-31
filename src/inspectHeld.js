import { wireId } from './strandTools.js'
import { dialId } from './dialPlan.js'
import { forecastButton } from './forecastButton.js'
import { packTagControl } from './packTag.js'
import { inspectToken } from './inspectToken.js'
import { fieldNotes } from './fieldNotes.js'
import { isPaper } from './paperPlan.js'
import { paperView } from './paperView.js'
import { ChevronLeft, ChevronRight, FolderOpen, Lightbulb, Minus, Plus, RotateCcw, X, Scan, Move3d } from 'lucide'
import { folderTitle } from './paperIndex.js'
import { tr } from './language.js'
import { inspectSnapshot, inspectedId } from './inspectModel.js'
import { previewFrames } from './previewFrames.js'
import { inspectionView, inspectGestures, inspectPad } from './inspectView.js'
import { mapperId } from './mapperPlan.js'
import { bagArt } from './bagArt.js'
import { carriedGarmentArt } from './equipmentPortrait.js'
import { story } from './gameMode.js'
import { storyDate } from './storyClock.js'
import { imprintDigits } from './imprintPlan.js'
import { paperPlate } from './inspectFace.js'
import { inspectionDrawing } from './inspectionDrawing.js'
import { inspectChoice } from './inspectCycle.js'
import { inspectCombine, receiverName } from './inspectCombine.js'

export const canInspect = s => s.mode === 'walk' && inspectedId(s) && !s.crackerLit && !s.sparkTime &&
  !s.tapes && !s.ride && !s.climb && !s.hang && !s.wave && !s.binoculars && !(s.fling < Infinity)

export function itemInspector({ s, bag, modal, icon, dialog, reduced, equip, mapPicture, combine, pullLuggage, clink, forecast, bins, paperAction, readOrder }) {
  let active
  function open(original = inspectedId(s)) {
    if (active || !original) return
    if (isPaper(original) && (!story() || !bag.hasPaper(original))) return
    const nested = modal.open
    const first = inspectChoice(s, bag, original), view = inspectionView()
    const label = tr('Осмотреть', 'Inspect')
    const objectHint = tr('Тяните, чтобы повернуть. Колесо или два пальца меняют масштаб.',
      'Drag to rotate. Scroll or pinch to zoom.')
    const paperHint = matchMedia('(pointer: coarse)').matches
      ? tr('Двойное касание или щипок для увеличения', 'Double-tap or pinch to zoom')
      : tr('Двойной щелчок или колесо для увеличения', 'Double-click or scroll to zoom')
    const sideLight = tr('Боковой свет', 'Side light')
    const button = (attr, shape, text, keys = '') => `<button data-${attr} title="${text}${keys && ' · ' + keys.split(' ')[0]}"
      aria-label="${text}"${keys && ` aria-keyshortcuts="${keys}"`}>${icon(shape, 20)}</button>`
    const html = `<section data-inspection>
      <div class="inspectTop"><div class="inspectTitle">${icon(Scan, 21)}<h2 aria-live="polite" aria-atomic="true"></h2></div>
        <div data-combine-host></div>
        <div class="inspectCycle" role="group" aria-label="${tr('Инвентарь', 'Inventory')}">
          ${button('inspect-prev', ChevronLeft, tr('Предыдущий предмет', 'Previous item'), 'PageUp [')}
          <span data-inspect-position></span>
          ${button('inspect-next', ChevronRight, tr('Следующий предмет', 'Next item'), 'PageDown ]')}
        </div>
        ${button('close-inspection', X, tr('Закрыть', 'Close'))}</div>
      <div class="inspectStage">
        <div class="inspectPaper" aria-hidden="true"></div>
        <canvas tabindex="0"></canvas>
      </div>
      <aside class="inspectFacts" hidden></aside>
      <div class="inspectDock"><span></span>
        <aside class="traceDock" hidden>
          <span role="status"></span>
          <button data-trace aria-keyshortcuts="E" hidden>${tr('Снять оттиск', 'Trace stamp')} · E</button>
        </aside><div>
        ${button('inspect-light', Lightbulb, sideLight, 'L')}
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
    } else dialog(html, 'inspection')
    const panel = box.querySelector('[data-inspection]'), surface = panel.querySelector('canvas')
    const counter = panel.querySelector('output'), paper = panel.querySelector('.inspectPaper')
    const guidance = panel.querySelector('.inspectDock > span')
    const light = panel.querySelector('[data-inspect-light]')
    light.onclick = () => key('l')
    const minus = panel.querySelector('[data-zoom-out]'), plus = panel.querySelector('[data-zoom-in]')
    const cycle = panel.querySelector('.inspectCycle'), heading = panel.querySelector('h2')
    const dock = panel.querySelector('.traceDock'), trace = dock.querySelector('[data-trace]')
    const status = dock.querySelector('[role=status]')
    let width, height, frames, back, id, subject, image, marked, menu, token, control, pages
    let refreshBag = false, waitingForView = false
    const facts = panel.querySelector('.inspectFacts')
    function updateFacts(prefer) {
      const notes = fieldNotes(s, bag, id)
      facts.hidden = !notes.length
      if (!notes.length) return
      let index = notes.findIndex(note => note.id === prefer)
      if (index < 0) index = notes.length - 1
      const arrows = notes.length > 1
      facts.innerHTML = (arrows ? button('fact-prev', ChevronLeft, tr('Предыдущая заметка', 'Previous note')) : '') +
        '<div aria-live="polite"><b></b><span></span></div>' +
        (arrows ? button('fact-next', ChevronRight, tr('Следующая заметка', 'Next note')) : '')
      function read(step) {
        index = (index + step + notes.length) % notes.length
        const note = notes[index]
        facts.dataset.fact = note.id
        facts.querySelector('b').textContent = (arrows ? (index + 1) + '/' + notes.length + ' · ' : '') + note.name
        facts.querySelector('span').textContent = note.detail
      }
      if (arrows) {
        facts.firstElementChild.onclick = () => read(-1)
        facts.lastElementChild.onclick = () => read(1)
      }
      read(0)
    }
    const fourColours = () => !!(bag.neural && combine?.canLine?.())
    function observation() {
      if (id === wireId) return 'wire-stamp'
      if (id === 'coat' && !subject.lined) return subject.seasonStitches ? 'four-stitches' : 'pale-stitches'
    }
    function reveal(clear) {
      waitingForView = clear && !!menu?.showing
      if (story() && clear && !waitingForView) {
        const note = observation()
        if (note && !bag.knows(note) && bag.learn(note, true)) updateFacts(note)
      }
      if (!marked) return
      dock.hidden = !clear
      if (!clear) {
        trace.hidden = true
        return
      }
      const copied = bag.tracings.includes(id)
      trace.hidden = copied || view.state.zoom < 1.5
      status.toggleAttribute('data-traced', copied)
      status.textContent = copied ? tr('Оттиск в разделе «Цели»', 'Filed under Objectives') + ' · ' + imprintDigits.get(id)
        : trace.hidden ? tr('Мелкое клеймо · Приблизить', 'Tiny stamp · Zoom in') : ''
    }
    trace.onclick = () => {
      if (active?.panel !== panel || !box.open || trace.hidden || dock.hidden) return
      if (bag.traceImprint(id)) { reveal(true); updateFacts() }
      else status.textContent = tr('Не удалось сохранить', 'Couldn’t save')
    }
    const failed = () => {
      frames?.stop()
      frames = null
      paper.hidden = false
      panel.classList.add('paperOnly')
      control?.position(null, true, view.state)
      if (marked || story() && (id === 'coat' || id === wireId)) {
        paper.insertAdjacentHTML('beforeend', inspectionDrawing(id, subject))
        back = paper.lastElementChild
        back.classList.add('inspectBack')
      }
      redraw()
    }
    const closeChild = () => box.close()
    function retireItem() {
      // The previous frame can still be in flight, even at the same angle.
      frames?.stop()
      waitingForView = false
      menu?.dispose()
      control?.dispose()
      token?.dispose()
      pages?.dispose()
      if (token || control || pages) refreshBag = true
      menu = control = token = pages = null
    }
    function show(choice) {
      retireItem()
      id = panel.dataset.item = choice.id
      const sheet = isPaper(id)
      const dated = id === 'watch' && story() && s.watch?.day
      const title = heading.textContent = receiverName(s, id, bag) + (dated ? ' · ' + storyDate() : '')
      if (dated) {
        bag.observeDate(s.watch.day)
        if ((bag.threadMask & 1) && !bag.watchGrade) bag.learn('watch-pads')
        if ((bag.threadMask & 2) && bag.watchGrade < 2) bag.learn('watch-pins')
      }
      box.setAttribute('aria-label', label + ' · ' + title)
      cycle.hidden = choice.total <= 1
      const position = choice.position + ' / ' + choice.total
      cycle.querySelector('[data-inspect-position]').innerHTML = sheet && id !== 'fax'
        ? `<button data-paper-index aria-expanded="false" title="${folderTitle()}" aria-label="${folderTitle()}">
            ${icon(FolderOpen, 18)}${position}</button>` : position
      heading.setAttribute('aria-label', title + ', ' + choice.position + tr(' из ', ' of ') + choice.total)
      const lightLabel = sheet ? tr('На просвет', 'Hold to light') : sideLight
      light.hidden = id === 'token'
      light.title = lightLabel + ' · L'
      light.setAttribute('aria-label', lightLabel)
      view.key('home')
      dock.hidden = trace.hidden = facts.hidden = true
      status.textContent = ''
      status.removeAttribute('data-traced')
      marked = story() && imprintDigits.has(id) && (id !== 'watch' || bag.linked)
      back = null
      paper.hidden = false
      paper.classList.remove('reversed')
      if (sheet) pages = paperView({ panel, box, paper, view, redraw, s, bag, bins, readOrder, paperAction, nested,
        icon, surface, pick: next => show(inspectChoice(s, bag, next)) })
      inspectGestures(surface, view, redraw, sheet, pages?.slide)
      if (pages) return pages.show(id)
      const picture = nested && modal.querySelector(`[data-equipped="${id}"] svg, .slot[data-item="${id}"] svg`)
      if (picture) paper.replaceChildren(picture.cloneNode(true))
      else paper.innerHTML = carriedGarmentArt(id, bag) || bagArt({ id }) || icon(Move3d, 60)
      updateFacts()
      if (id === 'token') {
        token = inspectToken({ panel, bag, equip, reduced })
        return redraw()
      }
      subject = inspectSnapshot(s, bag, id)
      if (id === 'coat' && story() && !subject.lined) subject.seasonStitches = fourColours()
      if (subject.luggageTag) control = packTagControl({ panel, bag, mark: subject.claimMark, icon, pullLuggage, updateFacts, clink })
      if (story() && id === dialId && forecast && bag.neural) control = forecastButton({ panel, s, bag, forecast, updateFacts })
      image = id === mapperId && mapPicture?.()
      menu = inspectCombine({ panel, s, bag, icon, combine, id, close: () => box.close('combined') })
      if (frames === undefined) frames = previewFrames(surface, present, failed)
      if (frames) redraw()
      else failed()
    }
    function step(direction) {
      show(inspectChoice(s, bag, id, direction))
      return true
    }
    function redraw() {
      const { yaw, pitch, zoom, panX, panY } = view.state
      if (light.getAttribute('aria-pressed') !== String(view.state.lit)) {
        light.setAttribute('aria-pressed', String(view.state.lit))
        panel.toggleAttribute('data-lit', view.state.lit)
      }
      Object.assign(panel.dataset, { zoom, yaw, pitch })
      counter.textContent = Math.round(zoom * 100) + '%'
      const text = !pages ? objectHint : pages.hint || (zoom > 1 ? tr('Перетащите лист, чтобы прочитать края', 'Drag to move the sheet') : paperHint)
      if (guidance.textContent !== text) {
        guidance.textContent = text
        surface.setAttribute('aria-label', text)
      }
      minus.disabled = zoom <= 1
      plus.disabled = zoom >= 6
      if (!width || !height) return
      if (token) return token.draw(view.state)
      if (pages) pages.draw(width, height)
      else if (frames) {
        reveal(false)
        control?.position(null)
        frames.draw({ kind: 'item', subject, width, height, ...view.state }, image)
      } else if (back) {
        const face = paperPlate(id, view.state, width, height)
        paper.classList.toggle('reversed', face.back)
        reveal(face.clear)
        control?.position(null, !face.back, view.state)
      }
      if (!paper.hidden) paper.style.transform = `translate(${panX * 100}%, ${panY * 100}%) scale(${zoom})`
    }
    function key(k) {
      if (pages?.key(k)) return true
      if (pages?.browsing) return false
      if (token?.key(k) || control?.key(k) || menu?.key(k)) return true
      if (k === 'l' && light.hidden) return false
      if (k === 'escape' || k === 'r') {
        box.close()
        // A number key can arrive before the browser's queued close event.
        closed()
        return true
      }
      if (!cycle.hidden) {
        if (k === '[' || k === 'pageup') return step(-1)
        if (k === ']' || k === 'pagedown') return step(1)
      }
      if (k === 'e' && !trace.hidden) {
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
    // The shared dialog may already be showing the next paper when the
    // browser delivers the previous desk's queued close event.
    function closed() {
      if (!box.open) end()
    }
    function end() {
      if (active?.panel !== panel) return
      active = null
      box.removeEventListener('close', closed)
      observer.disconnect()
      retireItem()
      if (nested) {
        modal.removeEventListener('close', closeChild)
        box.remove()
        // The bag defers its refresh while the inspection is still on top.
        if ((refreshBag || box.returnValue === 'combined') && modal.open) combine?.refresh?.()
      } else panel.remove()
    }
    let sealed = bag.tokenOpen, worn = bag.neural
    function syncItem() {
      // A friend can fit or take out the transformer while the coat is turning.
      if (id === 'coat' && subject.seasonStitches !== undefined) {
        const live = fourColours()
        if (subject.seasonStitches !== live) {
          subject = { ...subject, seasonStitches: live }
          if (frames) redraw()
          else if (back) { back.remove(); failed() }
        }
      }
      menu?.syncLine()
      if (waitingForView && !menu?.showing) reveal(true)
      if (!token || sealed === bag.tokenOpen && worn === bag.neural) return
      sealed = bag.tokenOpen
      worn = bag.neural
      updateFacts()
    }
    // A nearby desk can open a sheet straight from the bag. A later hand
    // change still ends the inspection, just as it does when using R.
    active = { panel, key, box, nested, end, syncItem, hand: inspectedId(s), get pages() { return pages } }
    box.addEventListener('close', closed)
    if (nested) {
      modal.addEventListener('close', closeChild, { once: true })
      box.showModal()
    }
    panel.querySelector('[data-close-inspection]').onclick = () => box.close()
    panel.querySelector('[data-reset-view]').onclick = () => key('home')
    cycle.querySelector('[data-inspect-prev]').onclick = () => step(-1)
    cycle.querySelector('[data-inspect-next]').onclick = () => step(1)
    minus.onclick = () => key('-')
    plus.onclick = () => key('+')
    function present(visible, frame, tag) {
      paper.hidden = true
      // A worker may still be drawing the last angle when the next drag starts.
      if (frame.subject === subject && frame.width === width && frame.height === height &&
        Object.keys(view.state).every(key => frame[key] === view.state[key])) {
        if (visible) reveal(true)
        control?.position(tag)
      }
    }
    show(first)
    observer.observe(surface)
    surface.focus({ preventScroll: true })
  }
  return {
    open,
    get active() { return !!active },
    close() { active?.box.close() },
    get focusScope() { return active?.panel.querySelector('.paperIndex') ?? active?.panel },
    press(button, direction) { return inspectPad(active, button, direction) },
    sync() {
      if (!active) return
      if (!active.box.open || !active.panel.isConnected) active.end()
      else if (active.panel.dataset.item === 'token' && !bag.hasToken) active.box.close()
      else if (active.pages && !bag.hasPaper(active.panel.dataset.item)) active.box.close()
      else if (!active.nested && (s.mode !== 'walk' || inspectedId(s) !== active.hand)) active.box.close()
      else active.syncItem()
    },
    key(e, k) {
      if (!active) return false
      if (e.code === 'BracketLeft') k = '['
      if (e.code === 'BracketRight') k = ']'
      if (e.repeat && ['r', 'escape', 'c', 'e', 'f', 'l'].includes(k) || active.key(k)) e.preventDefault()
      return true
    },
  }
}
