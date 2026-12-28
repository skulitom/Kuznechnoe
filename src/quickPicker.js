import './quickPicker.css'
import { ChevronLeft, ChevronRight, Hand, Layers } from 'lucide'
import { kindName } from './items.js'
import { tr } from './language.js'
import { slotKey } from './pocket.js'
import { choiceIndex } from './stackInput.js'
import { itemLabel, stackPicture } from './stackView.js'

// Nine visible positions always correspond to 1–9. Keep the physical
// order, also when the item in hand is in the middle of a large collection.
const size = 9
const verb = i => i.held ? tr('Убрать', 'Put away') : tr('Взять', 'Hold')
export function quickPicker({ modal, show, list, pick, icon, device, folder, reduced }) {
  let place, at, page
  const active = () => modal.open && modal.classList.contains('quickPicker')
  const live = slot => list().find(i => i.slot === slot)
  const panel = () => modal.querySelector('.quickSheet')
  const lastPage = () => Math.floor((place.items.length - 1) / size)
  function open(slot) {
    place = live(slot)
    if (!place) return
    // The folder already has a dedicated index, with its own unread and
    // story actions. Never inspect a sheet just by opening this picker.
    if (slot === 'papers') return folder()
    const name = kindName(slot)
    const key = place.key && device() === 'keys' ? `<kbd>${place.key}</kbd>` : icon(Layers, 19)
    show(`<section class="quickSheet" data-stack="${slot}" data-device="${device()}">
      <div class="quickHead">${key}<h2>${name}</h2><small>${place.items.length}</small></div>
      <div class="quickGrid"></div>
      <div class="quickFoot"><div class="quickPrompt" aria-live="polite"></div><div class="quickPages"></div></div>
      </section>`, 'quickPicker')
    modal.setAttribute('aria-label', name)
    const root = panel()
    root.onclick = e => {
      const b = e.target.closest('button')
      if (b?.dataset.draw) choose(b.dataset.draw)
      else if (b?.dataset.turn) turn(+b.dataset.turn)
    }
    root.onpointermove = e => {
      if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return
      const tile = e.target.closest('[data-draw]')
      if (tile && tile !== document.activeElement) tile.focus({ preventScroll: true })
    }
    root.addEventListener('focusin', e => {
      if (!e.target.dataset.draw) return
      at = place.items.findIndex(i => i.id === e.target.dataset.draw)
      const item = place.items[at]
      root.querySelector('.quickPrompt').innerHTML =
        `${device() === 'touch' ? icon(Hand, 16) : `<kbd>${device() === 'pad' ? 'A' : '↵'}</kbd>`}
        <strong>${verb(item)}</strong><span>${itemLabel(item)}</span>`
    })
    page = -1
    focus(place.items.findIndex(i => i.id === place.id))
    if (!reduced()) root.animate?.([{ opacity: .4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 135, easing: 'ease-out' })
  }
  function focus(index) {
    const root = panel(), next = Math.floor(index / size)
    if (next !== page) {
      page = next
      const start = page * size
      const visible = place.items.slice(start, start + size)
      const grid = root.querySelector('.quickGrid')
      grid.style.setProperty('--columns', Math.min(place.items.length, 3))
      grid.innerHTML = visible.map((i, n) => {
        const label = verb(i) + ' · ' + itemLabel(i) + (i.count == null ? '' : ' ×' + i.count)
        return `<button data-draw="${i.id}" aria-label="${label}" aria-pressed="${i.held}" aria-keyshortcuts="${n + 1}"
          ${i.colour ? `style="--paint:${i.colour}"` : ''}>
          <kbd>${n + 1}</kbd>${stackPicture(i, icon)}</button>`
      }).join('')
      const arrow = by => `<button data-turn="${by}" aria-label="${by < 0 ? tr('Назад', 'Previous') : tr('Дальше', 'Next')}"
        ${page + by < 0 || page + by > lastPage() ? 'disabled' : ''}>${icon(by < 0 ? ChevronLeft : ChevronRight, 18)}</button>`
      root.querySelector('.quickPages').innerHTML = !lastPage() ? '' :
        `${arrow(-1)}<b>${page + 1} / ${lastPage() + 1}</b>${arrow(1)}`
    }
    const b = root.querySelectorAll('[data-draw]')[index % size]
    b.focus({ preventScroll: true })
    b.scrollIntoView({ block: 'nearest' })
  }
  function turn(by) {
    if (page + by >= 0 && page + by <= lastPage()) focus((page + by) * size)
  }
  function choose(id) {
    if (!active()) return
    // An exchange, a disappearing tool or a day change can invalidate a
    // choice. Never silently substitute whatever took its place.
    const now = live(place.slot)
    const before = place.items.find(i => i.id === id)
    const item = now?.items.find(i => i.id === id)
    modal.close()
    if (before && item && item.held === before.held) pick(id)
  }
  function move(way) {
    if (way === 'pageup' || way === 'lb') return turn(-1)
    if (way === 'pagedown' || way === 'rb') return turn(1)
    focus(choiceIndex(at, place.items.length, 3, way))
  }
  function key(e, k) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    const digit = slotKey(e)
    if (digit) {
      e.preventDefault()
      const item = place.items[page * size + Number(digit) - 1]
      if (digit !== '0' && item && !e.repeat) choose(item.id)
    } else if (/^(arrow(up|down|left|right)|home|end|pageup|pagedown)$/.test(k)) {
      e.preventDefault()
      move(k.replace('arrow', ''))
    }
  }
  return { open, active, key, move }
}
