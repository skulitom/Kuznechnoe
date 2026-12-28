import { ArrowLeftRight, ArrowRight, X } from 'lucide'
import { nextCell } from './inventoryGrid.js'
import { tr } from './language.js'
import { slotKey, slotKeys } from './pocket.js'

export function moveButton(id, icon) {
  const name = tr('Переместить', 'Move')
  return `<button data-move-slot="${id}" title="${name} · M" aria-keyshortcuts="M"
    aria-label="${name}">${icon(ArrowLeftRight, 17)}</button>`
}

// No speculative change to the bag. Only a second, distinct destination
// commits the same swap as a drag. An incoming refresh cancels the selection.
export function movingSlot(source, icon) {
  const grid = source.parentElement, cells = [...grid.children]
  const empty = cells.filter(tile => !tile.dataset.item)
  for (const tile of empty) {
    tile.setAttribute('role', 'button')
    tile.tabIndex = 0
    tile.setAttribute('aria-label', tr('Свободная ячейка ', 'Empty slot ') + (cells.indexOf(tile) + 1))
  }
  const cancel = tr('Отмена', 'Cancel')
  const meter = grid.previousElementSibling
  const hint = document.createElement('div')
  hint.className = 'packMeter moveMeter'
  hint.style.height = meter.offsetHeight + 'px'
  hint.innerHTML = `${source.querySelector('u').outerHTML}
    <strong role="status">${tr('Куда переместить?', 'Choose a destination')}</strong>
    <button data-cancel-move title="${cancel}" aria-label="${cancel}">${icon(X, 17)}</button>`
  grid.before(hint)
  meter.hidden = true
  grid.classList.add('placing')
  // Keep the source name in the same place, with a live preview of the
  // destination. On small screens the grid takes all the available space.
  const guide = grid.parentElement.querySelector('.slotGuide')
  const target = document.createElement('div')
  target.className = 'moveTarget'
  guide?.append(target)
  let last
  function point({ target: node }) {
    const tile = node.closest('.slot')
    if (!guide || last === tile) return
    last = tile
    target.replaceChildren()
    if (tile && tile !== source) {
      const filled = !!tile.dataset.item
      target.innerHTML = icon(filled ? ArrowLeftRight : ArrowRight, 18) +
        (filled ? tile.querySelector('u').outerHTML : '<i>+</i>')
      const name = document.createElement('b')
      name.textContent = filled ? tile.querySelector('.slotName').textContent : tile.getAttribute('aria-label')
      target.append(name)
    }
  }
  grid.addEventListener('focusin', point)
  grid.addEventListener('pointerover', point)
  grid.addEventListener('pointerleave', point)
  source.focus({ preventScroll: true })
  function stop() {
    grid.removeEventListener('focusin', point)
    grid.removeEventListener('pointerover', point)
    grid.removeEventListener('pointerleave', point)
    target.remove()
    grid.classList.remove('placing')
    hint.remove()
    meter.hidden = false
    for (const tile of empty) {
      tile.removeAttribute('role')
      tile.removeAttribute('tabindex')
      tile.removeAttribute('aria-label')
    }
  }
  function key(e, finish) {
    const digit = slotKey(e)
    if (digit || e.key === 'Escape' || e.code === 'KeyM') {
      e.preventDefault()
      if (!e.repeat) finish(digit ? cells[slotKeys.indexOf(digit)] : null)
    } else if (/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(e.key)) {
      e.preventDefault()
      const direction = e.key.replace('Arrow', '').toLowerCase()
      nextCell(cells, e.target, direction)?.focus({ preventScroll: true })
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!e.repeat) finish(e.target.closest('.slot'))
    }
  }
  return { source, grid, stop, key }
}
